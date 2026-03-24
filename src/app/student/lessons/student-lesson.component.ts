import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of, Subscription } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { Lesson, Assignment } from '../../core/models/models';

interface AssignmentWithStatus extends Assignment {
  status: 'done' | 'in_progress' | 'not_started';
  score?: number | null;
  max_score?: number;
  percentage?: number | null;
  questions_max_score?: number;
}

interface BreadcrumbItem {
  label: string;
  url?: string;
}

@Component({
  selector: 'app-student-lesson',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <main class="page">
      <header class="page-header">
        <button class="back-btn" (click)="goBack()">{{ 'STUDENT.BACK' | translate }}</button>
        <div class="header-title">
          @if (breadcrumbs().length > 0) {
            <nav class="breadcrumb">
              @for (crumb of breadcrumbs(); track $index; let last = $last) {
                @if (!last) {
                  <span class="bc-item bc-link" (click)="navigateTo(crumb)">{{ crumb.label }}</span>
                  <span class="bc-sep">›</span>
                } @else {
                  <span class="bc-item bc-current">{{ crumb.label }}</span>
                }
              }
            </nav>
          }
          <h1>{{ lesson()?.title || ('STUDENT.LESSON.DEFAULT_TITLE' | translate) }}</h1>
          @if (lesson()?.description) { <p [innerHTML]="lesson()!.description"></p> }
        </div>
        <div class="avatar">{{ initials() }}</div>
      </header>

      <div class="content">
        @if (loading()) {
          <div class="loading"><div class="spinner"></div><p>{{ 'STUDENT.LOADING' | translate }}</p></div>
        } @else {
          @if (children().length > 0) {
            <div class="section-title">{{ 'STUDENT.LESSON.STAGES_SECTION' | translate }}</div>
            <div class="items-list">
              @for (child of children(); track child.id; let i = $index) {
                <div class="item-card" (click)="openLesson(child.id)">
                  <div class="item-num">{{ i + 1 }}</div>
                  <div class="item-body">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                      <h3>{{ child.title }}</h3>
                      <span class="meta-text">{{ child.assignments_count }} {{ 'STUDENT.LESSON.TASK_UNIT' | translate }}</span>
                    </div>
                    <div class="lesson-progress" style="margin-top: 6px;">
                      <div class="progress-bar">
                        <div class="progress-fill" [style.width.%]="getChildProgress(child.id)"></div>
                      </div>
                      <span class="pct">{{ getChildProgress(child.id) }}%</span>
                    </div>
                  </div>
                  <span class="item-arrow">→</span>
                </div>
              }
            </div>
          }

          @if (assignments().length > 0) {
            <div class="section-title" [style.margin-top]="children().length > 0 ? '28px' : '0'">
              {{ 'STUDENT.LESSON.TASKS_SECTION' | translate }}
              <span class="done-count">{{ doneCount() }}/{{ assignments().length }} {{ 'STUDENT.LESSON.DONE_SUFFIX' | translate }}</span>
              @if (stageMax() > 0) {
                <span class="stage-score">🏆 {{ stageEarned() }}/{{ stageMax() }} ball</span>
              }
            </div>
            <div class="items-list">
              @for (asgn of assignments(); track asgn.id; let i = $index) {
                <div class="item-card asgn" [class.done]="asgn.status === 'done'" [class.in-progress]="asgn.status === 'in_progress'"
                     (click)="openAssignment(asgn)">
                  <div class="item-num" [class.done-num]="asgn.status === 'done'">
                    @if (asgn.status === 'done') { ✓ } @else { {{ i + 1 }} }
                  </div>
                  <div class="item-body">
                    <div class="asgn-top">
                      <h3>{{ asgn.title }}</h3>
                      <span class="status-badge" [class]="'status-' + asgn.status">
                        {{ statusLabel(asgn.status) }}
                      </span>
                    </div>
                    <div class="asgn-meta">
                      @if ((asgn.questions_max_score || asgn.total_points) > 0 && showPointsFor(asgn.assignment_type.name)) {
                        <span>🏆
                          @if (asgn.status === 'done' && asgn.score != null) {
                            {{ asgn.score }}/{{ asgn.questions_max_score || asgn.total_points }} {{ 'STUDENT.LESSON.POINTS_UNIT' | translate }}
                          } @else {
                            {{ asgn.questions_max_score || asgn.total_points }} {{ 'STUDENT.LESSON.POINTS_UNIT' | translate }}
                          }
                        </span>
                      }
                      @if (asgn.time_limit) { <span>⏱️ {{ asgn.time_limit }} min</span> }
                      <span class="type-badge">{{ asgn.assignment_type.name }}</span>
                    </div>
                  </div>
                  <button class="btn-start" [class.btn-redo]="asgn.status === 'done'">
                    {{ btnLabel(asgn.status) }}
                  </button>
                </div>
              }
            </div>
          }

          @if (children().length === 0 && assignments().length === 0) {
            <div class="empty"><p>{{ 'STUDENT.LESSON.EMPTY' | translate }}</p></div>
          }
        }
      </div>
    </main>
  `,
  styles: [`
    :host { display: flex; flex-direction: column; flex: 1; overflow: hidden; background: #f1f5f9; }
    .page { display: flex; flex-direction: column; flex: 1; overflow: hidden; font-family: 'Inter', sans-serif; }
    .page-header { display: flex; align-items: center; gap: 16px; padding: 16px 30px; background: white; border-bottom: 1px solid #e2e8f0; }
    .back-btn { background: none; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 14px; cursor: pointer; font-size: 13px; color: #64748b; white-space: nowrap; }
    .back-btn:hover { background: #f8fafc; }
    .header-title { flex: 1; min-width: 0; }
    .header-title h1 { font-size: 18px; font-weight: 700; color: #1e293b; margin: 0; }
    .header-title p { font-size: 12px; color: #64748b; margin: 4px 0 0; }
    .avatar { width: 40px; height: 40px; border-radius: 50%; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px; flex-shrink: 0; }

    /* Breadcrumb */
    .breadcrumb { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 5px; }
    .bc-item { font-size: 12px; font-weight: 500; max-width: 200px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .bc-link { color: #6366f1; cursor: pointer; transition: color 0.15s; }
    .bc-link:hover { color: #4f46e5; text-decoration: underline; }
    .bc-current { color: #94a3b8; }
    .bc-sep { color: #cbd5e1; font-size: 14px; line-height: 1; flex-shrink: 0; }

    .content { flex: 1; overflow-y: auto; padding: 24px; }
    .loading { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 80px; gap: 16px; color: #64748b; }
    .spinner { width: 40px; height: 40px; border: 3px solid #e2e8f0; border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .section-title { width: 100%; max-width: 760px; margin: 0 auto 12px; font-size: 12px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.6px; display: flex; align-items: center; gap: 12px; }
    .done-count { font-size: 12px; font-weight: 600; color: #10b981; background: #d1fae5; padding: 2px 10px; border-radius: 20px; letter-spacing: 0; text-transform: none; }
    .stage-score { font-size: 12px; font-weight: 600; color: #6366f1; background: #ede9fe; padding: 2px 10px; border-radius: 20px; letter-spacing: 0; text-transform: none; margin-left: auto; }
    .items-list { width: 100%; max-width: 760px; margin: 0 auto; display: flex; flex-direction: column; gap: 10px; }
    .item-card { background: white; border-radius: 14px; padding: 16px 20px; display: flex; align-items: center; gap: 14px; cursor: pointer; transition: transform 0.15s, box-shadow 0.15s; border: 2px solid transparent; }
    .item-card:hover { transform: translateX(4px); box-shadow: 0 4px 14px rgba(99,102,241,0.1); }
    .item-card.done { border-color: #bbf7d0; background: #f0fdf4; }
    .item-card.in-progress { border-color: #fde68a; background: #fffbeb; }
    .item-num { width: 36px; height: 36px; border-radius: 10px; flex-shrink: 0; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; }
    .done-num { background: linear-gradient(135deg, #10b981, #059669) !important; }
    .item-body { flex: 1; min-width: 0; }
    .item-body h3 { font-size: 14px; font-weight: 600; color: #1e293b; margin: 0 0 4px; }
    .meta-text { font-size: 12px; color: #64748b; }
    .item-arrow { font-size: 18px; color: #6366f1; }
    .asgn-top { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
    .asgn-top h3 { margin: 0; flex: 1; }
    .status-badge { font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 20px; white-space: nowrap; }
    .status-done { background: #d1fae5; color: #065f46; }
    .status-in_progress { background: #fef3c7; color: #92400e; }
    .status-not_started { background: #e2e8f0; color: #64748b; }
    .asgn-meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .asgn-meta span { font-size: 12px; color: #64748b; }
    .type-badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 20px; background: #e0e7ff; color: #4338ca; }
    .btn-start { padding: 8px 16px; border-radius: 10px; border: none; flex-shrink: 0; background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white; font-size: 12px; font-weight: 600; cursor: pointer; white-space: nowrap; }
    .btn-redo { background: #e2e8f0 !important; color: #64748b !important; }
    .empty { text-align: center; padding: 80px; color: #64748b; }
  `]
})
export class StudentLessonComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  auth = inject(StudentAuthService);
  private tr = inject(TranslationService);

  loading = signal(true);
  lesson = signal<Lesson | null>(null);
  children = signal<Lesson[]>([]);
  assignments = signal<AssignmentWithStatus[]>([]);
  breadcrumbs = signal<BreadcrumbItem[]>([]);
  private childProgressMap = new Map<string, number>();

  getChildProgress(childId: string): number {
    return this.childProgressMap.get(childId) ?? 0;
  }

  private sub!: Subscription;

  initials() {
    return (this.auth.student()?.full_name || 'S')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  doneCount() {
    return this.assignments().filter(a => a.status === 'done').length;
  }

  stageEarned(): number {
    return this.assignments()
      .filter(a => a.status === 'done' && a.score != null && this.showPointsFor(a.assignment_type.name))
      .reduce((sum, a) => sum + (a.score || 0), 0);
  }

  stageMax(): number {
    return this.assignments()
      .filter(a => this.showPointsFor(a.assignment_type.name))
      .reduce((sum, a) => sum + (a.questions_max_score || a.total_points || 0), 0);
  }

  statusLabel(status: string): string {
    if (status === 'done') return this.tr.translate('STUDENT.LESSON.STATUS_DONE');
    if (status === 'in_progress') return this.tr.translate('STUDENT.LESSON.STATUS_IN_PROGRESS');
    return this.tr.translate('STUDENT.LESSON.STATUS_NOT_STARTED');
  }

  btnLabel(status: string): string {
    if (status === 'done') return this.tr.translate('STUDENT.LESSON.BTN_VIEW');
    if (status === 'in_progress') return this.tr.translate('STUDENT.LESSON.BTN_CONTINUE');
    return this.tr.translate('STUDENT.LESSON.BTN_START');
  }

  showPointsFor(type: string): boolean {
    const validTypes = ['multiple_choice', 'matching', 'essay', 'short_answer', 'fill_blank', 'true_false'];
    return validTypes.includes(type);
  }

  navigateTo(crumb: BreadcrumbItem) {
    if (crumb.url) this.router.navigateByUrl(crumb.url);
  }

  private buildBreadcrumbs(lesson: Lesson) {
    const base = environment.apiUrl;
    const crumbs: BreadcrumbItem[] = [];
    const moduleId = lesson.module;
    const parentId = lesson.parent;

    const module$ = this.http.get<any>(`${base}/modules/${moduleId}/`).pipe(catchError(() => of(null)));
    const parent$ = parentId
      ? this.http.get<any>(`${base}/lessons/${parentId}/`).pipe(catchError(() => of(null)))
      : of(null);

    forkJoin({ module: module$, parent: parent$ }).subscribe(({ module, parent }) => {
      if (module) crumbs.push({ label: module.title, url: `/student/courses/${moduleId}` });
      if (parent) crumbs.push({ label: parent.title, url: `/student/lessons/${parentId}` });
      crumbs.push({ label: lesson.title });
      this.breadcrumbs.set(crumbs);
    });
  }

  ngOnInit() {
    const studentId = this.auth.student()?.id;
    const base = environment.apiUrl;

    this.sub = this.route.paramMap.pipe(
      switchMap(params => {
        const lessonId = params.get('lessonId') || '';
        this.loading.set(true);
        this.breadcrumbs.set([]);

        const lesson$ = this.http.get<Lesson>(`${base}/lessons/${lessonId}/`).pipe(catchError(() => of(null)));
        const children$ = this.http.get<any>(`${base}/lessons/?parent_id=${lessonId}`).pipe(
          map(r => (Array.isArray(r) ? r : r.results || []) as Lesson[]),
          catchError(() => of([] as Lesson[]))
        );
        const assignments$ = this.http.get<any>(`${base}/assignments/?lesson_id=${lessonId}`).pipe(
          map(r => (Array.isArray(r) ? r : r.results || []) as Assignment[]),
          catchError(() => of([] as Assignment[]))
        );
        const attempts$ = studentId
          ? this.http.get<any>(`${base}/attempts/?student_id=${studentId}`).pipe(
            map(r => (Array.isArray(r) ? r : r.results || []) as any[]),
            catchError(() => of([] as any[]))
          )
          : of([] as any[]);

        const progress$ = studentId
          ? this.http.get<any>(`${base}/lesson-progress/?student_id=${studentId}`).pipe(
            map(r => (Array.isArray(r) ? r : r.results || []) as any[]),
            catchError(() => of([] as any[]))
          )
          : of([] as any[]);

        return forkJoin({ lesson: lesson$, children: children$, assignments: assignments$, attempts: attempts$, progress: progress$ });
      })
    ).subscribe(({ lesson, children, assignments, attempts, progress }) => {
      this.lesson.set(lesson);
      if (lesson) this.buildBreadcrumbs(lesson);

      this.children.set(
        children.filter(c => c.is_published).sort((a, b) => a.order_index - b.order_index)
      );

      this.childProgressMap.clear();
      progress.forEach((p: any) => {
        this.childProgressMap.set(p.lesson, p.completion_percent || 0);
      });

      const attemptsMap = new Map<string, any>();
      attempts.forEach((at: any) => {
        const existing = attemptsMap.get(at.assignment);
        if (!existing || (at.submitted_at && !existing.submitted_at)) {
          attemptsMap.set(at.assignment, at);
        }
      });

      const withStatus: AssignmentWithStatus[] = assignments
        .filter(a => a.is_published)
        .sort((a, b) => a.order_index - b.order_index)
        .map(a => {
          const at = attemptsMap.get(a.id);
          let status: 'done' | 'in_progress' | 'not_started' = 'not_started';
          if (at?.submitted_at) status = 'done';
          else if (at) status = 'in_progress';
          return {
            ...a,
            status,
            score: at?.score ?? null,
            max_score: at?.max_score,
            percentage: at?.percentage ? Number(at.percentage) : null,
          };
        });
      this.assignments.set(withStatus);
      this.loading.set(false);
    });
  }

  ngOnDestroy() { this.sub?.unsubscribe(); }

  openLesson(id: string) { this.router.navigate(['/student/lessons', id]); }
  openAssignment(asgn: AssignmentWithStatus) { this.router.navigate(['/student/assignments', asgn.id]); }
  goBack() { history.back(); }
}
