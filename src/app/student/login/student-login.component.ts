import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StudentAuthService } from '../../core/services/student-auth.service';

@Component({
  selector: 'app-student-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <div class="logo">
          <div class="logo-icon">
            <svg viewBox="0 0 60 50" fill="none">
              <path d="M5 10C5 5 10 2 15 2H45C50 2 55 5 55 10V40C55 45 50 48 45 48H15C10 48 5 45 5 40V10Z" fill="#6366f1"/>
              <path d="M15 15H45M15 25H35M15 35H40" stroke="white" stroke-width="3" stroke-linecap="round"/>
              <circle cx="48" cy="38" r="8" fill="#10b981"/>
            </svg>
          </div>
          <div class="logo-text">
            <span class="logo-main">ECON</span>
            <span class="logo-sub">ENGLISH</span>
          </div>
        </div>

        <h2>{{ isLogin() ? "Tizimga kirish" : "Ro'yxatdan o'tish" }}</h2>
        <p class="subtitle">{{ isLogin() ? "O'quvchi sifatida davom etish" : "Yangi o'quvchi hisobini yarating" }}</p>

        <form (ngSubmit)="onSubmit()">
          @if (!isLogin()) {
            <div class="field">
              <label for="fullName">To'liq ism</label>
              <input
                id="fullName"
                type="text"
                name="fullName"
                [(ngModel)]="fullName"
                placeholder="Ism Familiya"
                required
              />
            </div>
          }

          <div class="field">
            <label for="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              [(ngModel)]="email"
              placeholder="email@example.com"
              required
              autocomplete="email"
            />
          </div>

          <div class="field">
            <label for="password">Parol</label>
            <div class="input-wrap">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                name="password"
                [(ngModel)]="password"
                placeholder="••••••••"
                required
                autocomplete="current-password"
              />
              <button type="button" class="toggle-btn" (click)="showPassword.set(!showPassword())">
                @if (showPassword()) {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/>
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/>
                    <line x1="1" y1="1" x2="23" y2="23"/>
                  </svg>
                } @else {
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                    <circle cx="12" cy="12" r="3"/>
                  </svg>
                }
              </button>
            </div>
          </div>

          @if (error()) {
            <div class="error-msg">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {{ error() }}
            </div>
          }

          <button
            type="submit"
            class="btn-login"
            [disabled]="loading() || !email.trim() || !password.trim() || (!isLogin() && !fullName.trim())"
          >
            @if (loading()) {
              <span class="spinner"></span>
              Kuting...
            } @else {
              {{ isLogin() ? 'Kirish' : "Ro'yxatdan o'tish" }}
            }
          </button>
        </form>

        <div class="toggle-mode">
          {{ isLogin() ? "Hisobingiz yo'qmi?" : "Allaqachon hisobingiz bormi?" }}
          <button class="mode-btn" (click)="toggleMode()">
            {{ isLogin() ? "Ro'yxatdan o'tish" : "Kirish" }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #10b981 0%, #3b82f6 100%);
      padding: 1rem;
    }

    .login-card {
      background: white;
      border-radius: 16px;
      padding: 2.5rem;
      width: 100%;
      max-width: 400px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.2);
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 2rem;
    }

    .logo-icon svg { width: 36px; height: 30px; }

    .logo-text {
      display: flex;
      flex-direction: column;
    }

    .logo-main {
      font-size: 1.2rem;
      font-weight: 700;
      color: #1e1b4b;
      line-height: 1.1;
    }

    .logo-sub {
      font-size: 0.75rem;
      color: #6b7280;
    }

    h2 {
      font-size: 1.6rem;
      font-weight: 700;
      color: #111827;
      margin: 0 0 0.4rem;
    }

    .subtitle {
      color: #6b7280;
      margin: 0 0 1.8rem;
      font-size: 0.9rem;
    }

    .field {
      margin-bottom: 1.2rem;
    }

    label {
      display: block;
      font-size: 0.875rem;
      font-weight: 600;
      color: #374151;
      margin-bottom: 6px;
    }

    .input-wrap { position: relative; }

    input {
      width: 100%;
      padding: 0.75rem 0.875rem;
      border: 1.5px solid #d1d5db;
      border-radius: 8px;
      font-size: 0.95rem;
      outline: none;
      transition: border-color 0.2s;
      box-sizing: border-box;
      color: #111827;
    }

    .input-wrap input { padding-right: 2.8rem; }

    input:focus {
      border-color: #3b82f6;
      box-shadow: 0 0 0 3px rgba(59,130,246,0.1);
    }

    .toggle-btn {
      position: absolute;
      right: 10px;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      cursor: pointer;
      color: #6b7280;
      padding: 0;
      display: flex;
      align-items: center;
    }

    .toggle-btn svg { width: 18px; height: 18px; }

    .error-msg {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #dc2626;
      padding: 0.75rem 1rem;
      border-radius: 8px;
      font-size: 0.875rem;
      margin-bottom: 1.2rem;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-login {
      width: 100%;
      padding: 0.875rem;
      background: linear-gradient(135deg, #10b981, #3b82f6);
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      font-weight: 600;
      cursor: pointer;
      transition: opacity 0.2s, transform 0.1s;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-top: 0.5rem;
    }

    .btn-login:hover:not(:disabled) {
      opacity: 0.92;
      transform: translateY(-1px);
    }

    .btn-login:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }

    .spinner {
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255,255,255,0.3);
      border-top-color: white;
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
      display: inline-block;
    }

    .toggle-mode {
      margin-top: 1.5rem;
      text-align: center;
      font-size: 0.9rem;
      color: #6b7280;
    }

    .mode-btn {
      background: none;
      border: none;
      color: #3b82f6;
      font-weight: 600;
      cursor: pointer;
      padding: 0 4px;
    }
    .mode-btn:hover {
      text-decoration: underline;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class StudentLoginComponent {
  isLogin = signal(true);
  email = '';
  password = '';
  fullName = '';
  loading = signal(false);
  error = signal('');
  showPassword = signal(false);

  constructor(private auth: StudentAuthService, private router: Router) {
    if (auth.isLoggedIn()) {
      this.router.navigate(['/student/dashboard']);
    }
  }

  toggleMode() {
    this.isLogin.set(!this.isLogin());
    this.error.set('');
    this.email = '';
    this.password = '';
    this.fullName = '';
  }

  onSubmit() {
    if (!this.email.trim() || !this.password.trim() || (!this.isLogin() && !this.fullName.trim())) return;

    this.loading.set(true);
    this.error.set('');

    if (this.isLogin()) {
      this.auth.login(this.email.trim(), this.password).subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate(['/student/dashboard']);
        },
        error: (err) => {
          this.loading.set(false);
          if (err.status === 401) {
            this.error.set("Email yoki parol noto'g'ri.");
          } else if (err.status === 400) {
            this.error.set(err.error?.detail || "Ma'lumotlar noto'g'ri.");
          } else if (err.status === 0) {
            this.error.set("Server bilan bog'lanib bo'lmadi.");
          } else {
            this.error.set("Xatolik yuz berdi. Qayta urinib ko'ring.");
          }
        }
      });
    } else {
      this.auth.register(this.email.trim(), this.password, this.fullName.trim()).subscribe({
        next: () => {
          // Avtomatik tizimga kirish
          this.auth.login(this.email.trim(), this.password).subscribe({
            next: () => {
              this.loading.set(false);
              this.router.navigate(['/student/dashboard']);
            },
            error: () => {
              this.loading.set(false);
              this.error.set("Ro'yxatdan o'tish muvaffaqiyatli, ammo kirishda xatolik! Iltimos, kiring.");
              this.isLogin.set(true);
            }
          });
        },
        error: (err) => {
          this.loading.set(false);
          if (err.status === 400) {
            // DRF validation errors
            const msgs = [];
            for (const key in err.error) {
              if (Array.isArray(err.error[key])) {
                msgs.push(`${key}: ${err.error[key].join(', ')}`);
              } else {
                msgs.push(err.error[key]);
              }
            }
            this.error.set(msgs.join(' | ') || "Ma'lumotlar noto'g'ri.");
          } else if (err.status === 0) {
            this.error.set("Server bilan bog'lanib bo'lmadi.");
          } else {
            this.error.set("Xatolik yuz berdi. Qayta urinib ko'ring.");
          }
        }
      });
    }
  }
}
