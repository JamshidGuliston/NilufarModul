import { Component, signal, inject, OnInit, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AssignmentService } from '../../core/services/assignment.service';
import { AssignmentPartService } from '../../core/services/assignment-part.service';
import { QuestionService } from '../../core/services/question.service';
import { AssignmentDetail, AssignmentPartDetail, AssignmentType, Question } from '../../core/models/models';
import { RichTextEditorComponent } from '../../shared/rich-text-editor.component';
import { DiscussionChatComponent } from '../discussions/discussion-chat.component';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

interface McqOption { text: string; }
interface EssayRubric { criterion: string; max_points: number; }


@Component({
  selector: 'app-assignment-builder',
  standalone: true,
  imports: [CommonModule, FormsModule, RichTextEditorComponent, DiscussionChatComponent, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <!-- Discussion chat modal -->
    @if (discussionQuestion()) {
      <app-discussion-chat
        [question]="discussionQuestion()!"
        (close)="discussionQuestion.set(null)">
      </app-discussion-chat>
    }

    <!-- Part form modal -->
    @if (showPartForm()) {
      <div class="modal-overlay" (click)="cancelPartForm()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h3>{{ editingPart() ? 'Partni tahrirlash' : 'Yangi part' }}</h3>

          <div class="field">
            <label>Nomi *</label>
            <input type="text" [(ngModel)]="partForm.title" placeholder="Part 1: Listening">
          </div>

          <div class="field">
            <label>Ko'rsatmalar (ixtiyoriy)</label>
            <app-rich-text
              [(value)]="partForm.instructions"
              placeholder="Talabalar uchun yo'riqnoma..."
              minHeight="100px">
            </app-rich-text>
          </div>

          <div class="field">
            <label>Topshiriq turi (ixtiyoriy)</label>
            <select [(ngModel)]="partForm.assignment_type">
              <option value="">— Assignment turidan foydalanish —</option>
              @if (myTypes().length > 0) {
                <optgroup label="Mening turlarim">
                  @for (t of myTypes(); track t.id) {
                    <option [value]="t.id">{{ t.name }}
                      @if (t.grader_type !== 'auto') { ({{ t.grader_type }}) }
                    </option>
                  }
                </optgroup>
              }
              @if (globalTypes().length > 0) {
                <optgroup label="Standart turlar">
                  @for (t of globalTypes(); track t.id) {
                    <option [value]="t.id">{{ t.name }}
                      @if (t.grader_type !== 'auto') { ({{ t.grader_type }}) }
                    </option>
                  }
                </optgroup>
              }
            </select>
            <span class="field-hint">Bo'sh qoldirsangiz — assignmentning umumiy turi qo'llaniladi</span>
          </div>

          <div class="modal-actions">
            <button class="btn-ghost" (click)="cancelPartForm()">Bekor qilish</button>
            <button class="btn-primary" (click)="savePart()" [disabled]="savingPart()">
              @if (savingPart()) { Saqlanmoqda... } @else { Saqlash }
            </button>
          </div>
        </div>
      </div>
    }

    <div class="page">
      <!-- Breadcrumb -->
      <nav class="breadcrumb">
        <span class="bc-item" (click)="router.navigate(['/teacher/dashboard'])">{{ 'TEACHER.MODULES' | translate }}</span>
        @if (moduleName) {
          <span class="bc-sep">›</span>
          <span class="bc-item" (click)="router.navigate(['/teacher/modules', moduleId, 'lessons'])">{{ moduleName }}</span>
        }
        @if (lessonTitle) {
          <span class="bc-sep">›</span>
          <span class="bc-item" (click)="goBack()">{{ lessonTitle }}</span>
        }
        @if (assignment()) {
          <span class="bc-sep">›</span>
          <span class="bc-current">{{ assignment()!.title }}</span>
        }
      </nav>

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <button class="back-btn" (click)="goBack()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
              <polyline points="15 18 9 12 15 6"/>
            </svg>
            {{ 'TEACHER.BACK_TO_LESSON' | translate }}
          </button>
          @if (assignment()) {
            <div>
              <div class="asgn-heading">
                <h1>{{ assignment()!.title }}</h1>
                <span class="badge" [class]="graderClass(assignment()!.assignment_type.grader_type)">
                  {{ assignment()!.assignment_type.name }}
                </span>
              </div>
              <div class="asgn-meta">
                <span>🏆 {{ totalPoints() }} / {{ assignment()!.total_points }} {{ 'TEACHER.POINTS' | translate }}</span>
                <span>📦 {{ assignment()!.parts.length }} {{ 'TEACHER.PART' | translate }}</span>
                <span>❓ {{ totalQuestionsCount() }} {{ 'TEACHER.QUESTIONS_COUNT' | translate }}</span>
                @if (assignment()!.time_limit) {
                  <span>⏱️ {{ assignment()!.time_limit }} {{ 'TEACHER.MINS' | translate }}</span>
                }
              </div>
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
        <div class="skeleton-list">
          @for (s of [1,2,3]; track s) { <div class="skel-card"></div> }
        </div>
      } @else if (assignment()) {

        <!-- Parts -->
        @for (part of assignment()!.parts; track part.id; let pi = $index) {
          <div class="part-section">
            <div class="part-header">
              <div class="part-header-left">
                <span class="part-index">{{ pi + 1 }}</span>
                <div>
                  <span class="part-title">{{ part.title }}</span>
                  @if (part.assignment_type_detail) {
                    <span class="badge badge-sm" [class]="graderClass(part.assignment_type_detail.grader_type)">
                      {{ part.assignment_type_detail.name }}
                    </span>
                  }
                </div>
              </div>
              <div class="part-header-right">
                <span class="part-q-count">{{ part.questions.length }} {{ 'TEACHER.QUESTIONS_COUNT' | translate }}</span>
                <button class="action-btn" [title]="'TEACHER.EDIT' | translate" (click)="editPart(part)">✏️</button>
                <button class="action-btn" [title]="'TEACHER.DELETE' | translate" (click)="deletePart(part)">🗑️</button>
              </div>
            </div>

            @if (part.instructions) {
              <div class="part-instructions" [innerHTML]="part.instructions"></div>
            }

            <!-- Part questions -->
            @if (isRubricDisplay(part.assignment_type_detail || assignment()!.assignment_type) && part.questions.length > 0) {
              <table class="rubric-table">
                <thead><tr><th>Mezon</th><th>Ulush</th><th></th></tr></thead>
                <tbody>
                  @for (q of part.questions; track q.id) {
                    <tr>
                      <td [innerHTML]="q.question_text"></td>
                      <td class="rubric-weight">{{ q.question_data?.weight ?? '' }}%</td>
                      <td class="rubric-actions">
                        <button class="action-btn" (click)="editQuestion(q, part.id)">✏️</button>
                        <button class="action-btn" (click)="deleteQuestion(q)">🗑️</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            } @else {
              <div class="questions-list">
                @for (q of part.questions; track q.id; let qi = $index) {
                  <div class="question-card">
                    <div class="q-header">
                      <span class="q-num">{{ qi + 1 }}</span>
                      <span class="q-text" [innerHTML]="q.question_text || ''"></span>
                      <div class="q-actions">
                      <span class="badge badge-purple">{{ q.points }} {{ 'TEACHER.POINTS' | translate }}</span>
                      @if (isDiscussion(part.assignment_type_detail || assignment()!.assignment_type)) {
                        <button class="action-btn discuss-btn" [title]="'TEACHER.VIEW_DISCUSSION' | translate" (click)="openDiscussion(q)">💬</button>
                      }
                        <button class="action-btn" (click)="editQuestion(q, part.id)">✏️</button>
                        <button class="action-btn" (click)="deleteQuestion(q)">🗑️</button>
                      </div>
                    </div>
                    @if (q.question_data) {
                      <div class="q-preview">{{ previewData(q, part.assignment_type_detail || assignment()!.assignment_type) }}</div>
                    }
                    @if (q.explanation) {
                      <div class="q-explanation">💡 {{ q.explanation }}</div>
                    }
                  </div>
                }
              </div>
            }

            <!-- Add question to this part -->
            @if (!(showForm() && selectedPartId() === part.id)) {
              <button class="add-question-btn" (click)="openForm(part.id)">
                <span>+</span> {{ 'TEACHER.ADD_Q_TO_PART' | translate }}
              </button>
            }

            <!-- Inline question form for this part -->
            @if (showForm() && selectedPartId() === part.id) {
              <div class="question-form-section">
                <ng-container *ngTemplateOutlet="questionFormTpl"></ng-container>
              </div>
            }
          </div>
        }

        <!-- Add Part button -->
        <button class="add-part-btn" (click)="openPartForm()">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          {{ 'TEACHER.ADD_PART' | translate }}
        </button>

        <!-- Partless questions section -->
        <div class="section" [class.section-muted]="assignment()!.parts.length > 0">
          <div class="section-header">
            <h2>
              @if (assignment()!.parts.length > 0) {
                {{ 'TEACHER.UNASSIGNED_QUESTIONS' | translate }}
              } @else {
                {{ 'TEACHER.QUESTIONS' | translate }}
              }
              ({{ assignment()!.questions.length }})
            </h2>
          </div>

          @if (assignment()!.questions.length === 0 && !showForm() && assignment()!.parts.length === 0) {
            <div class="empty-state">
              <span>❓</span>
              <p>Hali savollar yo'q. Part yoki savol qo'shing!</p>
            </div>
          }

          @if (isRubricDisplay(assignment()!.assignment_type) && assignment()!.questions.length > 0) {
            <table class="rubric-table">
              <thead><tr><th>Mezon</th><th>Ulush</th><th></th></tr></thead>
              <tbody>
                @for (q of assignment()!.questions; track q.id) {
                  <tr>
                    <td [innerHTML]="q.question_text"></td>
                    <td class="rubric-weight">{{ q.question_data?.weight ?? '' }}%</td>
                    <td class="rubric-actions">
                      <button class="action-btn" (click)="editQuestion(q, null)">✏️</button>
                      <button class="action-btn" (click)="deleteQuestion(q)">🗑️</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <div class="questions-list">
              @for (q of assignment()!.questions; track q.id; let qi = $index) {
                <div class="question-card">
                  <div class="q-header">
                    <span class="q-num">{{ qi + 1 }}</span>
                    <span class="q-text" [innerHTML]="q.question_text || ''"></span>
                    <div class="q-actions">
                      <span class="badge badge-purple">{{ q.points }} {{ 'TEACHER.POINTS' | translate }}</span>
                      @if (isDiscussion(assignment()!.assignment_type)) {
                        <button class="action-btn discuss-btn" [title]="'TEACHER.VIEW_DISCUSSION' | translate" (click)="openDiscussion(q)">💬</button>
                      }
                      <button class="action-btn" (click)="editQuestion(q, null)">✏️</button>
                      <button class="action-btn" (click)="deleteQuestion(q)">🗑️</button>
                    </div>
                  </div>
                  @if (q.question_data) {
                    <div class="q-preview">{{ previewData(q, assignment()!.assignment_type) }}</div>
                  }
                  @if (q.explanation) {
                    <div class="q-explanation">💡 {{ q.explanation }}</div>
                  }
                </div>
              }
            </div>
          }

          @if (!(showForm() && selectedPartId() === null)) {
            <button class="add-question-btn" (click)="openForm(null)">
              <span>+</span> {{ 'TEACHER.ADD_QUESTION' | translate }}
            </button>
          }

          @if (showForm() && selectedPartId() === null) {
            <div class="question-form-section">
              <ng-container *ngTemplateOutlet="questionFormTpl"></ng-container>
            </div>
          }
        </div>
      }
    </div>

    <!-- Question form template -->
    <ng-template #questionFormTpl>
      <div class="form-header">
        <div>
          <h3>{{ editingQuestion() ? ('TEACHER.EDIT_QUESTION' | translate) : ('TEACHER.NEW_QUESTION' | translate) }}</h3>
          @if (activeTypeName()) {
            <span class="form-type-label">Tur: {{ activeTypeName() }}</span>
          }
        </div>
        <button class="btn-ghost-sm" (click)="cancelForm()">{{ 'TEACHER.CANCEL' | translate }}</button>
      </div>

      <div class="qform">
        <!-- Question text -->
        <div class="field">
          <label>{{ 'TEACHER.QUESTION_TEXT' | translate }}</label>
          <app-rich-text
            [(value)]="qForm.question_text"
            [placeholder]="'TEACHER.QUESTION_TEXT_PLACEHOLDER' | translate"
            minHeight="80px">
          </app-rich-text>
        </div>

        <!-- Type-specific fields -->
        @switch (activeTypeName()) {
          @case ('multiple_choice') {
            <div class="field">
              <label>{{ 'TEACHER.OPTIONS_MINMAX' | translate }}</label>
              <div class="options-list">
                @for (opt of mcqOptions; track $index; let i = $index) {
                  <div class="option-row">
                    <input type="radio" [name]="'mcq_correct'" [value]="i"
                      [(ngModel)]="mcqCorrectIndex" [title]="'TEACHER.CORRECT_ANSWER' | translate">
                    <input type="text" [(ngModel)]="opt.text" [placeholder]="('TEACHER.OPTION' | translate) + ' ' + (i + 1)">
                    @if (mcqOptions.length > 2) {
                      <button class="remove-btn" (click)="removeMcqOption(i)">✕</button>
                    }
                  </div>
                }
              </div>
              @if (mcqOptions.length < 6) {
                <button class="add-opt-btn" (click)="addMcqOption()">{{ 'TEACHER.ADD_OPTION' | translate }}</button>
              }
            </div>
          }

          @case ('true_false') {
            <div class="field">
              <label>{{ 'TEACHER.CORRECT_ANSWER' | translate }}</label>
              <div class="radio-group">
                <label class="radio-label">
                  <input type="radio" [(ngModel)]="tfAnswer" [value]="true" name="tf"> {{ 'TEACHER.YES_TRUE' | translate }}
                </label>
                <label class="radio-label">
                  <input type="radio" [(ngModel)]="tfAnswer" [value]="false" name="tf"> {{ 'TEACHER.NO_FALSE' | translate }}
                </label>
              </div>
            </div>
          }

          @case ('video_watch') {
            <div class="field-row">
              <div class="field full">
                <label>{{ 'TEACHER.VIDEO_URL' | translate }}</label>
                <input type="url" [(ngModel)]="videoUrl" [placeholder]="'TEACHER.VIDEO_URL_PLACEHOLDER' | translate">
              </div>
              <div class="field" style="min-width:140px">
                <label>{{ 'TEACHER.DURATION_MINS' | translate }}</label>
                <input type="number" [(ngModel)]="videoDuration" min="0">
              </div>
            </div>
          }

          @case ('reading') {
            <div class="field">
              <label>{{ 'TEACHER.READING_TEXT' | translate }}</label>
              <app-rich-text
                [(value)]="readingContent"
                [placeholder]="'TEACHER.READING_PLACEHOLDER' | translate"
                minHeight="200px"
                [showWordCount]="true">
              </app-rich-text>
            </div>
          }

          @case ('essay') {
            <div class="field-row">
              <div class="field">
                <label>{{ 'TEACHER.MIN_WORDS' | translate }}</label>
                <input type="number" [(ngModel)]="essayMinWords" min="0">
              </div>
              <div class="field">
                <label>{{ 'TEACHER.MAX_WORDS' | translate }}</label>
                <input type="number" [(ngModel)]="essayMaxWords" min="0">
              </div>
            </div>
            <div class="field">
              <label>{{ 'TEACHER.GRADING_RUBRIC' | translate }}</label>
              @for (r of essayRubric; track $index; let i = $index) {
                <div class="rubric-row">
                  <input type="text" [(ngModel)]="r.criterion" [placeholder]="'TEACHER.CRITERION_NAME' | translate" style="flex:1">
                  <input type="number" [(ngModel)]="r.max_points" [placeholder]="'TEACHER.POINTS_LABEL' | translate" style="width:80px" min="0">
                  <button class="remove-btn" (click)="removeRubric(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addRubric()">{{ 'TEACHER.ADD_CRITERION' | translate }}</button>
            </div>
          }

          @case ('fill_blank') {
            <div class="field">
              <label>{{ 'TEACHER.TEMPLATE_HINT' | translate }}</label>
              <textarea [(ngModel)]="fillBlankTemplate" rows="2"
                [placeholder]="'TEACHER.TEMPLATE_PLACEHOLDER' | translate"></textarea>
            </div>
            <div class="field">
              <label>{{ 'TEACHER.ANSWERS_HINT' | translate }}</label>
              <input type="text" [(ngModel)]="fillBlankAnswers" [placeholder]="'TEACHER.ANSWERS_PLACEHOLDER' | translate">
            </div>
          }

          @case ('short_answer') {
            <div class="field-row">
              <div class="field" style="min-width:140px">
                <label>{{ 'TEACHER.MAX_WORDS' | translate }}</label>
                <input type="number" [(ngModel)]="shortAnswerMaxWords" min="1" max="500">
              </div>
              <div class="field" style="min-width:120px">
                <label>{{ 'TEACHER.LANGUAGE' | translate }}</label>
                <select [(ngModel)]="shortAnswerLanguage">
                  <option value="en">English</option>
                  <option value="uz">O'zbek</option>
                  <option value="ru">Русский</option>
                </select>
              </div>
            </div>
            <div class="field-hint-box">
              AI tomonidan baholanadi. Savol matni yuqorida kiriting.
            </div>
          }

          @case ('matching') {
            <div class="field-hint-box">
              Chap tomon yuqoridagi <strong>Savol matni</strong> maydoniga kiriting (rasm ham qo'ysa bo'ladi).
            </div>
            <div class="field">
              <label>O'ng tomon — to'g'ri javob</label>
              <input type="text" [(ngModel)]="matchingRight"
                placeholder="Masalan: Customs and traditions">
            </div>
            <div class="field">
              <label>Aldovchi variantlar (ixtiyoriy)</label>
              @for (d of matchingDistractors; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="matchingDistractors[i]"
                    placeholder="Noto'g'ri variant {{ i + 1 }}" style="flex:1">
                  <button class="remove-btn" (click)="removeDistractor(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addDistractor()">+ Aldovchi qo'shish</button>
            </div>
          }

          @case ('rubric_display') {
            <div class="field-row">
              <div class="field" style="min-width:160px">
                <label>Ulush (%)</label>
                <input type="number" [(ngModel)]="rubricWeight" min="0" max="100" placeholder="20">
              </div>
            </div>
            <div class="field-hint-box">
              Mezon nomi yuqoridagi "Savol matni" maydoniga kiriting.
            </div>
          }

          @case ('goal_setting') {
            <div class="field">
              <label>Ustun sarlavhasi</label>
              <input type="text" [(ngModel)]="goalColumnLabel" placeholder="SMART goals">
            </div>
            <div class="field">
              <label>Qatorlar</label>
              @for (row of goalRowLabels; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="goalRowLabels[i]"
                    placeholder="Qator {{ i + 1 }}" style="flex:1">
                  <button class="remove-btn" (click)="removeGoalRow(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addGoalRow()">+ Qator qo'shish</button>
            </div>
            <div class="field-hint-box">
              Talaba har bir qatorga maqsadini yozadi. O'qituvchi tekshiradi.
            </div>
          }

          @case ('study_plan') {
            <div class="field-row">
              <div class="field" style="min-width:140px">
                <label>1-ustun sarlavhasi</label>
                <input type="text" [(ngModel)]="planRowLabelHeader" placeholder="Day">
              </div>
            </div>
            <div class="field">
              <label>Qatorlar (1-ustun — belgilangan)</label>
              @for (row of planRowLabels; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="planRowLabels[i]"
                    placeholder="Masalan: Monday" style="flex:1">
                  <button class="remove-btn" (click)="removePlanRow(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addPlanRow()">+ Qator qo'shish</button>
            </div>
            <div class="field">
              <label>Talaba to'ldiriladigan ustunlar</label>
              @for (col of planColumns; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="planColumns[i]"
                    placeholder="Masalan: Study Activities" style="flex:1">
                  <button class="remove-btn" (click)="removePlanColumn(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addPlanColumn()">+ Ustun qo'shish</button>
            </div>
            <div class="field-hint-box">
              Talaba har bir kun uchun ustunlarni to'ldiradi. O'qituvchi tekshiradi.
            </div>
          }

          @case ('project_responsibilities') {
            <div class="field">
              <label>Maydonlar</label>
              @for (f of projFields; track $index; let i = $index) {
                <div style="border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;margin-bottom:8px">
                  <div class="field-row" style="margin-bottom:6px">
                    <div class="field" style="flex:1">
                      <label>Sarlavha</label>
                      <input type="text" [(ngModel)]="f.label" placeholder="Masalan: My role in the group:">
                    </div>
                    <div class="field" style="min-width:120px">
                      <label>Turi</label>
                      <select [(ngModel)]="f.type">
                        <option value="text">Matn (1 qator)</option>
                        <option value="list">Ro'yxat (bullet)</option>
                      </select>
                    </div>
                    @if (f.type === 'list') {
                      <div class="field" style="min-width:80px">
                        <label>Qatorlar</label>
                        <input type="number" [(ngModel)]="f.items" min="1" max="10">
                      </div>
                    }
                    <button class="remove-btn" style="margin-top:20px" (click)="removeProjField(i)">✕</button>
                  </div>
                </div>
              }
              <button class="add-opt-btn" (click)="addProjField()">+ Maydon qo'shish</button>
            </div>
            <div class="field-hint-box">
              Talaba har bir maydonni to'ldiradi. O'qituvchi tekshiradi.
            </div>
          }

          @case ('self_evaluation') {
            <div class="field">
              <label>Ustun variantlari (Yes/Partly/No kabi)</label>
              @for (opt of selfOptions; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="selfOptions[i]"
                    placeholder="Variant {{ i + 1 }}" style="flex:1">
                  <button class="remove-btn" (click)="removeSelfOption(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addSelfOption()">+ Variant qo'shish</button>
            </div>
            <div class="field">
              <label>Bayonotlar (satrlar)</label>
              @for (st of selfStatements; track $index; let i = $index) {
                <div class="pair-row" style="margin-bottom:6px">
                  <input type="text" [(ngModel)]="selfStatements[i]"
                    placeholder="Bayonot {{ i + 1 }}" style="flex:1">
                  <button class="remove-btn" (click)="removeSelfStatement(i)">✕</button>
                </div>
              }
              <button class="add-opt-btn" (click)="addSelfStatement()">+ Bayonot qo'shish</button>
            </div>
            <div class="field-hint-box">
              Talaba har bir bayonot uchun bitta variant tanlaydi. Baholanmaydi — o'z-o'zini baholash.
            </div>
          }

          @default {
            <div class="field-hint-box">
              Bu topshiriq turi uchun maxsus maydon yo'q. Savol matni va ball yetarli.
            </div>
          }
        }

        <!-- Points & explanation -->
        <div class="field-row">
          <div class="field" style="min-width:120px">
            <label>{{ 'TEACHER.POINTS_LABEL' | translate }}</label>
            <input type="number" [(ngModel)]="qForm.points" min="0">
          </div>
          <div class="field full">
            <label>{{ 'TEACHER.EXPLANATION' | translate }}</label>
            <input type="text" [(ngModel)]="qForm.explanation" [placeholder]="'TEACHER.EXPLANATION_PLACEHOLDER' | translate">
          </div>
        </div>

        <div class="form-actions">
          <button class="btn-ghost" (click)="cancelForm()">{{ 'TEACHER.CANCEL' | translate }}</button>
          <button class="btn-primary" (click)="saveQuestion()" [disabled]="savingQ()">
            @if (savingQ()) { {{ 'TEACHER.SAVING' | translate }}... } @else { {{ 'TEACHER.SAVE' | translate }} }
          </button>
        </div>
      </div>
    </ng-template>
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

    /* Header */
    .page-header { margin-bottom: 2rem; }
    .header-left { display: flex; flex-direction: column; gap: 8px; }
    .back-btn {
      display: flex; align-items: center; gap: 5px;
      background: none; border: none; cursor: pointer;
      color: #6366f1; font-size: 0.85rem; font-weight: 600; padding: 0;
    }
    .back-btn:hover { color: #4f46e5; }
    .asgn-heading { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .asgn-heading h1 { font-size: 1.6rem; font-weight: 700; color: #111827; margin: 0; }
    .asgn-meta { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; }
    .asgn-meta span { font-size: 0.875rem; color: #6b7280; }

    /* Badges */
    .badge {
      padding: 2px 10px; border-radius: 100px; font-size: 0.72rem; font-weight: 600; white-space: nowrap;
    }
    .badge-sm { padding: 1px 8px; font-size: 0.68rem; }
    .badge-blue   { background: #dbeafe; color: #1d4ed8; }
    .badge-purple { background: #ede9fe; color: #6d28d9; }
    .badge-green  { background: #d1fae5; color: #065f46; }
    .badge-grey   { background: #f3f4f6; color: #6b7280; }
    .badge-orange { background: #fff7ed; color: #c2410c; }
    .badge-teal   { background: #ccfbf1; color: #0f766e; }

    .error-banner {
      background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
      padding: 0.875rem 1rem; border-radius: 10px; margin-bottom: 1.5rem; font-size: 0.9rem;
    }

    /* Skeleton */
    .skeleton-list { display: flex; flex-direction: column; gap: 10px; }
    .skel-card { height: 120px; background: #e5e7eb; border-radius: 12px; animation: shimmer 1.4s infinite; }
    .skel { background: #e5e7eb; border-radius: 6px; animation: shimmer 1.4s infinite; }
    .skel-h1 { height: 28px; width: 250px; }
    @keyframes shimmer { 0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; } }

    /* Part section */
    .part-section {
      background: white; border-radius: 16px; padding: 0;
      box-shadow: 0 2px 8px rgba(0,0,0,0.07);
      border: 1.5px solid #e0e7ff;
      margin-bottom: 1.25rem; overflow: hidden;
    }
    .part-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 0.875rem 1.25rem;
      background: linear-gradient(135deg, #eef2ff, #f5f3ff);
      border-bottom: 1.5px solid #e0e7ff;
    }
    .part-header-left { display: flex; align-items: center; gap: 10px; }
    .part-index {
      width: 28px; height: 28px; border-radius: 50%;
      background: #6366f1; color: white;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.78rem; font-weight: 700; flex-shrink: 0;
    }
    .part-title { font-size: 0.95rem; font-weight: 700; color: #1e1b4b; margin-right: 8px; }
    .part-header-right { display: flex; align-items: center; gap: 6px; }
    .part-q-count { font-size: 0.8rem; color: #6b7280; margin-right: 4px; }

    .part-instructions {
      padding: 0.625rem 1.25rem;
      background: #fafafa; border-bottom: 1px solid #f3f4f6;
      font-size: 0.82rem; color: #6b7280; line-height: 1.5;
    }

    /* Add part button */
    .add-part-btn {
      display: flex; align-items: center; gap: 8px; width: 100%;
      padding: 0.875rem; margin-bottom: 1.5rem;
      background: none; border: 2px dashed #a5b4fc;
      border-radius: 14px; color: #6366f1; font-size: 0.875rem; font-weight: 600;
      cursor: pointer; justify-content: center; transition: all 0.15s;
    }
    .add-part-btn:hover { background: #eef2ff; border-color: #6366f1; }

    /* Section */
    .section { margin-bottom: 2rem; }
    .section-muted { opacity: 0.85; }
    .section-header {
      display: flex; align-items: center; justify-content: space-between; margin-bottom: 1rem;
    }
    .section-header h2 { font-size: 1rem; font-weight: 700; color: #374151; margin: 0; }

    .empty-state {
      display: flex; flex-direction: column; align-items: center;
      padding: 3rem; text-align: center; color: #9ca3af;
      background: white; border-radius: 12px; border: 1.5px dashed #e5e7eb;
    }
    .empty-state span { font-size: 2.5rem; margin-bottom: 0.5rem; }
    .empty-state p { margin: 0; font-size: 0.9rem; }

    /* Questions list */
    .questions-list { display: flex; flex-direction: column; gap: 8px; padding: 1rem 1.25rem; }

    .question-card {
      background: #f8fafc; border-radius: 10px; padding: 0.875rem;
      border: 1px solid #e5e7eb;
    }
    .q-header { display: flex; align-items: flex-start; gap: 10px; }
    .q-num {
      width: 24px; height: 24px; border-radius: 50%; background: #6366f1; color: white;
      display: flex; align-items: center; justify-content: center;
      font-size: 0.68rem; font-weight: 700; flex-shrink: 0; margin-top: 1px;
    }
    .q-text { flex: 1; font-size: 0.875rem; font-weight: 600; color: #111827; line-height: 1.4; }
    .q-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }

    .action-btn {
      background: none; border: none; cursor: pointer; font-size: 0.85rem;
      padding: 4px 6px; border-radius: 6px; transition: background 0.15s;
    }
    .action-btn:hover { background: #f3f4f6; }
    .discuss-btn:hover { background: #ede9fe; }

    .q-preview {
      margin-top: 6px; padding: 6px 10px;
      background: white; border-radius: 6px; border: 1px solid #f3f4f6;
      font-size: 0.78rem; color: #6b7280; font-family: monospace;
      white-space: pre-wrap; max-height: 80px; overflow-y: auto;
    }
    .q-explanation { margin-top: 5px; font-size: 0.76rem; color: #059669; }

    .add-question-btn {
      display: flex; align-items: center; gap: 6px; width: calc(100% - 2.5rem);
      margin: 0 1.25rem 1rem; padding: 0.75rem;
      background: none; border: 2px dashed #c4b5fd; border-radius: 10px;
      color: #7c3aed; font-size: 0.85rem; font-weight: 600;
      cursor: pointer; justify-content: center; transition: all 0.15s;
    }
    .add-question-btn:hover { background: #ede9fe; border-color: #8b5cf6; }

    /* Question form */
    .question-form-section {
      margin: 0 1.25rem 1.25rem;
      background: white; border-radius: 12px; padding: 1.25rem;
      box-shadow: 0 2px 12px rgba(99,102,241,0.1);
      border: 1.5px solid #e0e7ff;
    }
    .form-header {
      display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.25rem;
    }
    .form-header h3 { font-size: 1rem; font-weight: 700; color: #111827; margin: 0 0 3px; }
    .form-type-label { font-size: 0.75rem; color: #6366f1; font-weight: 600; }

    .qform { display: flex; flex-direction: column; gap: 1rem; }

    .field { display: flex; flex-direction: column; gap: 5px; }
    .field.full { flex: 1; }
    .field-row { display: flex; gap: 1rem; align-items: flex-start; flex-wrap: wrap; }
    label { font-size: 0.8rem; font-weight: 600; color: #374151; }
    .field-hint { font-size: 0.75rem; color: #9ca3af; margin-top: 2px; }
    .field-hint-box {
      background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 8px;
      padding: 0.75rem; font-size: 0.82rem; color: #6b7280;
    }

    input[type="text"], input[type="url"], input[type="number"], textarea, select {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-size: 0.875rem; outline: none;
      transition: border-color 0.2s; color: #111827; font-family: inherit;
      width: 100%; box-sizing: border-box; background: white;
    }
    input:focus, textarea:focus, select:focus {
      border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
    }
    textarea { resize: vertical; }
    select { appearance: auto; cursor: pointer; }

    .options-list { display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
    .option-row { display: flex; align-items: center; gap: 8px; }
    .option-row input[type="radio"] { flex-shrink: 0; accent-color: #6366f1; }
    .option-row input[type="text"] { flex: 1; }

    .radio-group { display: flex; gap: 1.5rem; }
    .radio-label { display: flex; align-items: center; gap: 7px; font-size: 0.875rem; cursor: pointer; }
    .radio-label input[type="radio"] { accent-color: #6366f1; }

    .rubric-row { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
    .rubric-table {
      width: 100%; border-collapse: collapse; margin: 8px 0 4px;
      font-size: 0.9rem;
    }
    .rubric-table th {
      background: #f3f4f6; color: #374151; font-weight: 600;
      padding: 8px 12px; text-align: left; font-size: 0.78rem;
      text-transform: uppercase; letter-spacing: 0.4px;
      border-bottom: 2px solid #e5e7eb;
    }
    .rubric-table td { padding: 8px 12px; border-bottom: 1px solid #f3f4f6; color: #374151; }
    .rubric-table tr:last-child td { border-bottom: none; }
    .rubric-table tr:hover td { background: #f9fafb; }
    .rubric-weight { font-weight: 700; color: #6366f1; width: 80px; }
    .rubric-actions { width: 72px; text-align: right; }
    .pair-row { display: flex; gap: 8px; align-items: center; margin-bottom: 6px; }
    .pair-row input[type="text"] { flex: 1; }
    .pair-arrow { color: #9ca3af; font-size: 1.2rem; flex-shrink: 0; }

    .add-opt-btn {
      display: inline-flex; align-items: center; gap: 5px;
      padding: 5px 10px; background: none;
      border: 1.5px dashed #c4b5fd; border-radius: 7px;
      color: #7c3aed; font-size: 0.78rem; font-weight: 600;
      cursor: pointer; transition: all 0.15s; margin-top: 4px;
    }
    .add-opt-btn:hover { background: #ede9fe; }

    .remove-btn {
      background: none; border: none; cursor: pointer; color: #ef4444;
      font-size: 0.85rem; padding: 4px; border-radius: 5px; flex-shrink: 0;
    }
    .remove-btn:hover { background: #fef2f2; }

    .form-actions {
      display: flex; justify-content: flex-end; gap: 10px;
      padding-top: 1rem; border-top: 1px solid #f3f4f6;
    }

    .btn-primary {
      padding: 0.65rem 1.5rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 8px; font-weight: 600;
      font-size: 0.9rem; cursor: pointer; transition: opacity 0.2s;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-ghost {
      padding: 0.65rem 1.25rem; background: none; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-weight: 600; font-size: 0.875rem;
      cursor: pointer; color: #374151; transition: all 0.15s;
    }
    .btn-ghost:hover { background: #f3f4f6; }

    .btn-ghost-sm {
      padding: 0.4rem 0.875rem; background: none; border: 1.5px solid #e5e7eb;
      border-radius: 7px; font-weight: 600; font-size: 0.8rem;
      cursor: pointer; color: #374151; white-space: nowrap;
    }

    /* Modal */
    .modal-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      display: flex; align-items: center; justify-content: center; z-index: 500;
    }
    .modal {
      background: white; border-radius: 16px; padding: 1.75rem;
      width: 100%; max-width: 480px; box-shadow: 0 20px 60px rgba(0,0,0,0.2);
      display: flex; flex-direction: column; gap: 1rem;
    }
    .modal h3 { font-size: 1.1rem; font-weight: 700; color: #111827; margin: 0; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 0.5rem; }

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
export class AssignmentBuilderComponent implements OnInit {
  private assignmentService = inject(AssignmentService);
  private partService = inject(AssignmentPartService);
  private questionService = inject(QuestionService);
  private route = inject(ActivatedRoute);
  router = inject(Router);
  private tr = inject(TranslationService);

  assignmentId = '';
  moduleId = '';
  moduleName = '';
  lessonId = '';
  lessonTitle = '';
  assignment = signal<AssignmentDetail | null>(null);
  allTypes = signal<AssignmentType[]>([]);
  myTypes = computed(() => this.allTypes().filter(t => t.teacher != null));
  globalTypes = computed(() => this.allTypes().filter(t => t.teacher == null));
  loading = signal(true);
  error = signal('');
  toast = signal('');
  toastError = signal(false);
  discussionQuestion = signal<Question | null>(null);

  // Part form
  showPartForm = signal(false);
  editingPart = signal<AssignmentPartDetail | null>(null);
  savingPart = signal(false);
  partForm = { title: '', instructions: '', assignment_type: '' };

  // Question form
  showForm = signal(false);
  editingQuestion = signal<Question | null>(null);
  savingQ = signal(false);
  selectedPartId = signal<string | null>(null);

  qForm = { question_text: '', points: 1, explanation: '' };
  mcqOptions: McqOption[] = [{ text: '' }, { text: '' }];
  mcqCorrectIndex = 0;
  tfAnswer = true;
  videoUrl = ''; videoDuration = 0;
  readingContent = ''; readingWordCount = 0;
  essayMinWords = 100; essayMaxWords = 500;
  essayRubric: EssayRubric[] = [{ criterion: '', max_points: 10 }];
  fillBlankTemplate = ''; fillBlankAnswers = '';
  matchingRight = '';
  matchingDistractors: string[] = [];
  shortAnswerMaxWords = 50;
  shortAnswerLanguage = 'en';
  rubricWeight = 20;
  goalColumnLabel = 'SMART goals';
  goalRowLabels: string[] = ['', '', '', ''];
  planRowLabelHeader = 'Day';
  planRowLabels: string[] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  planColumns: string[] = ['Study Activities', 'Time', 'Notes'];
  selfOptions: string[] = ['Yes', 'Partly', 'No'];
  selfStatements: string[] = [''];
  projFields: { label: string; type: 'text' | 'list'; items: number }[] = [
    { label: 'My role in the group:', type: 'text', items: 1 },
    { label: 'Tasks I will complete:', type: 'list', items: 3 },
  ];

  totalPoints = computed(() => {
    const a = this.assignment();
    if (!a) return 0;
    const partQs = a.parts.flatMap(p => p.questions);
    return [...partQs, ...a.questions].reduce((s, q) => s + q.points, 0);
  });

  totalQuestionsCount = computed(() => {
    const a = this.assignment();
    if (!a) return 0;
    return a.parts.reduce((s, p) => s + p.questions.length, 0) + a.questions.length;
  });

  /** Faol savol formi uchun tur nomi */
  activeTypeName = computed(() => {
    const a = this.assignment();
    if (!a) return '';
    const partId = this.selectedPartId();
    if (partId) {
      const part = a.parts.find(p => p.id === partId);
      if (part?.assignment_type_detail) return part.assignment_type_detail.name.toLowerCase();
    }
    return a.assignment_type.name.toLowerCase();
  });

  ngOnInit() {
    this.assignmentId = this.route.snapshot.paramMap.get('assignmentId') || '';
    this.moduleId = this.route.snapshot.queryParamMap.get('moduleId') || '';
    this.moduleName = this.route.snapshot.queryParamMap.get('moduleName') || '';
    this.lessonId = this.route.snapshot.queryParamMap.get('lessonId') || '';
    this.lessonTitle = this.route.snapshot.queryParamMap.get('lessonTitle') || '';
    this.loadAll();
    this.assignmentService.getTypes().subscribe(t => this.allTypes.set(t));
  }

  loadAll() {
    this.loading.set(true);
    this.assignmentService.getDetail(this.assignmentId).subscribe({
      next: (a) => { this.assignment.set(a); this.loading.set(false); },
      error: () => { this.error.set(this.tr.translate('TEACHER.ASSIGNMENT_LOAD_ERR')); this.loading.set(false); }
    });
  }

  goBack() {
    const a = this.assignment();
    const lid = this.lessonId || a?.lesson;
    if (lid) {
      this.router.navigate(['/teacher/lessons', lid], {
        queryParams: { moduleId: this.moduleId, moduleName: this.moduleName }
      });
    } else {
      this.router.navigate(['/teacher/dashboard']);
    }
  }

  // ─── Part management ─────────────────────────────────────────────────────────

  openPartForm() {
    this.editingPart.set(null);
    this.partForm = { title: '', instructions: '', assignment_type: '' };
    this.showPartForm.set(true);
  }

  editPart(part: AssignmentPartDetail) {
    this.editingPart.set(part);
    this.partForm = {
      title: part.title,
      instructions: part.instructions || '',
      assignment_type: part.assignment_type || '',
    };
    this.showPartForm.set(true);
  }

  cancelPartForm() { this.showPartForm.set(false); this.editingPart.set(null); }

  savePart() {
    if (!this.partForm.title.trim()) { this.showToast('Part nomi kerak!', true); return; }
    this.savingPart.set(true);

    const payload: any = {
      assignment: this.assignmentId,
      title: this.partForm.title.trim(),
      instructions: this.partForm.instructions.trim() || null,
      assignment_type: this.partForm.assignment_type || null,
      order_index: this.editingPart()?.order_index ?? (this.assignment()?.parts.length ?? 0),
    };

    const editing = this.editingPart();
    const req = editing
      ? this.partService.update(editing.id, payload)
      : this.partService.create(payload);

    req.subscribe({
      next: () => {
        this.savingPart.set(false);
        this.cancelPartForm();
        this.showToast(editing ? 'Part yangilandi!' : 'Part qo\'shildi!');
        this.loadAll();
      },
      error: () => { this.savingPart.set(false); this.showToast('Xatolik yuz berdi!', true); }
    });
  }

  deletePart(part: AssignmentPartDetail) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE_PART').replace('{title}', part.title))) return;
    this.partService.delete(part.id).subscribe({
      next: () => { this.showToast(this.tr.translate('TEACHER.PART_DELETED')); this.loadAll(); },
      error: () => this.showToast(this.tr.translate('TEACHER.DELETE_ERR'), true)
    });
  }

  // ─── Question management ──────────────────────────────────────────────────────

  openForm(partId: string | null) {
    this.editingQuestion.set(null);
    this.selectedPartId.set(partId);
    this.qForm = { question_text: '', points: 1, explanation: '' };
    this.resetTypeFields();
    this.showForm.set(true);
  }

  editQuestion(q: Question, partId: string | null) {
    this.editingQuestion.set(q);
    this.selectedPartId.set(partId);
    this.qForm = { question_text: q.question_text, points: q.points, explanation: q.explanation || '' };
    this.loadTypeFields(q);
    this.showForm.set(true);
  }

  cancelForm() { this.showForm.set(false); this.editingQuestion.set(null); }

  private resetTypeFields() {
    this.mcqOptions = [{ text: '' }, { text: '' }];
    this.mcqCorrectIndex = 0;
    this.tfAnswer = true;
    this.videoUrl = ''; this.videoDuration = 0;
    this.readingContent = ''; this.readingWordCount = 0;
    this.essayMinWords = 100; this.essayMaxWords = 500;
    this.essayRubric = [{ criterion: '', max_points: 10 }];
    this.fillBlankTemplate = ''; this.fillBlankAnswers = '';
    this.matchingRight = ''; this.matchingDistractors = [];
    this.shortAnswerMaxWords = 50; this.shortAnswerLanguage = 'en';
    this.rubricWeight = 20;
    this.goalColumnLabel = 'SMART goals'; this.goalRowLabels = ['', '', '', ''];
    this.planRowLabelHeader = 'Day';
    this.planRowLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    this.planColumns = ['Study Activities', 'Time', 'Notes'];
    this.projFields = [
      { label: 'My role in the group:', type: 'text', items: 1 },
      { label: 'Tasks I will complete:', type: 'list', items: 3 },
    ];
    this.selfOptions = ['Yes', 'Partly', 'No'];
    this.selfStatements = [''];
  }

  private loadTypeFields(q: Question) {
    const type = this.activeTypeName();
    const data = q.question_data || {};
    if (type === 'multiple_choice') {
      this.mcqOptions = (data.options || ['']).map((o: string) => ({ text: o }));
      if (this.mcqOptions.length < 2) this.mcqOptions.push({ text: '' });
      this.mcqCorrectIndex = typeof q.correct_answer === 'number' ? q.correct_answer
        : this.mcqOptions.findIndex(o => o.text === q.correct_answer);
    } else if (type === 'true_false') {
      this.tfAnswer = q.correct_answer === true || q.correct_answer === 'true';
    } else if (type === 'video_watch') {
      this.videoUrl = data.video_url || ''; this.videoDuration = data.duration_minutes || 0;
    } else if (type === 'reading') {
      this.readingContent = data.content || ''; this.readingWordCount = data.word_count || 0;
    } else if (type === 'essay') {
      this.essayMinWords = data.min_words || 100; this.essayMaxWords = data.max_words || 500;
      this.essayRubric = data.rubric || [{ criterion: '', max_points: 10 }];
    } else if (type === 'fill_blank') {
      this.fillBlankTemplate = data.template || '';
      this.fillBlankAnswers = Array.isArray(q.correct_answer) ? q.correct_answer.join(', ') : (q.correct_answer || '');
    } else if (type === 'matching') {
      this.matchingRight = typeof q.correct_answer === 'string' ? q.correct_answer : (q.correct_answer?.[0] || '');
      this.matchingDistractors = data.distractors || [];
    } else if (type === 'short_answer') {
      this.shortAnswerMaxWords = data.max_words || 50;
      this.shortAnswerLanguage = data.language || 'en';
    } else if (type === 'rubric_display') {
      this.rubricWeight = data.weight ?? 20;
    } else if (type === 'goal_setting') {
      this.goalColumnLabel = data.column_label || 'SMART goals';
      this.goalRowLabels = data.row_labels || ['', '', '', ''];
    } else if (type === 'study_plan') {
      this.planRowLabelHeader = data.row_label_header || 'Day';
      this.planRowLabels = data.row_labels || ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      this.planColumns = data.columns || ['Study Activities', 'Time', 'Notes'];
    } else if (type === 'project_responsibilities') {
      this.projFields = data.fields || [
        { label: 'My role in the group:', type: 'text', items: 1 },
        { label: 'Tasks I will complete:', type: 'list', items: 3 },
      ];
    } else if (type === 'self_evaluation') {
      this.selfOptions = data.options || ['Yes', 'Partly', 'No'];
      this.selfStatements = data.statements || [''];
    }
  }

  addMcqOption() { if (this.mcqOptions.length < 6) this.mcqOptions.push({ text: '' }); }
  removeMcqOption(i: number) {
    this.mcqOptions.splice(i, 1);
    if (this.mcqCorrectIndex >= this.mcqOptions.length) this.mcqCorrectIndex = 0;
  }
  addRubric() { this.essayRubric.push({ criterion: '', max_points: 10 }); }
  removeRubric(i: number) { this.essayRubric.splice(i, 1); }
  addDistractor() { this.matchingDistractors.push(''); }
  removeDistractor(i: number) { this.matchingDistractors.splice(i, 1); }
  addGoalRow() { this.goalRowLabels.push(''); }
  removeGoalRow(i: number) { this.goalRowLabels.splice(i, 1); }
  addPlanRow() { this.planRowLabels.push(''); }
  removePlanRow(i: number) { this.planRowLabels.splice(i, 1); }
  addPlanColumn() { this.planColumns.push(''); }
  removePlanColumn(i: number) { this.planColumns.splice(i, 1); }
  addProjField() { this.projFields.push({ label: '', type: 'text', items: 1 }); }
  removeProjField(i: number) { this.projFields.splice(i, 1); }
  addSelfOption() { this.selfOptions.push(''); }
  removeSelfOption(i: number) { this.selfOptions.splice(i, 1); }
  addSelfStatement() { this.selfStatements.push(''); }
  removeSelfStatement(i: number) { this.selfStatements.splice(i, 1); }

  private buildQuestionData(): { data: any; correct: any } {
    const type = this.activeTypeName();
    switch (type) {
      case 'multiple_choice':
        return { data: { options: this.mcqOptions.map(o => o.text) }, correct: this.mcqCorrectIndex };
      case 'true_false':
        return { data: {}, correct: this.tfAnswer };
      case 'video_watch':
        return { data: { video_url: this.videoUrl, duration_minutes: this.videoDuration }, correct: null };
      case 'reading':
        return { data: { content: this.readingContent, word_count: this.readingWordCount }, correct: null };
      case 'essay':
        return { data: { min_words: this.essayMinWords, max_words: this.essayMaxWords, rubric: this.essayRubric }, correct: null };
      case 'fill_blank':
        return { data: { template: this.fillBlankTemplate }, correct: this.fillBlankAnswers.split(',').map(s => s.trim()).filter(Boolean) };
      case 'matching':
        return { data: { distractors: this.matchingDistractors }, correct: this.matchingRight };
      case 'short_answer':
        return { data: { max_words: this.shortAnswerMaxWords, language: this.shortAnswerLanguage }, correct: null };
      case 'rubric_display':
        return { data: { weight: this.rubricWeight }, correct: null };
      case 'goal_setting':
        return { data: { column_label: this.goalColumnLabel, row_labels: this.goalRowLabels.filter(r => r.trim()) }, correct: null };
      case 'study_plan':
        return { data: { row_label_header: this.planRowLabelHeader, row_labels: this.planRowLabels.filter(r => r.trim()), columns: this.planColumns.filter(c => c.trim()) }, correct: null };
      case 'project_responsibilities':
        return { data: { fields: this.projFields.filter(f => f.label.trim()) }, correct: null };
      case 'self_evaluation':
        return { data: { options: this.selfOptions.filter(o => o.trim()), statements: this.selfStatements.filter(s => s.trim()) }, correct: null };
      default:
        return { data: {}, correct: null };
    }
  }

  saveQuestion() {
    this.savingQ.set(true);
    const { data, correct } = this.buildQuestionData();
    const editing = this.editingQuestion();
    const partId = this.selectedPartId();

    const partQuestions = partId
      ? (this.assignment()?.parts.find(p => p.id === partId)?.questions ?? [])
      : (this.assignment()?.questions ?? []);

    const payload: Partial<Question> = {
      assignment: this.assignmentId,
      part: partId,
      question_text: this.qForm.question_text,
      question_data: data,
      correct_answer: correct,
      points: this.qForm.points,
      order_index: editing ? editing.order_index : partQuestions.length + 1,
      explanation: this.qForm.explanation,
    };

    const req = editing
      ? this.questionService.update(editing.id, payload)
      : this.questionService.create(payload);

    req.subscribe({
      next: () => {
        this.savingQ.set(false);
        this.cancelForm();
        this.showToast(editing ? 'Savol yangilandi!' : 'Savol qo\'shildi!');
        this.loadAll();
      },
      error: () => { this.savingQ.set(false); this.showToast('Xatolik yuz berdi!', true); }
    });
  }

  deleteQuestion(q: Question) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE_QUESTION'))) return;
    this.questionService.delete(q.id).subscribe({
      next: () => { this.showToast(this.tr.translate('TEACHER.QUESTION_DELETED')); this.loadAll(); },
      error: () => this.showToast(this.tr.translate('TEACHER.DELETE_ERR'), true)
    });
  }

  isDiscussion(type: AssignmentType | null): boolean {
    return (type?.name || '').toLowerCase().includes('discussion');
  }

  isRubricDisplay(type: AssignmentType | null): boolean {
    return (type?.name || '') === 'rubric_display';
  }

  openDiscussion(q: Question) {
    this.discussionQuestion.set(q);
  }

  stripHtml(html: string | null): string {
    return (html || '').replace(/<[^>]*>/g, '').trim();
  }

  previewData(q: Question, type: AssignmentType | null): string {
    try {
      const d = q.question_data;
      if (!d || Object.keys(d).length === 0) return '';
      const t = (type?.name || '').toLowerCase();
      if (t === 'multiple_choice' && d.options)
        return d.options.map((o: string, i: number) => `${i + 1}. ${this.stripHtml(o)}`).join('  |  ');
      if (t === 'matching') {
        const parts: string[] = [];
        if (q.correct_answer) parts.push(`→ ${q.correct_answer}`);
        const distractors: string[] = d.distractors || [];
        if (distractors.length) parts.push(`Aldovchilar: ${distractors.join(', ')}`);
        return parts.join('   ');
      }
      if (t === 'fill_blank' && d.template) return this.stripHtml(d.template);
      if (t === 'short_answer') return `Maks ${d.max_words || 50} so'z · AI baholaydi`;
      if (t === 'rubric_display') return d.weight != null ? `${d.weight}%` : '';
      if (t === 'video_watch' && d.video_url) return d.video_url;
      if (t === 'reading' && d.content) {
        const plain = this.stripHtml(d.content);
        return plain.substring(0, 120) + (plain.length > 120 ? '...' : '');
      }
      return JSON.stringify(d).substring(0, 120);
    } catch { return ''; }
  }

  graderClass(type: string): string {
    const map: Record<string, string> = {
      auto: 'badge-blue', ai: 'badge-purple', teacher: 'badge-orange',
      peer: 'badge-teal', self: 'badge-green', none: 'badge-grey'
    };
    return map[type] || 'badge-grey';
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
