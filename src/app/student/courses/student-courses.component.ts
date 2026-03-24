import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { Module, Enrollment } from '../../core/models/models';
import { TranslationService } from '../../core/services/translation.service';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

interface ModuleWithProgress extends Module {
  progress_percent: number;
  enrollment_id: string | null;
  enrolling?: boolean;
  earned_score: number;
  max_score: number;
}

@Component({
  selector: 'app-student-courses',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <main class="page">
      <header class="page-header">
        <div>
          <h1>{{ 'STUDENT.COURSES.TITLE' | translate }}</h1>
          <p>{{ 'STUDENT.COURSES.SUBTITLE' | translate }}</p>
        </div>
        <div class="header-right">
          <span class="user-name">{{ auth.student()?.full_name }}</span>
          <div class="avatar">{{ initials() }}</div>
        </div>
      </header>

      <div class="content">
        @if (loading()) {
          <div class="loading">
            <div class="spinner"></div>
            <p>{{ 'STUDENT.LOADING' | translate }}</p>
          </div>
        } @else {
          <div class="stats-row">
            <div class="stat-card">
              <div class="stat-num">{{ modules().length }}</div>
              <div class="stat-label">{{ 'STUDENT.COURSES.STAT_TOTAL' | translate }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-num">{{ enrolledModules().length }}</div>
              <div class="stat-label">{{ 'STUDENT.COURSES.STAT_ENROLLED' | translate }}</div>
            </div>
            <div class="stat-card">
              <div class="stat-num">{{ completedModules().length }}</div>
              <div class="stat-label">{{ 'STUDENT.COURSES.STAT_COMPLETED' | translate }}</div>
            </div>
          </div>

          @if (modules().length === 0) {
            <div class="empty">
              <div class="empty-icon">📚</div>
              <p>{{ 'STUDENT.COURSES.EMPTY' | translate }}</p>
            </div>
          } @else {
            <div class="modules-grid">
              @for (mod of modules(); track mod.id) {
                <div class="module-card">
                  <div class="module-thumb"
                    [class.clickable]="!!mod.enrollment_id"
                    (click)="mod.enrollment_id && openModule(mod)">
                    @if (mod.thumbnail) {
                      <img [src]="mod.thumbnail" [alt]="mod.title">
                    } @else {
                      <div class="thumb-placeholder">📚</div>
                    }
                    @if (mod.progress_percent === 100) {
                      <div class="badge-complete">{{ 'STUDENT.COURSES.BADGE_COMPLETE' | translate }}</div>
                    }
                  </div>
                  <div class="module-body">
                    <h3>{{ mod.title }}</h3>
                    @if (mod.description) {
                      <p>{{ mod.description }}</p>
                    }
                    <div class="module-meta">
                      <span>📖 {{ mod.lessons_count }} {{ 'STUDENT.COURSES.LESSON_UNIT' | translate }}</span>
                    </div>
                    @if (mod.enrollment_id) {
                      <div class="progress-wrap">
                        <div class="progress-bar">
                          <div class="progress-fill" [style.width.%]="mod.progress_percent"></div>
                        </div>
                        <span class="progress-pct">{{ mod.progress_percent }}%</span>
                      </div>
                      @if (mod.max_score > 0) {
                        <div class="mod-score">🏆 {{ mod.earned_score }}/{{ mod.max_score }} ball</div>
                      }
                    }
                  </div>
                  <div class="module-footer">
                    @if (mod.enrollment_id) {
                      <button class="btn-continue" (click)="openModule(mod)">
                        {{ mod.progress_percent > 0 ? ('STUDENT.COURSES.BTN_CONTINUE' | translate) : ('STUDENT.COURSES.BTN_START' | translate) }} →
                      </button>
                    } @else {
                      <button class="btn-enroll" (click)="enroll(mod)" [disabled]="mod.enrolling">
                        @if (mod.enrolling) { {{ 'STUDENT.COURSES.ENROLLING' | translate }} }
                        @else { {{ 'STUDENT.COURSES.BTN_ENROLL' | translate }} }
                      </button>
                    }
                  </div>
                </div>
              }
            </div>
          }
        }
      </div>
    </main>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: 1; overflow: hidden; background: #f1f5f9; }

    .toast {
      position: fixed; top: 1.5rem; right: 1.5rem;
      background: #10b981; color: white; padding: 0.875rem 1.25rem;
      border-radius: 10px; font-weight: 600; font-size: 0.875rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }

    .page { display: flex; flex-direction: column; flex: 1; overflow: hidden; }

    .page-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 20px 30px; background: white; border-bottom: 1px solid #e2e8f0;
    }
    .page-header h1 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 0; }
    .page-header p { font-size: 12px; color: #64748b; margin: 4px 0 0; }
    .header-right { display: flex; align-items: center; gap: 12px; }
    .user-name { font-size: 14px; font-weight: 600; color: #1e293b; }
    .avatar {
      width: 38px; height: 38px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; display: flex; align-items: center; justify-content: center;
      font-weight: bold; font-size: 13px;
    }

    .content { flex: 1; overflow-y: auto; padding: 24px; }

    .loading { display: flex; flex-direction: column; align-items: center; padding: 80px; gap: 16px; color: #64748b; }
    .spinner { width: 36px; height: 36px; border: 3px solid #e2e8f0; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .stats-row { display: flex; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .stat-card { background: white; border-radius: 14px; padding: 18px 24px; flex: 1; min-width: 110px; text-align: center; }
    .stat-num { font-size: 26px; font-weight: 700; color: #6366f1; }
    .stat-label { font-size: 12px; color: #64748b; margin-top: 4px; }

    .empty { display: flex; flex-direction: column; align-items: center; padding: 60px; color: #64748b; }
    .empty-icon { font-size: 3rem; margin-bottom: 12px; }

    .modules-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 20px; }

    .module-card {
      background: white; border-radius: 16px; overflow: hidden;
      display: flex; flex-direction: column;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
      transition: transform 0.2s, box-shadow 0.2s;
    }
    .module-card:hover { transform: translateY(-3px); box-shadow: 0 8px 24px rgba(99,102,241,0.12); }

    .module-thumb {
      height: 140px; background: linear-gradient(135deg, #1e1b4b, #312e81);
      position: relative; display: flex; align-items: center; justify-content: center; overflow: hidden;
    }
    .module-thumb.clickable { cursor: pointer; }
    .module-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .thumb-placeholder { font-size: 48px; }
    .badge-complete {
      position: absolute; top: 10px; right: 10px;
      background: #10b981; color: white; font-size: 11px; font-weight: 600;
      padding: 4px 10px; border-radius: 20px;
    }

    .module-body { padding: 16px; flex: 1; }
    .module-body h3 { font-size: 15px; font-weight: 700; color: #1e293b; margin: 0 0 6px; }
    .module-body p {
      font-size: 12px; color: #64748b; margin: 0 0 10px; line-height: 1.5;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }
    .module-meta { display: flex; gap: 12px; margin-bottom: 10px; }
    .module-meta span { font-size: 12px; color: #64748b; }

    .progress-wrap { display: flex; align-items: center; gap: 10px; }
    .progress-bar { flex: 1; height: 6px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #6366f1, #8b5cf6); border-radius: 3px; transition: width 0.6s; }
    .progress-pct { font-size: 12px; font-weight: 600; color: #6366f1; min-width: 34px; text-align: right; }
    .mod-score { font-size: 12px; font-weight: 600; color: #6366f1; background: #ede9fe; padding: 3px 10px; border-radius: 12px; margin-top: 6px; display: inline-block; }

    .module-footer { padding: 12px 16px; border-top: 1px solid #f1f5f9; }

    .btn-continue {
      width: 100%; padding: 10px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 10px;
      font-size: 13px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
    }
    .btn-continue:hover { opacity: 0.9; }

    .btn-enroll {
      width: 100%; padding: 10px;
      background: white; color: #6366f1;
      border: 2px solid #6366f1; border-radius: 10px;
      font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s;
    }
    .btn-enroll:hover:not(:disabled) { background: #6366f1; color: white; }
    .btn-enroll:disabled { opacity: 0.6; cursor: not-allowed; }

    @media (max-width: 600px) {
      .stats-row { flex-direction: column; }
      .modules-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class StudentCoursesComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  auth = inject(StudentAuthService);
  private tr = inject(TranslationService);

  loading = signal(true);
  modules = signal<ModuleWithProgress[]>([]);
  toast = signal('');
  toastError = signal(false);

  enrolledModules = () => this.modules().filter(m => !!m.enrollment_id);
  completedModules = () => this.modules().filter(m => m.progress_percent === 100);

  initials() {
    return (this.auth.student()?.full_name || 'S')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  ngOnInit() {
    this.load();
  }

  load() {
    const studentId = this.auth.student()?.id;
    const base = environment.apiUrl;

    const modules$ = this.http.get<any>(`${base}/modules/`).pipe(
      map(r => (Array.isArray(r) ? r : r.results || []) as Module[]),
      catchError(() => of([] as Module[]))
    );
    const enrollments$ = studentId
      ? this.http.get<any>(`${base}/enrollments/?student_id=${studentId}`).pipe(
          map(r => (Array.isArray(r) ? r : r.results || []) as Enrollment[]),
          catchError(() => of([] as Enrollment[]))
        )
      : of([] as Enrollment[]);

    const attempts$ = studentId
      ? this.http.get<any>(`${base}/attempts/?student_id=${studentId}`).pipe(
          map(r => (Array.isArray(r) ? r : r.results || []) as any[]),
          catchError(() => of([] as any[]))
        )
      : of([] as any[]);

    forkJoin({ mods: modules$, enrollments: enrollments$, attempts: attempts$ })
      .subscribe(({ mods, enrollments, attempts }) => {
        const enrollMap = new Map(enrollments.map(e => [e.module, e]));

        // Build module-level score map using attempt.lesson_id
        // We need lesson→module mapping: load lessons for enrolled modules
        const enrolledModuleIds = enrollments.map(e => e.module);
        if (enrolledModuleIds.length === 0 || attempts.length === 0) {
          this.setModules(mods, enrollMap, new Map());
          return;
        }

        // Load root lessons for all enrolled modules to get lesson→module mapping
        const lessonReqs = enrolledModuleIds.map(mId =>
          this.http.get<any>(`${base}/lessons/?module_id=${mId}&root=true`).pipe(
            map(r => (Array.isArray(r) ? r : r.results || []) as any[]),
            catchError(() => of([] as any[]))
          )
        );
        forkJoin(lessonReqs).subscribe(lessonArrays => {
          const lessonModuleMap = new Map<string, string>(); // lessonId → moduleId
          lessonArrays.forEach((arr, i) => {
            arr.forEach((l: any) => lessonModuleMap.set(l.id, enrolledModuleIds[i]));
          });

          // Build best attempt per assignment
          const bestAttemptMap = new Map<string, any>();
          attempts.forEach((at: any) => {
            const ex = bestAttemptMap.get(at.assignment);
            if (!ex || (at.submitted_at && !ex.submitted_at)) {
              bestAttemptMap.set(at.assignment, at);
            }
          });

          // Aggregate per module
          const moduleScoreMap = new Map<string, { earned: number; max: number }>();
          bestAttemptMap.forEach((at: any) => {
            const lessonId = at.lesson_id;
            if (!lessonId) return;
            const moduleId = lessonModuleMap.get(lessonId);
            if (!moduleId) return;
            const cur = moduleScoreMap.get(moduleId) || { earned: 0, max: 0 };
            if (at.submitted_at) cur.earned += (at.score || 0);
            cur.max += (at.assignment_questions_max || 0);
            moduleScoreMap.set(moduleId, cur);
          });

          this.setModules(mods, enrollMap, moduleScoreMap);
        });
      });
  }

  private setModules(mods: Module[], enrollMap: Map<string, any>, scoreMap: Map<string, { earned: number; max: number }>) {
    const list: ModuleWithProgress[] = mods
      .filter(m => m.is_published)
      .map(m => {
        const sc = scoreMap.get(m.id) || { earned: 0, max: 0 };
        return {
          ...m,
          progress_percent: enrollMap.get(m.id)?.progress_percent ?? 0,
          enrollment_id: enrollMap.get(m.id)?.id ?? null,
          earned_score: sc.earned,
          max_score: sc.max,
        };
      });
    this.modules.set(list);
    this.loading.set(false);
  }

  enroll(mod: ModuleWithProgress) {
    const studentId = this.auth.student()?.id;
    if (!studentId) return;

    this.modules.update(list =>
      list.map(m => m.id === mod.id ? { ...m, enrolling: true } : m)
    );

    this.http.post<Enrollment>(`${environment.apiUrl}/enrollments/`, {
      student: studentId,
      module: mod.id,
    }).subscribe({
      next: (enrollment) => {
        this.modules.update(list =>
          list.map(m => m.id === mod.id
            ? { ...m, enrollment_id: enrollment.id, progress_percent: 0, enrolling: false }
            : m)
        );
        this.showToast(`"${mod.title}" ${this.tr.translate('STUDENT.COURSES.TOAST_SUCCESS')}`);
      },
      error: (err) => {
        this.modules.update(list =>
          list.map(m => m.id === mod.id ? { ...m, enrolling: false } : m)
        );
        const detail = err?.error?.detail || err?.error?.non_field_errors?.[0];
        this.showToast(detail || this.tr.translate('STUDENT.COURSES.TOAST_ERROR'), true);
      }
    });
  }

  openModule(mod: ModuleWithProgress) {
    this.router.navigate(['/student/courses', mod.id]);
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3500);
  }
}
