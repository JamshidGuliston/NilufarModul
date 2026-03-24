import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService, Teacher } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-teacher-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <main class="main-content">
      <header class="page-header">
        <div>
          <h1>{{ 'TEACHER.SETTINGS_TITLE' | translate }}</h1>
          <p>{{ 'TEACHER.SETTINGS_SUBTITLE' | translate }}</p>
        </div>
      </header>

      @if (toast()) {
        <div class="toast" [class.error]="toastError()">
          {{ toast() }}
        </div>
      }

      <div class="settings-grid">
        <!-- Profile Card -->
        <div class="card">
          <h2 class="card-title">{{ 'TEACHER.PROFILE_INFO' | translate }}</h2>

          <div class="avatar-section">
            <div class="avatar">
              @if (form.avatar) {
                <img [src]="form.avatar" alt="avatar" (error)="form.avatar = ''">
              } @else {
                <span>{{ initials() }}</span>
              }
            </div>
            <div>
              <p class="avatar-hint">{{ 'TEACHER.AVATAR_HINT' | translate }}</p>
            </div>
          </div>

          <div class="form-grid">
            <div class="field">
              <label>{{ 'TEACHER.FULL_NAME' | translate }}</label>
              <input type="text" [(ngModel)]="form.full_name" [placeholder]="'TEACHER.FULL_NAME_PLACEHOLDER' | translate"/>
            </div>
            <div class="field">
              <label>{{ 'TEACHER.EMAIL' | translate }}</label>
              <input type="email" [(ngModel)]="form.email" placeholder="email@example.com"/>
            </div>
            <div class="field full">
              <label>Avatar URL</label>
              <input type="url" [(ngModel)]="form.avatar" placeholder="https://..."/>
            </div>
            <div class="field full">
              <label>Bio</label>
              <textarea [(ngModel)]="form.bio" rows="3" [placeholder]="'TEACHER.BIO_PLACEHOLDER' | translate"></textarea>
            </div>
            <div class="field full">
              <label>{{ 'TEACHER.DOMAIN' | translate }}</label>
              <input type="url" [(ngModel)]="form.domain" placeholder="https://yoursite.uz"/>
            </div>
          </div>

          <div class="card-footer">
            <button class="btn-primary" (click)="saveProfile()" [disabled]="saving()">
              @if (saving()) { {{ 'TEACHER.SAVING' | translate }} } @else { {{ 'TEACHER.SAVE' | translate }} }
            </button>
          </div>
        </div>

        <!-- Password Card -->
        <div class="card">
          <h2 class="card-title">{{ 'TEACHER.CHANGE_PASSWORD' | translate }}</h2>
          <div class="form-grid">
            <div class="field full">
              <label>{{ 'TEACHER.NEW_PASSWORD' | translate }}</label>
              <div class="input-wrap">
                <input
                  [type]="showPwd() ? 'text' : 'password'"
                  [(ngModel)]="newPassword"
                  [placeholder]="'TEACHER.NEW_PASSWORD' | translate"
                />
                <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())">
                  {{ showPwd() ? '🙈' : '👁️' }}
                </button>
              </div>
            </div>
          </div>
          <p class="hint">{{ 'TEACHER.PASSWORD_HINT' | translate }}</p>
          <div class="card-footer">
            <button class="btn-primary" (click)="changePassword()" [disabled]="changingPwd() || newPassword.length < 6">
              @if (changingPwd()) { {{ 'TEACHER.SAVING' | translate }} } @else { {{ 'TEACHER.CHANGE_PASSWORD' | translate }} }
            </button>
          </div>
        </div>

        <!-- Token Card -->
        <div class="card token-card">
          <h2 class="card-title">API Token</h2>
          <p class="hint">{{ 'TEACHER.TOKEN_HINT' | translate }}</p>

          <div class="token-display">
            <code>{{ showToken() ? (auth.token || '') : maskToken(auth.token || '') }}</code>
            <button class="icon-btn" (click)="showToken.set(!showToken())" [title]="'TEACHER.SHOW' | translate">
              {{ showToken() ? '🙈' : '👁️' }}
            </button>
            <button class="icon-btn" (click)="copyToken()" [title]="'TEACHER.COPY' | translate">📋</button>
          </div>

          <div class="card-footer">
            <button class="btn-danger" (click)="regenerateToken()" [disabled]="regenerating()">
              @if (regenerating()) { {{ 'TEACHER.REGENERATING' | translate }} } @else { {{ 'TEACHER.REGENERATE_TOKEN' | translate }} }
            </button>
          </div>
        </div>
      </div>
    </main>
  `,
  styles: [`
    .main-content {
      flex: 1;
      padding: 2rem;
      background: #f8fafc;
      font-family: 'Inter', sans-serif;
    }

    .page-header {
      margin-bottom: 2rem;
    }

    .page-header h1 {
      font-size: 1.6rem;
      font-weight: 700;
      color: #111827;
      margin: 0 0 4px;
    }

    .page-header p {
      color: #6b7280;
      font-size: 0.9rem;
      margin: 0;
    }

    /* Toast */
    .toast {
      position: fixed;
      top: 1.5rem;
      right: 1.5rem;
      background: #10b981;
      color: white;
      padding: 0.875rem 1.25rem;
      border-radius: 10px;
      font-weight: 600;
      font-size: 0.9rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      z-index: 1000;
      animation: fadeIn 0.3s ease;
    }

    .toast.error { background: #ef4444; }

    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }

    /* Settings Grid */
    .settings-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1.5rem;
    }

    .card {
      background: white;
      border-radius: 14px;
      padding: 1.75rem;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }

    .token-card { grid-column: 1 / -1; }

    .card-title {
      font-size: 1.05rem;
      font-weight: 700;
      color: #111827;
      margin: 0 0 1.25rem;
    }

    /* Avatar */
    .avatar-section {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.5rem;
    }

    .avatar {
      width: 64px;
      height: 64px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: 700;
      font-size: 1.3rem;
      overflow: hidden;
      flex-shrink: 0;
    }

    .avatar img { width: 100%; height: 100%; object-fit: cover; }

    .avatar-hint { font-size: 0.8rem; color: #6b7280; margin: 0; }

    /* Form */
    .form-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1rem;
    }

    .field { display: flex; flex-direction: column; gap: 6px; }
    .field.full { grid-column: 1 / -1; }

    label {
      font-size: 0.8rem;
      font-weight: 600;
      color: #374151;
    }

    input, textarea {
      padding: 0.65rem 0.875rem;
      border: 1.5px solid #e5e7eb;
      border-radius: 8px;
      font-size: 0.9rem;
      outline: none;
      transition: border-color 0.2s;
      color: #111827;
      font-family: inherit;
      width: 100%;
      box-sizing: border-box;
    }

    input:focus, textarea:focus {
      border-color: #6366f1;
      box-shadow: 0 0 0 3px rgba(99,102,241,0.08);
    }

    textarea { resize: vertical; }

    .input-wrap { position: relative; }
    .input-wrap input { padding-right: 2.5rem; }

    .eye-btn {
      position: absolute;
      right: 8px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1rem;
    }

    .hint {
      font-size: 0.8rem;
      color: #9ca3af;
      margin: 0 0 1rem;
    }

    .card-footer {
      margin-top: 1.5rem;
      padding-top: 1rem;
      border-top: 1px solid #f3f4f6;
      display: flex;
      justify-content: flex-end;
    }

    .btn-primary {
      padding: 0.65rem 1.5rem;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: opacity 0.2s;
    }

    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-danger {
      padding: 0.65rem 1.5rem;
      background: #ef4444;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 600;
      font-size: 0.9rem;
      cursor: pointer;
      transition: opacity 0.2s;
    }

    .btn-danger:hover:not(:disabled) { opacity: 0.88; }
    .btn-danger:disabled { opacity: 0.5; cursor: not-allowed; }

    /* Token */
    .token-display {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #f8fafc;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 0.75rem 1rem;
    }

    code {
      flex: 1;
      font-family: monospace;
      font-size: 0.85rem;
      color: #374151;
      word-break: break-all;
    }

    .icon-btn {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1rem;
      padding: 4px;
      border-radius: 4px;
      transition: background 0.15s;
      flex-shrink: 0;
    }

    .icon-btn:hover { background: #e5e7eb; }
  `]
})
export class TeacherSettingsComponent implements OnInit {
  auth = inject(AuthService);
  private http = inject(HttpClient);
  private tr = inject(TranslationService);

  form = {
    full_name: '',
    email: '',
    avatar: '',
    bio: '',
    domain: ''
  };

  newPassword = '';
  showPwd = signal(false);
  showToken = signal(false);
  saving = signal(false);
  changingPwd = signal(false);
  regenerating = signal(false);
  toast = signal('');
  toastError = signal(false);

  ngOnInit() {
    const t = this.auth.teacher();
    if (t) {
      this.form.full_name = t.full_name || '';
      this.form.email = t.email || '';
      this.form.avatar = t.avatar || '';
      this.form.bio = t.bio || '';
      this.form.domain = t.domain || '';
    }
  }

  initials() {
    return (this.form.full_name || 'T').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  maskToken(token: string) {
    if (!token) return '';
    return token.slice(0, 8) + '•'.repeat(Math.max(0, token.length - 12)) + token.slice(-4);
  }

  copyToken() {
    const t = this.auth.token;
    if (t) {
      navigator.clipboard.writeText(t).then(() => this.showToast(this.tr.translate('TEACHER.TOKEN_COPIED')));
    }
  }

  saveProfile() {
    const teacher = this.auth.teacher();
    if (!teacher) return;

    this.saving.set(true);
    this.http
      .put<Teacher>(`${environment.apiUrl}/teachers/${teacher.id}/`, {
        full_name: this.form.full_name,
        email: this.form.email,
        avatar: this.form.avatar || null,
        bio: this.form.bio || null,
        domain: this.form.domain || null
      })
      .subscribe({
        next: (res) => {
          this.auth.updateTeacherProfile(res);
          this.saving.set(false);
          this.showToast(this.tr.translate('TEACHER.PROFILE_SAVED'));
        },
        error: () => {
          this.saving.set(false);
          this.showToast(this.tr.translate('TEACHER.ERROR_SAVE'), true);
        }
      });
  }

  changePassword() {
    const teacher = this.auth.teacher();
    if (!teacher || this.newPassword.length < 6) return;

    this.changingPwd.set(true);
    this.http
      .put<Teacher>(`${environment.apiUrl}/teachers/${teacher.id}/`, {
        password: this.newPassword
      })
      .subscribe({
        next: () => {
          this.changingPwd.set(false);
          this.newPassword = '';
          this.showToast(this.tr.translate('TEACHER.PASSWORD_CHANGED'));
        },
        error: () => {
          this.changingPwd.set(false);
          this.showToast(this.tr.translate('TEACHER.PASSWORD_CHANGE_ERR'), true);
        }
      });
  }

  regenerateToken() {
    if (!confirm(this.tr.translate('TEACHER.TOKEN_WARN'))) return;

    this.regenerating.set(true);
    this.http
      .post<{ api_token: string; detail: string }>(
        `${environment.apiUrl}/teachers/regenerate_token/`,
        {}
      )
      .subscribe({
        next: (res) => {
          this.auth.updateToken(res.api_token);
          this.regenerating.set(false);
          this.showToast(this.tr.translate('TEACHER.TOKEN_REGENERATED'));
        },
        error: () => {
          this.regenerating.set(false);
          this.showToast(this.tr.translate('TEACHER.TOKEN_REGEN_ERR'), true);
        }
      });
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
