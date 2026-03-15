import { Component, OnInit, OnDestroy, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { catchError, of, forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';
import { StudentAuthService } from '../../core/services/student-auth.service';
import { DiscussionService } from '../../core/services/discussion.service';
import { AssignmentDetail, AssignmentPartDetail, Question, AssignmentAttempt, QuestionAnswer, DiscussionMessage } from '../../core/models/models';

type Phase = 'loading' | 'intro' | 'doing' | 'submitted' | 'review' | 'error';

@Component({
  selector: 'app-student-assignment',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <main class="page">
      <header class="page-header">
        <button class="back-btn" (click)="goBack()">{{ 'STUDENT.BACK' | translate }}</button>
        <div class="header-title">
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
                @if (assignment()!.total_points > 0) {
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
                                    {{ matchSelectedDef() ? '👆 Bu yerga bosing' : '↓ Ta\'rifni suring' }}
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
                    <div class="question-card" [class.answered]="isAnswered(q.id)">
                      <div class="q-header">
                        <span class="q-num">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0) { <span class="q-pts">{{ q.points }} ball</span> }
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
                                    <th>#</th>
                                    <th>{{ q.question_data?.column_label || 'Goals' }}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  @for (row of goalRows(q); track $index; let ri = $index) {
                                    <tr>
                                      <td>{{ ri + 1 }}</td>
                                      <td>
                                        <input type="text" class="gs-input"
                                          [value]="getGoalAnswer(q.id, ri)"
                                          (input)="onGoalAnswer(q.id, ri, $event, goalRows(q).length)"
                                          [placeholder]="row || 'Maqsadingizni yozing...'">
                                      </td>
                                    </tr>
                                  }
                                </tbody>
                              </table>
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
                                {{ isAnswered(q.id) ? '✓ O\'qildi' : "O'qib bo'ldim" }}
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
                </div>
              }

              @if (sortedQuestions().length > 0) {
                <div class="part-block">
                  @for (q of sortedQuestions(); track q.id; let qi = $index) {
                    <div class="question-card" [class.answered]="isAnswered(q.id)">
                      <div class="q-header">
                        <span class="q-num">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0) { <span class="q-pts">{{ q.points }} ball</span> }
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
                </div>
              }

              <div class="submit-row">
                <button class="btn-submit" [disabled]="submitting()" (click)="submitAttempt()">
                  {{ submitting() ? 'Yuborilmoqda...' : 'Topshiriqni yakunlash' }}
                </button>
              </div>
            </div>
          }
          @case ('submitted') {
            <div class="result-card">
              @if (assignment()!.total_points > 0) {
                <div class="result-icon">{{ attempt()!.is_passed ? '🎉' : '📚' }}</div>
                <h2>{{ attempt()!.is_passed ? 'Bajarildi!' : "Qayta urinib ko'ring" }}</h2>
                <div class="result-score">
                  <span class="score-num">{{ attempt()!.score ?? 0 }}</span>
                  <span class="score-max">/ {{ attempt()!.max_score }}</span>
                </div>
                <div class="result-pct">{{ attempt()!.percentage ?? 0 | number:'1.0-1' }}%</div>
                <div class="result-status" [class.passed]="attempt()!.is_passed ?? false">
                  {{ attempt()!.is_passed ? "O'tdi ✓" : "Kechiktirildi ✗" }} (60% kerak)
                </div>
              } @else {
                <div class="result-icon">🎉</div>
                <h2>Bajarildi!</h2>
                <div class="result-done-badge">✓ Topshiriq yakunlandi</div>
              }
              <div class="result-actions">
                <button class="btn-secondary" (click)="loadReview()">
                  {{ reviewLoading() ? 'Yuklanmoqda...' : 'Javoblarni ko\'rish' }}
                </button>
                @if (canRetry()) {
                  <button class="btn-primary" (click)="retryAttempt()">Qayta urinish →</button>
                }
              </div>
              <button class="btn-link" (click)="goBack()">← Orqaga</button>
            </div>
          }
          @case ('review') {
            <div class="review-wrap">
              <div class="review-header">
                <h2>Javoblarni ko'rish</h2>
                <button class="btn-secondary" (click)="phase.set('submitted')">← Natijaga qaytish</button>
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
                    <div class="review-card" [class.rv-correct]="reviewMeta(q.id)?.is_correct === true" [class.rv-wrong]="reviewMeta(q.id)?.is_correct === false">
                      <div class="q-header">
                        <span class="q-num" [class.done-num]="reviewMeta(q.id)?.is_correct === true" [class.wrong-num]="reviewMeta(q.id)?.is_correct === false">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0) {
                          <span class="q-pts">{{ reviewMeta(q.id)?.points_earned ?? 0 }}/{{ q.points }}</span>
                        }
                        @if (reviewMeta(q.id)?.is_correct === true) { <span class="rv-badge rv-ok">✓ To'g'ri</span> }
                        @else if (reviewMeta(q.id)?.is_correct === false) { <span class="rv-badge rv-err">✗ Noto'g'ri</span> }
                      </div>
                      <div class="rv-answer-wrap">
                        <div class="rv-label">Sizning javobingiz:</div>
                        <div class="rv-answer-text">{{ reviewAnswerText(q, part) }}</div>
                      </div>
                      @if (reviewMeta(q.id)?.feedback) {
                        <div class="rv-feedback">💬 {{ reviewMeta(q.id)?.feedback }}</div>
                      }
                    </div>
                  }
                </div>
              }
              @if (sortedQuestions().length > 0) {
                <div class="part-block">
                  @for (q of sortedQuestions(); track q.id; let qi = $index) {
                    <div class="review-card" [class.rv-correct]="reviewMeta(q.id)?.is_correct === true" [class.rv-wrong]="reviewMeta(q.id)?.is_correct === false">
                      <div class="q-header">
                        <span class="q-num" [class.done-num]="reviewMeta(q.id)?.is_correct === true" [class.wrong-num]="reviewMeta(q.id)?.is_correct === false">{{ qi + 1 }}</span>
                        <div class="q-text" [innerHTML]="safe(q.question_text)"></div>
                        @if (q.points > 0) {
                          <span class="q-pts">{{ reviewMeta(q.id)?.points_earned ?? 0 }}/{{ q.points }}</span>
                        }
                        @if (reviewMeta(q.id)?.is_correct === true) { <span class="rv-badge rv-ok">✓ To'g'ri</span> }
                        @else if (reviewMeta(q.id)?.is_correct === false) { <span class="rv-badge rv-err">✗ Noto'g'ri</span> }
                      </div>
                      <div class="rv-answer-wrap">
                        <div class="rv-label">Sizning javobingiz:</div>
                        <div class="rv-answer-text">{{ reviewAnswerText(q, null) }}</div>
                      </div>
                      @if (reviewMeta(q.id)?.feedback) {
                        <div class="rv-feedback">💬 {{ reviewMeta(q.id)?.feedback }}</div>
                      }
                    </div>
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
    .page-header { display:flex;align-items:center;gap:16px;padding:20px 30px;background:white;border-bottom:1px solid #e2e8f0; }
    .back-btn { background:none;border:1px solid #e2e8f0;border-radius:10px;padding:8px 14px;cursor:pointer;font-size:13px;color:#64748b;white-space:nowrap; }
    .back-btn:hover { background:#f8fafc; }
    .header-title { flex:1;display:flex;align-items:center;gap:16px; }
    .header-title h1 { font-size:18px;font-weight:700;color:#1e293b;margin:0; }
    .timer { background:#fef3c7;color:#d97706;font-size:13px;font-weight:600;padding:4px 12px;border-radius:20px; }
    .timer.urgent { background:#fee2e2;color:#dc2626;animation:pulse 1s infinite; }
    @keyframes pulse { 0%,100%{opacity:1}50%{opacity:0.6} }
    .avatar { width:40px;height:40px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:14px;flex-shrink:0; }
    .content { flex:1;overflow-y:auto;padding:24px; }
    .loading { display:flex;flex-direction:column;align-items:center;justify-content:center;padding:80px;gap:16px;color:#64748b; }
    .spinner { width:40px;height:40px;border:3px solid #e2e8f0;border-top-color:#6366f1;border-radius:50%;animation:spin 0.8s linear infinite; }
    @keyframes spin { to{transform:rotate(360deg)} }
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
    .gs-input { width:100%;padding:8px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:13px;outline:none;box-sizing:border-box; }
    .gs-input:focus { border-color:#6366f1; }
    /* Study plan */
    .study-plan-wrap { overflow-x:auto; }
    .sp-table { width:100%;border-collapse:collapse;font-size:13px; }
    .sp-table th { background:#f8fafc;padding:10px 12px;text-align:left;border:1px solid #e2e8f0;font-weight:600;color:#64748b; }
    .sp-table td { padding:8px 12px;border:1px solid #e2e8f0; }
    .sp-day { font-weight:600;color:#6366f1;white-space:nowrap; }
    .sp-input { width:100%;padding:8px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:12px;outline:none;box-sizing:border-box; }
    .sp-input:focus { border-color:#6366f1; }
    /* Project responsibilities */
    .proj-resp-wrap { display:flex;flex-direction:column;gap:14px; }
    .proj-field { }
    .proj-field label { display:block;font-size:13px;font-weight:600;color:#374151;margin-bottom:6px; }
    .proj-input { width:100%;padding:10px 14px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:14px;outline:none;box-sizing:border-box; }
    .proj-input:focus { border-color:#6366f1; }
    .proj-list-row { display:flex;align-items:center;gap:8px;margin-bottom:6px; }
    .proj-list-row span { color:#6366f1;font-size:16px; }
    .proj-list-row input { flex:1;padding:8px 12px;border:1.5px solid #e2e8f0;border-radius:8px;font-size:13px;outline:none; }
    /* Rubric display */
    .rubric-display-wrap { display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:#f8fafc;border-radius:10px; }
    .rubric-criterion { font-size:14px;font-weight:600;color:#1e293b; }
    .rubric-weight { font-size:16px;font-weight:700;color:#6366f1; }
    /* Buttons */
    .btn-primary { padding:12px 32px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border:none;border-radius:12px;font-size:14px;font-weight:600;cursor:pointer; }
    .btn-submit { padding:14px 40px;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:white;border:none;border-radius:12px;font-size:15px;font-weight:700;cursor:pointer;width:100%;margin-top:12px; }
    .btn-submit:disabled { opacity:0.6;cursor:not-allowed; }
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
  auth = inject(StudentAuthService);

  phase = signal<Phase>('loading');
  assignment = signal<AssignmentDetail | null>(null);
  attempt = signal<AssignmentAttempt | null>(null);
  submitting = signal(false);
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

  safe(html: string): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html || '');
  }

  safeUrl(url: string) {
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  allParts = computed(() => [...(this.assignment()?.parts || [])].sort((a, b) => a.order_index - b.order_index));
  sortedQuestions = computed(() => [...(this.assignment()?.questions || [])].sort((a, b) => a.order_index - b.order_index));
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

  goalRows(q: Question): string[] {
    const rows = q.question_data?.row_labels || [];
    return rows.length > 0 ? rows : ['', '', '', ''];
  }

  getGoalAnswer(qId: string, idx: number): string {
    return this.answersMap.get(qId)?.rows?.[idx] || '';
  }

  onGoalAnswer(qId: string, idx: number, event: Event, total: number) {
    const val = (event.target as HTMLInputElement).value;
    const current = this.answersMap.get(qId)?.rows || {};
    const updated = { ...current, [idx]: val };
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

    this.http.post<AssignmentAttempt>(`${environment.apiUrl}/attempts/`, {
      student: studentId,
      assignment: a.id,
      max_score: a.total_points,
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
    if (!attempt || this.submitting()) return;
    this.submitting.set(true);

    this.http.post<AssignmentAttempt>(`${environment.apiUrl}/attempts/${attempt.id}/submit/`, {}).subscribe({
      next: (result) => {
        clearInterval(this.timerInterval);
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
        list.forEach(a => this.reviewMap.set(a.question, a));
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
      const entries = Object.entries(ans.pairs || {});
      return entries.map(([k, v]) => `${k} → ${v}`).join('; ') || '—';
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
