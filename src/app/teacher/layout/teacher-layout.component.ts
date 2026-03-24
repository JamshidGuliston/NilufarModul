import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-teacher-layout',
  standalone: true,
  imports: [CommonModule, RouterModule, RouterOutlet, TranslatePipe],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="logo">
          <svg viewBox="0 0 40 40" fill="none" width="32" height="32">
            <rect width="40" height="40" rx="10" fill="#6366f1"/>
            <path d="M10 12h20M10 20h14M10 28h17" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="33" cy="28" r="5" fill="#10b981"/>
          </svg>
          <div class="brand">
            <span class="brand-name">{{ 'TEACHER.BRAND_NAME' | translate }}</span>
            <span class="brand-sub">{{ 'TEACHER.BRAND_SUB' | translate }}</span>
          </div>
        </div>

        <nav class="nav">
          <a routerLink="/teacher/overview" routerLinkActive="active" class="nav-link">
            <span class="icon">📊</span> {{ 'TEACHER.NAV.OVERVIEW' | translate }}
          </a>
          <a routerLink="/teacher/dashboard" routerLinkActive="active" class="nav-link">
            <span class="icon">📚</span> {{ 'TEACHER.NAV.MODULES' | translate }}
          </a>
          <a routerLink="/teacher/students" routerLinkActive="active" class="nav-link">
            <span class="icon">👥</span> {{ 'TEACHER.NAV.STUDENTS' | translate }}
          </a>
          <a routerLink="/teacher/reports" routerLinkActive="active" class="nav-link">
            <span class="icon">📋</span> {{ 'TEACHER.NAV.REPORTS' | translate }}
          </a>
          <a routerLink="/teacher/settings" routerLinkActive="active" class="nav-link">
            <span class="icon">⚙️</span> {{ 'TEACHER.NAV.SETTINGS' | translate }}
          </a>
        </nav>

        <div class="user-block">
          <div class="avatar">{{ initials() }}</div>
          <div class="user-info">
            <span class="user-name">{{ auth.teacher()?.full_name || ('TEACHER.DEFAULT_NAME' | translate) }}</span>
            <span class="user-email">{{ auth.teacher()?.email }}</span>
          </div>
          <button class="logout" (click)="auth.logout()" [title]="'TEACHER.LOGOUT' | translate">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </aside>

      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    :host { display: block; width: 100%; }

    .shell { display: flex; min-height: 100vh; width: 100%; font-family: 'Inter', sans-serif; }

    .sidebar {
      width: 220px; background: #1e1b4b; display: flex; flex-direction: column;
      padding: 1.25rem 0; position: fixed; top: 0; left: 0; bottom: 0; z-index: 100;
    }

    .logo { display: flex; align-items: center; gap: 10px; padding: 0 1rem 1.5rem; }
    .brand { display: flex; flex-direction: column; }
    .brand-name { font-size: 0.95rem; font-weight: 700; color: white; }
    .brand-sub { font-size: 0.65rem; color: #a5b4fc; }

    .nav { display: flex; flex-direction: column; gap: 2px; padding: 0 0.75rem; flex: 1; }

    .nav-link {
      display: flex; align-items: center; gap: 10px; padding: 0.65rem 0.875rem;
      border-radius: 8px; color: #a5b4fc; text-decoration: none;
      font-size: 0.875rem; font-weight: 500; transition: all 0.15s;
    }
    .nav-link:hover { background: rgba(255,255,255,0.08); color: white; }
    .nav-link.active { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; }

    .icon { font-size: 1rem; }

    .user-block {
      display: flex; align-items: center; gap: 8px;
      padding: 0.875rem 1rem; border-top: 1px solid rgba(255,255,255,0.08);
    }

    .avatar {
      width: 34px; height: 34px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      color: white; font-weight: 700; font-size: 0.8rem;
    }

    .user-info { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .user-name { font-size: 0.78rem; font-weight: 600; color: #e2e8f0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .user-email { font-size: 0.68rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .logout {
      background: none; border: none; cursor: pointer; color: #94a3b8;
      padding: 4px; border-radius: 6px; display: flex; flex-shrink: 0; transition: all 0.15s;
    }
    .logout:hover { color: #f87171; background: rgba(239,68,68,0.15); }

    .content { margin-left: 220px; flex: 1; min-width: 0; background: #f8fafc; min-height: 100vh; overflow-x: hidden; }
  `]
})
export class TeacherLayoutComponent {
  auth = inject(AuthService);
  tr = inject(TranslationService);

  initials() {
    const name = this.auth.teacher()?.full_name || 'T';
    return name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }
}
