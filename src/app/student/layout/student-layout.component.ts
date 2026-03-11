import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { TranslationService } from '../../core/services/translation.service';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <div class="layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <div class="logo-icon">
              <svg viewBox="0 0 60 50" fill="none">
                <path d="M5 10C5 5 10 2 15 2H45C50 2 55 5 55 10V40C55 45 50 48 45 48H15C10 48 5 45 5 40V10Z" fill="#6366f1"/>
                <path d="M15 15H45M15 25H35M15 35H40" stroke="white" stroke-width="3" stroke-linecap="round"/>
                <circle cx="48" cy="38" r="8" fill="#10b981"/>
              </svg>
            </div>
            <div class="logo-text">
              <span>ECON</span>
              <span>ENGLISH</span>
            </div>
          </div>
        </div>

        <nav class="sidebar-nav">
          <a routerLink="/student/dashboard" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">⊞</span><span class="nav-label">{{ 'STUDENT.NAV.DASHBOARD' | translate }}</span>
          </a>
          <a routerLink="/student/courses" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">📚</span><span class="nav-label">{{ 'STUDENT.NAV.COURSES' | translate }}</span>
          </a>
          <a routerLink="/student/profile" routerLinkActive="active" class="nav-item">
            <span class="nav-icon">👤</span><span class="nav-label">{{ 'STUDENT.NAV.PROFILE' | translate }}</span>
          </a>
        </nav>

        <div class="lang-switcher">
          <button [class.active]="tr.currentLang() === 'uz'" (click)="tr.setLanguage('uz')">UZ</button>
          <button [class.active]="tr.currentLang() === 'en'" (click)="tr.setLanguage('en')">EN</button>
        </div>

        <div class="sidebar-bottom">
          <div class="user-info-wrap">
            <div class="user-avatar">{{ initials() }}</div>
            <div class="user-texts">
              <span class="uname">{{ auth.student()?.full_name || ('STUDENT.DEFAULT_NAME' | translate) }}</span>
              <span class="uemail">{{ auth.student()?.email || '' }}</span>
            </div>
          </div>
          <button class="logout-btn" (click)="auth.logout()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </aside>

      <div class="main-wrap">
        <router-outlet></router-outlet>
      </div>
    </div>
  `,
  styles: [`
    .layout {
      display: flex;
      min-height: 100vh;
      background: #f1f5f9;
      font-family: 'Inter', sans-serif;
    }

    .sidebar {
      width: 240px;
      min-width: 240px;
      background: white;
      border-right: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
    }

    .sidebar-header {
      padding: 24px;
      border-bottom: 1px solid #e2e8f0;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .logo-icon { width: 40px; height: 34px; }

    .logo-text {
      display: flex;
      flex-direction: column;
      font-size: 14px;
      font-weight: 700;
      color: #1e293b;
      line-height: 1.2;
    }

    .sidebar-nav {
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      color: #64748b;
      text-decoration: none;
      transition: all 0.3s ease;
      font-size: 14px;
      font-weight: 500;
    }

    .nav-item:hover,
    .nav-item.active {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
    }

    .nav-icon { font-size: 20px; }

    .sidebar-bottom {
      padding: 12px 16px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }

    .user-info-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      overflow: hidden;
    }

    .user-avatar {
      width: 32px;
      height: 32px;
      min-width: 32px;
      border-radius: 50%;
      background: #6366f1;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: bold;
    }

    .user-texts {
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .uname {
      font-size: 12px;
      font-weight: 600;
      color: #1e293b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .uemail {
      font-size: 10px;
      color: #64748b;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .lang-switcher {
      display: flex;
      gap: 6px;
      padding: 8px 16px 4px;
    }

    .lang-switcher button {
      flex: 1;
      padding: 6px 0;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      background: none;
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
      cursor: pointer;
      transition: all 0.2s;
    }

    .lang-switcher button.active {
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-color: transparent;
      color: white;
    }

    .lang-switcher button:hover:not(.active) {
      border-color: #6366f1;
      color: #6366f1;
    }

    .logout-btn {
      background: none;
      border: none;
      cursor: pointer;
      color: #ef4444;
      padding: 4px;
      flex-shrink: 0;
    }

    .main-wrap {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      min-width: 0;
    }

    @media (max-width: 900px) {
      .sidebar { display: none; }
    }
  `]
})
export class StudentLayoutComponent {
  tr = inject(TranslationService);
  constructor(public auth: StudentAuthService) {}

  initials() {
    return (this.auth.student()?.full_name || 'S')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }
}
