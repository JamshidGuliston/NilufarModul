import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { Lesson, LessonProgress, Module } from '../../core/models/models';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

interface LessonWithProgress extends Lesson {
  progress: LessonProgress | null;
  earned_score: number;
  max_score: number;
}

@Component({
  selector: 'app-student-module-lessons',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <main class="page">
      <header class="page-header">
        <button class="back-btn" (click)="goBack()">{{ 'STUDENT.BACK' | translate }}</button>
        <div class="header-title">
          <h1>{{ module()?.title || ('STUDENT.LESSONS.TITLE' | translate) }}</h1>
          <p>{{ module()?.description || '' }}</p>
        </div>
        <div class="avatar">{{ initials() }}</div>
      </header>

      <div class="content">
        @if (loading()) {
          <div class="loading"><div class="spinner"></div><p>{{ 'STUDENT.LOADING' | translate }}</p></div>
        } @else if (lessons().length === 0) {
          <div class="empty"><p>{{ 'STUDENT.LESSONS.EMPTY' | translate }}</p></div>
        } @else {
          <div class="lessons-list">
            @for (lesson of lessons(); track lesson.id; let i = $index) {
              <div class="lesson-card" [class.locked]="isLocked(lesson)" (click)="openLesson(lesson)">
                <div class="lesson-num"><span class="lesson-label">Lesson</span><span class="lesson-idx">{{ i + 1 }}</span></div>
                <div class="lesson-body">
                  <div class="lesson-top">
                    <h3>{{ lesson.title }}</h3>
                    @if (lesson.has_children) {
                      <span class="badge-stages">{{ lesson.children_count }} {{ 'STUDENT.LESSONS.STAGE_UNIT' | translate }}</span>
                    } @else {
                      <span class="badge-tasks">{{ lesson.assignments_count }} {{ 'STUDENT.LESSONS.TASK_UNIT' | translate }}</span>
                    }
                  </div>
                  @if (lesson.description) {
                    <p>{{ lesson.description }}</p>
                  }
                  <div class="lesson-progress">
                    <div class="progress-bar">
                      <div class="progress-fill" [style.width.%]="getProgress(lesson)"></div>
                    </div>
                    <span class="pct">{{ getProgress(lesson) }}%</span>
                    @if (lesson.max_score > 0) {
                      <span class="score-badge">🏆 {{ lesson.earned_score }}/{{ lesson.max_score }}</span>
                    }
                  </div>
                </div>
                <div class="lesson-arrow">
                  @if (isLocked(lesson)) {
                    🔒
                  } @else if (getProgress(lesson) === 100) {
                    ✅
                  } @else {
                    →
                  }
                </div>
              </div>
            }
          </div>
        }
      </div>
    </main>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: 1; overflow: hidden; background: #f1f5f9; }
    .page { display: flex; flex-direction: column; flex: 1; overflow: hidden; font-family: 'Inter', sans-serif; }

    .page-header {
      display: flex; align-items: center; gap: 16px;
      padding: 20px 30px; background: white; border-bottom: 1px solid #e2e8f0;
    }
    .back-btn {
      background: none; border: 1px solid #e2e8f0; border-radius: 10px;
      padding: 8px 14px; cursor: pointer; font-size: 13px; color: #64748b;
      white-space: nowrap;
    }
    .back-btn:hover { background: #f8fafc; }
    .header-title { flex: 1; }
    .header-title h1 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 0; }
    .header-title p { font-size: 12px; color: #64748b; margin: 4px 0 0; }
    .avatar {
      width: 40px; height: 40px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white; display: flex; align-items: center;
      justify-content: center; font-weight: bold; font-size: 14px; flex-shrink: 0;
    }

    .content { flex: 1; overflow-y: auto; padding: 24px; }

    .loading { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px; gap: 16px; color: #64748b; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e2e8f0; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .empty { text-align: center; padding: 80px; color: #64748b; }

    .lessons-list { display: flex; flex-direction: column; gap: 12px; max-width: 800px; margin: 0 auto; }

    .lesson-card {
      background: white; border-radius: 16px; padding: 20px;
      display: flex; align-items: center; gap: 16px;
      cursor: pointer; transition: transform 0.2s, box-shadow 0.2s;
    }
    .lesson-card:hover { transform: translateX(4px); box-shadow: 0 4px 16px rgba(99,102,241,0.12); }
    .lesson-card.locked { opacity: 0.6; cursor: not-allowed; }

    .lesson-num {
      min-width: 64px; height: 40px; border-radius: 12px; flex-shrink: 0;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white; display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 0 10px;
    }
    .lesson-label { font-size: 9px; font-weight: 600; opacity: 0.85; text-transform: uppercase; letter-spacing: 0.5px; line-height: 1; }
    .lesson-idx { font-size: 16px; font-weight: 700; line-height: 1.2; }
    .lesson-body { flex: 1; min-width: 0; }
    .lesson-top { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .lesson-top h3 { font-size: 15px; font-weight: 600; color: #1e293b; margin: 0; flex: 1; }
    .badge-stages, .badge-tasks {
      font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 20px;
      white-space: nowrap;
    }
    .badge-stages { background: #e0e7ff; color: #4338ca; }
    .badge-tasks { background: #d1fae5; color: #065f46; }
    .lesson-body p { font-size: 12px; color: #64748b; margin: 0 0 10px; }
    .lesson-progress { display: flex; align-items: center; gap: 10px; }
    .progress-bar { flex: 1; height: 5px; background: #e2e8f0; border-radius: 3px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #6366f1 0%, #8b5cf6 100%); border-radius: 3px; transition: width 0.5s; }
    .pct { font-size: 11px; font-weight: 600; color: #6366f1; min-width: 28px; text-align: right; }
    .score-badge { font-size: 11px; font-weight: 600; color: #6366f1; background: #ede9fe; padding: 2px 8px; border-radius: 12px; white-space: nowrap; }
    .lesson-arrow { font-size: 18px; color: #6366f1; flex-shrink: 0; }
  `]
})
export class StudentModuleLessonsComponent implements OnInit {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  auth = inject(StudentAuthService);

  loading = signal(true);
  module = signal<Module | null>(null);
  lessons = signal<LessonWithProgress[]>([]);
  private progressMap = new Map<string, LessonProgress>();
  private moduleId = '';

  initials() {
    return (this.auth.student()?.full_name || 'S')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  ngOnInit() {
    this.moduleId = this.route.snapshot.paramMap.get('moduleId') || '';
    const studentId = this.auth.student()?.id;
    const base = environment.apiUrl;

    const module$ = this.http.get<Module>(`${base}/modules/${this.moduleId}/`).pipe(
      catchError(() => of(null))
    );
    const lessons$ = this.http.get<any>(`${base}/lessons/?module_id=${this.moduleId}&root=true`).pipe(
      map(r => (Array.isArray(r) ? r : r.results || []) as Lesson[]),
      catchError(() => of([] as Lesson[]))
    );
    const progress$ = studentId
      ? this.http.get<any>(`${base}/lesson-progress/?student_id=${studentId}`).pipe(
        map(r => (Array.isArray(r) ? r : r.results || []) as LessonProgress[]),
        catchError(() => of([] as LessonProgress[]))
      )
      : of([] as LessonProgress[]);
    const attempts$ = studentId
      ? this.http.get<any>(`${base}/attempts/?student_id=${studentId}`).pipe(
        map(r => (Array.isArray(r) ? r : r.results || []) as any[]),
        catchError(() => of([] as any[]))
      )
      : of([] as any[]);

    forkJoin({ module: module$, lessons: lessons$, progress: progress$, attempts: attempts$ })
      .subscribe(({ module, lessons, progress, attempts }) => {
        this.module.set(module);
        progress.forEach(p => this.progressMap.set(p.lesson, p));

        // Build lesson-level score map from attempts
        // attempt.lesson_id (new backend field) groups attempts by lesson
        const lessonScoreMap = new Map<string, { earned: number; max: number }>();
        // Track best attempt per assignment (submitted preferred)
        const bestAttemptMap = new Map<string, any>();
        attempts.forEach((at: any) => {
          const ex = bestAttemptMap.get(at.assignment);
          if (!ex || (at.submitted_at && !ex.submitted_at)) {
            bestAttemptMap.set(at.assignment, at);
          }
        });
        bestAttemptMap.forEach((at: any) => {
          const lessonId = at.lesson_id;
          if (!lessonId) return;
          const cur = lessonScoreMap.get(lessonId) || { earned: 0, max: 0 };
          if (at.submitted_at) cur.earned += (at.score || 0);
          cur.max += (at.assignment_questions_max || 0);
          lessonScoreMap.set(lessonId, cur);
        });

        const withProg: LessonWithProgress[] = lessons
          .filter(l => l.is_published)
          .sort((a, b) => a.order_index - b.order_index)
          .map(l => {
            const sc = lessonScoreMap.get(l.id) || { earned: 0, max: 0 };
            return { ...l, progress: this.progressMap.get(l.id) ?? null, earned_score: sc.earned, max_score: sc.max };
          });
        this.lessons.set(withProg);
        this.loading.set(false);
      });
  }

  getProgress(lesson: LessonWithProgress): number {
    return lesson.progress?.completion_percent ?? 0;
  }

  isLocked(lesson: LessonWithProgress): boolean {
    return false;
  }

  openLesson(lesson: LessonWithProgress) {
    if (this.isLocked(lesson)) return;
    this.router.navigate(['/student/lessons', lesson.id]);
  }

  goBack() {
    this.router.navigate(['/student/courses']);
  }
}
