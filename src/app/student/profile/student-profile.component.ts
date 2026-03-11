import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { StudentAuthService, Student } from '../../core/services/student-auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <div class="page">
      <header class="page-header">
        <div>
          <h1>Mening Profilim</h1>
          <p>Shaxsiy ma'lumotlarni tahrirlash</p>
        </div>
      </header>

      <div class="settings-grid">
        <!-- Profile Card -->
        <div class="card">
          <h2 class="card-title">Profil ma'lumotlari</h2>
          <div class="avatar-section">
            <div class="avatar">
              @if (form.avatar) {
                <img [src]="form.avatar" alt="avatar" (error)="form.avatar = ''">
              } @else {
                <span>{{ initials() }}</span>
              }
            </div>
            <div>
              <p class="teacher-line">👨‍🏫 {{ auth.student()?.teacher_name || 'Ustoz biriktirilmagan' }}</p>
              <p class="avatar-hint">Profil rasmini URL orqali o'zgartiring</p>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>To'liq ism</label>
              <input type="text" [(ngModel)]="form.full_name" placeholder="Ism Familiya">
            </div>
            <div class="field">
              <label>Email</label>
              <input type="email" [(ngModel)]="form.email" placeholder="email@example.com">
            </div>
            <div class="field full">
              <label>Avatar URL</label>
              <input type="url" [(ngModel)]="form.avatar" placeholder="https://...">
            </div>
          </div>
          <div class="card-footer">
            <button class="btn-primary" (click)="saveProfile()" [disabled]="saving()">
              @if (saving()) { Saqlanmoqda... } @else { Saqlash }
            </button>
          </div>
        </div>

        <!-- Password Card -->
        <div class="card">
          <h2 class="card-title">Parolni o'zgartirish</h2>
          <div class="form-grid">
            <div class="field full">
              <label>Yangi parol</label>
              <div class="input-wrap">
                <input [type]="showPwd() ? 'text' : 'password'" [(ngModel)]="newPassword" placeholder="Yangi parol (min 6 belgi)">
                <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())">
                  {{ showPwd() ? '🙈' : '👁️' }}
                </button>
              </div>
            </div>
          </div>
          <p class="hint">Parol kamida 6 ta belgidan iborat bo'lishi kerak.</p>
          <div class="card-footer">
            <button class="btn-primary" (click)="changePassword()" [disabled]="changingPwd() || newPassword.length < 6">
              @if (changingPwd()) { Yuborilmoqda... } @else { Parolni o'zgartirish }
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: 1; overflow-y: auto; background: #f1f5f9; }

    .toast {
      position: fixed; top: 1.5rem; right: 1.5rem;
      background: #10b981; color: white; padding: 0.875rem 1.25rem;
      border-radius: 10px; font-weight: 600; font-size: 0.9rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }

    .page { padding: 28px 32px; max-width: 900px; width: 100%; box-sizing: border-box; }

    .page-header { margin-bottom: 28px; }
    .page-header h1 { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 0 0 4px; }
    .page-header p { color: #64748b; font-size: 0.875rem; margin: 0; }

    .settings-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    @media (max-width: 700px) { .settings-grid { grid-template-columns: 1fr; } }

    .card { background: white; border-radius: 16px; padding: 1.75rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .card-title { font-size: 1.05rem; font-weight: 700; color: #1e293b; margin: 0 0 1.25rem; }

    .avatar-section { display: flex; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .avatar {
      width: 64px; height: 64px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      color: white; font-weight: 700; font-size: 1.3rem; overflow: hidden; flex-shrink: 0;
    }
    .avatar img { width: 100%; height: 100%; object-fit: cover; }
    .teacher-line { font-size: 0.85rem; color: #4338ca; font-weight: 600; margin: 0 0 4px; }
    .avatar-hint { font-size: 0.78rem; color: #94a3b8; margin: 0; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field.full { grid-column: 1 / -1; }
    label { font-size: 0.78rem; font-weight: 600; color: #475569; }
    input {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e2e8f0; border-radius: 8px;
      font-size: 0.875rem; outline: none; color: #1e293b; font-family: inherit;
      transition: border-color 0.2s;
    }
    input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.08); }

    .input-wrap { position: relative; }
    .input-wrap input { padding-right: 2.5rem; width: 100%; box-sizing: border-box; }
    .eye-btn { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); background: none; border: none; cursor: pointer; font-size: 1rem; }

    .hint { font-size: 0.78rem; color: #94a3b8; margin: 0 0 0.5rem; }
    .card-footer { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; display: flex; justify-content: flex-end; }

    .btn-primary {
      padding: 0.6rem 1.5rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 8px; font-weight: 600;
      font-size: 0.875rem; cursor: pointer; transition: opacity 0.2s;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
  `]
})
export class StudentProfileComponent implements OnInit {
  auth = inject(StudentAuthService);
  private http = inject(HttpClient);

  form = { full_name: '', email: '', avatar: '' };
  newPassword = '';
  showPwd = signal(false);
  saving = signal(false);
  changingPwd = signal(false);
  toast = signal('');
  toastError = signal(false);

  ngOnInit() {
    const s = this.auth.student();
    if (s) {
      this.form.full_name = s.full_name || '';
      this.form.email = s.email || '';
      this.form.avatar = s.avatar || '';
    }
  }

  initials() {
    return (this.form.full_name || 'S').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  saveProfile() {
    const student = this.auth.student();
    if (!student) return;
    this.saving.set(true);
    this.http.put<Student>(`${environment.apiUrl}/students/${student.id}/`, {
      full_name: this.form.full_name,
      email: this.form.email,
      teacher: student.teacher,
      avatar: this.form.avatar || null,
    }).subscribe({
      next: (res) => { this.auth.updateStudentProfile(res); this.saving.set(false); this.showToast('Profil saqlandi!'); },
      error: () => { this.saving.set(false); this.showToast('Saqlashda xatolik!', true); }
    });
  }

  changePassword() {
    const student = this.auth.student();
    if (!student || this.newPassword.length < 6) return;
    this.changingPwd.set(true);
    this.http.put<Student>(`${environment.apiUrl}/students/${student.id}/`, {
      password: this.newPassword,
      teacher: student.teacher,
      full_name: this.form.full_name,
      email: this.form.email,
    }).subscribe({
      next: () => { this.changingPwd.set(false); this.newPassword = ''; this.showToast("Parol o'zgartirildi!"); },
      error: () => { this.changingPwd.set(false); this.showToast("Xatolik yuz berdi.", true); }
    });
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
