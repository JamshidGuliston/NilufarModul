import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { Module } from '../../core/models/models';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

interface StatCard {
  label: string;
  count: number;
  icon: string;
  bg: string;
  iconBg: string;
}

interface PaginatedResponse<T> {
  count: number;
  results: T[];
}

@Component({
  selector: 'app-teacher-overview',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <div class="page">

      <!-- Welcome Header -->
      <div class="welcome-header">
        <div class="welcome-text">
          <h1>{{ 'TEACHER.WELCOME' | translate }}, {{ teacherName() }}!</h1>
          <p class="date-text">{{ todayUzbek() }}</p>
        </div>
        <div class="welcome-icon">🎓</div>
      </div>

      <!-- Stats Cards -->
      <div class="stats-grid">
        @if (statsLoading()) {
          @for (s of [1,2,3,4]; track s) {
            <div class="stat-card skeleton-card">
              <div class="skel skel-icon"></div>
              <div class="skel-right">
                <div class="skel skel-num"></div>
                <div class="skel skel-label"></div>
              </div>
            </div>
          }
        } @else {
          @for (card of stats(); track card.label) {
            <div class="stat-card" [style.border-left-color]="card.iconBg">
              <div class="stat-icon-wrap" [style.background]="card.bg">
                <span class="stat-icon">{{ card.icon }}</span>
              </div>
              <div class="stat-info">
                <span class="stat-count">{{ card.count }}</span>
                <span class="stat-label">{{ card.label }}</span>
              </div>
            </div>
          }
        }
      </div>

      <!-- Recent Modules -->
      <div class="section">
        <div class="section-header">
          <h2>{{ 'TEACHER.RECENT_MODULES' | translate }}</h2>
          <a routerLink="/teacher/dashboard" class="see-all">{{ 'TEACHER.SEE_ALL' | translate }}</a>
        </div>

        @if (modulesLoading()) {
          <div class="recent-grid">
            @for (s of [1,2,3]; track s) {
              <div class="module-card skeleton-card">
                <div class="skel skel-mod-title"></div>
                <div class="skel skel-mod-line"></div>
                <div class="skel skel-badge"></div>
              </div>
            }
          </div>
        } @else if (recentModules().length === 0) {
          <div class="empty-modules">
            <span class="empty-icon">📦</span>
            <p>{{ 'TEACHER.NO_MODULES' | translate }}</p>
          </div>
        } @else {
          <div class="recent-grid">
            @for (mod of recentModules(); track mod.id) {
              <div class="module-card" [routerLink]="['/teacher/modules', mod.id, 'lessons']">
                <div class="module-card-top" [style.background]="thumbColor(mod.id)">
                  <span class="mod-letter">{{ mod.title[0] }}</span>
                </div>
                <div class="module-card-body">
                  <h3 class="mod-title">{{ mod.title }}</h3>
                  <div class="mod-meta">
                    <span class="meta-item">📖 {{ mod.lessons_count }} {{ 'TEACHER.LESSON_UNIT' | translate }}</span>
                    @if (mod.is_published) {
                      <span class="badge badge-published">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                    } @else {
                      <span class="badge badge-draft">{{ 'TEACHER.DRAFT' | translate }}</span>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </div>

    </div>
  `,
  styles: [`
    .page { padding: 2rem; width: 100%; box-sizing: border-box; font-family: 'Inter', sans-serif; }

    /* Welcome */
    .welcome-header {
      display: flex; align-items: center; justify-content: space-between;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-radius: 16px; padding: 2rem 2.5rem; margin-bottom: 2rem;
      color: white;
    }
    .welcome-text h1 { font-size: 1.75rem; font-weight: 800; margin: 0 0 6px; }
    .date-text { font-size: 0.95rem; opacity: 0.85; margin: 0; }
    .welcome-icon { font-size: 3.5rem; }

    /* Stats Grid */
    .stats-grid {
      display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.25rem;
      margin-bottom: 2.5rem;
    }

    .stat-card {
      background: white; border-radius: 14px; padding: 1.25rem 1.5rem;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
      display: flex; align-items: center; gap: 1rem;
      border-left: 4px solid transparent;
      transition: box-shadow 0.2s, transform 0.2s;
    }
    .stat-card:hover { box-shadow: 0 6px 20px rgba(0,0,0,0.1); transform: translateY(-2px); }

    .stat-icon-wrap {
      width: 52px; height: 52px; border-radius: 12px; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }
    .stat-icon { font-size: 1.5rem; }

    .stat-info { display: flex; flex-direction: column; gap: 2px; }
    .stat-count { font-size: 2rem; font-weight: 800; color: #111827; line-height: 1; }
    .stat-label { font-size: 0.8rem; color: #6b7280; font-weight: 500; }

    /* Skeleton */
    .skeleton-card { pointer-events: none; }
    .skel {
      background: linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
      background-size: 200% 100%;
      animation: shimmer 1.4s infinite;
      border-radius: 6px;
    }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .skel-icon { width: 52px; height: 52px; border-radius: 12px; flex-shrink: 0; }
    .skel-right { display: flex; flex-direction: column; gap: 8px; flex: 1; }
    .skel-num { height: 28px; width: 60px; border-radius: 4px; }
    .skel-label { height: 14px; width: 80px; border-radius: 4px; }

    /* Section */
    .section { }
    .section-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 1.25rem;
    }
    .section-header h2 { font-size: 1.2rem; font-weight: 700; color: #111827; margin: 0; }
    .see-all {
      font-size: 0.875rem; color: #6366f1; text-decoration: none; font-weight: 600;
      transition: color 0.15s;
    }
    .see-all:hover { color: #4f46e5; }

    /* Recent Modules Grid */
    .recent-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem;
    }

    .module-card {
      background: white; border-radius: 14px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
      cursor: pointer; transition: box-shadow 0.2s, transform 0.2s;
    }
    .module-card:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.12); transform: translateY(-2px); }

    .module-card-top {
      height: 90px; display: flex; align-items: center; justify-content: center;
    }
    .mod-letter { font-size: 2.5rem; font-weight: 800; color: rgba(255,255,255,0.85); text-transform: uppercase; }

    .module-card-body { padding: 1rem; }
    .mod-title { font-size: 0.95rem; font-weight: 700; color: #111827; margin: 0 0 8px; }

    .mod-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .meta-item { font-size: 0.78rem; color: #6b7280; }

    .badge {
      display: inline-flex; align-items: center; padding: 2px 10px;
      border-radius: 100px; font-size: 0.72rem; font-weight: 600;
    }
    .badge-published { background: #d1fae5; color: #065f46; }
    .badge-draft { background: #f3f4f6; color: #6b7280; }

    /* Skeleton for modules */
    .skel-mod-title { height: 16px; width: 75%; margin-bottom: 10px; }
    .skel-mod-line { height: 12px; width: 50%; margin-bottom: 10px; }
    .skel-badge { height: 20px; width: 80px; border-radius: 100px; }

    .empty-modules {
      display: flex; flex-direction: column; align-items: center;
      padding: 3rem; background: white; border-radius: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .empty-icon { font-size: 2.5rem; margin-bottom: 0.75rem; }
    .empty-modules p { color: #6b7280; margin: 0; font-size: 0.9rem; }

    @media (max-width: 1024px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .recent-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 640px) {
      .stats-grid { grid-template-columns: 1fr; }
      .recent-grid { grid-template-columns: 1fr; }
      .welcome-header { flex-direction: column; gap: 1rem; text-align: center; }
    }
  `]
})
export class TeacherOverviewComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private tr = inject(TranslationService);

  statsLoading = signal(true);
  modulesLoading = signal(true);
  stats = signal<StatCard[]>([]);
  recentModules = signal<Module[]>([]);

  private thumbColors = [
    'linear-gradient(135deg, #6366f1, #8b5cf6)',
    'linear-gradient(135deg, #06b6d4, #3b82f6)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #10b981, #06b6d4)',
    'linear-gradient(135deg, #ec4899, #8b5cf6)',
    'linear-gradient(135deg, #f97316, #eab308)',
  ];

  thumbColor(id: string): string {
    const idx = id.charCodeAt(0) % this.thumbColors.length;
    return this.thumbColors[idx];
  }

  teacherName(): string {
    return this.auth.teacher()?.full_name || this.tr.translate('TEACHER.DEFAULT_NAME');
  }

  todayUzbek(): string {
    const months = [
      this.tr.translate('MONTH.JAN'), this.tr.translate('MONTH.FEB'), this.tr.translate('MONTH.MAR'),
      this.tr.translate('MONTH.APR'), this.tr.translate('MONTH.MAY'), this.tr.translate('MONTH.JUN'),
      this.tr.translate('MONTH.JUL'), this.tr.translate('MONTH.AUG'), this.tr.translate('MONTH.SEP'),
      this.tr.translate('MONTH.OCT'), this.tr.translate('MONTH.NOV'), this.tr.translate('MONTH.DEC')
    ];
    const days = [
      this.tr.translate('DAY.SUN'), this.tr.translate('DAY.MON'), this.tr.translate('DAY.TUE'),
      this.tr.translate('DAY.WED'), this.tr.translate('DAY.THU'), this.tr.translate('DAY.FRI'),
      this.tr.translate('DAY.SAT')
    ];
    const now = new Date();
    return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]} ${now.getFullYear()}`;
  }

  ngOnInit() {
    this.loadStats();
    this.loadRecentModules();
  }

  private getCount(url: string) {
    return this.http.get<any>(url).pipe(
      map(res => {
        if (typeof res === 'number') return res;
        if (Array.isArray(res)) return res.length;
        if (res && typeof res.count === 'number') return res.count;
        if (res && Array.isArray(res.results)) return res.results.length;
        return 0;
      }),
      catchError(() => of(0))
    );
  }

  loadStats() {
    this.statsLoading.set(true);
    const base = environment.apiUrl;

    forkJoin({
      modules: this.getCount(`${base}/modules/`),
      lessons: this.getCount(`${base}/lessons/?root=true`),
      students: this.getCount(`${base}/students/`),
      assignments: this.getCount(`${base}/assignments/`),
    }).subscribe({
      next: (counts) => {
        this.stats.set([
          { label: this.tr.translate('TEACHER.STATS.MODULES'), count: counts.modules, icon: '📚', bg: '#ede9fe', iconBg: '#6366f1' },
          { label: this.tr.translate('TEACHER.STATS.LESSONS'), count: counts.lessons, icon: '📖', bg: '#dbeafe', iconBg: '#3b82f6' },
          { label: this.tr.translate('TEACHER.STATS.STUDENTS'), count: counts.students, icon: '👥', bg: '#d1fae5', iconBg: '#10b981' },
          { label: this.tr.translate('TEACHER.STATS.ASSIGNMENTS'), count: counts.assignments, icon: '📝', bg: '#fef3c7', iconBg: '#f59e0b' },
        ]);
        this.statsLoading.set(false);
      },
      error: () => {
        this.stats.set([
          { label: this.tr.translate('TEACHER.STATS.MODULES'), count: 0, icon: '📚', bg: '#ede9fe', iconBg: '#6366f1' },
          { label: this.tr.translate('TEACHER.STATS.LESSONS'), count: 0, icon: '📖', bg: '#dbeafe', iconBg: '#3b82f6' },
          { label: this.tr.translate('TEACHER.STATS.STUDENTS'), count: 0, icon: '👥', bg: '#d1fae5', iconBg: '#10b981' },
          { label: this.tr.translate('TEACHER.STATS.ASSIGNMENTS'), count: 0, icon: '📝', bg: '#fef3c7', iconBg: '#f59e0b' },
        ]);
        this.statsLoading.set(false);
      }
    });
  }

  loadRecentModules() {
    this.modulesLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/modules/`).pipe(
      map(res => Array.isArray(res) ? res : (res.results || [])),
      catchError(() => of([]))
    ).subscribe(modules => {
      this.recentModules.set(modules.slice(0, 3));
      this.modulesLoading.set(false);
    });
  }
}
