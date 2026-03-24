import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { catchError, of, forkJoin, switchMap, from, concatMap, toArray, Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { DiscussionService } from '../../core/services/discussion.service';
import { GeminiService } from '../../core/services/gemini.service';
import { AssignmentDetail, AssignmentPartDetail, Question, AssignmentAttempt, QuestionAnswer, DiscussionMessage } from '../../core/models/models';

type Phase = 'loading' | 'intro' | 'doing' | 'submitted' | 'review' | 'error';

interface BreadcrumbItem { label: string; url?: string; }

@Component({
  selector: 'app-student-assignment',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <main class="page">
      <header class="page-header">
        <button class="back-btn" (click)="goBack()">{{ 'STUDENT.BACK' | translate }}</button>
        <div class="header-title">
          @if (breadcrumbs().length > 0) {
            <nav class="breadcrumb">
              @for (crumb of breadcrumbs(); track $index; let last = $last) {
                @if (!last) {
                  <span class="bc-item bc-link" (click)="navigateCrumb(crumb)">{{ crumb.label }}</span>
                  <span class="bc-sep">›</span>
                } @else {
                  <span class="bc-item bc-current">{{ crumb.label }}</span>
                }
              }
            </nav>
          }
          <h1>{{ assignment()?.title || ('STUDENT.ASSIGNMENT.DEFAULT_TITLE' | translate) }}</h1>
          @if (attempt() && !attempt()!.submitted_at && assignment()?.time_limit) {
            <span class="timer" [class.urgent]="timeLeft() < 60">⏱ {{ formatTime(timeLeft()) }}</span>
          }
        </div>
        <div class="avatar">{{ initials() }}</div>
      </header>

      <div class="content">

        @switch (phase()) {
          @case ('loading') {
            <div class="loading"><div class="spinner"></div><p>{{ 'STUDENT.LOADING' | translate }}</p></div>
          }
          @case ('error') {
            <div class="empty"><p>{{ 'STUDENT.ASSIGNMENT.LOAD_ERROR' | translate }}</p><button class="btn-primary" (click)="goBack()">{{ 'STUDENT.BACK' | translate }}</button></div>
          }
          @case ('intro') {
            <div class="intro-card">
              <div class="intro-icon">📝</div>
              <h2>{{ assignment()!.title }}</h2>
              @if (assignment()!.description) {
                <p class="intro-desc" [innerHTML]="safe(assignment()!.description!)"></p>
              }
              <div class="intro-meta">
                @if (assignment()!.total_points > 0 && showPointsFor(assignment()!.assignment_type.name)) {
                  <div class="meta-item"><span class="meta-label">{{ 'STUDENT.ASSIGNMENT.META_POINTS' | translate }}</span><span class="meta-val">{{ assignment()!.total_points }}</span></div>
                }
                @if (assignment()!.time_limit) {
                  <div class="meta-item"><span class="meta-label">{{ 'STUDENT.ASSIGNMENT.META_TIME' | translate }}</span><span class="meta-val">{{ assignment()!.time_limit }} min</span></div>
                }
                <div class="meta-item"><span class="meta-label">{{ 'STUDENT.ASSIGNMENT.META_QUESTIONS' | translate }}</span><span class="meta-val">{{ totalQuestions() }}</span></div>
              </div>
              <button class="btn-primary" (click)="startAttempt()">{{ 'STUDENT.ASSIGNMENT.BTN_START' | translate }}</button>
            </div>
          }
          @case ('doing') {
            @if (aiGrading()) {
              <div class="ai-grading-overlay">
                <div class="ai-grading-card">
                  <div class="spinner"></div>
                  <h3 style="margin-top:16px;color:#fff;text-align:center;">AI tekshiruvidan o'tkazilmoqda...</h3>
                  <p style="color:#cbd5e1;text-align:center;font-size:14px;max-width:300px;">
                    Sizning javoblaringiz AI tomonidan ob'ektiv ravishda baholanmoqda, iltimos kuting.
                  </p>
                </div>
              </div>
            }
            <div class="doing-wrap">
              <div class="top-progress">
                <div class="top-progress-fill" [style.width.%]="answeredPct()"></div>
              </div>
              <div class="progress-info">
                <span>{{ answeredCount() }} / {{ totalQuestions() }} {{ 'STUDENT.ASSIGNMENT.ANSWERED_SUFFIX' | translate }}</span>
                <span>{{ answeredPct() | number:'1.0-0' }}%</span>
              </div>

              @for (part of allParts(); track part.id) {
                <div class="part-block">
                  <div class="part-header">
                    <h2>{{ part.title }}</h2>
                    @if (part.instructions) {
                      <div class="part-instructions" [innerHTML]="safe(part.instructions)"></div>
                    }
                  </div>
                  @if (isMatchingPart(part)) {
                    <div class="match-block">
                      <p class="match-hint">O'ng tomondagi ta'rifni suring yoki bosing, so'ng mos so'z tagidagi joyga tashlang</p>
                      <div class="match-cols">
                        <div class="match-left-col">
                          <div class="match-col-label">So'zlar</div>
                          @for (q of sortedPartQuestions(part); track q.id; let qi = $index) {
                            <div class="match-term-wrap">
                              <div class="match-term">
                                <span class="match-term-num">{{ qi + 1 }}</span>
                                <div class="match-term-text" [innerHTML]="safe(q.question_text)"></div>
                              </div>
                              <div class="match-drop-zone"
                                [class.match-dz-active]="matchDragOverTerm() === q.id"
                                [class.match-dz-filled]="getMatchedDef(q.id) != null"
                                [class.match-dz-ready]="matchSelectedDef() != null && getMatchedDef(q.id) == null"
                                (dragover)="onMatchDragOver($event, q.id)"
                                (dragleave)="onMatchDragLeave(q.id)"
                                (drop)="onMatchDrop($event, q.id, part)"
                                (click)="onMatchDropZoneClick(q.id, part)">
                                @if (getMatchedDef(q.id)) {
                                  <div class="match-placed-def">
                                    <span class="match-placed-text">{{ getMatchedDef(q.id) }}</span>
                                    <button class="match-remove-btn" (click)="removeMatchedDef(q.id, $event, part)">×</button>
                                  </div>
                                } @else {
                                  <span class="match-dz-placeholder">
                                    {{ matchSelectedDef() ? "👆 Bu yerga bosing" : "↓ Ta'rifni suring" }}
                                  </span>
                                }
                              </div>
                            </div>
                          }
                        </div>
                        <div class="match-right-col">
                          <div class="match-col-label">Ta'riflar</div>
                          @for (def of getMatchPool(part); track def) {
                            @if (getDefOwner(def, part) == null) {
                              <div class="match-def"
                                draggable="true"
                                [class.match-def-dragging]="matchDraggedDef() === def"
                                [class.match-def-selected]="matchSelectedDef() === def"
                                (dragstart)="onMatchDragStart(def)"
                                (dragend)="onMatchDragEnd()"
                                (click)="onMatchDefClick(def)">
                                {{ def }}
                              </div>
                            } @else {
                              <div class="match-def-ghost"></div>
                            }
                          }
                        </div>
                      </div>
                    </div>
                  } @else {
                  @for (q of sortedPartQuestions(part); track q.id; let qi = $index) {
                    @if (getTypeName(q, part) === 'rubric_display') {
                      @if (isFirstRubric(q, part)) {
                        <div class="rubric-table-card" [class.all-read]="allRubricsRead(part)">
                          <div class="rubric-table-header">
                            <div class="rubric-table-icon">
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>
                            </div>
                            <span>Baholash mezonlari</span>
                            @if (allRubricsRead(part)) {
                              <span class="rubric-read-badge">✓ O'qildi</span>
                            }
                          </div>
                          <table class="rubric-table">
                            <thead>
                              <tr>
                                <th class="rt-num">#</th>
                                <th>Mezon (Criteria)</th>
                                <th class="rt-weight">Ulush</th>
                              </tr>
                            </thead>
                            <tbody>
                              @for (rq of getRubricQuestions(part); track rq.id; let ri = $index) {
                                <tr [class.rt-last]="ri === getRubricQuestions(part).length - 1">
                                  <td class="rt-num">{{ ri + 1 }}</td>
                                  <td class="rt-criterion" [innerHTML]="safe(rq.question_text)"></td>
                                  <td class="rt-weight-val">
                                    <span class="weight-badge">{{ rq.question_data?.weight ?? 0 }}%</span>
                                  </td>
                                </tr>
                              }
                            </tbody>
                            <tfoot>
                              <tr>
                                <td colspan="2" class="rt-total-label">Jami:</td>
                                <td class="rt-total-val">
                                  <span class="weight-badge total">{{ getRubricQuestions(part).reduce((s, rq) => s + (rq.question_data?.weight ?? 0), 0) }}%</span>
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                          <div class="rubric-table-footer">
                            <button class="btn-rubric-read"
                              [class.done]="allRubricsRead(part)"
                              (click)="markAllRubricsRead(part)"
                              [disabled]="allRubricsRead(part)">
                              @if (allRubricsRead(part)) { ✓ Tanishib bo'ldingiz
                              } @else { Tanishdim }
                            </button>
                          </div>
                        </div>
                      }
                    } @else if (getTypeName(q, part) === 'self_evaluation') {
                      @if (isFirstSelfEvalInPart(q, part)) {
                        <div class="self-eval-combined-card">
                          <table class="eval-table">
                            <thead>
                              <tr>
                                <th style="width:40px">No</th>
                                <th style="flex:1">Bayonot</th>
                                @for (opt of getSelfEvalPartQuestions(part)[0]?.question_data?.options || []; track $index) {
                                  <th>{{ opt }}</th>
                                }
                              </tr>
                            </thead>
                            <tbody>
                              @for (sq of getSelfEvalPartQuestions(part); track sq.id; let si = $index) {
                                <tr>
                                  <td>{{ si + 1 }}</td>
                                  <td [innerHTML]="safe(sq.question_text)"></td>
                                  @for (opt of sq.question_data?.options || []; track $index) {
                                    <td style="text-align:center">
                                      <input type="radio"
                                        [name]="'se_part_'+sq.id"
                                        [value]="opt"
                                        [checked]="getSelfEvalAnswer(sq.id, 0) === opt"
                                        (change)="onSelfEval(sq.id, 0, opt, 1)">
                                    </td>
                                  }
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                      }
                    } @else {
                    <div class="question-card" [class.answered]="isAnswered(q.id)">
                      <div class="q-header">
                        <span class="q-num">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0 && showPointsFor(getTypeName(q, part))) { <span class="q-pts">{{ q.points }} ball</span> }
                      </div>
                      <div class="q-body">
                        @switch (getTypeName(q, part)) {

                          @case ('multiple_choice') {
                            <div class="options-list">
                              @for (opt of q.question_data?.options || []; track $index; let oi = $index) {
                                <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === oi">
                                  <input type="radio" [name]="'mcq_'+q.id" [value]="oi"
                                    [checked]="getAnswer(q.id)?.selected === oi"
                                    (change)="saveAnswer(q.id, {selected: oi})">
                                  <span class="option-letter">{{ 'ABCDE'[oi] }}</span>
                                  <span>{{ opt }}</span>
                                </label>
                              }
                            </div>
                          }

                          @case ('true_false') {
                            <div class="tf-row">
                              <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === true">
                                <input type="radio" [name]="'tf_'+q.id" [value]="true"
                                  [checked]="getAnswer(q.id)?.selected === true"
                                  (change)="saveAnswer(q.id, {selected: true})">
                                <span>✓ True</span>
                              </label>
                              <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === false">
                                <input type="radio" [name]="'tf_'+q.id" [value]="false"
                                  [checked]="getAnswer(q.id)?.selected === false"
                                  (change)="saveAnswer(q.id, {selected: false})">
                                <span>✗ False</span>
                              </label>
                            </div>
                          }

                          @case ('matching') {
                            <div class="matching-wrap">
                              <p class="match-hint">{{ 'STUDENT.ASSIGNMENT.MATCH_HINT' | translate }}</p>
                              <div class="match-options">
                                @for (opt of matchingPool(q); track opt) {
                                  <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === opt">
                                    <input type="radio" [name]="'match_'+q.id" [value]="opt"
                                      [checked]="getAnswer(q.id)?.selected === opt"
                                      (change)="saveAnswer(q.id, {selected: opt})">
                                    <span>{{ opt }}</span>
                                  </label>
                                }
                              </div>
                            </div>
                          }

                          @case ('fill_blank') {
                            <div class="fill-blank-wrap">
                              @if (q.question_data?.template) {
                                <p class="fill-template">{{ q.question_data.template }}</p>
                              }
                              @for (blank of fillBlanks(q); track $index; let bi = $index) {
                                <div class="blank-row">
                                  <span class="blank-num">{{ 'STUDENT.ASSIGNMENT.BLANK_PREFIX' | translate }} {{ bi + 1 }}:</span>
                                  <input type="text" class="blank-input"
                                    [value]="getFillAnswer(q.id, bi)"
                                    (input)="onFillBlank(q.id, bi, $event)"
                                    [placeholder]="'STUDENT.ASSIGNMENT.ANSWER_PLACEHOLDER' | translate">
                                </div>
                              }
                            </div>
                          }

                          @case ('short_answer') {
                            <textarea class="text-answer"
                              rows="4"
                              [value]="getAnswer(q.id)?.text || ''"
                              (input)="onTextAnswer(q.id, $event)"
                              [placeholder]="('STUDENT.ASSIGNMENT.TEXT_PLACEHOLDER' | translate) + ' (' + ('STUDENT.ASSIGNMENT.WORDS_MAX' | translate) + ' ' + (q.question_data?.max_words || 100) + ' ' + ('STUDENT.ASSIGNMENT.WORDS_UNIT' | translate) + ')'">
                            </textarea>
                          }

                          @case ('essay') {
                            <div>
                              @if (q.question_data?.rubric?.length) {
                                <div class="rubric-hint">
                                  <strong>{{ 'STUDENT.ASSIGNMENT.RUBRIC_HINT' | translate }}</strong>
                                  @for (r of q.question_data.rubric; track $index) {
                                    <span class="rubric-tag">{{ r.criterion }} ({{ r.max_points }})</span>
                                  }
                                </div>
                              }
                              <textarea class="text-answer"
                                rows="8"
                                [value]="getAnswer(q.id)?.text || ''"
                                (input)="onTextAnswer(q.id, $event)"
                                [placeholder]="('STUDENT.ASSIGNMENT.ESSAY_PLACEHOLDER' | translate) + ' (' + ('STUDENT.ASSIGNMENT.WORDS_MAX' | translate) + ' ' + (q.question_data?.max_words || 500) + ' ' + ('STUDENT.ASSIGNMENT.WORDS_UNIT' | translate) + ')'">
                              </textarea>
                              <div class="word-count">{{ wordCount(getAnswer(q.id)?.text || '') }} {{ 'STUDENT.ASSIGNMENT.WORDS_UNIT' | translate }}</div>
                            </div>
                          }

                          @case ('reading') {
                            <div class="reading-wrap">
                              <div class="reading-content" [innerHTML]="safe(q.question_data?.content || '')"></div>
                              <button class="btn-read-done"
                                [class.done]="isAnswered(q.id)"
                                (click)="saveAnswer(q.id, {read: true})">
                                {{ isAnswered(q.id) ? ('STUDENT.ASSIGNMENT.READ_DONE' | translate) : ('STUDENT.ASSIGNMENT.READ_BTN' | translate) }}
                              </button>
                            </div>
                          }

                          @case ('video_watch') {
                            <div class="video-wrap">
                              @if (q.question_data?.video_url) {
                                @if (isYouTube(q.question_data.video_url)) {
                                  <div class="video-player">
                                    <div [id]="'yt-' + q.id" style="width:100%;height:100%"></div>
                                  </div>
                                } @else {
                                  <div class="video-player-html5">
                                    <video controls style="width:100%;border-radius:12px;max-height:360px"
                                      (timeupdate)="onVideoTimeUpdate(q.id, $event)"
                                      (ended)="onVideoEnded(q.id)">
                                      <source [src]="q.question_data.video_url">
                                    </video>
                                  </div>
                                }
                              }
                              <div class="video-progress-row">
                                <div class="vp-bar">
                                  <div class="vp-fill" [style.width.%]="getVideoProgress(q.id)"></div>
                                </div>
                                <span class="vp-pct">{{ getVideoProgress(q.id) }}{{ 'STUDENT.ASSIGNMENT.VIDEO_WATCHED_PCT' | translate }}</span>
                              </div>
                              @if (isAnswered(q.id)) {
                                <div class="video-watched-badge">{{ 'STUDENT.ASSIGNMENT.VIDEO_WATCHED' | translate }}</div>
                              } @else {
                                <button class="btn-watched" (click)="markWatched(q.id)">{{ 'STUDENT.ASSIGNMENT.VIDEO_WATCH_BTN' | translate }}</button>
                              }
                            </div>
                          }

                          @case ('self_evaluation') {
                            <div class="self-eval-wrap">
                              <table class="eval-table">
                                <thead>
                                  <tr>
                                    <th>No</th>
                                    <th style="flex:1">Bayonot</th>
                                    @for (opt of q.question_data?.options || []; track $index) {
                                      <th>{{ opt }}</th>
                                    }
                                  </tr>
                                </thead>
                                <tbody>
                                  @for (st of q.question_data?.statements || []; track $index; let si = $index) {
                                    <tr>
                                      <td>{{ si + 1 }}</td>
                                      <td>{{ st }}</td>
                                      @for (opt of q.question_data?.options || []; track $index; let oi = $index) {
                                        <td style="text-align:center">
                                          <input type="radio"
                                            [name]="'se_'+q.id+'_'+si"
                                            [value]="opt"
                                            [checked]="getSelfEvalAnswer(q.id, si) === opt"
                                            (change)="onSelfEval(q.id, si, opt, q.question_data?.statements?.length || 0)">
                                        </td>
                                      }
                                    </tr>
                                  }
                                </tbody>
                              </table>
                            </div>
                          }

                          @case ('goal_setting') {
                            <div class="goal-setting-wrap">
                              <table class="gs-table">
                                <thead>
                                  <tr>
                                    <th class="gs-num-col">#</th>
                                    <th>{{ q.question_data?.column_label || 'Goals' }}</th>
                                    <th class="gs-del-col"></th>
                                  </tr>
                                </thead>
                                <tbody>
                                  @for (row of dynamicGoalRows(q.id, q); track $index; let ri = $index) {
                                    <tr>
                                      <td class="gs-num">{{ ri + 1 }}</td>
                                      <td>
                                        <textarea class="gs-input"
                                          rows="2"
                                          [value]="dynamicGoalRows(q.id, q)[ri]"
                                          (input)="onGoalRowInput(q.id, ri, $event, q)"
                                          placeholder="Maqsadingizni yozing..."></textarea>
                                      </td>
                                      <td class="gs-del-col">
                                        @if (dynamicGoalRows(q.id, q).length > 1) {
                                          <button class="gs-del-btn" type="button"
                                            (click)="removeGoalRow(q.id, ri, q)">×</button>
                                        }
                                      </td>
                                    </tr>
                                  }
                                </tbody>
                              </table>
                              <button class="gs-add-btn" type="button" (click)="addGoalRow(q.id, q)">
                                + Qator qo'shish
                              </button>
                            </div>
                          }

                          @case ('study_plan') {
                            <div class="study-plan-wrap">
                              <div class="sp-table-wrap">
                                <table class="sp-table">
                                  <thead>
                                    <tr>
                                      <th>{{ q.question_data?.row_label_header || 'Day' }}</th>
                                      @for (col of q.question_data?.columns || []; track $index) {
                                        <th>{{ col }}</th>
                                      }
                                    </tr>
                                  </thead>
                                  <tbody>
                                    @for (row of q.question_data?.row_labels || []; track $index; let ri = $index) {
                                      <tr>
                                        <td class="sp-day">{{ row }}</td>
                                        @for (col of q.question_data?.columns || []; track $index; let ci = $index) {
                                          <td>
                                            <input type="text" class="sp-input"
                                              [value]="getStudyPlanCell(q.id, row, col)"
                                              (input)="onStudyPlanCell(q.id, row, col, $event, q.question_data)"
                                              placeholder="...">
                                          </td>
                                        }
                                      </tr>
                                    }
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          }

                          @case ('project_responsibilities') {
                            <div class="proj-resp-wrap">
                              @for (field of q.question_data?.fields || []; track $index; let fi = $index) {
                                <div class="proj-field">
                                  <label>{{ field.label }}</label>
                                  @if (field.type === 'text') {
                                    <input type="text" class="proj-input"
                                      [value]="getProjAnswer(q.id, fi, 'text')"
                                      (input)="onProjAnswer(q.id, fi, 'text', $event, q.question_data?.fields)"
                                      placeholder="Javob yozing...">
                                  } @else {
                                    @for (item of projListItems(field); track $index; let li = $index) {
                                      <div class="proj-list-row">
                                        <span>•</span>
                                        <input type="text"
                                          [value]="getProjAnswer(q.id, fi, li)"
                                          (input)="onProjAnswer(q.id, fi, li, $event, q.question_data?.fields)"
                                          placeholder="Vazifa {{ li + 1 }}...">
                                      </div>
                                    }
                                  }
                                </div>
                              }
                            </div>
                          }

                          @case ('rubric_display') {
                            <div class="rubric-display-wrap">
                              <div class="rubric-info">
                                <span class="rubric-criterion">{{ q.question_text }}</span>
                                <span class="rubric-weight">{{ q.question_data?.weight ?? 0 }}%</span>
                              </div>
                              <button class="btn-read-done"
                                [class.done]="isAnswered(q.id)"
                                (click)="saveAnswer(q.id, {read: true})">
                                {{ isAnswered(q.id) ? "✓ O'qildi" : "O'qib bo'ldim" }}
                              </button>
                            </div>
                          }

                          @case ('discussion') {
                            <div class="disc-chat">
                              @if (discIsLoading(q.id)) {
                                <div class="disc-loading"><div class="spinner-sm"></div></div>
                              } @else {
                                <div class="disc-msgs-scroll" [id]="'disc-'+q.id">
                                  @if (discGetMessages(q.id).length === 0) {
                                    <div class="disc-empty-msg">Hali xabar yo'q. Birinchi bo'lib fikr bildiring!</div>
                                  }
                                  @for (msg of discGetMessages(q.id); track msg.id) {
                                    <div class="disc-row" [class.disc-row-mine]="msg.student === currentStudentId()" [class.disc-row-teacher]="msg.sender_type === 'teacher'">
                                      <div class="disc-avatar-sm">{{ msg.sender_type === 'teacher' ? 'T' : msg.student_name[0] }}</div>
                                      <div class="disc-msg-wrap">
                                        <span class="disc-sender-name">{{ msg.sender_type === 'teacher' ? "O'qituvchi" : msg.student_name }}</span>
                                        <div class="disc-bubble" [class.disc-mine]="msg.student === currentStudentId()" [class.disc-teacher-bubble]="msg.sender_type === 'teacher'">{{ msg.message }}</div>
                                        <span class="disc-time">{{ fmtDiscTime(msg.created_at) }}</span>
                                      </div>
                                    </div>
                                  }
                                </div>
                                <div class="disc-input-area">
                                  <textarea class="disc-textarea" rows="2"
                                    [value]="discGetText(q.id)"
                                    (input)="onDiscInput(q.id, $event)"
                                    placeholder="Fikringizni yozing... (Ctrl+Enter yuborish)"
                                    (keydown.ctrl.enter)="sendDiscMsg(q.id)">
                                  </textarea>
                                  <button class="disc-send" (click)="sendDiscMsg(q.id)"
                                    [disabled]="discIsSending(q.id) || !discGetText(q.id).trim()">
                                    {{ discIsSending(q.id) ? '...' : '→' }}
                                  </button>
                                </div>
                              }
                            </div>
                          }

                          @default {
                            <div class="field-hint-box">
                              <textarea class="text-answer" rows="3"
                                [value]="getAnswer(q.id)?.text || ''"
                                (input)="onTextAnswer(q.id, $event)"
                                placeholder="Javobingizni yozing...">
                              </textarea>
                            </div>
                          }
                        }
                      </div>
                    </div>
                    }
                  }
                  }
                </div>
              }

              @if (sortedQuestions().length > 0) {
                <div class="part-block">
                  @if (isGlobalMatchingAssignment()) {
                    <div class="match-block">
                      <p class="match-hint">O'ng tomondagi ta'rifni suring yoki bosing, so'ng mos so'z tagidagi joyga tashlang</p>
                      <div class="match-cols">
                        <div class="match-left-col">
                          <div class="match-col-label">So'zlar</div>
                          @for (q of sortedQuestions(); track q.id; let qi = $index) {
                            <div class="match-term-wrap">
                              <div class="match-term">
                                <span class="match-term-num">{{ qi + 1 }}</span>
                                <div class="match-term-text" [innerHTML]="safe(q.question_text)"></div>
                              </div>
                              <div class="match-drop-zone"
                                [class.match-dz-active]="matchDragOverTerm() === q.id"
                                [class.match-dz-filled]="getMatchedDef(q.id) != null"
                                [class.match-dz-ready]="matchSelectedDef() != null && getMatchedDef(q.id) == null"
                                (dragover)="onMatchDragOver($event, q.id)"
                                (dragleave)="onMatchDragLeave(q.id)"
                                (drop)="onMatchDropGlobal($event, q.id)"
                                (click)="onMatchDropZoneClickGlobal(q.id)">
                                @if (getMatchedDef(q.id)) {
                                  <div class="match-placed-def">
                                    <span class="match-placed-text">{{ getMatchedDef(q.id) }}</span>
                                    <button class="match-remove-btn" (click)="removeMatchedDefGlobal(q.id, $event)">×</button>
                                  </div>
                                } @else {
                                  <span class="match-dz-placeholder">
                                    {{ matchSelectedDef() ? "👆 Bu yerga bosing" : "↓ Ta'rifni suring" }}
                                  </span>
                                }
                              </div>
                            </div>
                          }
                        </div>
                        <div class="match-right-col">
                          <div class="match-col-label">Ta'riflar</div>
                          @for (def of getMatchPoolGlobal(); track def) {
                            @if (getDefOwnerGlobal(def) == null) {
                              <div class="match-def"
                                draggable="true"
                                [class.match-def-dragging]="matchDraggedDef() === def"
                                [class.match-def-selected]="matchSelectedDef() === def"
                                (dragstart)="onMatchDragStart(def)"
                                (dragend)="onMatchDragEnd()"
                                (click)="onMatchDefClick(def)">
                                {{ def }}
                              </div>
                            } @else {
                              <div class="match-def-ghost"></div>
                            }
                          }
                        </div>
                      </div>
                    </div>
                  } @else if (getRubricQuestionsGlobal().length > 0) {
                    <div class="rubric-table-card" [class.all-read]="allRubricsReadGlobal()">
                      <div class="rubric-table-header">
                        <div class="rubric-table-icon">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></svg>
                        </div>
                        <span>Baholash mezonlari</span>
                        @if (allRubricsReadGlobal()) {
                          <span class="rubric-read-badge">✓ O'qildi</span>
                        }
                      </div>
                      <table class="rubric-table">
                        <thead>
                          <tr>
                            <th class="rt-num">#</th>
                            <th>Mezon (Criteria)</th>
                            <th class="rt-weight">Ulush</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (rq of getRubricQuestionsGlobal(); track rq.id; let ri = $index) {
                            <tr [class.rt-last]="ri === getRubricQuestionsGlobal().length - 1">
                              <td class="rt-num">{{ ri + 1 }}</td>
                              <td class="rt-criterion" [innerHTML]="safe(rq.question_text)"></td>
                              <td class="rt-weight-val">
                                <span class="weight-badge">{{ rq.question_data?.weight ?? 0 }}%</span>
                              </td>
                            </tr>
                          }
                        </tbody>
                        <tfoot>
                          <tr>
                            <td colspan="2" class="rt-total-label">Jami:</td>
                            <td class="rt-total-val">
                              <span class="weight-badge total">{{ rubricTotalWeightGlobal() }}%</span>
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                      <div class="rubric-table-footer">
                        <button class="btn-rubric-read"
                          [class.done]="allRubricsReadGlobal()"
                          (click)="markAllRubricsReadGlobal()"
                          [disabled]="allRubricsReadGlobal()">
                          @if (allRubricsReadGlobal()) { ✓ Tanishib bo'ldingiz
                          } @else { Tanishdim }
                        </button>
                      </div>
                    </div>
                  }
                  @if (getSelfEvalQuestionsGlobal().length > 0) {
                    <div class="se-table-card">
                      <div class="se-table-header">
                        <span>Self-Evaluation Form</span>
                      </div>
                      <div class="se-table-wrap">
                        <table class="se-table">
                          <thead>
                            <tr>
                              <th class="se-num-col">No</th>
                              <th class="se-stmt-col">Statement</th>
                              @for (opt of getSelfEvalOptions(); track $index) {
                                <th class="se-opt-col">{{ opt }}</th>
                              }
                            </tr>
                          </thead>
                          <tbody>
                            @for (sq of getSelfEvalQuestionsGlobal(); track sq.id; let si = $index) {
                              <tr [class.se-row-answered]="isAnswered(sq.id)">
                                <td class="se-num">{{ si + 1 }}</td>
                                <td class="se-stmt" [innerHTML]="safe(sq.question_text)"></td>
                                @for (opt of getSelfEvalOptions(); track $index) {
                                  <td class="se-opt-cell">
                                    <label class="se-radio-label">
                                      <input type="radio"
                                        [name]="'se_' + sq.id"
                                        [value]="opt"
                                        [checked]="getAnswer(sq.id)?.selected === opt"
                                        (change)="saveAnswer(sq.id, {selected: opt})">
                                    </label>
                                  </td>
                                }
                              </tr>
                            }
                          </tbody>
                        </table>
                      </div>
                    </div>
                  }
                  @for (q of sortedQuestions(); track q.id; let qi = $index) {
                    @if (getTypeName(q, null) !== 'rubric_display' && getTypeName(q, null) !== 'matching' && getTypeName(q, null) !== 'self_evaluation') {
                    <div class="question-card" [class.answered]="isAnswered(q.id)">
                      <div class="q-header">
                        <span class="q-num">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0 && showPointsFor(getTypeName(q, null))) { <span class="q-pts">{{ q.points }} ball</span> }
                      </div>
                      <div class="q-body">
                        @if (getTypeName(q, null) === 'multiple_choice') {
                          <div class="options-list">
                            @for (opt of q.question_data?.options || []; track $index; let oi = $index) {
                              <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === oi">
                                <input type="radio" [name]="'mcq2_'+q.id" [value]="oi"
                                  [checked]="getAnswer(q.id)?.selected === oi"
                                  (change)="saveAnswer(q.id, {selected: oi})">
                                <span class="option-letter">{{ 'ABCDE'[oi] }}</span>
                                <span>{{ opt }}</span>
                              </label>
                            }
                          </div>
                        } @else if (getTypeName(q, null) === 'true_false') {
                          <div class="tf-row">
                            <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === true">
                              <input type="radio" [name]="'tf2_'+q.id"
                                [checked]="getAnswer(q.id)?.selected === true"
                                (change)="saveAnswer(q.id, {selected: true})">
                              <span>✓ True</span>
                            </label>
                            <label class="option-item" [class.selected]="getAnswer(q.id)?.selected === false">
                              <input type="radio" [name]="'tf2_'+q.id"
                                [checked]="getAnswer(q.id)?.selected === false"
                                (change)="saveAnswer(q.id, {selected: false})">
                              <span>✗ False</span>
                            </label>
                          </div>
                        } @else if (getTypeName(q, null) === 'video_watch') {
                          <div class="video-wrap">
                            @if (q.question_data?.video_url) {
                              @if (isYouTube(q.question_data.video_url)) {
                                <div class="video-player">
                                  <iframe [src]="ytEmbed(q.question_data.video_url)"
                                    frameborder="0" allowfullscreen
                                    style="position:absolute;top:0;left:0;width:100%;height:100%">
                                  </iframe>
                                </div>
                              } @else {
                                <div class="video-player-html5">
                                  <video controls style="width:100%;border-radius:12px;max-height:360px"
                                    (timeupdate)="onVideoTimeUpdate(q.id, $event)"
                                    (ended)="onVideoEnded(q.id)">
                                    <source [src]="q.question_data.video_url">
                                  </video>
                                </div>
                              }
                            }
                            <div class="video-progress-row">
                              <div class="vp-bar">
                                <div class="vp-fill" [style.width.%]="getVideoProgress(q.id)"></div>
                              </div>
                              <span class="vp-pct">{{ getVideoProgress(q.id) }}% ko'rildi</span>
                            </div>
                            @if (isAnswered(q.id)) {
                              <div class="video-watched-badge">✓ Ko'rildi</div>
                            } @else {
                              <button class="btn-watched" (click)="markWatched(q.id)">
                                ✓ Ko'rdim
                              </button>
                            }
                          </div>
                        } @else if (getTypeName(q, null) === 'reading') {
                          <div class="reading-wrap">
                            <div class="reading-content" [innerHTML]="safe(q.question_data?.content || '')"></div>
                            <button class="btn-read-done" [class.done]="isAnswered(q.id)"
                              (click)="saveAnswer(q.id, {read: true})">
                              {{ isAnswered(q.id) ? "✓ O'qildi" : "O'qib bo'ldim" }}
                            </button>
                          </div>
                        } @else if (getTypeName(q, null) === 'discussion') {
                          <div class="disc-chat">
                            @if (discIsLoading(q.id)) {
                              <div class="disc-loading"><div class="spinner-sm"></div></div>
                            } @else {
                              <div class="disc-msgs-scroll" [id]="'disc-'+q.id">
                                @if (discGetMessages(q.id).length === 0) {
                                  <div class="disc-empty-msg">Hali xabar yo'q. Birinchi bo'lib fikr bildiring!</div>
                                }
                                @for (msg of discGetMessages(q.id); track msg.id) {
                                  <div class="disc-row" [class.disc-row-mine]="msg.student === currentStudentId()" [class.disc-row-teacher]="msg.sender_type === 'teacher'">
                                    <div class="disc-avatar-sm">{{ msg.sender_type === 'teacher' ? 'T' : msg.student_name[0] }}</div>
                                    <div class="disc-msg-wrap">
                                      <span class="disc-sender-name">{{ msg.sender_type === 'teacher' ? "O'qituvchi" : msg.student_name }}</span>
                                      <div class="disc-bubble" [class.disc-mine]="msg.student === currentStudentId()" [class.disc-teacher-bubble]="msg.sender_type === 'teacher'">{{ msg.message }}</div>
                                      <span class="disc-time">{{ fmtDiscTime(msg.created_at) }}</span>
                                    </div>
                                  </div>
                                }
                              </div>
                              <div class="disc-input-area">
                                <textarea class="disc-textarea" rows="2"
                                  [value]="discGetText(q.id)"
                                  (input)="onDiscInput(q.id, $event)"
                                  placeholder="Fikringizni yozing..."
                                  (keydown.ctrl.enter)="sendDiscMsg(q.id)">
                                </textarea>
                                <button class="disc-send" (click)="sendDiscMsg(q.id)"
                                  [disabled]="discIsSending(q.id) || !discGetText(q.id).trim()">
                                  {{ discIsSending(q.id) ? '...' : '→' }}
                                </button>
                              </div>
                            }
                          </div>
                        } @else if (getTypeName(q, null) === 'goal_setting') {
                          <div class="goal-setting-wrap">
                            <table class="gs-table">
                              <thead>
                                <tr>
                                  <th class="gs-num-col">#</th>
                                  <th>{{ q.question_data?.column_label || 'Goals' }}</th>
                                  <th class="gs-del-col"></th>
                                </tr>
                              </thead>
                              <tbody>
                                @for (row of dynamicGoalRows(q.id, q); track $index; let ri = $index) {
                                  <tr>
                                    <td class="gs-num">{{ ri + 1 }}</td>
                                    <td>
                                      <textarea class="gs-input"
                                        rows="2"
                                        [value]="dynamicGoalRows(q.id, q)[ri]"
                                        (input)="onGoalRowInput(q.id, ri, $event, q)"
                                        placeholder="Maqsadingizni yozing..."></textarea>
                                    </td>
                                    <td class="gs-del-col">
                                      @if (dynamicGoalRows(q.id, q).length > 1) {
                                        <button class="gs-del-btn" type="button"
                                          (click)="removeGoalRow(q.id, ri, q)">×</button>
                                      }
                                    </td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                            <button class="gs-add-btn" type="button" (click)="addGoalRow(q.id, q)">
                              + Qator qo'shish
                            </button>
                          </div>
                        } @else if (getTypeName(q, null) === 'study_plan') {
                          <div class="study-plan-wrap">
                            <div class="sp-table-wrap">
                              <table class="sp-table">
                                <thead>
                                  <tr>
                                    <th>{{ q.question_data?.row_label_header || 'Day' }}</th>
                                    @for (col of q.question_data?.columns || []; track $index) {
                                      <th>{{ col }}</th>
                                    }
                                  </tr>
                                </thead>
                                <tbody>
                                  @for (row of q.question_data?.row_labels || []; track $index; let ri = $index) {
                                    <tr>
                                      <td class="sp-day">{{ row }}</td>
                                      @for (col of q.question_data?.columns || []; track $index; let ci = $index) {
                                        <td>
                                          <textarea class="sp-input" rows="2"
                                            [value]="getStudyPlanCell(q.id, row, col)"
                                            (input)="onStudyPlanCell(q.id, row, col, $event, q.question_data)"
                                            placeholder="..."></textarea>
                                        </td>
                                      }
                                    </tr>
                                  }
                                </tbody>
                              </table>
                            </div>
                          </div>
                        } @else {
                          <textarea class="text-answer" rows="4"
                            [value]="getAnswer(q.id)?.text || ''"
                            (input)="onTextAnswer(q.id, $event)"
                            placeholder="Javobingizni yozing...">
                          </textarea>
                        }
                      </div>
                    </div>
                    }
                  }
                </div>
              }

              <div class="submit-row">
                @if (aiGrading()) {
                  <div class="ai-grading-indicator">
                    <div class="ai-spinner"></div>
                    <span>AI tekshiruvidan o'tkazilmoqda...</span>
                  </div>
                }
                <button class="btn-submit" [disabled]="submitting() || aiGrading()" (click)="submitAttempt()">
                  {{ aiGrading() ? "AI tekshirmoqda..." : submitting() ? "Yuborilmoqda..." : "Topshiriqni yakunlash" }}
                </button>
              </div>
            </div>
          }
          @case ('submitted') {
            <div class="result-card">
              @if (assignment()!.total_points > 0 && showPointsFor(assignment()!.assignment_type.name)) {
                <div class="result-icon">{{ attempt()?.is_passed ? '🎉' : '📚' }}</div>
                <h2>{{ attempt()?.is_passed ? ('STUDENT.ASSIGNMENT.RESULT_PASS' | translate) : ('STUDENT.ASSIGNMENT.RESULT_FAIL' | translate) }}</h2>
                <div class="result-score">
                  <span class="score-num">{{ attempt()?.score ?? 0 }}</span>
                  <span class="score-max">/ {{ questionsMaxScore() }}</span>
                </div>
              } @else {
                <div class="result-icon">🎉</div>
                <h2>{{ 'STUDENT.ASSIGNMENT.RESULT_PASS' | translate }}</h2>
                <div class="result-done-badge">{{ 'STUDENT.ASSIGNMENT.DONE_BADGE' | translate }}</div>
              }
              <div class="result-actions">
                <button class="btn-secondary" (click)="loadReview()">
                  {{ reviewLoading() ? ('STUDENT.LOADING' | translate) : ('STUDENT.ASSIGNMENT.VIEW_ANSWERS' | translate) }}
                </button>
                @if (canRetry()) {
                  <button class="btn-primary" (click)="retryAttempt()">{{ 'STUDENT.ASSIGNMENT.RETRY' | translate }}</button>
                }
              </div>
              <button class="btn-link" (click)="goBack()">{{ 'STUDENT.ASSIGNMENT.BACK_BTN' | translate }}</button>
            </div>
          }
          @case ('review') {
            <div class="review-wrap">
              <div class="review-header">
                <h2>{{ 'STUDENT.ASSIGNMENT.VIEW_ANSWERS' | translate }}</h2>
                <button class="btn-secondary" (click)="phase.set('submitted')">{{ 'STUDENT.ASSIGNMENT.RETURN_TO_RESULT' | translate }}</button>
              </div>
              @for (part of allParts(); track part.id) {
                <div class="part-block">
                  <div class="part-header">
                    <h2>{{ part.title }}</h2>
                    @if (part.instructions) {
                      <div class="part-instructions" [innerHTML]="safe(part.instructions)"></div>
                    }
                  </div>
                  @for (q of sortedPartQuestions(part); track q.id; let qi = $index) {
                    @if (getTypeName(q, part) !== 'rubric_display' && getTypeName(q, part) !== 'self_evaluation' && q.points > 0) {
                    <div class="review-card" [class.rv-correct]="reviewMeta(q.id)?.is_correct === true" [class.rv-wrong]="reviewMeta(q.id)?.is_correct === false">
                      <div class="q-header">
                        <span class="q-num" [class.done-num]="reviewMeta(q.id)?.is_correct === true" [class.wrong-num]="reviewMeta(q.id)?.is_correct === false">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0 && showPointsFor(getTypeName(q, part))) {
                          <span class="q-pts">{{ reviewMeta(q.id)?.points_earned ?? 0 }}/{{ q.points }}</span>
                        }
                        @if (reviewMeta(q.id)?.is_correct === true) { <span class="rv-badge rv-ok">✓ To'g'ri</span> }
                        @else if (reviewMeta(q.id)?.is_correct === false) { <span class="rv-badge rv-err">✗ Noto'g'ri</span> }
                      </div>
                      @if (getTypeName(q, part) === 'multiple_choice') {
                        <div class="rv-options-list">
                          @for (opt of q.question_data?.options || []; track $index; let oi = $index) {
                            <div class="rv-opt"
                              [class.rv-opt-correct]="oi === q.correct_answer"
                              [class.rv-opt-wrong]="oi === reviewMeta(q.id)?.answer_data?.selected && oi !== q.correct_answer">
                              <span class="rv-opt-letter">{{ 'ABCDE'[oi] }}</span>
                              <span class="rv-opt-text">{{ opt }}</span>
                              @if (oi === q.correct_answer) {
                                <span class="rv-opt-icon">✓</span>
                              } @else if (oi === reviewMeta(q.id)?.answer_data?.selected) {
                                <span class="rv-opt-icon">✗</span>
                              }
                            </div>
                          }
                        </div>
                      } @else if (getTypeName(q, part) === 'matching') {
                        <div class="rv-match-compare">
                          <div class="rv-match-row" [class.rv-match-correct]="reviewMeta(q.id)?.is_correct === true" [class.rv-match-wrong]="reviewMeta(q.id)?.is_correct === false">
                            <div class="rv-match-col">
                              <span class="rv-match-label">Sizning javobingiz</span>
                              <span class="rv-match-val" [class.rv-match-val-wrong]="reviewMeta(q.id)?.is_correct === false">
                                {{ reviewMeta(q.id)?.answer_data?.selected || '—' }}
                              </span>
                            </div>
                            <div class="rv-match-arrow">→</div>
                            <div class="rv-match-col">
                              <span class="rv-match-label">To'g'ri javob</span>
                              <span class="rv-match-val rv-match-val-correct">{{ q.correct_answer }}</span>
                            </div>
                          </div>
                        </div>
                      } @else if (getTypeName(q, part) === 'study_plan') {
                        <div class="study-plan-wrap" style="margin-top:10px">
                          <div class="sp-table-wrap">
                            <table class="sp-table">
                              <thead>
                                <tr>
                                  <th>{{ q.question_data?.row_label_header || 'Day' }}</th>
                                  @for (col of q.question_data?.columns || []; track $index) {
                                    <th>{{ col }}</th>
                                  }
                                </tr>
                              </thead>
                              <tbody>
                                @for (row of q.question_data?.row_labels || []; track $index) {
                                  <tr>
                                    <td class="sp-day">{{ row }}</td>
                                    @for (col of q.question_data?.columns || []; track $index) {
                                      <td class="sp-rv-cell">{{ reviewMeta(q.id)?.answer_data?.cells?.[row]?.[col] || '—' }}</td>
                                    }
                                  </tr>
                                }
                              </tbody>
                            </table>
                          </div>
                        </div>
                      } @else if (getTypeName(q, part) === 'goal_setting') {
                        <div class="goal-setting-wrap" style="margin-top:10px">
                          <table class="gs-table">
                            <thead>
                              <tr>
                                <th class="gs-num-col">#</th>
                                <th>{{ q.question_data?.column_label || 'Goals' }}</th>
                              </tr>
                            </thead>
                            <tbody>
                              @if (reviewMeta(q.id)?.answer_data?.rows?.length) {
                                @for (row of reviewMeta(q.id)?.answer_data?.rows; track $index; let ri = $index) {
                                  <tr>
                                    <td class="gs-num">{{ ri + 1 }}</td>
                                    <td>
                                      <textarea class="gs-input" rows="2" readonly [value]="row"></textarea>
                                    </td>
                                  </tr>
                                }
                              } @else {
                                <tr>
                                  <td colspan="2" style="text-align: center; color: #999; padding: 10px;">Javob yo'q</td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                      } @else if (getTypeName(q, part) === 'project_responsibilities') {
                        <div class="proj-resp-wrap" style="margin-top:10px">
                          @for (field of q.question_data?.fields || []; track $index; let fi = $index) {
                            <div class="proj-field">
                              <label>{{ field.label }}</label>
                              @if (field.type === 'text') {
                                <div class="rv-answer-text" style="padding:6px 10px;background:#f5f5f5;border-radius:6px;min-height:32px;">
                                  {{ reviewMeta(q.id)?.answer_data?.fields?.[fi]?.text || '—' }}
                                </div>
                              } @else {
                                @for (item of projListItems(field); track $index; let li = $index) {
                                  <div class="proj-list-row">
                                    <span>•</span>
                                    <div class="rv-answer-text" style="padding:4px 8px;background:#f5f5f5;border-radius:4px;flex:1;min-height:24px;">
                                      {{ reviewMeta(q.id)?.answer_data?.fields?.[fi]?.list?.[li] || '—' }}
                                    </div>
                                  </div>
                                }
                              }
                            </div>
                          }
                        </div>
                      } @else {
                        <div class="rv-answer-wrap">
                          <div class="rv-label">Sizning javobingiz:</div>
                          <div class="rv-answer-text">{{ reviewAnswerText(q, part) }}</div>
                        </div>
                      }
                      @if (reviewMeta(q.id)?.feedback || reviewMeta(q.id)?.answer_data?.ai_feedback || reviewMeta(q.id)?.score_breakdown || reviewMeta(q.id)?.answer_data?.ai_score_breakdown) {
                        <div class="ai-feedback-card">
                          <div class="ai-fb-header">🤖 AI Baholash</div>
                          @if (getTypeName(q, part) === 'essay' && (reviewMeta(q.id)?.score_breakdown || reviewMeta(q.id)?.answer_data?.ai_score_breakdown)) {
                            <div class="ai-breakdown">
                              <div class="aib-row">
                                <span class="aib-label">Kirish</span>
                                <span class="aib-score">{{ (reviewMeta(q.id)?.score_breakdown?.intro ?? reviewMeta(q.id)?.answer_data?.ai_score_breakdown?.intro) ?? 0 }}/1</span>
                              </div>
                              <div class="aib-row">
                                <span class="aib-label">1-fikr</span>
                                <span class="aib-score">{{ (reviewMeta(q.id)?.score_breakdown?.body1 ?? reviewMeta(q.id)?.answer_data?.ai_score_breakdown?.body1) ?? 0 }}/1</span>
                              </div>
                              <div class="aib-row">
                                <span class="aib-label">2-fikr</span>
                                <span class="aib-score">{{ (reviewMeta(q.id)?.score_breakdown?.body2 ?? reviewMeta(q.id)?.answer_data?.ai_score_breakdown?.body2) ?? 0 }}/1</span>
                              </div>
                              <div class="aib-row">
                                <span class="aib-label">Xulosa</span>
                                <span class="aib-score">{{ (reviewMeta(q.id)?.score_breakdown?.conclusion ?? reviewMeta(q.id)?.answer_data?.ai_score_breakdown?.conclusion) ?? 0 }}/1</span>
                              </div>
                            </div>
                          }
                          @if (reviewMeta(q.id)?.feedback || reviewMeta(q.id)?.answer_data?.ai_feedback) {
                            <div class="ai-fb-text">{{ reviewMeta(q.id)?.feedback || reviewMeta(q.id)?.answer_data?.ai_feedback }}</div>
                          }
                        </div>
                      }
                    </div>
                    }
                  }
                </div>
              }
              @if (getSelfEvalQuestionsGlobal().length > 0) {
                <div class="part-block">
                  <div class="se-table-card">
                    <div class="se-table-header">Self-Evaluation — Sizning javoblaringiz</div>
                    <div class="se-table-wrap">
                      <table class="se-table">
                        <thead>
                          <tr>
                            <th class="se-num-col">No</th>
                            <th class="se-stmt-col">Statement</th>
                            @for (opt of getSelfEvalOptions(); track $index) {
                              <th class="se-opt-col">{{ opt }}</th>
                            }
                          </tr>
                        </thead>
                        <tbody>
                          @for (sq of getSelfEvalQuestionsGlobal(); track sq.id; let si = $index) {
                            <tr>
                              <td class="se-num">{{ si + 1 }}</td>
                              <td class="se-stmt" [innerHTML]="safe(sq.question_text)"></td>
                              @for (opt of getSelfEvalOptions(); track $index) {
                                <td class="se-opt-cell">
                                  @if (reviewMeta(sq.id)?.answer_data?.selected === opt) {
                                    <span class="se-rv-selected">✓</span>
                                  } @else {
                                    <span class="se-rv-empty">—</span>
                                  }
                                </td>
                              }
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              }
              @if (sortedQuestions().length > 0) {
                <div class="part-block">
                  @if (isGlobalMatchingAssignment()) {
                    <div class="match-review-block">
                      <div class="match-review-header">
                        <span>Matching natijalari</span>
                        @if (attempt()) {
                          <span class="match-review-score">
                            {{ attempt()?.score ?? 0 }} / {{ questionsMaxScore() }} ball
                            ({{ attempt()?.percentage ?? 0 | number:'1.0-0' }}%)
                          </span>
                        }
                      </div>
                      <table class="match-review-table">
                        <thead>
                          <tr>
                            <th>#</th>
                            <th>So'z</th>
                            <th>Sizning javobingiz</th>
                            <th>To'g'ri javob</th>
                            <th>Natija</th>
                          </tr>
                        </thead>
                        <tbody>
                          @for (q of sortedQuestions(); track q.id; let qi = $index) {
                            <tr [class.mrt-correct]="reviewMeta(q.id)?.is_correct === true"
                                [class.mrt-wrong]="reviewMeta(q.id)?.is_correct === false">
                              <td class="mrt-num">{{ qi + 1 }}</td>
                              <td class="mrt-term" [innerHTML]="safe(q.question_text)"></td>
                              <td class="mrt-given" [class.mrt-given-wrong]="reviewMeta(q.id)?.is_correct === false">
                                {{ reviewAnswerText(q, null) || '—' }}
                              </td>
                              <td class="mrt-correct-val">{{ q.correct_answer }}</td>
                              <td class="mrt-badge-cell">
                                @if (reviewMeta(q.id)?.is_correct === true) {
                                  <span class="mrt-badge ok">✓</span>
                                } @else if (reviewMeta(q.id)?.is_correct === false) {
                                  <span class="mrt-badge err">✗</span>
                                } @else {
                                  <span class="mrt-badge na">—</span>
                                }
                              </td>
                            </tr>
                          }
                        </tbody>
                      </table>
                    </div>
                  } @else {
                    @for (q of sortedQuestions(); track q.id; let qi = $index) {
                      @if (getTypeName(q, null) !== 'rubric_display' && getTypeName(q, null) !== 'self_evaluation' && q.points > 0) {
                      <div class="review-card" [class.rv-correct]="reviewMeta(q.id)?.is_correct === true || reviewMeta(q.id)?.answer_data?.ai_is_correct === true" [class.rv-wrong]="reviewMeta(q.id)?.is_correct === false || reviewMeta(q.id)?.answer_data?.ai_is_correct === false">
                        <div class="q-header">
                          <span class="q-num" [class.done-num]="reviewMeta(q.id)?.is_correct === true || reviewMeta(q.id)?.answer_data?.ai_is_correct === true" [class.wrong-num]="reviewMeta(q.id)?.is_correct === false || reviewMeta(q.id)?.answer_data?.ai_is_correct === false">{{ qi + 1 }}</span>
                          <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                          @if (q.points > 0 && showPointsFor(getTypeName(q, null))) {
                            <span class="q-pts">{{ (reviewMeta(q.id)?.points_earned ?? reviewMeta(q.id)?.answer_data?.ai_points_earned) ?? 0 }}/{{ q.points }}</span>
                          }
                          @if (reviewMeta(q.id)?.is_correct === true || reviewMeta(q.id)?.answer_data?.ai_is_correct === true) { <span class="rv-badge rv-ok">✓ To'g'ri</span> }
                          @else if (reviewMeta(q.id)?.is_correct === false || reviewMeta(q.id)?.answer_data?.ai_is_correct === false) { <span class="rv-badge rv-err">✗ Noto'g'ri</span> }
                        </div>
                        @if (getTypeName(q, null) === 'multiple_choice') {
                          <div class="rv-options-list">
                            @for (opt of q.question_data?.options || []; track $index; let oi = $index) {
                              <div class="rv-opt"
                                [class.rv-opt-correct]="oi === q.correct_answer"
                                [class.rv-opt-wrong]="oi === reviewMeta(q.id)?.answer_data?.selected && oi !== q.correct_answer">
                                <span class="rv-opt-letter">{{ 'ABCDE'[oi] }}</span>
                                <span class="rv-opt-text">{{ opt }}</span>
                                @if (oi === q.correct_answer) {
                                  <span class="rv-opt-icon">✓</span>
                                } @else if (oi === reviewMeta(q.id)?.answer_data?.selected) {
                                  <span class="rv-opt-icon">✗</span>
                                }
                              </div>
                            }
                          </div>
                        } @else if (getTypeName(q, null) === 'matching') {
                          <div class="rv-match-compare">
                            <div class="rv-match-row" [class.rv-match-correct]="reviewMeta(q.id)?.is_correct === true" [class.rv-match-wrong]="reviewMeta(q.id)?.is_correct === false">
                              <div class="rv-match-col">
                                <span class="rv-match-label">Sizning javobingiz</span>
                                <span class="rv-match-val" [class.rv-match-val-wrong]="reviewMeta(q.id)?.is_correct === false">
                                  {{ reviewMeta(q.id)?.answer_data?.selected || '—' }}
                                </span>
                              </div>
                              <div class="rv-match-arrow">→</div>
                              <div class="rv-match-col">
                                <span class="rv-match-label">To'g'ri javob</span>
                                <span class="rv-match-val rv-match-val-correct">{{ q.correct_answer }}</span>
                              </div>
                            </div>
                          </div>
                        } @else if (getTypeName(q, null) === 'study_plan') {
                          <div class="study-plan-wrap" style="margin-top:10px">
                            <div class="sp-table-wrap">
                              <table class="sp-table">
                                <thead>
                                  <tr>
                                    <th>{{ q.question_data?.row_label_header || 'Day' }}</th>
                                    @for (col of q.question_data?.columns || []; track $index) {
                                      <th>{{ col }}</th>
                                    }
                                  </tr>
                                </thead>
                                <tbody>
                                  @for (row of q.question_data?.row_labels || []; track $index) {
                                    <tr>
                                      <td class="sp-day">{{ row }}</td>
                                      @for (col of q.question_data?.columns || []; track $index) {
                                        <td class="sp-rv-cell">{{ reviewMeta(q.id)?.answer_data?.cells?.[row]?.[col] || '—' }}</td>
                                      }
                                    </tr>
                                  }
                                </tbody>
                              </table>
                            </div>
                          </div>
                        } @else if (getTypeName(q, null) === 'goal_setting') {
                          <div class="goal-setting-wrap" style="margin-top:10px">
                            <table class="gs-table">
                              <thead>
                                <tr>
                                  <th class="gs-num-col">#</th>
                                  <th>{{ q.question_data?.column_label || 'Goals' }}</th>
                                </tr>
                              </thead>
                              <tbody>
                                @if (reviewMeta(q.id)?.answer_data?.rows?.length) {
                                  @for (row of reviewMeta(q.id)?.answer_data?.rows; track $index; let ri = $index) {
                                    <tr>
                                      <td class="gs-num">{{ ri + 1 }}</td>
                                      <td>
                                        <textarea class="gs-input" rows="2" readonly [value]="row"></textarea>
                                      </td>
                                    </tr>
                                  }
                                } @else {
                                  <tr>
                                    <td colspan="2" style="text-align: center; color: #999; padding: 10px;">Javob yo'q</td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                          </div>
                        } @else if (getTypeName(q, null) === 'project_responsibilities') {
                          <div class="proj-resp-wrap" style="margin-top:10px">
                            @for (field of q.question_data?.fields || []; track $index; let fi = $index) {
                              <div class="proj-field">
                                <label>{{ field.label }}</label>
                                @if (field.type === 'text') {
                                  <div class="rv-answer-text" style="padding:6px 10px;background:#f5f5f5;border-radius:6px;min-height:32px;">
                                    {{ reviewMeta(q.id)?.answer_data?.fields?.[fi]?.text || '—' }}
                                  </div>
                                } @else {
                                  @for (item of projListItems(field); track $index; let li = $index) {
                                    <div class="proj-list-row">
                                      <span>•</span>
                                      <div class="rv-answer-text" style="padding:4px 8px;background:#f5f5f5;border-radius:4px;flex:1;min-height:24px;">
                                        {{ reviewMeta(q.id)?.answer_data?.fields?.[fi]?.list?.[li] || '—' }}
                                      </div>
                                    </div>
                                  }
                                }
                              </div>
                            }
                          </div>
                        } @else {
                          <div class="rv-answer-wrap">
                            <div class="rv-label">Sizning javobingiz:</div>
                            <div class="rv-answer-text">{{ reviewAnswerText(q, null) }}</div>
                          </div>
                        }
                        @if (reviewMeta(q.id)?.feedback || reviewMeta(q.id)?.score_breakdown) {
                          <div class="ai-feedback-card">
                            <div class="ai-fb-header">🤖 AI Baholash</div>
                            @if (getTypeName(q, null) === 'essay' && reviewMeta(q.id)?.score_breakdown) {
                              <div class="ai-breakdown">
                                <div class="aib-row">
                                  <span class="aib-label">Kirish</span>
                                  <span class="aib-score">{{ reviewMeta(q.id)!.score_breakdown.intro ?? 0 }}/1</span>
                                </div>
                                <div class="aib-row">
                                  <span class="aib-label">1-fikr</span>
                                  <span class="aib-score">{{ reviewMeta(q.id)!.score_breakdown.body1 ?? 0 }}/1</span>
                                </div>
                                <div class="aib-row">
                                  <span class="aib-label">2-fikr</span>
                                  <span class="aib-score">{{ reviewMeta(q.id)!.score_breakdown.body2 ?? 0 }}/1</span>
                                </div>
                                <div class="aib-row">
                                  <span class="aib-label">Xulosa</span>
                                  <span class="aib-score">{{ reviewMeta(q.id)!.score_breakdown.conclusion ?? 0 }}/1</span>
                                </div>
                              </div>
                            }
                            @if (reviewMeta(q.id)?.feedback) {
                              <div class="ai-fb-text">{{ reviewMeta(q.id)!.feedback }}</div>
                            }
                          </div>
                        }
                      </div>
                      }
                    }
                  }
                </div>
              }
              <div style="margin-top:16px;text-align:center">
                <button class="btn-secondary" (click)="phase.set('submitted')">← Natijaga qaytish</button>
              </div>
            </div>
          }
        }

      </div>
    </main>
  `,
  styles: [`
    :host { display:flex;flex-direction:column;flex:1;overflow:hidden;background:#f1f5f9; }
    .page { display:flex;flex-direction:column;flex:1;overflow:hidden;font-family:'Inter',sans-serif; }
    .page-header { display:flex;align-items:center;gap:16px;padding:16px 30px;background:white;border-bottom:1px solid #e2e8f0; }
    .back-btn { background:none;border:1px solid #e2e8f0;border-radius:10px;padding:8px 14px;cursor:pointer;font-size:13px;color:#64748b;white-space:nowrap; }
    .back-btn:hover { background:#f8fafc; }
    .header-title { flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center; }
    .header-title h1 { font-size:18px;font-weight:700;color:#1e293b;margin:0; }
    .breadcrumb { display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-bottom:4px; }
    .bc-item { font-size:12px;font-weight:500;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap; }
    .bc-link { color:#6366f1;cursor:pointer;transition:color 0.15s; }
    .bc-link:hover { color:#4f46e5;text-decoration:underline; }
    .bc-current { color:#94a3b8; }
    .bc-sep { color:#cbd5e1;font-size:14px;line-height:1;flex-shrink:0; }
    .timer { background:#fef3c7;color:#d97706;font-size:13px;font-weight:600;padding:4px 12px;border-radius:20px;align-self:flex-start;margin-top:4px; }
    .timer.urgent { background:#fee2e2;color:#dc2626;animation:pulse 1s infinite; }
    @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.6} }
    .avatar { width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;flex-shrink:0; }
    .content { flex:1;overflow-y:auto;padding:24px; }
    .loading { display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px;gap:16px;color:#64748b; }
    .spinner { width:40px;height:40px;border:3px solid #e2e8f0;border-top-color:#6366f1;border-radius:50%;animation:spin 0.8s linear infinite; }
    @keyframes spin { to{transform:rotate(360deg)} }
    /* AI Grading Overlay */
    .ai-grading-overlay { position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(15,23,42,0.7);backdrop-filter:blur(4px);z-index:9999;display:flex;align-items:center;justify-content:center;animation:fadeIn 0.3s ease; }
    .ai-grading-card { background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:40px;border-radius:24px;box-shadow:0 20px 40px rgba(0,0,0,0.2);display:flex;flex-direction:column;align-items:center;max-width:400px; }
    @keyframes fadeIn { from{opacity:0} to{opacity:1} }
    /* Intro */
    .intro-card { max-width:560px;margin:0 auto;background:white;border-radius:20px;padding:40px;text-align:center; }
    .intro-icon { font-size:56px;margin-bottom:16px; }
    .intro-card h2 { font-size:22px;font-weight:700;color:#1e293b;margin:0 0 12px; }
    .intro-desc { font-size:14px;color:#64748b;line-height:1.7;margin-bottom:24px; }
    .intro-meta { display:flex;justify-content:center;gap:24px;margin-bottom:32px;flex-wrap:wrap; }
    .meta-item { display:flex;flex-direction:column;align-items:center;gap:4px; }
    .meta-label { font-size:11px;color:#94a3b8;text-transform:uppercase; }
    .meta-val { font-size:20px;font-weight:700;color:#6366f1; }
    /* Doing */
    .doing-wrap { max-width:800px;margin:0 auto; }
    .top-progress { height:4px;background:#e2e8f0;border-radius:2px;margin-bottom:6px;overflow:hidden; }
    .top-progress-fill { height:100%;background:linear-gradient(90deg,#6366f1,#8b5cf6);transition:width 0.4s; }
    .progress-info { display:flex;justify-content:space-between;font-size:12px;color:#64748b;margin-bottom:20px; }
    .part-block { margin-bottom:24px; }
    .part-header { margin-bottom:16px; }
    .part-header h2 { font-size:15px;font-weight:700;color:#1e293b;margin:0 0 8px; }
    .part-instructions { font-size:13px;color:#64748b;line-height:1.7;background:#f8fafc;padding:12px 16px;border-radius:10px;border-left:3px solid #6366f1; }
    .question-card { background:white;border-radius:16px;padding:20px;margin-bottom:12px;border:2px solid transparent;transition:border-color 0.2s; }
    .question-card.answered { border-color:#10b981; }
    .q-header { display:flex;align-items:flex-start;gap:12px;margin-bottom:16px; }
    .q-num { width:28px;height:28px;border-radius:8px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0; }
    .q-text { flex:1;font-size:14px;color:#1e293b;line-height:1.6; }
    .q-pts { font-size:11px;color:#6366f1;font-weight:600;white-space:nowrap; }
    /* MCQ */
    .options-list { display:flex;flex-direction:column;gap:8px; }
    .option-item { display:flex;align-items:center;gap:10px;padding:12px 16px;border:2px solid #e2e8f0;border-radius:10px;cursor:pointer;transition:all 0.15s; }
    .option-item:hover { border-color:#6366f1;background:#f5f3ff; }
    .option-item.selected { border-color:#6366f1;background:#ede9fe; }
    .option-item input[type=radio] { display:none; }
    .option-letter { width:24px;height:24px;border-radius:6px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex-shrink:0; }
    .option-item.selected .option-letter { background:#6366f1;color:white; }
    /* T/F */
    .tf-row { display:flex;gap:12px; }
    .tf-row .option-item { flex:1;justify-content:center;font-weight:600; }
    /* Matching drag-and-drop */
    .match-block { }
    .match-hint { font-size:13px;color:#64748b;margin-bottom:12px;padding:10px 14px;background:#f8fafc;border-radius:10px;border-left:3px solid #a5b4fc; }
    .match-cols { display:grid;grid-template-columns:1fr 1fr;gap:20px;align-items:start; }
    @media(max-width:600px) { .match-cols { grid-template-columns:1fr; } }
    .match-left-col, .match-right-col { display:flex;flex-direction:column;gap:10px; }
    .match-col-label { font-size:11px;font-weight:700;color:#94a3b8;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:2px;padding:0 4px; }
    /* Term wrap: term label + drop zone stacked */
    .match-term-wrap { display:flex;flex-direction:column;gap:4px; }
    .match-term { display:flex;align-items:center;gap:10px;padding:10px 14px;border:2px solid #e2e8f0;border-radius:10px 10px 0 0;background:white; }
    .match-term-num { width:24px;height:24px;border-radius:6px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0; }
    .match-term-text { flex:1;font-size:14px;color:#1e293b;line-height:1.4; }
    /* Drop zone */
    .match-drop-zone { min-height:46px;border:2px dashed #cbd5e1;border-top:none;border-radius:0 0 10px 10px;background:#f8fafc;display:flex;align-items:center;justify-content:center;padding:8px 12px;cursor:pointer;transition:all 0.15s; }
    .match-drop-zone:hover { border-color:#a5b4fc;background:#f5f3ff; }
    .match-drop-zone.match-dz-active { border-color:#6366f1;background:#ede9fe;border-style:solid; }
    .match-drop-zone.match-dz-filled { border-style:solid;border-color:#10b981;background:#f0fdf4;cursor:default; }
    .match-drop-zone.match-dz-ready { border-color:#6366f1;border-style:dashed;background:#f5f3ff; }
    .match-dz-placeholder { font-size:12px;color:#94a3b8;user-select:none; }
    /* Placed definition inside drop zone */
    .match-placed-def { display:flex;align-items:center;gap:8px;width:100%; }
    .match-placed-text { flex:1;font-size:14px;color:#065f46;font-weight:500;line-height:1.4; }
    .match-remove-btn { width:22px;height:22px;border-radius:50%;border:none;background:#fee2e2;color:#dc2626;font-size:14px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0;transition:background 0.15s; }
    .match-remove-btn:hover { background:#fca5a5; }
    /* Right-side draggable definitions */
    .match-def { padding:12px 14px;border:2px solid #e2e8f0;border-radius:10px;cursor:grab;transition:all 0.15s;background:white;font-size:14px;color:#374151;line-height:1.4;min-height:46px;display:flex;align-items:center;user-select:none; }
    .match-def:hover { border-color:#6366f1;background:#f5f3ff; }
    .match-def.match-def-selected { border-color:#6366f1;background:#ede9fe;box-shadow:0 0 0 3px rgba(99,102,241,0.2); }
    .match-def.match-def-dragging { opacity:0.4;cursor:grabbing; }
    .match-def-ghost { min-height:46px;border:2px dashed transparent;border-radius:10px; }
    /* Fill blank */
    .fill-blank-wrap { }
    .fill-template { font-size:13px;color:#1e293b;background:#f8fafc;padding:12px;border-radius:10px;margin-bottom:12px;line-height:1.7; }
    .blank-row { display:flex;align-items:center;gap:10px;margin-bottom:8px; }
    .blank-num { font-size:12px;color:#64748b;white-space:nowrap; }
    .blank-input { flex:1;padding:10px 14px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:14px;outline:none; }
    .blank-input:focus { border-color:#6366f1; }
    /* Text/Essay */
    .text-answer { width:100%;padding:12px 14px;border:1.5px solid #e2e8f0;border-radius:12px;font-size:14px;line-height:1.7;resize:vertical;outline:none;font-family:inherit;box-sizing:border-box; }
    .text-answer:focus { border-color:#6366f1; }
    .word-count { text-align:right;font-size:11px;color:#94a3b8;margin-top:4px; }
    .rubric-hint { display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px; }
    .rubric-tag { font-size:11px;padding:3px 10px;border-radius:20px;background:#e0e7ff;color:#4338ca; }
    /* Reading/Video */
    .reading-wrap { }
    .reading-content { font-size:14px;line-height:1.8;color:#374151;margin-bottom:16px;padding:16px;background:#f8fafc;border-radius:10px; }
    .video-wrap { display:flex;flex-direction:column;gap:12px; }
    .video-player { position:relative;padding-bottom:56.25%;height:0;border-radius:12px;overflow:hidden;background:#000; }
    .video-player > div { position:absolute;top:0;left:0;width:100%;height:100%; }
    .video-player-html5 { border-radius:12px;overflow:hidden; }
    .video-progress-row { display:flex;align-items:center;gap:10px; }
    .vp-bar { flex:1;height:6px;background:#e2e8f0;border-radius:3px;overflow:hidden; }
    .vp-fill { height:100%;background:linear-gradient(90deg,#6366f1,#8b5cf6);border-radius:3px;transition:width 0.5s; }
    .vp-pct { font-size:12px;font-weight:600;color:#6366f1;white-space:nowrap; }
    .video-watched-badge { display:inline-block;background:#d1fae5;color:#065f46;font-size:12px;font-weight:600;padding:5px 14px;border-radius:20px; }
    .btn-read-done { padding:10px 24px;background:#e2e8f0;border:none;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer;color:#64748b; }
    .btn-read-done.done { background:#d1fae5;color:#065f46; }
    .btn-watched { padding:10px 28px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border:none;border-radius:10px;font-size:13px;font-weight:600;cursor:pointer;transition:opacity 0.2s; }
    .btn-watched:hover { opacity:0.88; }
    /* Self eval */
    .self-eval-wrap { overflow-x:auto; }
    .eval-table { width:100%;border-collapse:collapse;font-size:13px; }
    .eval-table th { background:#f8fafc;padding:10px 12px;text-align:left;border:1px solid #e2e8f0;font-weight:600;color:#64748b; }
    .eval-table td { padding:10px 12px;border:1px solid #e2e8f0;color:#1e293b; }
    /* Goal setting */
    .goal-setting-wrap { overflow-x:auto; }
    .gs-table { width:100%;border-collapse:collapse;font-size:13px; }
    .gs-table th { background:#f8fafc;padding:10px 12px;text-align:left;border:1px solid #e2e8f0;font-weight:600;color:#64748b; }
    .gs-table td { padding:8px 12px;border:1px solid #e2e8f0; }
    .gs-num-col { width:40px;text-align:center; }
    .gs-del-col { width:40px;text-align:center; }
    .gs-num { text-align:center;color:#64748b;font-weight:600; }
    .gs-input { width:100%;padding:8px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:13px;outline:none;box-sizing:border-box;resize:vertical; }
    .gs-input:focus { border-color:#6366f1; }
    .gs-add-btn { margin-top:10px;padding:8px 18px;background:#6366f1;color:#fff;border:none;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;transition:background .2s; }
    .gs-add-btn:hover { background:#4f46e5; }
    .gs-del-btn { background:none;border:none;color:#ef4444;font-size:18px;cursor:pointer;line-height:1;padding:4px;border-radius:4px;transition:background .2s; }
    .gs-del-btn:hover { background:#fee2e2; }
    /* Self-evaluation */
    .se-table-card { background:#fff;border-radius:16px;border:1.5px solid #e0e7ff;padding:0;overflow:hidden;margin-bottom:16px;box-shadow:0 2px 12px rgba(99,102,241,0.08); }
    .se-table-header { padding:16px 20px;font-size:16px;font-weight:700;color:#4338ca;border-bottom:1px solid #e0e7ff;background:#f5f3ff; }
    .se-table-wrap { overflow-x:auto; }
    .se-table { width:100%;border-collapse:collapse;font-size:14px; }
    .se-table thead tr { background:#f8fafc; }
    .se-table thead th { padding:10px 14px;text-align:center;font-size:12px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0; }
    .se-table thead th.se-stmt-col { text-align:left; }
    .se-num-col { width:44px; }
    .se-opt-col { width:80px; }
    .se-table tbody tr { border-bottom:1px solid #f1f5f9;transition:background 0.15s; }
    .se-table tbody tr:hover { background:#fafbff; }
    .se-table tbody tr.se-row-answered { background:#f0fdf4; }
    .se-table td { padding:12px 14px; }
    .se-num { text-align:center;font-weight:700;color:#94a3b8;font-size:13px; }
    .se-stmt { color:#1e293b;font-size:14px; }
    .se-opt-cell { text-align:center; }
    .se-radio-label { display:flex;align-items:center;justify-content:center;cursor:pointer; }
    .se-radio-label input[type="radio"] { width:18px;height:18px;cursor:pointer;accent-color:#6366f1; }
    .se-rv-selected { display:flex;align-items:center;justify-content:center;color:#166534;font-size:18px;font-weight:700; }
    .se-rv-empty { display:flex;align-items:center;justify-content:center;color:#cbd5e1;font-size:14px; }
    /* Study plan */
    .study-plan-wrap { overflow-x:auto; }
    .sp-table { width:100%;border-collapse:collapse;font-size:13px; }
    .sp-table th { background:#f8fafc;padding:10px 12px;text-align:left;border:1px solid #e2e8f0;font-weight:600;color:#64748b; }
    .sp-table td { padding:8px 12px;border:1px solid #e2e8f0; }
    .sp-day { font-weight:600;color:#6366f1;white-space:nowrap; }
    .sp-input { width:100%;padding:8px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:12px;outline:none;box-sizing:border-box; }
    .sp-input:focus { border-color:#6366f1; }
    .sp-rv-cell { font-size:13px;color:#1e293b;white-space:pre-wrap;line-height:1.5; }
    /* Project responsibilities */
    .proj-resp-wrap { display:flex;flex-direction:column;gap:14px; }
    .proj-field { }
    .proj-field label { display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px; }
    .proj-input { width:100%;padding:10px 14px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:14px;outline:none;box-sizing:border-box; }
    .proj-input:focus { border-color:#6366f1; }
    .proj-list-row { display:flex;align-items:center;gap:8px;margin-bottom:6px; }
    .proj-list-row span { color:#6366f1;font-size:16px; }
    .proj-list-row input { flex:1;padding:8px 12px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:13px;outline:none; }
    /* Matching Review */
    .match-review-block { background:white;border-radius:16px;overflow:hidden;border:1.5px solid #e2e8f0;box-shadow:0 2px 12px rgba(0,0,0,0.06); }
    .match-review-header { display:flex;align-items:center;justify-content:space-between;padding:14px 20px;background:#f8fafc;border-bottom:1px solid #e2e8f0;font-size:14px;font-weight:700;color:#1e293b; }
    .match-review-score { background:#ede9fe;color:#6d28d9;padding:4px 14px;border-radius:20px;font-size:13px;font-weight:700; }
    .match-review-table { width:100%;border-collapse:collapse;font-size:13px; }
    .match-review-table thead tr { background:#f1f5f9; }
    .match-review-table thead th { padding:10px 16px;text-align:left;font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;border-bottom:1px solid #e2e8f0; }
    .match-review-table tbody tr { border-bottom:1px solid #f1f5f9;transition:background 0.15s; }
    .match-review-table tbody tr:last-child { border-bottom:none; }
    .match-review-table tbody tr.mrt-correct { background:#f0fdf4; }
    .match-review-table tbody tr.mrt-wrong { background:#fff5f5; }
    .match-review-table td { padding:12px 16px;vertical-align:middle; }
    .mrt-num { width:36px;font-weight:700;color:#94a3b8;font-size:12px; }
    .mrt-term { font-weight:600;color:#1e293b; }
    .mrt-given { color:#475569; }
    .mrt-given.mrt-given-wrong { color:#dc2626;text-decoration:line-through; }
    .mrt-correct-val { color:#059669;font-weight:600; }
    .mrt-badge-cell { text-align:center;width:50px; }
    .mrt-badge { display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;font-size:14px;font-weight:700; }
    .mrt-badge.ok { background:#dcfce7;color:#16a34a; }
    .mrt-badge.err { background:#fee2e2;color:#dc2626; }
    .mrt-badge.na { background:#f1f5f9;color:#94a3b8; }
    /* Rubric display - old (kept for fallback) */
    .rubric-display-wrap { display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#f8fafc;border-radius:10px; }
    .rubric-criterion { font-size:14px;font-weight:600;color:#1e293b; }
    .rubric-weight { font-size:16px;font-weight:700;color:#6366f1; }
    /* Rubric table card */
    .rubric-table-card {
      background:#fff;
      border-radius:16px;
      border:1.5px solid #e0e7ff;
      overflow:hidden;
      margin-bottom:16px;
      box-shadow:0 2px 12px rgba(99,102,241,0.08);
      transition:border-color 0.2s;
    }
    .rubric-table-card.all-read { border-color:#86efac; }
    .rubric-table-header {
      display:flex;
      align-items:center;
      gap:10px;
      padding:14px 20px;
      background:linear-gradient(135deg,#eef2ff,#f5f3ff);
      border-bottom:1px solid #e0e7ff;
      font-size:14px;
      font-weight:700;
      color:#4338ca;
    }
    .rubric-table-icon { display:flex;align-items:center;color:#6366f1; }
    .rubric-read-badge {
      margin-left:auto;
      background:#dcfce7;
      color:#16a34a;
      font-size:12px;
      font-weight:600;
      padding:3px 10px;
      border-radius:20px;
    }
    .rubric-table {
      width:100%;
      border-collapse:collapse;
      font-size:14px;
    }
    .rubric-table thead tr {
      background:#f8fafc;
    }
    .rubric-table thead th {
      padding:10px 20px;
      text-align:left;
      font-size:12px;
      font-weight:700;
      color:#64748b;
      text-transform:uppercase;
      letter-spacing:0.05em;
      border-bottom:1px solid #e2e8f0;
    }
    .rubric-table thead th.rt-weight { text-align:center; }
    .rubric-table tbody tr {
      border-bottom:1px solid #f1f5f9;
      transition:background 0.15s;
    }
    .rubric-table tbody tr:hover { background:#fafbff; }
    .rubric-table tbody tr.rt-last { border-bottom:none; }
    .rubric-table td { padding:12px 20px;color:#1e293b; }
    .rubric-table td.rt-num {
      width:40px;
      font-weight:700;
      color:#94a3b8;
      font-size:13px;
    }
    .rubric-table td.rt-criterion { font-weight:500; }
    .rubric-table td.rt-weight-val { text-align:center; }
    .rubric-table tfoot tr { background:#f8fafc;border-top:2px solid #e2e8f0; }
    .rubric-table tfoot td { padding:10px 20px;font-weight:700;color:#475569; }
    .rubric-table tfoot td.rt-total-label { text-align:right;font-size:13px; }
    .rubric-table tfoot td.rt-total-val { text-align:center; }
    .weight-badge {
      display:inline-block;
      background:#ede9fe;
      color:#6d28d9;
      font-size:13px;
      font-weight:700;
      padding:4px 12px;
      border-radius:20px;
      min-width:50px;
      text-align:center;
    }
    .weight-badge.total {
      background:#ddd6fe;
      color:#4c1d95;
      font-size:14px;
    }
    .rubric-table-footer {
      padding:14px 20px;
      background:#f8fafc;
      border-top:1px solid #e2e8f0;
      display:flex;
      justify-content:flex-end;
    }
    .btn-rubric-read {
      padding:9px 24px;
      background:linear-gradient(135deg,#6366f1,#8b5cf6);
      color:#fff;
      border:none;
      border-radius:10px;
      font-size:14px;
      font-weight:600;
      cursor:pointer;
      transition:all 0.2s;
    }
    .btn-rubric-read:hover:not(:disabled) { opacity:0.88;transform:translateY(-1px); }
    .btn-rubric-read.done, .btn-rubric-read:disabled {
      background:#dcfce7;
      color:#16a34a;
      cursor:default;
      transform:none;
    }
    /* Buttons */
    .btn-primary { padding:12px 32px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border:none;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer; }
    .btn-submit { padding:14px 40px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border:none;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;width:100%;margin-top:12px; }
    .btn-submit:disabled { opacity:0.6;cursor:not-allowed; }
    .ai-grading-indicator { display:flex;align-items:center;justify-content:center;gap:10px;padding:12px;background:#ede9fe;border-radius:12px;margin-bottom:8px;color:#6d28d9;font-size:14px;font-weight:600; }
    .ai-spinner { width:20px;height:20px;border:3px solid #c4b5fd;border-top-color:#7c3aed;border-radius:50%;animation:spin 0.8s linear infinite; }
    @keyframes spin { to { transform:rotate(360deg); } }
    .submit-row { margin-top:24px; }
    /* Result */
    .result-card { max-width:480px;margin:0 auto;background:white;border-radius:20px;padding:40px;text-align:center; }
    .result-icon { font-size:56px;margin-bottom:16px; }
    .result-card h2 { font-size:22px;font-weight:700;color:#1e293b;margin:0 0 24px; }
    .result-score { display:flex;align-items:baseline;justify-content:center;gap:4px; }
    .score-num { font-size:48px;font-weight:700;color:#6366f1; }
    .score-max { font-size:24px;color:#94a3b8; }
    .result-pct { font-size:20px;font-weight:600;color:#64748b;margin:8px 0; }
    .result-status { font-size:14px;font-weight:600;padding:6px 16px;border-radius:20px;display:inline-block;background:#fee2e2;color:#dc2626; }
    .result-status.passed { background:#d1fae5;color:#065f46; }
    .result-done-badge { font-size:16px;font-weight:600;color:#065f46;background:#d1fae5;padding:10px 28px;border-radius:20px;display:inline-block;margin:8px 0; }
    .empty { text-align:center;padding:80px;color:#64748b;display:flex;flex-direction:column;align-items:center;gap:16px; }
    /* Result actions */
    .result-actions { display:flex;justify-content:center;gap:12px;margin-top:24px;flex-wrap:wrap; }
    .btn-secondary { padding:11px 28px;background:white;border:1.5px solid #6366f1;color:#6366f1;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer;transition:background 0.15s; }
    .btn-secondary:hover { background:#f5f3ff; }
    .btn-link { display:block;margin-top:16px;background:none;border:none;color:#94a3b8;font-size:13px;cursor:pointer;text-decoration:underline; }
    /* Review */
    .review-wrap { max-width:800px;margin:0 auto; }
    .review-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:24px; }
    .review-header h2 { font-size:18px;font-weight:700;color:#1e293b;margin:0; }
    .review-card { background:white;border-radius:16px;padding:20px;margin-bottom:12px;border:2px solid #e2e8f0; }
    .review-card.rv-correct { border-color:#10b981; }
    .review-card.rv-wrong { border-color:#f87171; }
    .done-num { background:linear-gradient(135deg,#10b981,#059669) !important; }
    .wrong-num { background:linear-gradient(135deg,#f87171,#ef4444) !important; }
    .rv-badge { font-size:11px;font-weight:700;padding:3px 10px;border-radius:20px;white-space:nowrap;flex-shrink:0; }
    .rv-ok { background:#d1fae5;color:#065f46; }
    .rv-err { background:#fee2e2;color:#991b1b; }
    .rv-answer-wrap { background:#f8fafc;border-radius:10px;padding:12px 14px;margin-top:12px; }
    .rv-label { font-size:11px;color:#94a3b8;text-transform:uppercase;font-weight:600;margin-bottom:4px; }
    .rv-answer-text { font-size:14px;color:#1e293b;white-space:pre-wrap;line-height:1.6; }
    .rv-feedback { font-size:13px;color:#6366f1;margin-top:10px;padding:10px 14px;background:#ede9fe;border-radius:10px; }
    /* Review matching compare */
    .rv-match-compare { margin-top:12px; }
    .rv-match-row { display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:12px;border:1.5px solid #e2e8f0;background:#f8fafc; }
    .rv-match-correct { border-color:#86efac;background:#f0fdf4; }
    .rv-match-wrong { border-color:#fca5a5;background:#fff5f5; }
    .rv-match-col { flex:1;display:flex;flex-direction:column;gap:4px; }
    .rv-match-label { font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:#94a3b8; }
    .rv-match-val { font-size:13px;font-weight:500;color:#1e293b;padding:6px 10px;border-radius:8px;background:#fff;border:1px solid #e2e8f0; }
    .rv-match-val-wrong { color:#991b1b;background:#fee2e2;border-color:#fca5a5; }
    .rv-match-val-correct { color:#166534;background:#dcfce7;border-color:#86efac; }
    .rv-match-arrow { font-size:18px;color:#94a3b8;flex-shrink:0; }
    /* Review MCQ options */
    .rv-options-list { display:flex;flex-direction:column;gap:8px;margin-top:12px; }
    .rv-opt { display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:10px;border:1.5px solid #e2e8f0;font-size:14px;color:#374151; }
    .rv-opt-correct { background:#dcfce7;border-color:#86efac;color:#166534; }
    .rv-opt-wrong { background:#fee2e2;border-color:#fca5a5;color:#991b1b; }
    .rv-opt-letter { width:28px;height:28px;border-radius:6px;background:#e2e8f0;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;flex-shrink:0; }
    .rv-opt-correct .rv-opt-letter { background:#86efac;color:#166534; }
    .rv-opt-wrong .rv-opt-letter { background:#fca5a5;color:#991b1b; }
    .rv-opt-text { flex:1; }
    .rv-opt-icon { margin-left:auto;font-weight:700;font-size:16px; }
    .ai-feedback-card { background:#f5f3ff;border:1.5px solid #a78bfa;border-radius:12px;padding:14px 16px;margin-top:12px; }
    .ai-fb-header { font-size:11px;font-weight:700;color:#7c3aed;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px; }
    .ai-breakdown { display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px; }
    .aib-row { background:#ede9fe;border-radius:8px;padding:6px 14px;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:68px; }
    .aib-label { font-size:11px;color:#7c3aed;font-weight:600; }
    .aib-score { font-size:17px;font-weight:700;color:#5b21b6; }
    .ai-fb-text { font-size:13px;color:#4c1d95;line-height:1.65;white-space:pre-wrap; }
    /* Discussion chat */
    .disc-chat { display:flex;flex-direction:column;gap:0;border:1.5px solid #e2e8f0;border-radius:14px;overflow:hidden; }
    .disc-msgs-scroll { max-height:340px;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#fafbfc; }
    .disc-empty-msg { text-align:center;color:#94a3b8;font-size:13px;padding:20px 0; }
    .disc-loading { display:flex;align-items:center;justify-content:center;padding:24px; }
    .spinner-sm { width:24px;height:24px;border:2.5px solid #e2e8f0;border-top-color:#6366f1;border-radius:50%;animation:spin 0.8s linear infinite; }
    .disc-row { display:flex;gap:8px;align-items:flex-start; }
    .disc-row-mine { flex-direction:row-reverse; }
    .disc-row-teacher { }
    .disc-avatar-sm { width:30px;height:30px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .disc-row-teacher .disc-avatar-sm { background:linear-gradient(135deg,#f59e0b,#d97706); }
    .disc-msg-wrap { display:flex;flex-direction:column;gap:2px;max-width:70%; }
    .disc-row-mine .disc-msg-wrap { align-items:flex-end; }
    .disc-sender-name { font-size:11px;color:#94a3b8;font-weight:600; }
    .disc-bubble { background:#e2e8f0;border-radius:12px 12px 12px 4px;padding:9px 13px;font-size:14px;color:#1e293b;line-height:1.5;white-space:pre-wrap;word-break:break-word; }
    .disc-mine { background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border-radius:12px 12px 4px 12px; }
    .disc-teacher-bubble { background:linear-gradient(135deg,#fef3c7,#fde68a);color:#92400e;border-radius:12px 12px 12px 4px; }
    .disc-time { font-size:10px;color:#94a3b8;margin-top:2px; }
    .disc-input-area { display:flex;gap:8px;padding:10px;border-top:1.5px solid #e2e8f0;background:white;align-items:flex-end; }
    .disc-textarea { flex:1;border:1.5px solid #e2e8f0;border-radius:10px;padding:8px 12px;font-size:13px;font-family:inherit;resize:none;outline:none;line-height:1.5; }
    .disc-textarea:focus { border-color:#6366f1; }
    .disc-send { width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);border:none;color:white;font-size:16px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:opacity 0.2s; }
    .disc-send:disabled { opacity:0.4;cursor:not-allowed; }
  `]
})
export class StudentAssignmentComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private sanitizer = inject(DomSanitizer);
  private gemini = inject(GeminiService);
  aiGrading = signal(false);
  auth = inject(StudentAuthService);

  phase = signal<Phase>('loading');
  assignment = signal<AssignmentDetail | null>(null);
  attempt = signal<AssignmentAttempt | null>(null);
  submitting = signal(false);
  breadcrumbs = signal<BreadcrumbItem[]>([]);
  timeLeft = signal(0);
  private timerInterval: any;
  private answersMap = new Map<string, any>();
  answeredCount = signal(0);
  answeredIds = signal<Set<string>>(new Set());
  videoProgress = signal<Record<string, number>>({});
  private ytPlayers = new Map<string, any>();
  private ytPollingIntervals = new Map<string, any>();
  private saveDebounces = new Map<string, any>();
  reviewLoading = signal(false);
  private reviewMap = new Map<string, QuestionAnswer>();

  // ── Discussion ──────────────────────────────────────────────
  private discService = inject(DiscussionService);
  private discMsgMap = signal<Record<string, DiscussionMessage[]>>({});
  private discTextMap = signal<Record<string, string>>({});
  private discLoadingMap = signal<Record<string, boolean>>({});
  private discSendingMap = signal<Record<string, boolean>>({});

  currentStudentId() { return this.auth.student()?.id || ''; }
  discGetMessages(qId: string): DiscussionMessage[] { return this.discMsgMap()[qId] || []; }
  discGetText(qId: string): string { return this.discTextMap()[qId] || ''; }
  discIsLoading(qId: string): boolean { return !!this.discLoadingMap()[qId]; }
  discIsSending(qId: string): boolean { return !!this.discSendingMap()[qId]; }

  onDiscInput(qId: string, event: Event) {
    const val = (event.target as HTMLTextAreaElement).value;
    this.discTextMap.update(m => ({ ...m, [qId]: val }));
  }

  private loadDiscussion(qId: string) {
    this.discLoadingMap.update(m => ({ ...m, [qId]: true }));
    this.discService.getByQuestion(qId)
      .pipe(catchError(() => of([])))
      .subscribe(msgs => {
        this.discMsgMap.update(m => ({ ...m, [qId]: msgs }));
        this.discLoadingMap.update(m => ({ ...m, [qId]: false }));
        setTimeout(() => {
          const el = document.getElementById('disc-' + qId);
          if (el) el.scrollTop = el.scrollHeight;
        }, 50);
      });
  }

  sendDiscMsg(qId: string) {
    const text = this.discGetText(qId).trim();
    const studentId = this.auth.student()?.id;
    if (!text || !studentId || this.discIsSending(qId)) return;

    this.discSendingMap.update(m => ({ ...m, [qId]: true }));
    this.discService.send({ question: qId, student: studentId, sender_type: 'student', message: text })
      .subscribe({
        next: (newMsg) => {
          this.discMsgMap.update(m => ({ ...m, [qId]: [...(m[qId] || []), newMsg] }));
          this.discTextMap.update(m => ({ ...m, [qId]: '' }));
          this.discSendingMap.update(m => ({ ...m, [qId]: false }));
          // Mark as answered on first message
          if (!this.isAnswered(qId)) {
            this.saveAnswer(qId, { discussion: true });
          }
          setTimeout(() => {
            const el = document.getElementById('disc-' + qId);
            if (el) el.scrollTop = el.scrollHeight;
          }, 50);
        },
        error: () => this.discSendingMap.update(m => ({ ...m, [qId]: false })),
      });
  }

  fmtDiscTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString('uz-UZ', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  }

  private loadAllDiscussions() {
    const a = this.assignment();
    if (!a) return;
    const allQ: { q: Question; part: AssignmentPartDetail | null }[] = [
      ...a.parts.flatMap(p => p.questions.map(q => ({ q, part: p }))),
      ...a.questions.map(q => ({ q, part: null })),
    ];
    allQ.filter(({ q, part }) => this.getTypeName(q, part) === 'discussion')
      .forEach(({ q }) => this.loadDiscussion(q.id));
  }

  initials() {
    return (this.auth.student()?.full_name || 'S')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  navigateCrumb(crumb: BreadcrumbItem) {
    if (crumb.url) this.router.navigateByUrl(crumb.url);
  }

  private buildBreadcrumbs(assignment: AssignmentDetail) {
    const base = environment.apiUrl;
    const lessonId = assignment.lesson;
    if (!lessonId) return;

    this.http.get<any>(`${base}/lessons/${lessonId}/`).pipe(catchError(() => of(null)))
      .subscribe(lesson => {
        if (!lesson) return;
        const moduleId = lesson.module;
        const parentId = lesson.parent;

        const module$ = this.http.get<any>(`${base}/modules/${moduleId}/`).pipe(catchError(() => of(null)));
        const parent$ = parentId
          ? this.http.get<any>(`${base}/lessons/${parentId}/`).pipe(catchError(() => of(null)))
          : of(null);

        forkJoin({ module: module$, parent: parent$ }).subscribe(({ module, parent }) => {
          const crumbs: BreadcrumbItem[] = [];
          if (module) crumbs.push({ label: module.title, url: `/student/courses/${moduleId}` });
          if (parent) crumbs.push({ label: parent.title, url: `/student/lessons/${parentId}` });
          crumbs.push({ label: lesson.title, url: `/student/lessons/${lessonId}` });
          crumbs.push({ label: assignment.title });
          this.breadcrumbs.set(crumbs);
        });
      });
  }

  safe(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html || '');
  }

  safeUrl(url: string) {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  showPointsFor(type: string | undefined | null): boolean {
    if (!type) return false;
    const validTypes = ['multiple_choice', 'matching', 'essay', 'short_answer', 'fill_blank', 'true_false'];
    return validTypes.includes(type);
  }

  allParts = computed(() => [...(this.assignment()?.parts || [])].sort((a, b) => a.order_index - b.order_index));
  sortedQuestions = computed(() => [...(this.assignment()?.questions || [])].sort((a, b) => a.order_index - b.order_index));

  /** Savol pointslaridan hisoblangan max ball */
  questionsMaxScore = computed(() => {
    const a = this.assignment();
    if (!a) return 0;
    const allQ = [...a.parts.flatMap(p => p.questions), ...a.questions];
    const sum = allQ.reduce((s, q) => s + (q.points || 0), 0);
    return sum > 0 ? sum : (a.total_points || 0);
  });

  totalQuestions = computed(() => {
    const a = this.assignment();
    if (!a) return 0;
    return a.parts.reduce((s, p) => s + p.questions.length, 0) + a.questions.length;
  });
  answeredPct = computed(() => {
    const t = this.totalQuestions();
    return t ? Math.round(this.answeredCount() / t * 100) : 0;
  });

  sortedPartQuestions(part: AssignmentPartDetail): Question[] {
    return [...part.questions].sort((a, b) => a.order_index - b.order_index);
  }

  getRubricQuestions(part: AssignmentPartDetail): Question[] {
    return this.sortedPartQuestions(part).filter(q => this.getTypeName(q, part) === 'rubric_display');
  }

  isFirstRubric(q: Question, part: AssignmentPartDetail): boolean {
    return this.getRubricQuestions(part)[0]?.id === q.id;
  }

  getSelfEvalPartQuestions(part: AssignmentPartDetail): Question[] {
    return this.sortedPartQuestions(part).filter(q => this.getTypeName(q, part) === 'self_evaluation');
  }

  isFirstSelfEvalInPart(q: Question, part: AssignmentPartDetail): boolean {
    return this.getSelfEvalPartQuestions(part)[0]?.id === q.id;
  }

  markAllRubricsRead(part: AssignmentPartDetail): void {
    this.getRubricQuestions(part).forEach(q => this.saveAnswer(q.id, { read: true }));
  }

  allRubricsRead(part: AssignmentPartDetail): boolean {
    return this.getRubricQuestions(part).every(q => this.isAnswered(q.id));
  }

  getRubricQuestionsGlobal(): Question[] {
    return this.sortedQuestions().filter(q => this.getTypeName(q, null) === 'rubric_display');
  }

  getSelfEvalQuestionsGlobal(): Question[] {
    return this.sortedQuestions().filter(q => this.getTypeName(q, null) === 'self_evaluation');
  }

  getSelfEvalOptions(): string[] {
    const first = this.getSelfEvalQuestionsGlobal()[0];
    return first?.question_data?.options || ['Yes', 'Partly', 'No'];
  }

  isFirstRubricGlobal(q: Question): boolean {
    return this.getRubricQuestionsGlobal()[0]?.id === q.id;
  }

  markAllRubricsReadGlobal(): void {
    this.getRubricQuestionsGlobal().forEach(q => this.saveAnswer(q.id, { read: true }));
  }

  allRubricsReadGlobal(): boolean {
    return this.getRubricQuestionsGlobal().every(q => this.isAnswered(q.id));
  }

  rubricTotalWeightGlobal(): number {
    return this.getRubricQuestionsGlobal().reduce((s, q) => s + (q.question_data?.weight ?? 0), 0);
  }

  getTypeName(q: Question, part: AssignmentPartDetail | null): string {
    const a = this.assignment();
    if (!a) return '';
    if (part?.assignment_type_detail) return part.assignment_type_detail.name.toLowerCase();
    return a.assignment_type.name.toLowerCase();
  }

  formatTime(secs: number): string {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  isAnswered(qId: string): boolean { return this.answeredIds().has(qId); }
  getAnswer(qId: string): any { return this.answersMap.get(qId); }

  wordCount(text: string): number {
    return text?.trim() ? text.trim().split(/\s+/).length : 0;
  }

  matchingPool(q: Question): string[] {
    const distractors: string[] = q.question_data?.distractors || [];
    const pool = [q.correct_answer, ...distractors].filter(Boolean);
    return pool;
  }

  // ── Matching drag-and-drop ────────────────────────────────────
  private matchPoolCache = new Map<string, string[]>();
  matchDraggedDef = signal<string | null>(null);
  matchDragOverTerm = signal<string | null>(null);
  matchSelectedDef = signal<string | null>(null);

  isMatchingPart(part: AssignmentPartDetail): boolean {
    return part.assignment_type_detail?.name?.toLowerCase() === 'matching';
  }

  isGlobalMatchingAssignment(): boolean {
    return this.assignment()?.assignment_type?.name?.toLowerCase() === 'matching';
  }

  private globalMatchPoolCache: string[] | null = null;

  getMatchPoolGlobal(): string[] {
    if (!this.globalMatchPoolCache) {
      const pool = new Set<string>();
      this.sortedQuestions().forEach(q => {
        if (q.correct_answer) pool.add(q.correct_answer);
        (q.question_data?.distractors || []).forEach((d: string) => pool.add(d));
      });
      const arr = Array.from(pool).filter(Boolean);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      this.globalMatchPoolCache = arr;
    }
    return this.globalMatchPoolCache;
  }

  getDefOwnerGlobal(def: string): string | null {
    for (const q of this.sortedQuestions()) {
      if (this.getAnswer(q.id)?.selected === def) return q.id;
    }
    return null;
  }

  private assignDefGlobal(termId: string, def: string) {
    const prevOwner = this.getDefOwnerGlobal(def);
    if (prevOwner && prevOwner !== termId) {
      this.answersMap.set(prevOwner, { selected: null });
      this.answeredIds.update(s => { const ns = new Set(s); ns.delete(prevOwner); return ns; });
      this.answeredCount.update(n => n - 1);
    }
    this.saveAnswer(termId, { selected: def });
  }

  onMatchDropGlobal(event: DragEvent, qId: string) {
    event.preventDefault();
    const def = this.matchDraggedDef();
    this.matchDragOverTerm.set(null);
    this.matchDraggedDef.set(null);
    if (!def) return;
    this.assignDefGlobal(qId, def);
  }

  onMatchDropZoneClickGlobal(qId: string) {
    const def = this.matchSelectedDef();
    if (!def) return;
    this.assignDefGlobal(qId, def);
    this.matchSelectedDef.set(null);
  }

  removeMatchedDefGlobal(qId: string, event: MouseEvent) {
    event.stopPropagation();
    const wasAnswered = this.answersMap.has(qId) && this.getAnswer(qId)?.selected != null;
    this.answersMap.set(qId, { selected: null });
    if (wasAnswered) {
      this.answeredIds.update(s => { const ns = new Set(s); ns.delete(qId); return ns; });
      this.answeredCount.update(n => n - 1);
    }
  }

  getMatchPool(part: AssignmentPartDetail): string[] {
    if (!this.matchPoolCache.has(part.id)) {
      const pool = new Set<string>();
      this.sortedPartQuestions(part).forEach(q => {
        if (q.correct_answer) pool.add(q.correct_answer);
        (q.question_data?.distractors || []).forEach((d: string) => pool.add(d));
      });
      const arr = Array.from(pool).filter(Boolean);
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      this.matchPoolCache.set(part.id, arr);
    }
    return this.matchPoolCache.get(part.id)!;
  }

  getMatchedDef(qId: string): string | null {
    return this.getAnswer(qId)?.selected ?? null;
  }

  getDefOwner(def: string, part: AssignmentPartDetail): string | null {
    for (const q of this.sortedPartQuestions(part)) {
      if (this.getAnswer(q.id)?.selected === def) return q.id;
    }
    return null;
  }

  private assignDef(termId: string, def: string, part: AssignmentPartDetail) {
    const prevOwner = this.getDefOwner(def, part);
    if (prevOwner && prevOwner !== termId) {
      this.answersMap.set(prevOwner, { selected: null });
      this.answeredIds.update(s => { const ns = new Set(s); ns.delete(prevOwner); return ns; });
      this.answeredCount.update(n => n - 1);
    }
    this.saveAnswer(termId, { selected: def });
  }

  // Drag events
  onMatchDragStart(def: string) {
    this.matchDraggedDef.set(def);
    this.matchSelectedDef.set(null);
  }

  onMatchDragEnd() {
    this.matchDraggedDef.set(null);
    this.matchDragOverTerm.set(null);
  }

  onMatchDragOver(event: DragEvent, qId: string) {
    event.preventDefault();
    this.matchDragOverTerm.set(qId);
  }

  onMatchDragLeave(qId: string) {
    if (this.matchDragOverTerm() === qId) this.matchDragOverTerm.set(null);
  }

  onMatchDrop(event: DragEvent, qId: string, part: AssignmentPartDetail) {
    event.preventDefault();
    const def = this.matchDraggedDef();
    this.matchDragOverTerm.set(null);
    this.matchDraggedDef.set(null);
    if (!def) return;
    this.assignDef(qId, def, part);
  }

  // Click / tap events (mobile fallback)
  onMatchDefClick(def: string) {
    this.matchSelectedDef.set(this.matchSelectedDef() === def ? null : def);
  }

  onMatchDropZoneClick(qId: string, part: AssignmentPartDetail) {
    const def = this.matchSelectedDef();
    if (!def) return;
    this.assignDef(qId, def, part);
    this.matchSelectedDef.set(null);
  }

  removeMatchedDef(qId: string, event: MouseEvent, part: AssignmentPartDetail) {
    event.stopPropagation();
    const wasAnswered = this.answersMap.has(qId) && this.getAnswer(qId)?.selected != null;
    this.answersMap.set(qId, { selected: null });
    if (wasAnswered) {
      this.answeredIds.update(s => { const ns = new Set(s); ns.delete(qId); return ns; });
      this.answeredCount.update(n => n - 1);
    }
  }

  fillBlanks(q: Question): number[] {
    const template = q.question_data?.template || '';
    const count = (template.match(/___/g) || []).length || 1;
    return Array.from({ length: count }, (_, i) => i);
  }

  getFillAnswer(qId: string, idx: number): string {
    const ans = this.answersMap.get(qId);
    return ans?.answers?.[idx] || '';
  }

  onFillBlank(qId: string, idx: number, event: Event) {
    const val = (event.target as HTMLInputElement).value;
    const current = this.answersMap.get(qId)?.answers || [];
    const updated = [...current];
    updated[idx] = val;
    this.saveAnswerDebounced(qId, { answers: updated });
  }

  onTextAnswer(qId: string, event: Event) {
    const val = (event.target as HTMLTextAreaElement).value;
    this.saveAnswerDebounced(qId, { text: val });
  }

  getSelfEvalAnswer(qId: string, statementIdx: number): string | null {
    return this.answersMap.get(qId)?.answers?.[statementIdx] ?? null;
  }

  onSelfEval(qId: string, stIdx: number, opt: string, totalStatements: number) {
    const current = this.answersMap.get(qId)?.answers || {};
    const updated = { ...current, [stIdx]: opt };
    this.saveAnswer(qId, { answers: updated });
  }

  dynamicGoalRows(qId: string, q: Question): string[] {
    const saved = this.answersMap.get(qId)?.rows;
    if (Array.isArray(saved) && saved.length > 0) return saved;
    const initial = q.question_data?.row_labels as string[] || [];
    return initial.length > 0 ? [...initial] : ['', '', '', ''];
  }

  addGoalRow(qId: string, q: Question) {
    const rows = [...this.dynamicGoalRows(qId, q), ''];
    this.saveAnswerDebounced(qId, { rows });
  }

  removeGoalRow(qId: string, idx: number, q: Question) {
    const rows = this.dynamicGoalRows(qId, q).filter((_, i) => i !== idx);
    this.saveAnswerDebounced(qId, { rows: rows.length > 0 ? rows : [''] });
  }

  onGoalRowInput(qId: string, idx: number, event: Event, q: Question) {
    const val = (event.target as HTMLInputElement).value;
    const rows = [...this.dynamicGoalRows(qId, q)];
    rows[idx] = val;
    this.saveAnswerDebounced(qId, { rows });
  }

  getGoalAnswer(qId: string, idx: number): string {
    return this.answersMap.get(qId)?.rows?.[idx] || '';
  }

  onGoalAnswer(qId: string, idx: number, event: Event, total: number) {
    const val = (event.target as HTMLInputElement).value;
    const current = this.answersMap.get(qId)?.rows || [];
    const updated = Array.isArray(current) ? [...current] : [];
    updated[idx] = val;
    this.saveAnswerDebounced(qId, { rows: updated });
  }

  getStudyPlanCell(qId: string, row: string, col: string): string {
    return this.answersMap.get(qId)?.cells?.[row]?.[col] || '';
  }

  onStudyPlanCell(qId: string, row: string, col: string, event: Event, qData: any) {
    const val = (event.target as HTMLInputElement).value;
    const current = this.answersMap.get(qId)?.cells || {};
    const rowCurrent = current[row] || {};
    const updated = { ...current, [row]: { ...rowCurrent, [col]: val } };
    this.saveAnswerDebounced(qId, { cells: updated });
  }

  projListItems(field: any): number[] {
    return Array.from({ length: field.items || 3 }, (_, i) => i);
  }

  getProjAnswer(qId: string, fieldIdx: number, key: string | number): string {
    const ans = this.answersMap.get(qId)?.fields?.[fieldIdx];
    if (!ans) return '';
    if (key === 'text') return ans.text || '';
    return ans.list?.[key as number] || '';
  }

  onProjAnswer(qId: string, fieldIdx: number, key: string | number, event: Event, fields: any[]) {
    const val = (event.target as HTMLInputElement).value;
    const current = this.answersMap.get(qId)?.fields || {};
    const fieldCurrent = current[fieldIdx] || {};
    let updated: any;
    if (key === 'text') {
      updated = { ...current, [fieldIdx]: { ...fieldCurrent, text: val } };
    } else {
      const listCurrent = fieldCurrent.list || {};
      updated = { ...current, [fieldIdx]: { ...fieldCurrent, list: { ...listCurrent, [key]: val } } };
    }
    this.saveAnswerDebounced(qId, { fields: updated });
  }

  // ── Video tracking ──────────────────────────────────────────

  isYouTube(url: string): boolean {
    return !!(url?.includes('youtube.com') || url?.includes('youtu.be'));
  }

  ytEmbed(url: string) {
    const id = this.getYouTubeVideoId(url);
    return this.sanitizer.bypassSecurityTrustResourceUrl(
      `https://www.youtube.com/embed/${id}?rel=0`
    );
  }

  private getYouTubeVideoId(url: string): string {
    if (url.includes('watch?v=')) return url.split('watch?v=')[1].split('&')[0];
    if (url.includes('youtu.be/')) return url.split('youtu.be/')[1].split('?')[0];
    if (url.includes('embed/')) return url.split('embed/')[1].split('?')[0];
    return '';
  }

  getVideoProgress(qId: string): number {
    return this.videoProgress()[qId] ?? 0;
  }

  private updateVideoProgress(qId: string, pct: number) {
    const current = this.videoProgress()[qId] ?? 0;
    if (pct <= current) return;
    this.videoProgress.update(m => ({ ...m, [qId]: pct }));
    this.saveAnswer(qId, { watched: pct >= 80, percent: pct });
  }

  onVideoTimeUpdate(qId: string, event: Event) {
    const video = event.target as HTMLVideoElement;
    if (!video.duration) return;
    const pct = Math.round(video.currentTime / video.duration * 100);
    if (pct % 5 === 0) this.updateVideoProgress(qId, pct);  // save every 5%
  }

  onVideoEnded(qId: string) {
    this.updateVideoProgress(qId, 100);
  }

  markWatched(qId: string) {
    this.videoProgress.update(m => ({ ...m, [qId]: 100 }));
    this.saveAnswer(qId, { watched: true, percent: 100 });
  }

  private loadYouTubeApi(): Promise<void> {
    return new Promise(resolve => {
      if ((window as any).YT?.Player) { resolve(); return; }
      const prev = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        if (prev) prev();
        resolve();
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    });
  }

  private initYTPlayer(qId: string, url: string) {
    if (this.ytPlayers.has(qId)) return;
    const el = document.getElementById('yt-' + qId);
    if (!el) return;
    const videoId = this.getYouTubeVideoId(url);
    if (!videoId) return;
    const player = new (window as any).YT.Player('yt-' + qId, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: { origin: window.location.origin },
      events: {
        onStateChange: (e: any) => this.onYTStateChange(qId, e.data, player),
      }
    });
    this.ytPlayers.set(qId, player);
  }

  private onYTStateChange(qId: string, state: number, player: any) {
    const PLAYING = 1, PAUSED = 2, ENDED = 0;
    if (state === PLAYING) {
      if (!this.ytPollingIntervals.has(qId)) {
        const iv = setInterval(() => {
          try {
            const cur: number = player.getCurrentTime();
            const dur: number = player.getDuration();
            if (dur > 0) this.updateVideoProgress(qId, Math.round(cur / dur * 100));
          } catch { }
        }, 3000);
        this.ytPollingIntervals.set(qId, iv);
      }
    } else if (state === PAUSED) {
      clearInterval(this.ytPollingIntervals.get(qId));
      this.ytPollingIntervals.delete(qId);
    } else if (state === ENDED) {
      clearInterval(this.ytPollingIntervals.get(qId));
      this.ytPollingIntervals.delete(qId);
      this.updateVideoProgress(qId, 100);
    }
  }

  private initAllVideoPlayers() {
    const a = this.assignment();
    if (!a) return;
    const allQuestions: { q: Question; part: AssignmentPartDetail | null }[] = [
      ...a.parts.flatMap(p => p.questions.map(q => ({ q, part: p }))),
      ...a.questions.map(q => ({ q, part: null })),
    ];
    const videoQs = allQuestions.filter(({ q, part }) =>
      this.getTypeName(q, part) === 'video_watch' && this.isYouTube(q.question_data?.video_url)
    );
    if (videoQs.length === 0) return;
    this.loadYouTubeApi().then(() => {
      videoQs.forEach(({ q }) => this.initYTPlayer(q.id, q.question_data.video_url));
    });
  }

  ngOnInit() {
    const assignmentId = this.route.snapshot.paramMap.get('assignmentId') || '';
    const studentId = this.auth.student()?.id;
    const base = environment.apiUrl;

    forkJoin({
      assignment: this.http.get<AssignmentDetail>(`${base}/assignments/${assignmentId}/`).pipe(catchError(() => of(null))),
      attempts: this.http.get<any>(`${base}/attempts/?student_id=${studentId}&assignment_id=${assignmentId}`).pipe(
        catchError(() => of([]))
      ),
    }).subscribe(({ assignment, attempts }) => {
      if (!assignment) { this.phase.set('error'); return; }
      this.assignment.set(assignment);
      this.buildBreadcrumbs(assignment);

      const list: any[] = Array.isArray(attempts) ? attempts : (attempts?.results || []);
      const submitted = list.find((a: any) => a.submitted_at);
      if (submitted) {
        this.attempt.set(submitted);
        this.phase.set('submitted');
        return;
      }
      const inProgress = list.find((a: any) => !a.submitted_at);
      if (inProgress) {
        this.attempt.set(inProgress);
        if (assignment.time_limit) {
          this.timeLeft.set(assignment.time_limit * 60);
          this.startTimer();
        }
        this.loadExistingAnswers(inProgress.id);
        this.phase.set('doing');
        setTimeout(() => { this.initAllVideoPlayers(); this.loadAllDiscussions(); }, 300);
        return;
      }
      this.phase.set('intro');
    });
  }

  private loadExistingAnswers(attemptId: string) {
    this.http.get<any>(`${environment.apiUrl}/answers/?attempt_id=${attemptId}`)
      .pipe(catchError(() => of([])))
      .subscribe(data => {
        const list: any[] = Array.isArray(data) ? data : (data?.results || []);
        list.forEach(a => {
          this.answersMap.set(a.question, a.answer_data);
          this.answeredIds.update(s => new Set([...s, a.question]));
        });
        this.answeredCount.set(list.length);
      });
  }

  startAttempt() {
    const a = this.assignment()!;
    const studentId = this.auth.student()?.id;

    // max_score ni savol ballari yig'indisidan hisoblash
    const allQ = [...a.parts.flatMap((p: any) => p.questions), ...a.questions];
    const calcMax = allQ.reduce((s: number, q: any) => s + (q.points || 0), 0);
    const max_score = calcMax > 0 ? calcMax : a.total_points;

    this.http.post<AssignmentAttempt>(`${environment.apiUrl}/attempts/`, {
      student: studentId,
      assignment: a.id,
      max_score,
    }).subscribe({
      next: (attempt) => {
        this.attempt.set(attempt);
        this.phase.set('doing');
        if (a.time_limit) {
          this.timeLeft.set(a.time_limit * 60);
          this.startTimer();
        }
        setTimeout(() => { this.initAllVideoPlayers(); this.loadAllDiscussions(); }, 300);
      },
      error: () => alert('Attempt yaratishda xatolik.')
    });
  }

  private startTimer() {
    this.timerInterval = setInterval(() => {
      const left = this.timeLeft() - 1;
      if (left <= 0) {
        clearInterval(this.timerInterval);
        this.timeLeft.set(0);
        this.submitAttempt();
      } else {
        this.timeLeft.set(left);
      }
    }, 1000);
  }

  saveAnswerDebounced(qId: string, data: any) {
    // Optimistic local update
    const wasAnswered = this.answersMap.has(qId);
    this.answersMap.set(qId, data);
    if (!wasAnswered) {
      this.answeredCount.update(n => n + 1);
      this.answeredIds.update(s => new Set([...s, qId]));
    }
    clearTimeout(this.saveDebounces.get(qId));
    this.saveDebounces.set(qId, setTimeout(() => {
      this.saveDebounces.delete(qId);
      const attempt = this.attempt();
      if (!attempt) return;
      this.http.post(`${environment.apiUrl}/answers/`, {
        attempt: attempt.id,
        question: qId,
        answer_data: data,
      }).pipe(catchError(() => of(null))).subscribe();
    }, 600));
  }

  saveAnswer(qId: string, data: any) {
    const attempt = this.attempt();
    if (!attempt) return;
    const wasAnswered = this.answersMap.has(qId);
    this.answersMap.set(qId, data);
    if (!wasAnswered) {
      this.answeredCount.update(n => n + 1);
      this.answeredIds.update(s => new Set([...s, qId]));
    }

    this.http.post(`${environment.apiUrl}/answers/`, {
      attempt: attempt.id,
      question: qId,
      answer_data: data,
    }).pipe(catchError(() => of(null))).subscribe();
  }

  submitAttempt() {
    const attempt = this.attempt();
    if (!attempt || this.submitting() || this.aiGrading()) return;

    this.saveDebounces.forEach(t => clearTimeout(t));
    this.saveDebounces.clear();

    const aiQuestions = this.collectAiQuestions();

    if (aiQuestions.length === 0) {
      this.submitting.set(true);
      this.doSubmit(attempt);
      return;
    }

    this.aiGrading.set(true);
    const tasks: Observable<void>[] = aiQuestions.map(({ q, part }) =>
      this.gradeOneQuestion(attempt.id, q, part)
    );

    from(tasks).pipe(
      concatMap(t => t),
      toArray(),
      catchError(() => of([]))
    ).subscribe(() => {
      this.aiGrading.set(false);
      this.submitting.set(true);
      this.doSubmit(attempt);
    });
  }

  private doSubmit(attempt: AssignmentAttempt) {
    this.http.post<AssignmentAttempt>(`${environment.apiUrl}/attempts/${attempt.id}/submit/`, {}).subscribe({
      next: (result) => {
        clearInterval(this.timerInterval);
        // If backend score=0 but we have local AI grades, patch for display
        if ((result.score === 0 || result.score === null) && result.max_score > 0) {
          let aiTotal = 0;
          this.answersMap.forEach((data) => {
            if (data['ai_points_earned'] != null) aiTotal += data['ai_points_earned'];
          });
          if (aiTotal > 0) {
            const pct = Math.round(aiTotal / result.max_score * 100);
            result = { ...result, score: aiTotal, percentage: pct, is_passed: pct >= 60 };
            console.log('[Submit] Backend score was 0, patched locally to', aiTotal);
          }
        }
        this.attempt.set(result);
        this.phase.set('submitted');
        this.submitting.set(false);
      },
      error: () => {
        this.submitting.set(false);
        alert('Yuborishda xatolik.');
      }
    });
  }

  private collectAiQuestions(): { q: Question; part: AssignmentPartDetail | null }[] {
    const a = this.assignment();
    if (!a) return [];
    const result: { q: Question; part: AssignmentPartDetail | null }[] = [];

    for (const part of a.parts) {
      const graderType = String(part.assignment_type_detail?.grader_type ?? a.assignment_type.grader_type).toLowerCase();
      if (graderType !== 'ai') continue;
      for (const q of part.questions) {
        const typeName = this.getTypeName(q, part);
        if ((typeName === 'short_answer' || typeName === 'essay') && this.answersMap.has(q.id)) {
          result.push({ q, part });
        }
      }
    }

    const globalGraderType = String(a.assignment_type.grader_type).toLowerCase();
    if (globalGraderType === 'ai') {
      for (const q of a.questions) {
        const typeName = this.getTypeName(q, null);
        if ((typeName === 'short_answer' || typeName === 'essay') && this.answersMap.has(q.id)) {
          result.push({ q, part: null });
        }
      }
    }

    return result;
  }

  private gradeOneQuestion(attemptId: string, q: Question, part: AssignmentPartDetail | null): Observable<void> {
    const typeName = this.getTypeName(q, part);
    const answerData = this.answersMap.get(q.id) || {};
    const text: string = answerData?.text || '';
    if (!text.trim()) return of(undefined as void);

    // q.points = 0 bo'lsa, assignment.total_points dan fallback hisoblash
    const a = this.assignment()!;
    const allQ = [...a.parts.flatMap((p: any) => p.questions), ...a.questions];
    const totalQPoints = allQ.reduce((s: number, qq: any) => s + (qq.points || 0), 0);
    const qPoints = q.points > 0 ? q.points
      : totalQPoints === 0 ? Math.round(a.total_points / Math.max(allQ.length, 1))
      : 0;

    const grade$: Observable<{ points_earned: number; score_breakdown: any; feedback: string }> =
      typeName === 'essay'
        ? this.gemini.gradeEssay(q.question_text, text).pipe(
          map(g => {
            const sum = (g.intro || 0) + (g.body1 || 0) + (g.body2 || 0) + (g.conclusion || 0);
            const ratio = (g.total ?? sum) / 4;
            return {
              points_earned: Math.round(ratio * qPoints),
              score_breakdown: {
                intro: g.intro || 0, body1: g.body1 || 0,
                body2: g.body2 || 0, conclusion: g.conclusion || 0
              },
              feedback: g.feedback || ''
            };
          })
        )
        : this.gemini.gradeShortAnswer(q.question_text, text, q.correct_answer).pipe(
          map(g => ({
            points_earned: Math.round((g.score || 0) * qPoints),
            score_breakdown: { score: g.score || 0 },
            feedback: g.feedback || ''
          }))
        );

    return grade$.pipe(
      switchMap(result => {
        console.log(`[AI Grade] q=${q.id} type=${typeName}`, result);

        // Save grading fields into answer_data to bypass potential backend read-only limits
        const newAnswerData = {
          ...answerData,
          ai_points_earned: result.points_earned,
          ai_score_breakdown: result.score_breakdown,
          ai_feedback: result.feedback,
          ai_is_correct: result.points_earned >= (qPoints || 1)
        };
        this.answersMap.set(q.id, newAnswerData);

        return this.http.post<any>(`${environment.apiUrl}/answers/`, {
          attempt: attemptId,
          question: q.id,
          answer_data: newAnswerData,
          is_correct: result.points_earned >= (qPoints || 1),
          points_earned: result.points_earned,
          score_breakdown: result.score_breakdown,
          feedback: result.feedback,
        }).pipe(
          tap(resp => console.log('[AI Grade] backend save response:', JSON.stringify({ points_earned: resp?.points_earned, is_correct: resp?.is_correct, score_breakdown: resp?.score_breakdown }))),
          catchError(err => { console.error('[AI Grade] save xatosi:', err); return of(null); }));
      }),
      map(() => undefined as void),
      catchError(err => { console.error('[AI Grade] xatolik:', err); return of(undefined as void); })
    );
  }

  loadReview() {
    const attempt = this.attempt();
    if (!attempt) return;
    if (this.phase() === 'review') return;
    this.reviewLoading.set(true);
    this.http.get<any>(`${environment.apiUrl}/answers/?attempt_id=${attempt.id}`)
      .pipe(catchError(() => of([])))
      .subscribe(data => {
        const list: QuestionAnswer[] = Array.isArray(data) ? data : (data?.results || []);
        this.reviewMap.clear();
        list.forEach(a => {
          // Merge local AI backup data in case backend didn't save it correctly
          const local = this.answersMap.get(a.question) || {};
          const merged: QuestionAnswer = { ...a };
          if (!merged.score_breakdown && local['ai_score_breakdown']) {
            merged.score_breakdown = local['ai_score_breakdown'];
          }
          if (!merged.points_earned && local['ai_points_earned']) {
            merged.points_earned = local['ai_points_earned'];
          }
          if (!merged.feedback && local['ai_feedback']) {
            merged.feedback = local['ai_feedback'];
          }
          if (merged.is_correct === null && local['ai_is_correct'] !== undefined) {
            merged.is_correct = local['ai_is_correct'];
          }
          this.reviewMap.set(a.question, merged);
        });
        this.reviewLoading.set(false);
        this.phase.set('review');
      });
  }

  canRetry(): boolean {
    const a = this.assignment();
    const att = this.attempt();
    if (!a || !att) return false;
    const allowed = a.attempts_allowed;
    return allowed === 0 || att.attempt_number < allowed;
  }

  retryAttempt() {
    this.attempt.set(null);
    this.answersMap.clear();
    this.answeredCount.set(0);
    this.answeredIds.set(new Set());
    this.reviewMap.clear();
    this.matchPoolCache.clear();
    this.matchDraggedDef.set(null);
    this.matchSelectedDef.set(null);
    this.startAttempt();
  }

  reviewMeta(qId: string): QuestionAnswer | undefined {
    return this.reviewMap.get(qId);
  }

  reviewAnswerText(q: Question, part: AssignmentPartDetail | null): string {
    const ans = this.reviewMap.get(q.id)?.answer_data;
    if (!ans) return '—';
    const type = this.getTypeName(q, part);
    if (type === 'multiple_choice') {
      const opts: string[] = q.question_data?.options || [];
      return opts[ans.selected] ?? String(ans.selected ?? '—');
    }
    if (type === 'true_false') return ans.value === true ? 'To\'g\'ri' : ans.value === false ? 'Noto\'g\'ri' : '—';
    if (type === 'fill_blank') return (ans.answers as string[] || []).join(', ') || '—';
    if (type === 'matching') {
      return ans.selected || '—';
    }
    if (type === 'essay' || type === 'short_answer') return ans.text || '—';
    if (type === 'video_watch') return ans.watched ? 'Ko\'rildi' : `${ans.percent ?? 0}% ko\'rildi`;
    if (type === 'reading') return ans.done ? 'O\'qildi' : '—';
    return JSON.stringify(ans);
  }

  goBack() { history.back(); }

  ngOnDestroy() {
    clearInterval(this.timerInterval);
    this.ytPollingIntervals.forEach(iv => clearInterval(iv));
    this.ytPlayers.forEach(p => { try { p.destroy(); } catch { } });
    this.saveDebounces.forEach(t => clearTimeout(t));
  }
}
