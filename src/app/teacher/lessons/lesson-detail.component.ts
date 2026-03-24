import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { LessonService } from '../../core/services/lesson.service';
import { AssignmentService } from '../../core/services/assignment.service';
import { Lesson, Assignment, AssignmentType, AssignmentDetail, Question } from '../../core/models/models';
import { RichTextEditorComponent } from '../../shared/rich-text-editor.component';
import { DiscussionChatComponent } from '../discussions/discussion-chat.component';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-lesson-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RichTextEditorComponent, DiscussionChatComponent, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <div class="page">
      <!-- Breadcrumb -->
      <nav class="breadcrumb">
        <span class="bc-item" (click)="router.navigate(['/teacher/dashboard'])">{{ 'TEACHER.MODULES' | translate }}</span>
        @if (moduleName) {
          <span class="bc-sep">›</span>
          <span class="bc-item" (click)="goBack()">{{ moduleName }}</span>
        }
        @if (lesson()) {
          <span class="bc-sep">›</span>
          <span class="bc-current">{{ lesson()!.title }}</span>
        }
      </nav>

      <div class="page-header">
        <div class="header-left">
          @if (lesson()) {
            <div>
              <h1>{{ lesson()!.title }}</h1>
              @if (lesson()!.description) {
                <p [innerHTML]="lesson()!.description"></p>
              }
            </div>
          } @else if (loading()) {
            <div class="skel skel-h1"></div>
          }
        </div>
      </div>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      @if (loading()) {
        <div class="skeleton-area">
          @for (s of [1,2,3]; track s) {
            <div class="skel-card"></div>
          }
        </div>
      } @else if (lesson()) {
        <!-- Topic with children (tree mode root) -->
        @if (lesson()!.parent === null && lesson()!.has_children) {
          <div class="section">
            <div class="section-header">
              <h2>{{ 'TEACHER.STAGES_TITLE' | translate }}</h2>
            </div>

            @if (stages().length === 0) {
              <div class="empty-small">{{ 'TEACHER.NO_STAGES' | translate }}</div>
            } @else {
              <div class="items-list">
                @for (stage of stages(); track stage.id) {
                  <div class="item-row" (click)="goToLesson(stage.id)">
                    <div class="item-left">
                      <span class="order-badge">{{ stage.order_index }}</span>
                      <div class="item-info">
                        <span class="item-title">{{ stage.title }}</span>
                        @if (stage.description) {
                          <span class="item-desc">{{ stripHtml(stage.description) }}</span>
                        }
                      </div>
                    </div>
                    <div class="item-right">
                      <span class="badge badge-purple">{{ stage.assignments_count }} {{ 'TEACHER.ASSIGNMENTS_COUNT' | translate }}</span>
                      @if (stage.is_published) {
                        <span class="badge badge-green">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                      } @else {
                        <span class="badge badge-grey">{{ 'TEACHER.DRAFT' | translate }}</span>
                      }
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16" class="chevron">
                        <polyline points="9 18 15 12 9 6"/>
                      </svg>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <!-- Leaf lesson or stage: show assignments -->
          <div class="section">
            <div class="section-header">
              <h2>{{ 'TEACHER.ASSIGNMENTS' | translate }}</h2>
              <button class="btn-primary" (click)="openCreateAssignment()">
                <span>+</span> {{ 'TEACHER.ADD_ASSIGNMENT' | translate }}
              </button>
            </div>

            @if (assignmentsLoading()) {
              <div class="skeleton-area">
                @for (s of [1,2]; track s) {
                  <div class="skel-card"></div>
                }
              </div>
            } @else if (assignments().length === 0) {
              <div class="empty-small">
                <span>📝</span> {{ 'TEACHER.NO_ASSIGNMENTS' | translate }}
              </div>
            } @else {
              <div class="items-list">
                @for (asgn of assignments(); track asgn.id) {
                  <div class="assignment-card">
                    <div class="asgn-top">
                      <div class="asgn-badges">
                        <span class="badge" [class]="graderClass(asgn.assignment_type.grader_type)">
                          {{ asgn.assignment_type.name }}
                        </span>
                        <span class="badge" [class]="graderClass(asgn.assignment_type.grader_type)">
                          {{ graderLabel(asgn.assignment_type.grader_type) }}
                        </span>
                      </div>
                      <div class="asgn-actions">
                        @if (isDiscussion(asgn)) {
                          <button class="icon-btn disc" (click)="openDiscussion(asgn)" [title]="'TEACHER.VIEW_DISCUSSION' | translate">💬</button>
                        }
                        <button class="icon-btn edit" (click)="openEditAssignment(asgn)">✏️</button>
                        <button class="icon-btn del" (click)="deleteAssignment(asgn)">🗑️</button>
                      </div>
                    </div>
                    <div class="asgn-body" (click)="goToAssignment(asgn.id)">
                      <h3 class="asgn-title">{{ asgn.title }}</h3>
                      @if (asgn.description) {
                        <p class="asgn-desc">{{ stripHtml(asgn.description) }}</p>
                      }
                    </div>
                    <div class="asgn-footer">
                      <span class="meta-item">🏆 {{ asgn.total_points }} {{ 'TEACHER.POINTS' | translate }}</span>
                      <span class="meta-item">❓ {{ asgn.questions_count }} {{ 'TEACHER.QUESTIONS_COUNT' | translate }}</span>
                      @if (asgn.time_limit) {
                        <span class="meta-item">⏱️ {{ asgn.time_limit }} {{ 'TEACHER.MINS' | translate }}</span>
                      }
                      <span class="meta-item">🔄 {{ asgn.attempts_allowed }} {{ 'TEACHER.ATTEMPTS' | translate }}</span>
                      @if (asgn.is_published) {
                        <span class="badge badge-green">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                      } @else {
                        <span class="badge badge-grey">{{ 'TEACHER.DRAFT' | translate }}</span>
                      }
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        }
      }
    </div>

    @if (discussionQuestion()) {
      <app-discussion-chat
        [question]="discussionQuestion()!"
        (close)="discussionQuestion.set(null)">
      </app-discussion-chat>
    }

    @if (showModal()) {
      <div class="modal-backdrop" (click)="$event.target === $event.currentTarget && closeModal()">
        <div class="modal">
          <div class="modal-header">
            <h2>{{ editingAssignment() ? ('TEACHER.EDIT_ASSIGNMENT' | translate) : ('TEACHER.NEW_ASSIGNMENT' | translate) }}</h2>
            <button class="modal-close" (click)="closeModal()">✕</button>
          </div>

          <div class="modal-body">
            <div class="field">
              <label>{{ 'TEACHER.TITLE' | translate }} <span class="req">*</span></label>
              <input type="text" [(ngModel)]="aForm.title" [placeholder]="'TEACHER.ASSIGNMENT_TITLE_PLACEHOLDER' | translate"
                [class.invalid]="aFormError && !aForm.title">
              @if (aFormError && !aForm.title) {
                <span class="field-error">{{ 'TEACHER.TITLE_REQUIRED' | translate }}</span>
              }
            </div>
            <div class="field">
              <label>{{ 'TEACHER.DESCRIPTION' | translate }}</label>
              <app-rich-text
                [(value)]="aForm.description"
                [placeholder]="'TEACHER.ASSIGNMENT_DESC_PLACEHOLDER' | translate"
                minHeight="90px">
              </app-rich-text>
            </div>

            <div class="field">
              <label>{{ 'TEACHER.ASSIGNMENT_TYPE' | translate }} <span class="req">*</span></label>
              @if (typesLoading()) {
                <div class="types-loading">{{ 'TEACHER.TYPES_LOADING' | translate }}...</div>
              } @else {
                <div class="types-grid">
                  @for (type of assignmentTypes(); track type.id) {
                    <div class="type-option" [class.selected]="aForm.assignment_type === type.id"
                         (click)="aForm.assignment_type = type.id">
                      <div class="type-info">
                        <span class="type-name">{{ type.name }}</span>
                        <span class="type-grader" [class]="graderClass(type.grader_type)">{{ graderLabel(type.grader_type) }}</span>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <div class="field-row">
              <div class="field half">
                <label>{{ 'TEACHER.TOTAL_POINTS' | translate }}</label>
                <input type="number" [(ngModel)]="aForm.total_points" min="0">
              </div>
              <div class="field half">
                <label>{{ 'TEACHER.TIME_LIMIT_MIN' | translate }}</label>
                <input type="number" [(ngModel)]="aForm.time_limit" min="0" [placeholder]="'TEACHER.UNLIMITED' | translate">
              </div>
            </div>
            <div class="field-row">
              <div class="field half">
                <label>{{ 'TEACHER.ATTEMPTS_ALLOWED' | translate }}</label>
                <input type="number" [(ngModel)]="aForm.attempts_allowed" min="1">
              </div>
            </div>
            <div class="checkbox-group" style="padding-bottom: 20px;">
              <div class="custom-toggle" [class.active]="aForm.is_published" (click)="aForm.is_published = !aForm.is_published">
                <div class="toggle-track">
                  <div class="toggle-thumb"></div>
                </div>
                <span>{{ 'TEACHER.PUBLISHED' | translate }}</span>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">{{ 'TEACHER.CANCEL' | translate }}</button>
            <button class="btn-primary" (click)="saveAssignment()" [disabled]="saving()">
              @if (saving()) { {{ 'TEACHER.SAVING' | translate }}... } @else { {{ 'TEACHER.SAVE' | translate }} }
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page { padding: 2rem; width: 100%; box-sizing: border-box; }

    .breadcrumb {
      display: flex; align-items: center; gap: 6px;
      font-size: 0.8rem; margin-bottom: 1.25rem; flex-wrap: wrap;
    }
    .bc-item {
      color: #6366f1; cursor: pointer; font-weight: 600;
    }
    .bc-item:hover { text-decoration: underline; }
    .bc-sep { color: #9ca3af; }
    .bc-current { color: #374151; font-weight: 600; }

    .page-header { margin-bottom: 2rem; }
    .header-left { display: flex; flex-direction: column; gap: 8px; }
    .back-btn {
      display: flex; align-items: center; gap: 5px;
      background: none; border: none; cursor: pointer;
      color: #6366f1; font-size: 0.85rem; font-weight: 600; padding: 0;
    }
    .back-btn:hover { color: #4f46e5; }
    .page-header h1 { font-size: 1.6rem; font-weight: 700; color: #111827; margin: 0 0 4px; }
    .page-header p { color: #6b7280; font-size: 0.875rem; margin: 0; }

    .error-banner {
      background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
      padding: 0.875rem 1rem; border-radius: 10px; margin-bottom: 1.5rem; font-size: 0.9rem;
    }

    /* Skeleton */
    .skeleton-area { display: flex; flex-direction: column; gap: 10px; }
    .skel-card { height: 80px; background: #e5e7eb; border-radius: 12px; animation: shimmer 1.4s infinite; }
    .skel { background: #e5e7eb; border-radius: 6px; animation: shimmer 1.4s infinite; }
    .skel-h1 { height: 28px; width: 200px; }
    @keyframes shimmer { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }

    /* Sections */
    .section { margin-bottom: 2rem; }
    .section-header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 1rem;
    }
    .section-header h2 { font-size: 1.15rem; font-weight: 700; color: #111827; margin: 0; }

    .btn-primary {
      display: flex; align-items: center; gap: 6px;
      padding: 0.6rem 1.1rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 10px; font-weight: 600;
      font-size: 0.875rem; cursor: pointer; transition: opacity 0.2s; white-space: nowrap;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .empty-small {
      padding: 2rem; text-align: center; color: #9ca3af;
      background: white; border-radius: 12px; font-size: 0.9rem;
      border: 1.5px dashed #e5e7eb;
    }

    /* Items list */
    .items-list { display: flex; flex-direction: column; gap: 8px; }

    .item-row {
      display: flex; align-items: center; justify-content: space-between;
      background: white; border-radius: 12px; padding: 0.875rem 1rem;
      cursor: pointer; box-shadow: 0 1px 3px rgba(0,0,0,0.06); transition: all 0.15s;
    }
    .item-row:hover { box-shadow: 0 4px 15px rgba(0,0,0,0.1); transform: translateX(2px); }
    .item-left { display: flex; align-items: center; gap: 10px; flex: 1; }
    .item-right { display: flex; align-items: center; gap: 8px; }

    .order-badge {
      width: 28px; height: 28px; border-radius: 50%;
      background: #ede9fe; color: #6d28d9;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.75rem; font-weight: 700; flex-shrink: 0;
    }
    .item-info { display: flex; flex-direction: column; }
    .item-title { font-size: 0.9rem; font-weight: 600; color: #111827; }
    .item-desc { font-size: 0.78rem; color: #9ca3af; }
    .chevron { color: #d1d5db; flex-shrink: 0; }

    .badge {
      padding: 2px 10px; border-radius: 100px; font-size: 0.72rem; font-weight: 600;
      white-space: nowrap;
    }
    .badge-purple { background: #ede9fe; color: #6d28d9; }
    .badge-green { background: #d1fae5; color: #065f46; }
    .badge-grey { background: #f3f4f6; color: #6b7280; }
    .badge-blue { background: #dbeafe; color: #1d4ed8; }
    .badge-orange { background: #fff7ed; color: #c2410c; }
    .badge-teal { background: #ccfbf1; color: #0f766e; }
    .badge-pink { background: #fdf2f8; color: #9d174d; }

    /* Assignment cards */
    .assignment-card {
      background: white; border-radius: 12px; padding: 1rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); transition: box-shadow 0.15s;
    }
    .assignment-card:hover { box-shadow: 0 4px 15px rgba(0,0,0,0.1); }

    .asgn-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
    .asgn-badges { display: flex; gap: 6px; }
    .asgn-actions { display: flex; gap: 4px; }

    .icon-btn {
      background: none; border: none; cursor: pointer; font-size: 0.9rem;
      padding: 4px 6px; border-radius: 6px; transition: background 0.15s;
    }
    .icon-btn:hover { background: #f3f4f6; }
    .icon-btn.disc:hover { background: #ede9fe; }

    .asgn-body { cursor: pointer; margin-bottom: 8px; }
    .asgn-title { font-size: 1rem; font-weight: 700; color: #111827; margin: 0 0 4px; }
    .asgn-title:hover { color: #6366f1; }
    .asgn-desc { font-size: 0.82rem; color: #6b7280; margin: 0; }

    .asgn-footer {
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
      border-top: 1px solid #f3f4f6; padding-top: 8px;
    }
    .meta-item { font-size: 0.78rem; color: #6b7280; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 200; padding: 1rem;
    }
    .modal {
      background: white; border-radius: 16px; width: 100%; max-width: 560px;
      max-height: 90vh; overflow-y: auto;
      box-shadow: 0 20px 60px rgba(0,0,0,0.25); animation: slideUp 0.25s ease;
    }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } }

    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid #f3f4f6;
      position: sticky; top: 0; background: white; z-index: 1;
    }
    .modal-header h2 { font-size: 1.05rem; font-weight: 700; color: #111827; margin: 0; }
    .modal-close {
      background: none; border: none; font-size: 1rem; cursor: pointer;
      color: #9ca3af; padding: 4px; border-radius: 6px;
    }
    .modal-close:hover { background: #f3f4f6; }

    .modal-body { padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 0.875rem; }

    .field { display: flex; flex-direction: column; gap: 5px; }
    .field.half { flex: 1; }
    .field-row { display: flex; gap: 1rem; align-items: flex-start; }
    label { font-size: 0.8rem; font-weight: 600; color: #374151; }
    .req { color: #ef4444; }

    input[type="text"], input[type="number"], textarea {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-size: 0.875rem; outline: none;
      transition: border-color 0.2s; color: #111827; font-family: inherit;
      width: 100%; box-sizing: border-box;
    }
    input:focus, textarea:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    input.invalid { border-color: #ef4444; }
    textarea { resize: vertical; }
    .field-error { font-size: 0.72rem; color: #ef4444; }

    .checkbox-group { display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 0.5rem; }
    
    .custom-toggle {
      display: flex; align-items: center; gap: 10px; cursor: pointer;
      font-size: 0.9rem; font-weight: 600; color: #374151; user-select: none;
      padding: 5px 0;
    }
    .toggle-track {
      width: 40px; height: 22px; background: #e5e7eb; border-radius: 20px;
      position: relative; transition: background 0.3s ease;
    }
    .toggle-thumb {
      width: 18px; height: 18px; background: white; border-radius: 50%;
      position: absolute; top: 2px; left: 2px;
      transition: transform 0.3s ease; box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    }
    .custom-toggle.active .toggle-track { background: #6366f1; }
    .custom-toggle.active .toggle-thumb { transform: translateX(18px); }

    /* Types grid */
    .types-loading { color: #9ca3af; font-size: 0.85rem; padding: 0.5rem 0; }
    .types-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .type-option {
      display: flex; align-items: center; gap: 8px;
      border: 1.5px solid #e5e7eb; border-radius: 8px; padding: 8px 10px;
      cursor: pointer; transition: all 0.15s;
    }
    .type-option.selected { border-color: #6366f1; background: #eef2ff; }
    .type-option input[type="radio"] { display: none; }
    .type-info { display: flex; flex-direction: column; gap: 3px; }
    .type-name { font-size: 0.82rem; font-weight: 600; color: #111827; }
    .type-grader { font-size: 0.68rem; font-weight: 600; padding: 1px 7px; border-radius: 100px; }

    .modal-footer {
      display: flex; justify-content: flex-end; gap: 10px;
      padding: 1rem 1.5rem; border-top: 1px solid #f3f4f6;
      position: sticky; bottom: 0; background: white;
    }
    .btn-ghost {
      padding: 0.6rem 1.25rem; background: none; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-weight: 600; font-size: 0.875rem;
      cursor: pointer; color: #374151; transition: all 0.15s;
    }
    .btn-ghost:hover { background: #f3f4f6; }

    .toast {
      position: fixed; top: 1.5rem; right: 1.5rem;
      background: #10b981; color: white; padding: 0.875rem 1.25rem;
      border-radius: 10px; font-weight: 600; font-size: 0.9rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }
  `]
})
export class LessonDetailComponent implements OnInit {
  stripHtml(html: string | null): string {
    if (!html) return '';
    return html.replace(/<[^>]*>/g, '');
  }

  private lessonService = inject(LessonService);
  private assignmentService = inject(AssignmentService);
  private route = inject(ActivatedRoute);
  router = inject(Router);
  private tr = inject(TranslationService);

  lessonId = '';
  moduleId = '';
  moduleName = '';
  lesson = signal<Lesson | null>(null);
  stages = signal<Lesson[]>([]);
  assignments = signal<Assignment[]>([]);
  assignmentTypes = signal<AssignmentType[]>([]);

  discussionQuestion = signal<Question | null>(null);
  loading = signal(true);
  assignmentsLoading = signal(false);
  typesLoading = signal(false);
  error = signal('');
  showModal = signal(false);
  editingAssignment = signal<Assignment | null>(null);
  saving = signal(false);
  toast = signal('');
  toastError = signal(false);
  aFormError = false;

  aForm = {
    title: '',
    description: '',
    assignment_type: '',
    total_points: 100,
    time_limit: null as number | null,
    attempts_allowed: 1,
    is_published: false,
  };

  ngOnInit() {
    this.lessonId = this.route.snapshot.paramMap.get('lessonId') || '';
    this.moduleId = this.route.snapshot.queryParamMap.get('moduleId') || '';
    this.moduleName = this.route.snapshot.queryParamMap.get('moduleName') || '';
    this.loadLesson();
  }

  loadLesson() {
    this.loading.set(true);
    this.error.set('');
    this.lessonService.getOne(this.lessonId).subscribe({
      next: (lesson) => {
        this.lesson.set(lesson);
        this.loading.set(false);
        if (lesson.parent === null && lesson.has_children) {
          this.loadStages();
        } else {
          this.loadAssignments();
        }
      },
      error: () => {
        this.error.set(this.tr.translate('TEACHER.LESSON_LOAD_ERR'));
        this.loading.set(false);
      }
    });
  }

  loadStages() {
    this.lessonService.getChildren(this.lessonId).subscribe({
      next: (s) => this.stages.set(s),
      error: () => { }
    });
  }

  loadAssignments() {
    this.assignmentsLoading.set(true);
    this.assignmentService.getByLesson(this.lessonId).subscribe({
      next: (a) => { this.assignments.set(a); this.assignmentsLoading.set(false); },
      error: () => { this.assignmentsLoading.set(false); }
    });
  }

  loadTypes() {
    this.typesLoading.set(true);
    this.assignmentService.getTypes().subscribe({
      next: (t) => {
        this.assignmentTypes.set(t);
        this.typesLoading.set(false);
      },
      error: () => { this.typesLoading.set(false); }
    });
  }

  goBack() {
    if (this.moduleId) {
      this.router.navigate(['/teacher/modules', this.moduleId, 'lessons']);
    } else {
      this.router.navigate(['/teacher/dashboard']);
    }
  }
  goToLesson(id: string) {
    this.router.navigate(['/teacher/lessons', id], {
      queryParams: { moduleId: this.moduleId, moduleName: this.moduleName }
    });
  }
  goToAssignment(id: string) {
    this.router.navigate(['/teacher/assignments', id], {
      queryParams: {
        moduleId: this.moduleId,
        moduleName: this.moduleName,
        lessonId: this.lessonId,
        lessonTitle: this.lesson()?.title || '',
      }
    });
  }

  openCreateAssignment() {
    this.editingAssignment.set(null);
    this.aForm = {
      title: '', description: '', assignment_type: '',
      total_points: 100, time_limit: null, attempts_allowed: 1, is_published: false
    };
    this.aFormError = false;
    this.showModal.set(true);
    this.loadTypes();
  }

  openEditAssignment(asgn: Assignment) {
    this.editingAssignment.set(asgn);
    this.aForm = {
      title: asgn.title,
      description: asgn.description || '',
      assignment_type: asgn.assignment_type.id,
      total_points: asgn.total_points,
      time_limit: asgn.time_limit,
      attempts_allowed: asgn.attempts_allowed,
      is_published: !!asgn.is_published,
    };
    this.aFormError = false;
    this.showModal.set(true);
    this.loadTypes();
  }

  closeModal() { this.showModal.set(false); }

  saveAssignment() {
    this.aFormError = !this.aForm.title.trim() || !this.aForm.assignment_type;
    if (this.aFormError) return;

    const editing = this.editingAssignment();
    this.saving.set(true);

    const payload = {
      lesson: this.lessonId,
      assignment_type: this.aForm.assignment_type,
      title: this.aForm.title.trim(),
      description: this.aForm.description || null,
      total_points: this.aForm.total_points,
      time_limit: this.aForm.time_limit || null,
      attempts_allowed: this.aForm.attempts_allowed,
      order_index: editing ? editing.order_index : this.assignments().length + 1,
      is_published: this.aForm.is_published,
    };

    if (editing) {
      this.assignmentService.update(editing.id, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.ASSIGNMENT_UPDATED'));
          this.loadAssignments();
        },
        error: () => { this.saving.set(false); this.showToast(this.tr.translate('TEACHER.UPDATE_ERR'), true); }
      });
    } else {
      this.assignmentService.create(payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.ASSIGNMENT_CREATED'));
          this.loadAssignments();
        },
        error: () => { this.saving.set(false); this.showToast(this.tr.translate('TEACHER.CREATE_ERR'), true); }
      });
    }
  }

  deleteAssignment(asgn: Assignment) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE_ASSIGNMENT').replace('{title}', asgn.title))) return;
    this.assignmentService.delete(asgn.id).subscribe({
      next: () => { this.showToast(this.tr.translate('TEACHER.ASSIGNMENT_DELETED')); this.loadAssignments(); },
      error: () => this.showToast(this.tr.translate('TEACHER.DELETE_ERR'), true)
    });
  }

  graderClass(type: string): string {
    const map: Record<string, string> = {
      auto: 'badge-blue', ai: 'badge-purple', teacher: 'badge-orange',
      peer: 'badge-teal', self: 'badge-green', none: 'badge-grey'
    };
    return map[type] || 'badge-grey';
  }

  graderLabel(type: string): string {
    const map: Record<string, string> = {
      auto: this.tr.translate('TEACHER.GRADER_AUTO'), ai: 'AI', teacher: this.tr.translate('TEACHER.GRADER_TEACHER'),
      peer: this.tr.translate('TEACHER.GRADER_PEER'), self: this.tr.translate('TEACHER.GRADER_SELF'), none: this.tr.translate('TEACHER.GRADER_NONE')
    };
    return map[type] || type;
  }

  isDiscussion(asgn: Assignment): boolean {
    return (asgn.assignment_type?.name || '').toLowerCase().includes('discussion');
  }

  openDiscussion(asgn: Assignment) {
    this.assignmentService.getDetail(asgn.id).subscribe({
      next: (detail: AssignmentDetail) => {
        const allQ: Question[] = [
          ...detail.parts.flatMap((p: any) => p.questions),
          ...detail.questions,
        ];
        const discQ = allQ.find((q: Question) =>
          (detail.assignment_type?.name || '').toLowerCase().includes('discussion') ||
          (q as any).assignment_type_detail?.name?.toLowerCase().includes('discussion')
        ) || allQ[0];
        if (discQ) this.discussionQuestion.set(discQ);
      },
    });
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
