import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-teacher-login',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="login-wrapper">
      <div class="login-card">
        <div class="logo">
          <div class="logo-icon">
            <svg viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="#6366f1"/>
              <path d="M10 12h20M10 20h14M10 28h17" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="33" cy="28" r="5" fill="#10b981"/>
            </svg>
          </div>
          <div class="logo-text">
            <span class="logo-main">LinguaSkill</span>
            <span class="logo-sub">{{ 'TEACHER.LOGIN.TEACHER_PANEL' | translate }}</span>
          </div>
        </div>

        <h2>{{ 'TEACHER.LOGIN.LOGIN_TITLE' | translate }}</h2>
        <p class="subtitle">{{ 'TEACHER.LOGIN.LOGIN_SUBTITLE' | translate }}</p>

        <form (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="email">{{ 'TEACHER.LOGIN.EMAIL_LABEL' | translate }}</label>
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
            <label for="password">{{ 'TEACHER.LOGIN.PASSWORD_LABEL' | translate }}</label>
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
            [disabled]="loading() || !email.trim() || !password.trim()"
          >
            @if (loading()) {
              <span class="spinner"></span>
              {{ 'TEACHER.LOGIN.CHECKING' | translate }}
            } @else {
              {{ 'TEACHER.LOGIN.LOGIN_BTN' | translate }}
            }
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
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

    .logo-icon svg { width: 44px; height: 44px; }

    .logo-text {
      display: flex;
      flex-direction: column;
    }

    .logo-main {
      font-size: 1.2rem;
      font-weight: 700;
      color: #1e1b4b;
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
      border-color: #6366f1;
      box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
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
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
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

    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class TeacherLoginComponent {
  email = '';
  password = '';
  loading = signal(false);
  error = signal('');
  showPassword = signal(false);

  constructor(private auth: AuthService, private router: Router, private tr: TranslationService) {
    // Production da login sahifasi ko'rinmaydi
    if (environment.production || auth.isLoggedIn()) {
      this.router.navigate(['/teacher/dashboard']);
    }
  }

  onSubmit() {
    if (!this.email.trim() || !this.password.trim()) return;

    this.loading.set(true);
    this.error.set('');

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/teacher/dashboard']);
      },
      error: (err) => {
        this.loading.set(false);
        if (err.status === 401) {
          this.error.set(this.tr.translate('TEACHER.LOGIN.ERR_CREDENTIALS'));
        } else if (err.status === 400) {
          this.error.set(err.error?.detail || this.tr.translate('TEACHER.LOGIN.ERR_DATA'));
        } else if (err.status === 0) {
          this.error.set(this.tr.translate('TEACHER.LOGIN.ERR_SERVER'));
        } else {
          this.error.set(this.tr.translate('TEACHER.LOGIN.ERR_DEFAULT'));
        }
      }
    });
  }
}
