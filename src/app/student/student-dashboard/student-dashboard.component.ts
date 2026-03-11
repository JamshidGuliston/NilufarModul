import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { Enrollment, AssignmentAttempt } from '../../core/models/models';
import { TranslationService } from '../../core/services/translation.service';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <main class="page">
      <header class="page-header">
        <div>
          <h1>{{ greetingPrefix() }}{{ firstName() }}! 👋</h1>
          <p>{{ 'STUDENT.DASHBOARD.SUBTITLE' | translate }}</p>
        </div>
        <div class="header-right">
          <span class="user-name">{{ auth.student()?.full_name }}</span>
          <div class="avatar">{{ initials() }}</div>
        </div>
      </header>

      <div class="content">
        @if (loading()) {
          <div class="loading"><div class="spinner"></div></div>
        } @else {
          <!-- Stats -->
          <div class="stats-row">
            <div class="stat-card blue">
              <div class="stat-icon">📚</div>
              <div class="stat-body">
                <div class="stat-num">{{ enrollments().length }}</div>
                <div class="stat-label">{{ 'STUDENT.STAT.MY_COURSES' | translate }}</div>
              </div>
            </div>
            <div class="stat-card green">
              <div class="stat-icon">✅</div>
              <div class="stat-body">
                <div class="stat-num">{{ completedCount() }}</div>
                <div class="stat-label">{{ 'STUDENT.STAT.COMPLETED' | translate }}</div>
              </div>
            </div>
            <div class="stat-card purple">
              <div class="stat-icon">📝</div>
              <div class="stat-body">
                <div class="stat-num">{{ attempts().length }}</div>
                <div class="stat-label">{{ 'STUDENT.STAT.ASSIGNMENTS' | translate }}</div>
              </div>
            </div>
            <div class="stat-card orange">
              <div class="stat-icon">🏆</div>
              <div class="stat-body">
                <div class="stat-num">{{ avgScore() }}%</div>
                <div class="stat-label">{{ 'STUDENT.STAT.AVG_SCORE' | translate }}</div>
              </div>
            </div>
          </div>

          <!-- Active courses -->
          <div class="section">
            <div class="section-header">
              <h2>{{ 'STUDENT.DASHBOARD.ACTIVE_COURSES' | translate }}</h2>
              <a routerLink="/student/courses" class="see-all">{{ 'STUDENT.DASHBOARD.SEE_ALL' | translate }}</a>
            </div>
            @if (activeEnrollments().length === 0) {
              <div class="empty-card">
                <span>📚</span>
                <p>{{ 'STUDENT.DASHBOARD.NO_COURSES' | translate }}</p>
                <a routerLink="/student/courses" class="btn-primary">{{ 'STUDENT.DASHBOARD.GO_COURSES' | translate }}</a>
              </div>
            } @else {
              <div class="courses-row">
                @for (e of activeEnrollments(); track e.id) {
                  <div class="course-card" [routerLink]="['/student/courses', e.module]">
                    <div class="course-icon">📗</div>
                    <div class="course-body">
                      <h4>{{ e.module_title }}</h4>
                      <div class="course-progress">
                        <div class="progress-bar">
                          <div class="progress-fill" [style.width.%]="e.progress_percent"></div>
                        </div>
                        <span>{{ e.progress_percent }}%</span>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Recent attempts -->
          @if (attempts().length > 0) {
            <div class="section">
              <div class="section-header">
                <h2>{{ 'STUDENT.DASHBOARD.RECENT_ATTEMPTS' | translate }}</h2>
              </div>
              <div class="attempts-list">
                @for (a of attempts().slice(0, 5); track a.id) {
                  <div class="attempt-row">
                    <div class="attempt-icon" [class.passed]="a.is_passed" [class.failed]="a.is_passed === false">
                      {{ a.is_passed ? '✅' : a.is_passed === false ? '❌' : '⏳' }}
                    </div>
                    <div class="attempt-body">
                      <span class="attempt-title">{{ a.assignment_title }}</span>
                      <span class="attempt-meta">{{ formatDate(a.started_at) }}</span>
                    </div>
                    <div class="attempt-score" [class.passed]="a.is_passed" [class.failed]="a.is_passed === false">
                      @if (a.submitted_at) {
                        {{ a.percentage ?? 0 }}%
                      } @else {
                        {{ 'STUDENT.DASHBOARD.IN_PROGRESS' | translate }}
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        }
      </div>
    </main>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: 1; overflow: hidden; background: #f1f5f9; }

    .page { display: flex; flex-direction: column; flex: 1; overflow: hidden; font-family: 'Inter', sans-serif; }

    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 30px; background: white; border-bottom: 1px solid #e2e8f0;
    }
    .page-header h1 { font-size: 20px; font-weight: 700; color: #1e293b; margin: 0; }
    .page-header p { font-size: 13px; color: #64748b; margin: 4px 0 0; }
    .header-right { display: flex; align-items: center; gap: 12px; }
    .user-name { font-size: 14px; font-weight: 600; color: #1e293b; }
    .avatar {
      width: 38px; height: 38px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; display: flex; align-items: center; justify-content: center;
      font-weight: bold; font-size: 13px;
    }

    .content { flex: 1; overflow-y: auto; padding: 24px; }

    .loading { display: flex; justify-content: center; padding: 60px; }
    .spinner { width: 36px; height: 36px; border: 3px solid #e2e8f0; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .stats-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 28px; }
    @media (max-width: 800px) { .stats-row { grid-template-columns: repeat(2, 1fr); } }

    .stat-card {
      background: white; border-radius: 16px; padding: 20px;
      display: flex; align-items: center; gap: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .stat-icon { font-size: 28px; }
    .stat-num { font-size: 24px; font-weight: 700; }
    .stat-label { font-size: 12px; color: #64748b; margin-top: 2px; }
    .stat-card.blue .stat-num { color: #6366f1; }
    .stat-card.green .stat-num { color: #10b981; }
    .stat-card.purple .stat-num { color: #8b5cf6; }
    .stat-card.orange .stat-num { color: #f59e0b; }

    .section { margin-bottom: 28px; }
    .section-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
    .section-header h2 { font-size: 16px; font-weight: 700; color: #1e293b; margin: 0; }
    .see-all { font-size: 13px; color: #6366f1; text-decoration: none; font-weight: 600; }
    .see-all:hover { text-decoration: underline; }

    .empty-card {
      background: white; border-radius: 14px; padding: 32px;
      display: flex; flex-direction: column; align-items: center; gap: 10px;
      color: #64748b; font-size: 14px; text-align: center;
    }
    .empty-card span { font-size: 2.5rem; }
    .btn-primary {
      margin-top: 8px; padding: 10px 24px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border-radius: 10px; text-decoration: none;
      font-size: 13px; font-weight: 600;
    }

    .courses-row { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 14px; }

    .course-card {
      background: white; border-radius: 14px; padding: 18px;
      display: flex; align-items: flex-start; gap: 14px;
      cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }
    .course-card:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(99,102,241,0.12); }
    .course-icon { font-size: 24px; flex-shrink: 0; }
    .course-body { flex: 1; min-width: 0; }
    .course-body h4 { font-size: 14px; font-weight: 600; color: #1e293b; margin: 0 0 10px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .course-progress { display: flex; align-items: center; gap: 8px; }
    .progress-bar { flex: 1; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #6366f1, #8b5cf6); border-radius: 3px; transition: width 0.5s; }
    .course-progress span { font-size: 12px; font-weight: 600; color: #6366f1; min-width: 32px; text-align: right; }

    .attempts-list { background: white; border-radius: 14px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
    .attempt-row {
      display: flex; align-items: center; gap: 14px; padding: 14px 18px;
      border-bottom: 1px solid #f1f5f9;
    }
    .attempt-row:last-child { border-bottom: none; }
    .attempt-icon { font-size: 18px; flex-shrink: 0; }
    .attempt-body { flex: 1; min-width: 0; }
    .attempt-title { display: block; font-size: 14px; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .attempt-meta { display: block; font-size: 12px; color: #94a3b8; margin-top: 2px; }
    .attempt-score { font-size: 14px; font-weight: 700; flex-shrink: 0; color: #64748b; }
    .attempt-score.passed { color: #10b981; }
    .attempt-score.failed { color: #ef4444; }
  `]
})
export class StudentDashboardComponent implements OnInit {
  auth = inject(StudentAuthService);
  private http = inject(HttpClient);
  private tr = inject(TranslationService);

  greetingPrefix() {
    return this.tr.currentLang() === 'uz' ? 'Salom, ' : 'Hello, ';
  }

  loading = signal(true);
  enrollments = signal<Enrollment[]>([]);
  attempts = signal<AssignmentAttempt[]>([]);

  activeEnrollments = () => this.enrollments().filter(e => e.progress_percent < 100);
  completedCount = () => this.enrollments().filter(e => e.progress_percent === 100).length;
  avgScore = () => {
    const submitted = this.attempts().filter(a => a.submitted_at && a.percentage !== null);
    if (!submitted.length) return 0;
    return Math.round(submitted.reduce((s, a) => s + (a.percentage ?? 0), 0) / submitted.length);
  };

  initials() {
    return (this.auth.student()?.full_name || 'S').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  firstName() {
    return this.auth.student()?.full_name?.split(' ')[0] || this.tr.translate('STUDENT.DEFAULT_NAME');
  }

  ngOnInit() {
    const studentId = this.auth.student()?.id;
    if (!studentId) { this.loading.set(false); return; }

    const base = environment.apiUrl;
    forkJoin({
      enrollments: this.http.get<any>(`${base}/enrollments/?student_id=${studentId}`).pipe(
        map(r => (Array.isArray(r) ? r : r.results || []) as Enrollment[]),
        catchError(() => of([] as Enrollment[]))
      ),
      attempts: this.http.get<any>(`${base}/attempts/?student_id=${studentId}`).pipe(
        map(r => (Array.isArray(r) ? r : r.results || []) as AssignmentAttempt[]),
        catchError(() => of([] as AssignmentAttempt[]))
      ),
    }).subscribe(({ enrollments, attempts }) => {
      this.enrollments.set(enrollments);
      this.attempts.set(attempts.sort((a, b) =>
        new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
      ));
      this.loading.set(false);
    });
  }

  formatDate(dateStr: string): string {
    const d = new Date(dateStr);
    return d.toLocaleDateString('uz-UZ', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}
