import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { LessonService } from '../../core/services/lesson.service';
import { ModuleService } from '../../core/services/module.service';
import { Lesson, Module } from '../../core/models/models';
import { RichTextEditorComponent } from '../../shared/rich-text-editor.component';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-lessons-page',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, RichTextEditorComponent, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <div class="page">
      <div class="page-header">
        <div class="header-left">
          <button class="back-btn" (click)="goBack()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            {{ 'TEACHER.MODULES' | translate }}
          </button>
          <div>
            <h1>{{ module()?.title || ('TEACHER.LESSONS_TITLE' | translate) }}</h1>
            <p>{{ 'TEACHER.DRAG_HINT' | translate }}</p>
          </div>
        </div>
        <button class="btn-primary" (click)="openCreate(null)">
          <span>+</span> {{ 'TEACHER.NEW_LESSON' | translate }}
        </button>
      </div>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      @if (loading()) {
        <div class="skeleton-list">
          @for (s of [1,2,3,4]; track s) {
            <div class="skeleton-row">
              <div class="skel skel-num"></div>
              <div class="skel-content">
                <div class="skel skel-title"></div>
                <div class="skel skel-line"></div>
              </div>
            </div>
          }
        </div>
      } @else if (lessons().length === 0) {
        <div class="empty-state">
          <div class="empty-icon">📖</div>
          <h3>{{ 'TEACHER.NO_LESSONS' | translate }}</h3>
          <p>{{ 'TEACHER.CREATE_FIRST_LESSON' | translate }}</p>
          <button class="btn-primary" (click)="openCreate(null)">+ {{ 'TEACHER.NEW_LESSON' | translate }}</button>
        </div>
      } @else if (treeMode()) {

        <!-- Tree Mode: root lessons drag-drop -->
        <div
          cdkDropList
          [cdkDropListData]="lessons()"
          (cdkDropListDropped)="onRootDrop($event)"
          class="lessons-list"
        >
          @for (lesson of lessons(); track lesson.id) {
            <div class="topic-block" cdkDrag [cdkDragData]="lesson">

              <!-- Drag placeholder -->
              <div class="drag-placeholder" *cdkDragPlaceholder></div>

              <div class="topic-row">
                <div class="topic-left">
                  <span class="drag-handle" cdkDragHandle [title]="'TEACHER.DRAG_PLACE' | translate">⠿</span>
                  <button class="expand-btn" [class.expanded]="expandedIds().has(lesson.id)"
                    (click)="toggleExpand(lesson.id)">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="14" height="14">
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  </button>
                  <span class="order-badge">{{ lesson.order_index }}</span>
                  <div class="lesson-info" (click)="goToLesson(lesson.id)" style="cursor:pointer">
                    <span class="lesson-title">{{ lesson.title }}</span>
                    @if (lesson.description) {
                      <span class="lesson-desc">{{ lesson.description }}</span>
                    }
                  </div>
                </div>
                <div class="topic-right">
                  <span class="badge badge-blue">{{ lesson.children_count }} {{ 'TEACHER.STAGE' | translate }}</span>
                  @if (lesson.is_published) {
                    <span class="badge badge-green">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                  } @else {
                    <span class="badge badge-grey">{{ 'TEACHER.DRAFT' | translate }}</span>
                  }
                  @if (lessonIndex(lesson.id) > 0) {
                    <button class="action-btn indent-btn" (click)="indentLesson(lesson)" [title]="'TEACHER.INDENT' | translate">→</button>
                  }
                  <button class="action-btn edit" (click)="openEdit(lesson)">✏️</button>
                  <button class="action-btn del" (click)="deleteLesson(lesson)">🗑️</button>
                </div>
              </div>

              @if (expandedIds().has(lesson.id)) {
                <div class="children-area">
                  @if (childrenLoading().has(lesson.id)) {
                    <div class="children-loading">{{ 'TEACHER.LOADING' | translate }}...</div>
                  } @else {
                    <!-- Child lessons drag-drop -->
                    <div
                      cdkDropList
                      [cdkDropListData]="childrenMap()[lesson.id] || []"
                      [id]="'children-' + lesson.id"
                      (cdkDropListDropped)="onChildDrop($event, lesson.id)"
                      class="children-list"
                    >
                      @for (child of childrenMap()[lesson.id] || []; track child.id; let stageIdx = $index) {
                        <div class="stage-row" cdkDrag [cdkDragData]="child">
                          <div class="drag-placeholder sm" *cdkDragPlaceholder></div>
                          <div class="stage-left">
                            <span class="drag-handle sm" cdkDragHandle [title]="'TEACHER.DRAG_PLACE' | translate">⠿</span>
                            <span class="stage-label">{{ 'TEACHER.STAGE' | translate }} {{ stageIdx + 1 }}</span>
                            <div class="lesson-info" (click)="goToLesson(child.id)" style="cursor:pointer">
                              <span class="lesson-title sm">{{ child.title }}</span>
                              @if (child.description) {
                                <span class="lesson-desc">{{ child.description }}</span>
                              }
                            </div>
                          </div>
                          <div class="stage-right">
                            <span class="badge badge-purple">{{ child.assignments_count }} {{ 'TEACHER.ASSIGNMENT_SINGLE' | translate }}</span>
                            @if (child.is_published) {
                              <span class="badge badge-green">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                            } @else {
                              <span class="badge badge-grey">{{ 'TEACHER.DRAFT' | translate }}</span>
                            }
                            <button class="action-btn indent-btn" (click)="deIndentLesson(child)" [title]="'TEACHER.OUTDENT' | translate">←</button>
                            <button class="action-btn edit" (click)="openEdit(child)">✏️</button>
                            <button class="action-btn del" (click)="deleteLesson(child)">🗑️</button>
                          </div>
                        </div>
                      }
                    </div>
                    <button class="add-stage-btn" (click)="openCreate(lesson.id)">
                      <span>+</span> {{ 'TEACHER.ADD_STAGE' | translate }}
                    </button>
                  }
                </div>
              }
            </div>
          }
        </div>

      } @else {

        <!-- Flat Mode -->
        <div
          cdkDropList
          [cdkDropListData]="lessons()"
          (cdkDropListDropped)="onRootDrop($event)"
          class="lessons-list"
        >
          @for (lesson of lessons(); track lesson.id; let i = $index) {
            <div class="lesson-row" cdkDrag [cdkDragData]="lesson">
              <div class="drag-placeholder" *cdkDragPlaceholder></div>
              <div class="lesson-left">
                <span class="drag-handle" cdkDragHandle [title]="'TEACHER.DRAG_PLACE' | translate">⠿</span>
                <span class="order-badge">{{ lesson.order_index }}</span>
                <div class="lesson-info">
                  <span class="lesson-title" (click)="goToLesson(lesson.id)" style="cursor:pointer">{{ lesson.title }}</span>
                  @if (lesson.description) {
                    <span class="lesson-desc">{{ lesson.description }}</span>
                  }
                </div>
              </div>
              <div class="lesson-right">
                <span class="badge badge-purple">{{ lesson.assignments_count }} {{ 'TEACHER.ASSIGNMENT_SINGLE' | translate }}</span>
                @if (lesson.is_published) {
                  <span class="badge badge-green">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                } @else {
                  <span class="badge badge-grey">{{ 'TEACHER.DRAFT' | translate }}</span>
                }
                @if (i > 0) {
                  <button class="action-btn indent-btn" (click)="indentLesson(lesson)" [title]="'TEACHER.INDENT_STAGE' | translate">→</button>
                }
                <button class="action-btn edit" (click)="openEdit(lesson)">✏️</button>
                <button class="action-btn del" (click)="deleteLesson(lesson)">🗑️</button>
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- Modal -->
    @if (showModal()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingLesson() ? ('TEACHER.EDIT_LESSON' | translate) : (parentIdForCreate() ? ('TEACHER.NEW_STAGE' | translate) : ('TEACHER.NEW_LESSON' | translate)) }}</h2>
            <button class="modal-close" (click)="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            <div class="field">
              <label>{{ 'TEACHER.TITLE' | translate }} <span class="req">*</span></label>
              <input type="text" [(ngModel)]="form.title" [placeholder]="'TEACHER.LESSON_TITLE_PLACEHOLDER' | translate"
                [class.invalid]="formError && !form.title">
              @if (formError && !form.title) {
                <span class="field-error">{{ 'TEACHER.TITLE_REQUIRED' | translate }}</span>
              }
            </div>
            <div class="field">
              <label>{{ 'TEACHER.DESCRIPTION' | translate }}</label>
              <app-rich-text
                [(value)]="form.description"
                [placeholder]="'TEACHER.LESSON_DESC_PLACEHOLDER' | translate"
                minHeight="90px">
              </app-rich-text>
            </div>
            <div class="field-row">
              <div class="field half">
                <label>{{ 'TEACHER.ORDER_INDEX' | translate }}</label>
                <input type="number" [(ngModel)]="form.order_index" min="1">
              </div>
              <div class="field half">
                <label>{{ 'TEACHER.REQUIRED_COMPLETION' | translate }} (%)</label>
                <input type="number" [(ngModel)]="form.required_completion_percent" min="0" max="100">
              </div>
            </div>
            <div class="checkbox-group" style="padding-bottom: 20px;">
              <div class="custom-toggle" [class.active]="form.is_sequential" (click)="form.is_sequential = !form.is_sequential">
                <div class="toggle-track"><div class="toggle-thumb"></div></div>
                <span>{{ 'TEACHER.MUST_BE_SEQUENTIAL' | translate }}</span>
              </div>
              <div class="custom-toggle" [class.active]="form.is_published" (click)="form.is_published = !form.is_published">
                <div class="toggle-track"><div class="toggle-thumb"></div></div>
                <span>{{ 'TEACHER.PUBLISHED' | translate }}</span>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">{{ 'TEACHER.CANCEL' | translate }}</button>
            <button class="btn-primary" (click)="saveLesson()" [disabled]="saving()">
              @if (saving()) { {{ 'TEACHER.SAVING' | translate }}... } @else { {{ 'TEACHER.SAVE' | translate }} }
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page { padding: 2rem; width: 100%; box-sizing: border-box; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 2rem; gap: 1rem;
    }
    .header-left { display: flex; flex-direction: column; gap: 6px; }
    .back-btn {
      display: flex; align-items: center; gap: 5px;
      background: none; border: none; cursor: pointer;
      color: #6366f1; font-size: 0.85rem; font-weight: 600; padding: 0;
    }
    .back-btn:hover { color: #4f46e5; }
    .page-header h1 { font-size: 1.6rem; font-weight: 700; color: #111827; margin: 0 0 2px; }
    .page-header p { color: #6b7280; font-size: 0.875rem; margin: 0; }

    .btn-primary {
      display: flex; align-items: center; gap: 6px;
      padding: 0.65rem 1.25rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 10px; font-weight: 600;
      font-size: 0.9rem; cursor: pointer; transition: opacity 0.2s; white-space: nowrap;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .error-banner {
      background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
      padding: 0.875rem 1rem; border-radius: 10px; margin-bottom: 1.5rem; font-size: 0.9rem;
    }

    /* Skeleton */
    .skeleton-list { display: flex; flex-direction: column; gap: 10px; }
    .skeleton-row {
      background: white; border-radius: 12px; padding: 1rem 1.25rem;
      display: flex; align-items: center; gap: 1rem;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06);
    }
    .skel { background: #e5e7eb; border-radius: 6px; animation: shimmer 1.4s infinite; }
    @keyframes shimmer { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }
    .skel-num { width: 32px; height: 32px; border-radius: 50%; flex-shrink: 0; }
    .skel-content { flex: 1; display: flex; flex-direction: column; gap: 8px; }
    .skel-title { height: 16px; width: 40%; }
    .skel-line { height: 12px; width: 65%; }

    /* Empty */
    .empty-state {
      display: flex; flex-direction: column; align-items: center;
      padding: 4rem 2rem; text-align: center;
    }
    .empty-icon { font-size: 3.5rem; margin-bottom: 1rem; }
    .empty-state h3 { font-size: 1.2rem; font-weight: 700; color: #374151; margin: 0 0 8px; }
    .empty-state p { color: #6b7280; margin: 0 0 1.5rem; }

    /* Lists */
    .lessons-list { display: flex; flex-direction: column; gap: 8px; }
    .children-list { display: flex; flex-direction: column; gap: 4px; }

    /* CDK drag preview */
    .cdk-drag-preview {
      background: white; border-radius: 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.18);
      opacity: 0.95;
    }
    .cdk-drag-animating { transition: transform 200ms cubic-bezier(0,0,0.2,1); }
    .lessons-list.cdk-drop-list-dragging .lesson-row:not(.cdk-drag-placeholder),
    .lessons-list.cdk-drop-list-dragging .topic-block:not(.cdk-drag-placeholder) { transition: transform 200ms cubic-bezier(0,0,0.2,1); }
    .children-list.cdk-drop-list-dragging .stage-row:not(.cdk-drag-placeholder) { transition: transform 200ms cubic-bezier(0,0,0.2,1); }

    /* Drag placeholder */
    .drag-placeholder {
      background: #ede9fe; border: 2px dashed #8b5cf6;
      border-radius: 12px; min-height: 52px; transition: transform 200ms cubic-bezier(0,0,0.2,1);
    }
    .drag-placeholder.sm { min-height: 40px; border-radius: 8px; }

    /* Flat lesson row */
    .lesson-row {
      background: white; border-radius: 12px; padding: 0.875rem 1rem;
      display: flex; align-items: center; justify-content: space-between;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); transition: box-shadow 0.15s;
    }
    .lesson-row:hover { box-shadow: 0 4px 15px rgba(0,0,0,0.1); }

    .lesson-left { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
    .lesson-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

    /* Drag handle */
    .drag-handle {
      color: #c4b5fd; font-size: 1.2rem; cursor: grab; user-select: none;
      padding: 2px 4px; border-radius: 4px; transition: color 0.15s;
    }
    .drag-handle:hover { color: #7c3aed; }
    .drag-handle.sm { font-size: 1rem; }

    .order-badge {
      width: 28px; height: 28px; border-radius: 50%; background: #ede9fe; color: #6d28d9;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.75rem; font-weight: 700; flex-shrink: 0;
    }
    .order-badge.sm { width: 22px; height: 22px; font-size: 0.65rem; }

    .lesson-info { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
    .lesson-title { font-size: 0.9rem; font-weight: 600; color: #111827; }
    .lesson-title.sm { font-size: 0.85rem; }
    .lesson-title:hover { color: #6366f1; }
    .lesson-desc { font-size: 0.78rem; color: #9ca3af; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .badge {
      padding: 2px 10px; border-radius: 100px; font-size: 0.72rem; font-weight: 600; white-space: nowrap;
    }
    .badge-blue { background: #dbeafe; color: #1d4ed8; }
    .badge-green { background: #d1fae5; color: #065f46; }
    .badge-grey { background: #f3f4f6; color: #6b7280; }
    .badge-purple { background: #ede9fe; color: #6d28d9; }

    .action-btn {
      background: none; border: none; cursor: pointer; font-size: 1rem;
      padding: 4px; border-radius: 6px; transition: background 0.15s;
    }
    .action-btn:hover { background: #f3f4f6; }

    /* Tree */
    .topic-block {
      background: white; border-radius: 12px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06); overflow: hidden;
    }
    .topic-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.875rem 1rem; transition: background 0.15s;
    }
    .topic-row:hover { background: #fafafa; }
    .topic-left { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
    .topic-right { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }

    .expand-btn {
      background: none; border: none; cursor: pointer; color: #9ca3af;
      padding: 2px; display: flex; transition: transform 0.2s;
    }
    .expand-btn.expanded { transform: rotate(90deg); }

    .children-area {
      border-top: 1px solid #f3f4f6; padding: 0.5rem 0.75rem 0.75rem; background: #fafafa;
    }
    .children-loading { padding: 0.75rem; color: #9ca3af; font-size: 0.85rem; }

    .stage-row {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.5rem 0.5rem; border-radius: 8px; transition: background 0.15s;
      background: white; margin-bottom: 4px;
      box-shadow: 0 1px 2px rgba(0,0,0,0.04);
    }
    .stage-row:hover { background: #f5f3ff; }
    .stage-left { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
    .stage-right { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

    .stage-label {
      font-size: 0.72rem; font-weight: 700; color: #7c3aed;
      background: #ede9fe; padding: 2px 8px; border-radius: 100px; white-space: nowrap; flex-shrink: 0;
    }

    .indent-btn {
      font-size: 0.85rem; font-weight: 700; color: #6366f1;
      padding: 2px 6px;
    }
    .indent-btn:hover { background: #ede9fe; color: #4f46e5; }

    .add-stage-btn {
      display: flex; align-items: center; gap: 5px; margin-top: 8px; padding: 5px 10px;
      background: none; border: 1.5px dashed #c4b5fd; border-radius: 8px;
      color: #7c3aed; font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: all 0.15s;
    }
    .add-stage-btn:hover { background: #ede9fe; border-color: #8b5cf6; }

    /* Saving indicator */
    .saving-bar {
      position: fixed; top: 0; left: 220px; right: 0; height: 3px;
      background: linear-gradient(90deg, #6366f1, #8b5cf6);
      z-index: 500; animation: progress 1s ease-in-out infinite;
    }
    @keyframes progress { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 200; padding: 1rem;
    }
    .modal {
      background: white; border-radius: 16px; width: 100%; max-width: 500px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.25); animation: slideUp 0.25s ease;
    }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } }
    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid #f3f4f6;
    }
    .modal-header h2 { font-size: 1.05rem; font-weight: 700; color: #111827; margin: 0; }
    .modal-close { background: none; border: none; font-size: 1rem; cursor: pointer; color: #9ca3af; padding: 4px; border-radius: 6px; }
    .modal-close:hover { background: #f3f4f6; color: #374151; }
    .modal-body { padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 0.875rem; }
    .field { display: flex; flex-direction: column; gap: 5px; }
    .field.half { flex: 1; }
    .field-row { display: flex; gap: 1rem; }
    label { font-size: 0.8rem; font-weight: 600; color: #374151; }
    .req { color: #ef4444; }
    input[type="text"], input[type="number"], textarea {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e5e7eb; border-radius: 8px;
      font-size: 0.875rem; outline: none; transition: border-color 0.2s;
      color: #111827; font-family: inherit; width: 100%; box-sizing: border-box;
    }
    input:focus, textarea:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    input.invalid { border-color: #ef4444; }
    textarea { resize: vertical; }
    .field-error { font-size: 0.72rem; color: #ef4444; }
    .checkbox-group { display: flex; gap: 1.5rem; flex-wrap: wrap; margin-top: 0.5rem; }
    
    .custom-toggle {
      display: flex; align-items: center; gap: 10px; cursor: pointer;
      font-size: 0.85rem; font-weight: 500; color: #374151; user-select: none;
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
    .modal-footer { display: flex; justify-content: flex-end; gap: 10px; padding: 1rem 1.5rem; border-top: 1px solid #f3f4f6; }
    .btn-ghost { padding: 0.6rem 1.25rem; background: none; border: 1.5px solid #e5e7eb; border-radius: 8px; font-weight: 600; font-size: 0.875rem; cursor: pointer; color: #374151; transition: all 0.15s; }
    .btn-ghost:hover { background: #f3f4f6; }
    .toast { position: fixed; top: 1.5rem; right: 1.5rem; background: #10b981; color: white; padding: 0.875rem 1.25rem; border-radius: 10px; font-weight: 600; font-size: 0.9rem; box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000; animation: fadeIn 0.3s ease; }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }
  `]
})
export class LessonsPageComponent implements OnInit {
  private lessonService = inject(LessonService);
  private moduleService = inject(ModuleService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private tr = inject(TranslationService);

  moduleId = '';
  module = signal<Module | null>(null);
  lessons = signal<Lesson[]>([]);
  loading = signal(true);
  error = signal('');
  treeMode = signal(false);
  expandedIds = signal<Set<string>>(new Set());
  childrenMap = signal<Record<string, Lesson[]>>({});
  childrenLoading = signal<Set<string>>(new Set());
  reordering = signal(false);

  showModal = signal(false);
  editingLesson = signal<Lesson | null>(null);
  parentIdForCreate = signal<string | null>(null);
  saving = signal(false);
  toast = signal('');
  toastError = signal(false);
  formError = false;

  form = {
    title: '', description: '', order_index: 1,
    is_sequential: false, is_published: false, required_completion_percent: 0,
  };

  ngOnInit() {
    this.moduleId = this.route.snapshot.paramMap.get('moduleId') || '';
    this.moduleService.getOne(this.moduleId).subscribe({ next: (m) => this.module.set(m), error: () => { } });
    this.loadLessons();
  }

  loadLessons() {
    this.loading.set(true);
    this.error.set('');
    this.lessonService.getRootLessons(this.moduleId).subscribe({
      next: (data) => {
        this.lessons.set(data.sort((a, b) => a.order_index - b.order_index));
        this.loading.set(false);
        this.treeMode.set(data.some(l => l.has_children));
        // Ochiq bo'lgan parentlarning childrenini qayta yuklaymiz
        this.expandedIds().forEach(id => this.loadChildren(id));
      },
      error: () => { this.error.set(this.tr.translate('TEACHER.LESSONS_LOAD_ERR')); this.loading.set(false); }
    });
  }

  goBack() { this.router.navigate(['/teacher/dashboard']); }
  goToLesson(id: string) {
    this.router.navigate(['/teacher/lessons', id], {
      queryParams: { moduleId: this.moduleId, moduleName: this.module()?.title || '' }
    });
  }

  // ── Root lessons drag-drop ──────────────────────────────────────
  onRootDrop(event: CdkDragDrop<Lesson[]>) {
    if (event.previousIndex === event.currentIndex) return;

    const arr = [...this.lessons()];
    moveItemInArray(arr, event.previousIndex, event.currentIndex);

    // order_index ni yangilaymiz (1 dan boshlab)
    const updated = arr.map((l, i) => ({ ...l, order_index: i + 1 }));
    this.lessons.set(updated);

    this.saveOrder(updated);
  }

  // ── Child lessons drag-drop ─────────────────────────────────────
  onChildDrop(event: CdkDragDrop<Lesson[]>, parentId: string) {
    if (event.previousIndex === event.currentIndex) return;

    const arr = [...(this.childrenMap()[parentId] || [])];
    moveItemInArray(arr, event.previousIndex, event.currentIndex);

    const updated = arr.map((l, i) => ({ ...l, order_index: i + 1 }));
    this.childrenMap.update(m => ({ ...m, [parentId]: updated }));

    this.saveOrder(updated);
  }

  // ── Tartiblashni backendga saqlash ──────────────────────────────
  private saveOrder(lessons: Lesson[]) {
    this.reordering.set(true);
    let pending = lessons.length;
    let hasError = false;

    lessons.forEach(lesson => {
      this.lessonService.patch(lesson.id, { order_index: lesson.order_index }).subscribe({
        next: () => {
          pending--;
          if (pending === 0) {
            this.reordering.set(false);
            if (!hasError) this.showToast(this.tr.translate('TEACHER.ORDER_SAVED'));
          }
        },
        error: () => {
          pending--;
          hasError = true;
          if (pending === 0) {
            this.reordering.set(false);
            this.showToast(this.tr.translate('TEACHER.ORDER_SAVE_ERR'), true);
          }
        }
      });
    });
  }

  // ── Lessonning root massivdagi indeksi ──────────────────────────
  lessonIndex(id: string): number {
    return this.lessons().findIndex(l => l.id === id);
  }

  // ── Root lessonni oldingi lessonning child'iga aylantirish ──────
  indentLesson(lesson: Lesson) {
    const arr = this.lessons();
    const idx = arr.findIndex(l => l.id === lesson.id);
    if (idx <= 0) return;
    const prevLesson = arr[idx - 1];

    this.lessonService.patch(lesson.id, { parent: prevLesson.id, module: lesson.module }).subscribe({
      next: () => {
        this.showToast(this.tr.translate('TEACHER.MOVED_TO_STAGE'));
        const expanded = new Set(this.expandedIds());
        expanded.add(prevLesson.id);
        this.expandedIds.set(expanded);
        // childrenMap ni yangilaymiz — prevLesson children yuklash
        this.childrenMap.update(m => {
          const copy = { ...m };
          delete copy[prevLesson.id]; // force reload
          return copy;
        });
        this.loadLessons();
      },
      error: (err) => {
        const msg = err?.error ? JSON.stringify(err.error) : this.tr.translate('TEACHER.MOVE_ERR');
        this.showToast(msg, true);
      }
    });
  }

  // ── Child lessonni root darajasiga chiqarish ────────────────────
  deIndentLesson(child: Lesson) {
    const parentId = child.parent!;
    this.lessonService.patch(child.id, { parent: null, module: child.module }).subscribe({
      next: () => {
        this.showToast(this.tr.translate('TEACHER.MOVED_TO_ROOT'));
        this.childrenMap.update(m => {
          const copy = { ...m };
          delete copy[parentId];
          return copy;
        });
        this.loadLessons();
      },
      error: (err) => {
        const msg = err?.error ? JSON.stringify(err.error) : this.tr.translate('TEACHER.MOVE_ERR');
        this.showToast(msg, true);
      }
    });
  }

  toggleExpand(id: string) {
    const expanded = new Set(this.expandedIds());
    if (expanded.has(id)) {
      expanded.delete(id);
    } else {
      expanded.add(id);
      if (!this.childrenMap()[id]) this.loadChildren(id);
    }
    this.expandedIds.set(expanded);
  }

  loadChildren(parentId: string) {
    const loading = new Set(this.childrenLoading());
    loading.add(parentId);
    this.childrenLoading.set(loading);

    this.lessonService.getChildren(parentId).subscribe({
      next: (children) => {
        this.childrenMap.update(m => ({
          ...m, [parentId]: children.sort((a, b) => a.order_index - b.order_index)
        }));
        const l = new Set(this.childrenLoading());
        l.delete(parentId);
        this.childrenLoading.set(l);
      },
      error: () => {
        const l = new Set(this.childrenLoading());
        l.delete(parentId);
        this.childrenLoading.set(l);
      }
    });
  }

  openCreate(parentId: string | null) {
    this.editingLesson.set(null);
    this.parentIdForCreate.set(parentId);
    const nextOrder = parentId
      ? (this.childrenMap()[parentId]?.length || 0) + 1
      : this.lessons().length + 1;
    this.form = { title: '', description: '', order_index: nextOrder, is_sequential: false, is_published: false, required_completion_percent: 0 };
    this.formError = false;
    this.showModal.set(true);
  }

  openEdit(lesson: Lesson) {
    this.editingLesson.set(lesson);
    this.parentIdForCreate.set(null);
    this.form = {
      title: lesson.title, description: lesson.description || '',
      order_index: lesson.order_index, is_sequential: !!lesson.is_sequential,
      is_published: !!lesson.is_published, required_completion_percent: lesson.required_completion_percent,
    };
    this.formError = false;
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveLesson() {
    this.formError = !this.form.title.trim();
    if (this.formError) return;

    const editing = this.editingLesson();
    this.saving.set(true);

    const payload: Partial<Lesson> = {
      title: this.form.title.trim(), description: this.form.description || null,
      order_index: this.form.order_index, is_sequential: this.form.is_sequential,
      is_published: this.form.is_published, required_completion_percent: this.form.required_completion_percent,
    };

    if (editing) {
      this.lessonService.update(editing.id, payload).subscribe({
        next: () => { this.saving.set(false); this.closeModal(); this.showToast(this.tr.translate('TEACHER.LESSON_UPDATED')); this.refreshAfterSave(editing.parent); },
        error: () => { this.saving.set(false); this.showToast(this.tr.translate('TEACHER.UPDATE_ERR'), true); }
      });
    } else {
      const parentId = this.parentIdForCreate();
      this.lessonService.create({ ...payload, module: this.moduleId, parent: parentId || null }).subscribe({
        next: () => {
          this.saving.set(false); this.closeModal(); this.showToast(this.tr.translate('TEACHER.LESSON_CREATED'));
          if (parentId) this.loadChildren(parentId); else this.loadLessons();
        },
        error: () => { this.saving.set(false); this.showToast(this.tr.translate('TEACHER.CREATE_ERR'), true); }
      });
    }
  }

  private refreshAfterSave(parentId: string | null) {
    if (parentId) this.loadChildren(parentId); else this.loadLessons();
  }

  deleteLesson(lesson: Lesson) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE_LESSON').replace('{title}', lesson.title))) return;
    this.lessonService.delete(lesson.id).subscribe({
      next: () => { this.showToast(this.tr.translate('TEACHER.LESSON_DELETED')); this.refreshAfterSave(lesson.parent); if (!lesson.parent) this.loadLessons(); },
      error: () => this.showToast(this.tr.translate('TEACHER.DELETE_ERR'), true)
    });
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
