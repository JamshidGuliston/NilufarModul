import { Component, inject, signal, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, of } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

export interface Student {
  id: string;
  teacher: string;
  teacher_name: string;
  email: string;
  full_name: string;
  avatar: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface StudentForm {
  full_name: string;
  email: string;
  password: string;
  is_active: boolean;
}

@Component({
  selector: 'app-students-page',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <div class="page">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <h1>{{ 'TEACHER.STUDENTS_TITLE' | translate }}</h1>
          <p>{{ 'TEACHER.STUDENTS_SUBTITLE' | translate }}</p>
        </div>
        <button class="btn-primary" (click)="openCreate()">
          <span>+</span> {{ 'TEACHER.NEW_STUDENT' | translate }}
        </button>
      </div>

      <!-- Search -->
      <div class="search-row">
        <div class="search-wrap">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            class="search-input"
            [placeholder]="'TEACHER.SEARCH_STUDENT' | translate"
            [(ngModel)]="searchQuery"
          >
        </div>
      </div>

      <!-- Table -->
      <div class="table-wrap">
        @if (loading()) {
          <table class="table">
            <thead>
              <tr>
                <th>{{ 'TEACHER.AVATAR' | translate }}</th>
                <th>{{ 'TEACHER.FULL_NAME' | translate }}</th>
                <th>{{ 'TEACHER.EMAIL' | translate }}</th>
                <th>{{ 'TEACHER.STATUS' | translate }}</th>
                <th>{{ 'TEACHER.CREATED_AT' | translate }}</th>
                <th>{{ 'TEACHER.ACTIONS' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (s of [1,2,3,4,5]; track s) {
                <tr class="skeleton-row">
                  <td><div class="skel skel-avatar"></div></td>
                  <td><div class="skel skel-text"></div></td>
                  <td><div class="skel skel-text long"></div></td>
                  <td><div class="skel skel-badge"></div></td>
                  <td><div class="skel skel-text"></div></td>
                  <td><div class="skel skel-actions"></div></td>
                </tr>
              }
            </tbody>
          </table>
        } @else if (filteredStudents().length === 0) {
          <div class="empty-state">
            <div class="empty-icon">👥</div>
            @if (searchQuery.length > 0) {
              <h3>{{ 'TEACHER.NOT_FOUND' | translate }}</h3>
              <p>{{ 'TEACHER.SEARCH_NO_RESULTS' | translate }}</p>
            } @else {
              <h3>{{ 'TEACHER.NO_STUDENTS' | translate }}</h3>
              <p>{{ 'TEACHER.NO_STUDENTS_SUB' | translate }}</p>
              <button class="btn-primary" (click)="openCreate()">+ {{ 'TEACHER.ADD_STUDENT' | translate }}</button>
            }
          </div>
        } @else {
          <table class="table">
            <thead>
              <tr>
                <th>{{ 'TEACHER.AVATAR' | translate }}</th>
                <th>{{ 'TEACHER.FULL_NAME' | translate }}</th>
                <th>{{ 'TEACHER.EMAIL' | translate }}</th>
                <th>{{ 'TEACHER.STATUS' | translate }}</th>
                <th>{{ 'TEACHER.CREATED_AT' | translate }}</th>
                <th>{{ 'TEACHER.ACTIONS' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (student of filteredStudents(); track student.id) {
                <tr>
                  <td>
                    <div class="avatar-circle" [style.background]="avatarBg(student.full_name)">
                      {{ initials(student.full_name) }}
                    </div>
                  </td>
                  <td class="name-cell">{{ student.full_name }}</td>
                  <td class="email-cell">{{ student.email }}</td>
                  <td>
                    @if (student.is_active) {
                      <span class="badge badge-active">{{ 'TEACHER.ACTIVE' | translate }}</span>
                    } @else {
                      <span class="badge badge-inactive">{{ 'TEACHER.INACTIVE' | translate }}</span>
                    }
                  </td>
                  <td class="date-cell">{{ formatDate(student.created_at) }}</td>
                  <td>
                    <div class="action-btns">
                      <button class="btn-icon progress-btn" [title]="'TEACHER.VIEW_PROGRESS' | translate" (click)="openProgress(student)">📊</button>
                      <button class="icon-btn edit" (click)="openEdit(student)" [title]="'TEACHER.EDIT' | translate">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </button>
                      <button class="icon-btn delete" (click)="deleteStudent(student)" [title]="'TEACHER.DELETE' | translate">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                          <polyline points="3 6 5 6 21 6"/>
                          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                          <path d="M10 11v6M14 11v6"/>
                          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        }
      </div>
    </div>

    <!-- Progress Modal -->
    @if (selectedStudentForProgress()) {
      <div class="modal-backdrop" (click)="closeProgress()">
        <div class="modal modal-box progress-modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <div>
              <h2>{{ selectedStudentForProgress()!.full_name }}</h2>
              <p style="margin:2px 0 0;font-size:12px;color:#6b7280">{{ selectedStudentForProgress()!.email }} · {{ 'TEACHER.PROGRESS_VIEW' | translate }}</p>
            </div>
            <button class="modal-close" (click)="closeProgress()">✕</button>
          </div>
          <div class="modal-body progress-modal-body">
            @if (loadingProgress()) {
              <div class="prog-loading"><div class="mini-spinner"></div> {{ 'TEACHER.LOADING' | translate }}...</div>
            } @else if (studentAttempts().length === 0) {
              <div class="prog-empty">{{ 'TEACHER.STUDENT_NO_ATTEMPTS' | translate }}</div>
            } @else {
              @for (at of studentAttempts(); track at.id) {
                <div class="attempt-row" [class.expanded]="expandedAttemptId() === at.id">
                  <div class="attempt-head" (click)="toggleAttemptDetail(at.id)">
                    <div class="at-info">
                      <span class="at-title">{{ at.assignment_title }}</span>
                      <span class="at-date">{{ formatDate(at.started_at) }}</span>
                    </div>
                    <div class="at-badges">
                      @if (at.submitted_at) {
                        @if (at.max_score > 0) {
                          <span class="badge-score" [class.pass]="at.is_passed">
                            {{ at.score ?? 0 }}/{{ at.max_score }} ({{ at.percentage | number:'1.0-0' }}%)
                          </span>
                        } @else {
                          <span class="badge-done">✓ {{ 'TEACHER.DONE' | translate }}</span>
                        }
                      } @else {
                        <span class="badge-prog">{{ 'TEACHER.IN_PROGRESS' | translate }}</span>
                      }
                      <span class="expand-icon">{{ expandedAttemptId() === at.id ? '▲' : '▼' }}</span>
                    </div>
                  </div>

                  @if (expandedAttemptId() === at.id) {
                    <div class="attempt-detail">
                      @if (!attemptDetails()[at.id]) {
                        <div class="prog-loading"><div class="mini-spinner"></div> {{ 'TEACHER.LOADING_ANSWERS' | translate }}...</div>
                      } @else {
                        @for (ans of attemptDetails()[at.id].answers; track ans.id) {
                          <div class="ans-row">
                            <div class="ans-q">{{ ans.question }}</div>
                            <div class="ans-val">{{ answerSummary(ans.answer_data) }}</div>
                            <div class="ans-score">
                              @if (ans.is_correct !== null && ans.is_correct !== undefined) {
                                <span [class]="ans.is_correct ? 'correct' : 'wrong'">
                                  {{ ans.is_correct ? '✓' : '✗' }} {{ ans.points_earned }}/{{ ans.points_earned }}
                                </span>
                              } @else if (ans.points_earned > 0) {
                                <span class="manual-score">{{ ans.points_earned }} {{ 'TEACHER.POINTS' | translate }}</span>
                              }
                            </div>
                          </div>
                        }
                        @if (attemptDetails()[at.id].answers?.length === 0) {
                          <p style="color:#94a3b8;font-size:13px;padding:8px 0">{{ 'TEACHER.NO_ANSWERS_SAVED' | translate }}</p>
                        }
                      }
                    </div>
                  }
                </div>
              }
            }
          </div>
        </div>
      </div>
    }

    <!-- Modal -->
    @if (showModal()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingStudent() ? ('TEACHER.EDIT_STUDENT' | translate) : ('TEACHER.ADD_STUDENT' | translate) }}</h2>
            <button class="modal-close" (click)="closeModal()">✕</button>
          </div>

          <div class="modal-body">
            <div class="field">
              <label>{{ 'TEACHER.FULL_NAME' | translate }} <span class="req">*</span></label>
              <input
                type="text"
                [(ngModel)]="form.full_name"
                [placeholder]="'TEACHER.FULL_NAME_PLACEHOLDER' | translate"
                [class.invalid]="formError && !form.full_name.trim()"
              >
              @if (formError && !form.full_name.trim()) {
                <span class="field-error">{{ 'TEACHER.FULL_NAME_REQ' | translate }}</span>
              }
            </div>

            <div class="field">
              <label>{{ 'TEACHER.EMAIL' | translate }} <span class="req">*</span></label>
              <input
                type="email"
                [(ngModel)]="form.email"
                placeholder="email@example.com"
                [class.invalid]="formError && !form.email.trim()"
              >
              @if (formError && !form.email.trim()) {
                <span class="field-error">{{ 'TEACHER.EMAIL_REQ' | translate }}</span>
              }
            </div>

            <div class="field">
              <label>{{ editingStudent() ? ('TEACHER.PASSWORD_OPTIONAL' | translate) : ('TEACHER.PASSWORD_REQ' | translate) }}</label>
              <input
                type="password"
                [(ngModel)]="form.password"
                [placeholder]="'TEACHER.PASSWORD_PLACEHOLDER' | translate"
                [class.invalid]="formError && !editingStudent() && !form.password.trim()"
              >
              @if (formError && !editingStudent() && !form.password.trim()) {
                <span class="field-error">{{ 'TEACHER.PASSWORD_ERR' | translate }}</span>
              }
            </div>

            <div class="field">
              <label class="checkbox-label">
                <input type="checkbox" [(ngModel)]="form.is_active">
                <span>{{ 'TEACHER.ACTIVE_STUDENT' | translate }}</span>
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">{{ 'TEACHER.CANCEL' | translate }}</button>
            <button class="btn-primary" (click)="saveStudent()" [disabled]="saving()">
              @if (saving()) { {{ 'TEACHER.SAVING' | translate }} } @else { {{ 'TEACHER.SAVE' | translate }} }
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page { padding: 2rem; width: 100%; box-sizing: border-box; font-family: 'Inter', sans-serif; }

    /* Header */
    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 1.5rem;
    }
    .page-header h1 { font-size: 1.75rem; font-weight: 700; color: #111827; margin: 0 0 4px; }
    .page-header p { color: #6b7280; font-size: 0.9rem; margin: 0; }

    .btn-primary {
      display: flex; align-items: center; gap: 6px;
      padding: 0.65rem 1.25rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 10px; font-weight: 600;
      font-size: 0.9rem; cursor: pointer; transition: opacity 0.2s; white-space: nowrap;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    /* Search */
    .search-row { margin-bottom: 1.5rem; }
    .search-wrap { position: relative; max-width: 380px; }
    .search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #9ca3af; pointer-events: none; }
    .search-input {
      width: 100%; padding: 0.65rem 0.875rem 0.65rem 2.5rem;
      border: 1.5px solid #e5e7eb; border-radius: 10px;
      font-size: 0.875rem; outline: none; color: #111827;
      font-family: inherit; box-sizing: border-box; background: white;
      transition: border-color 0.2s;
    }
    .search-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }

    /* Table */
    .table-wrap {
      background: white; border-radius: 14px;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06); overflow: hidden;
    }
    .table { width: 100%; border-collapse: collapse; }
    .table thead tr {
      background: #f8fafc; border-bottom: 1px solid #e5e7eb;
    }
    .table th {
      padding: 0.875rem 1rem; text-align: left;
      font-size: 0.78rem; font-weight: 600; color: #6b7280; text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .table tbody tr {
      border-bottom: 1px solid #f3f4f6; transition: background 0.15s;
    }
    .table tbody tr:last-child { border-bottom: none; }
    .table tbody tr:hover { background: #fafafa; }
    .table td { padding: 0.875rem 1rem; vertical-align: middle; }

    .avatar-circle {
      width: 36px; height: 36px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 0.78rem; color: white;
    }

    .name-cell { font-weight: 600; color: #111827; font-size: 0.9rem; }
    .email-cell { color: #6b7280; font-size: 0.875rem; }
    .date-cell { color: #9ca3af; font-size: 0.82rem; }

    .badge {
      display: inline-flex; align-items: center; padding: 3px 10px;
      border-radius: 100px; font-size: 0.72rem; font-weight: 600;
    }
    .badge-active { background: #d1fae5; color: #065f46; }
    .badge-inactive { background: #fee2e2; color: #991b1b; }

    .action-btns { display: flex; gap: 6px; }
    .icon-btn {
      display: flex; align-items: center; justify-content: center;
      width: 32px; height: 32px; border: none; border-radius: 8px;
      cursor: pointer; transition: all 0.15s;
    }
    .icon-btn.edit { background: #ede9fe; color: #6d28d9; }
    .icon-btn.edit:hover { background: #ddd6fe; }
    .icon-btn.delete { background: #fef2f2; color: #dc2626; }
    .icon-btn.delete:hover { background: #fee2e2; }

    /* Empty State */
    .empty-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 5rem 2rem; text-align: center;
    }
    .empty-icon { font-size: 4rem; margin-bottom: 1rem; }
    .empty-state h3 { font-size: 1.3rem; font-weight: 700; color: #374151; margin: 0 0 8px; }
    .empty-state p { color: #6b7280; margin: 0 0 1.5rem; }

    /* Skeleton */
    .skel {
      background: linear-gradient(90deg, #e5e7eb 25%, #f3f4f6 50%, #e5e7eb 75%);
      background-size: 200% 100%; animation: shimmer 1.4s infinite; border-radius: 6px;
    }
    @keyframes shimmer {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
    .skel-avatar { width: 36px; height: 36px; border-radius: 50%; }
    .skel-text { height: 14px; width: 100px; }
    .skel-text.long { width: 160px; }
    .skel-badge { height: 22px; width: 60px; border-radius: 100px; }
    .skel-actions { height: 28px; width: 72px; border-radius: 8px; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 200; padding: 1rem;
    }
    .modal {
      background: white; border-radius: 16px; width: 100%; max-width: 480px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.25); animation: slideUp 0.25s ease;
    }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } }

    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid #f3f4f6;
    }
    .modal-header h2 { font-size: 1.1rem; font-weight: 700; color: #111827; margin: 0; }
    .modal-close {
      background: none; border: none; font-size: 1.1rem; cursor: pointer;
      color: #9ca3af; padding: 4px; border-radius: 6px; line-height: 1;
    }
    .modal-close:hover { background: #f3f4f6; color: #374151; }

    .modal-body { padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }

    .field { display: flex; flex-direction: column; gap: 5px; }
    label { font-size: 0.82rem; font-weight: 600; color: #374151; }
    .req { color: #ef4444; }

    input[type="text"], input[type="email"], input[type="password"] {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-size: 0.9rem; outline: none;
      transition: border-color 0.2s; color: #111827; font-family: inherit;
      width: 100%; box-sizing: border-box;
    }
    input[type="text"]:focus, input[type="email"]:focus, input[type="password"]:focus {
      border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
    }
    input.invalid { border-color: #ef4444; }
    .field-error { font-size: 0.75rem; color: #ef4444; }

    .checkbox-label {
      display: flex; align-items: center; gap: 8px; cursor: pointer;
      font-size: 0.875rem; font-weight: 500; color: #374151;
    }
    .checkbox-label input[type="checkbox"] { width: 16px; height: 16px; accent-color: #6366f1; }

    .modal-footer {
      display: flex; justify-content: flex-end; gap: 10px;
      padding: 1rem 1.5rem; border-top: 1px solid #f3f4f6;
    }
    .btn-ghost {
      padding: 0.6rem 1.25rem; background: none; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-weight: 600; font-size: 0.9rem;
      cursor: pointer; color: #374151; transition: all 0.15s;
    }
    .btn-ghost:hover { background: #f3f4f6; }

    /* Toast */
    .toast {
      position: fixed; top: 1.5rem; right: 1.5rem;
      background: #10b981; color: white; padding: 0.875rem 1.25rem;
      border-radius: 10px; font-weight: 600; font-size: 0.9rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }

    @media (max-width: 768px) {
      .table { font-size: 0.82rem; }
      .table th, .table td { padding: 0.65rem 0.75rem; }
    }

    .btn-icon { display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; border: none; border-radius: 8px; cursor: pointer; background: #ede9fe; transition: all 0.15s; font-size: 14px; }
    .btn-icon:hover { opacity: 0.8; }
    .progress-btn { color: #6366f1 !important; background: #ede9fe; }
    .progress-modal { max-width: 700px; width: 95vw; }
    .progress-modal-body { overflow-y: auto; max-height: calc(85vh - 80px); padding: 0; }
    .prog-loading { display: flex; align-items: center; gap: 10px; padding: 24px; color: #64748b; font-size: 14px; }
    .mini-spinner { width: 18px; height: 18px; border: 2px solid #e2e8f0; border-top-color: #6366f1; border-radius: 50%; animation: shimmer-spin 0.7s linear infinite; flex-shrink: 0; }
    @keyframes shimmer-spin { to { transform: rotate(360deg); } }
    .prog-empty { padding: 32px; text-align: center; color: #94a3b8; font-size: 14px; }
    .attempt-row { border-bottom: 1px solid #f1f5f9; }
    .attempt-head { display: flex; align-items: center; justify-content: space-between; padding: 14px 20px; cursor: pointer; transition: background 0.15s; gap: 12px; }
    .attempt-head:hover { background: #f8fafc; }
    .at-info { flex: 1; min-width: 0; }
    .at-title { display: block; font-size: 14px; font-weight: 600; color: #1e293b; margin-bottom: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .at-date { font-size: 11px; color: #94a3b8; }
    .at-badges { display: flex; align-items: center; gap: 8px; flex-shrink: 0; }
    .badge-score { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: #fee2e2; color: #dc2626; }
    .badge-score.pass { background: #d1fae5; color: #065f46; }
    .badge-done { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: #d1fae5; color: #065f46; }
    .badge-prog { font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px; background: #fef3c7; color: #92400e; }
    .expand-icon { font-size: 10px; color: #94a3b8; }
    .attempt-detail { padding: 0 20px 16px; background: #f8fafc; border-top: 1px solid #e2e8f0; }
    .ans-row { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    .ans-row:last-child { border-bottom: none; }
    .ans-q { width: 180px; min-width: 180px; color: #64748b; font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ans-val { flex: 1; color: #1e293b; line-height: 1.5; word-break: break-word; }
    .ans-score { white-space: nowrap; font-size: 12px; font-weight: 600; }
    .correct { color: #065f46; }
    .wrong { color: #dc2626; }
    .manual-score { color: #6366f1; }
  `]
})
export class StudentsPageComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private tr = inject(TranslationService);

  students = signal<Student[]>([]);
  loading = signal(true);
  showModal = signal(false);
  editingStudent = signal<Student | null>(null);
  saving = signal(false);
  toast = signal('');
  toastError = signal(false);
  formError = false;
  searchQuery = '';

  selectedStudentForProgress = signal<Student | null>(null);
  studentAttempts = signal<any[]>([]);
  loadingProgress = signal(false);
  expandedAttemptId = signal<string | null>(null);
  attemptDetails = signal<Record<string, any>>({});

  form: StudentForm = {
    full_name: '',
    email: '',
    password: '',
    is_active: true,
  };

  filteredStudents = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.students();
    return this.students().filter(s =>
      s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  });

  private avatarColors = [
    '#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#f97316'
  ];

  avatarBg(name: string): string {
    const idx = (name.charCodeAt(0) || 0) % this.avatarColors.length;
    return this.avatarColors[idx];
  }

  initials(name: string): string {
    return name.split(' ').map(w => w[0] || '').join('').toUpperCase().slice(0, 2);
  }

  formatDate(dateStr: string): string {
    const months = [
      this.tr.translate('MONTH.JAN'), this.tr.translate('MONTH.FEB'), this.tr.translate('MONTH.MAR'),
      this.tr.translate('MONTH.APR'), this.tr.translate('MONTH.MAY'), this.tr.translate('MONTH.JUN'),
      this.tr.translate('MONTH.JUL'), this.tr.translate('MONTH.AUG'), this.tr.translate('MONTH.SEP'),
      this.tr.translate('MONTH.OCT'), this.tr.translate('MONTH.NOV'), this.tr.translate('MONTH.DEC')
    ];
    const d = new Date(dateStr);
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  ngOnInit() { this.loadStudents(); }

  loadStudents() {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/students/`).subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : (res.results || []);
        this.students.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.showToast(this.tr.translate('TEACHER.LOAD_STUDENTS_ERR'), true);
        this.loading.set(false);
      }
    });
  }

  openCreate() {
    this.editingStudent.set(null);
    this.form = { full_name: '', email: '', password: '', is_active: true };
    this.formError = false;
    this.showModal.set(true);
  }

  openEdit(student: Student) {
    this.editingStudent.set(student);
    this.form = {
      full_name: student.full_name,
      email: student.email,
      password: '',
      is_active: student.is_active,
    };
    this.formError = false;
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveStudent() {
    const editing = this.editingStudent();
    const isCreate = !editing;

    const nameOk = !!this.form.full_name.trim();
    const emailOk = !!this.form.email.trim();
    const passOk = isCreate ? !!this.form.password.trim() : true;

    this.formError = !nameOk || !emailOk || !passOk;
    if (this.formError) return;

    const teacherId = this.auth.teacher()?.id;
    if (!teacherId) {
      this.showToast(this.tr.translate('TEACHER.NO_TEACHER_INFO'), true);
      return;
    }

    this.saving.set(true);

    if (isCreate) {
      const payload = {
        teacher: teacherId,
        full_name: this.form.full_name.trim(),
        email: this.form.email.trim(),
        password: this.form.password,
        is_active: this.form.is_active,
      };
      this.http.post<Student>(`${environment.apiUrl}/students/`, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.STUDENT_ADDED'));
          this.loadStudents();
        },
        error: (err) => {
          this.saving.set(false);
          this.showToast(this.parseError(err) || this.tr.translate('TEACHER.STUDENT_ADD_ERR'), true);
        }
      });
    } else {
      const payload: any = {
        full_name: this.form.full_name.trim(),
        email: this.form.email.trim(),
        is_active: this.form.is_active,
      };
      if (this.form.password.trim()) {
        payload['password'] = this.form.password.trim();
      }
      this.http.put<Student>(`${environment.apiUrl}/students/${editing!.id}/`, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.STUDENT_UPDATED'));
          this.loadStudents();
        },
        error: (err) => {
          this.saving.set(false);
          this.showToast(this.parseError(err) || this.tr.translate('TEACHER.STUDENT_UPDATE_ERR'), true);
        }
      });
    }
  }

  deleteStudent(student: Student) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE_STUDENT').replace('%s', student.full_name))) return;
    this.http.delete(`${environment.apiUrl}/students/${student.id}/`).subscribe({
      next: () => {
        this.showToast(this.tr.translate('TEACHER.STUDENT_DELETED'));
        this.loadStudents();
      },
      error: () => this.showToast(this.tr.translate('TEACHER.STUDENT_DELETE_ERR'), true)
    });
  }

  openProgress(student: Student) {
    this.selectedStudentForProgress.set(student);
    this.loadingProgress.set(true);
    this.studentAttempts.set([]);
    const base = environment.apiUrl;
    this.http.get<any>(`${base}/attempts/?student_id=${student.id}`)
      .pipe(catchError(() => of([])))
      .subscribe(data => {
        const list = Array.isArray(data) ? data : (data?.results || []);
        this.studentAttempts.set(list.sort((a: any, b: any) =>
          new Date(b.started_at).getTime() - new Date(a.started_at).getTime()
        ));
        this.loadingProgress.set(false);
      });
  }

  closeProgress() {
    this.selectedStudentForProgress.set(null);
    this.studentAttempts.set([]);
    this.expandedAttemptId.set(null);
    this.attemptDetails.set({});
  }

  toggleAttemptDetail(attemptId: string) {
    if (this.expandedAttemptId() === attemptId) {
      this.expandedAttemptId.set(null);
      return;
    }
    this.expandedAttemptId.set(attemptId);
    if (!this.attemptDetails()[attemptId]) {
      const base = environment.apiUrl;
      this.http.get<any>(`${base}/attempts/${attemptId}/`)
        .pipe(catchError(() => of(null)))
        .subscribe(detail => {
          if (detail) {
            this.attemptDetails.update(d => ({ ...d, [attemptId]: detail }));
          }
        });
    }
  }

  answerSummary(answerData: any): string {
    if (!answerData) return '—';
    if (answerData.text) return answerData.text.substring(0, 120) + (answerData.text.length > 120 ? '...' : '');
    if (answerData.selected !== undefined) return String(answerData.selected);
    if (answerData.watched) return `✓ ${this.tr.translate('TEACHER.WATCHED')} (${answerData.percent || 0}%)`;
    if (answerData.read) return `✓ ${this.tr.translate('TEACHER.READ')}`;
    if (answerData.rows) return `${Object.keys(answerData.rows).length} ${this.tr.translate('TEACHER.ROWS_FILLED')}`;
    if (answerData.cells) return this.tr.translate('TEACHER.TABLE_FILLED');
    if (answerData.fields) return `${Object.keys(answerData.fields).length} ${this.tr.translate('TEACHER.FIELDS_FILLED')}`;
    if (answerData.answers) return Array.isArray(answerData.answers) ? answerData.answers.join(', ') : JSON.stringify(answerData.answers).substring(0, 80);
    return JSON.stringify(answerData).substring(0, 80);
  }

  private parseError(err: any): string {
    if (!err.error) return '';
    if (typeof err.error === 'string') return err.error;
    const vals = Object.values(err.error);
    if (vals.length) return String(vals[0]);
    return '';
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3500);
  }
}
