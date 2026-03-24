import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';
import { Enrollment, AssignmentAttempt, LessonProgress } from '../../core/models/models';

interface Student {
  id: string;
  teacher: string;
  email: string;
  full_name: string;
  avatar: string | null;
  is_active: boolean;
  created_at: string;
}

interface StudentReport {
  student: Student;
  enrollments: Enrollment[];
  attempts: AssignmentAttempt[];
  lessonProgress: LessonProgress[];
}

type ActiveTab = 'overview' | 'attempts' | 'modules' | 'lessons';

interface ReviewItem {
  id: string;
  title: string;
  type_name: string;
  attempt: any | null;
  parts: any[];     // har bir part o'z type_name va questions[] bilan
  questions: any[]; // partga biriktirilmagan to'g'ridan-to'g'ri savollar
}

@Component({
  selector: 'app-teacher-reports',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page">
      <!-- Header -->
      <div class="page-header">
        <div>
          <h1>Hisobotlar</h1>
          <p>Talabalar natijalari va progressini kuzating</p>
        </div>
        @if (selectedReport()) {
          <button class="btn-export" (click)="exportToExcel()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="7 10 12 15 17 10"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Excel export
          </button>
        }
      </div>

      <div class="layout">
        <!-- Student List Panel -->
        <aside class="student-panel">
          <div class="panel-header">
            <div class="search-wrap">
              <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                type="text"
                class="search-input"
                placeholder="Talaba qidirish..."
                [ngModel]="searchQuery()" (ngModelChange)="searchQuery.set($event)"
              >
            </div>
          </div>

          <div class="student-list">
            @if (loadingStudents()) {
              @for (i of [1,2,3,4,5]; track i) {
                <div class="student-item skeleton"></div>
              }
            } @else if (filteredStudents().length === 0) {
              <div class="empty-list">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="32" height="32">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                </svg>
                <p>Talabalar topilmadi</p>
              </div>
            } @else {
              @for (student of filteredStudents(); track student.id) {
                <button
                  class="student-item"
                  [class.active]="selectedStudentId() === student.id"
                  (click)="selectStudent(student)"
                >
                  <div class="student-avatar">{{ initials(student.full_name) }}</div>
                  <div class="student-info">
                    <span class="student-name">{{ student.full_name }}</span>
                    <span class="student-email">{{ student.email }}</span>
                  </div>
                  @if (!student.is_active) {
                    <span class="badge-inactive">Nofaol</span>
                  }
                </button>
              }
            }
          </div>

          <div class="panel-footer">
            <span>Jami: {{ students().length }} talaba</span>
          </div>
        </aside>

        <!-- Report Content Area -->
        <main class="report-area">
          @if (!selectedReport() && !loadingReport()) {
            <div class="empty-report">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="56" height="56">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              <h3>Talaba tanlang</h3>
              <p>Hisobotni ko'rish uchun chap paneldan talabani tanlang</p>
            </div>
          }

          @if (loadingReport()) {
            <div class="loading-report">
              <div class="spinner"></div>
              <p>Ma'lumotlar yuklanmoqda...</p>
            </div>
          }

          @if (selectedReport() && !loadingReport()) {
            <!-- Student Profile Card -->
            <div class="profile-card">
              <div class="profile-avatar">{{ initials(selectedReport()!.student.full_name) }}</div>
              <div class="profile-info">
                <h2>{{ selectedReport()!.student.full_name }}</h2>
                <p>{{ selectedReport()!.student.email }}</p>
                <span class="status-badge" [class.active]="selectedReport()!.student.is_active">
                  {{ selectedReport()!.student.is_active ? 'Faol' : 'Nofaol' }}
                </span>
              </div>
              <div class="profile-stats">
                <div class="pstat">
                  <span class="pstat-val">{{ selectedReport()!.enrollments.length }}</span>
                  <span class="pstat-lbl">Modul</span>
                </div>
                <div class="pstat">
                  <span class="pstat-val">{{ submittedAttempts().length }}</span>
                  <span class="pstat-lbl">Topshiriqlar</span>
                </div>
                <div class="pstat">
                  <span class="pstat-val">{{ avgScore() }}%</span>
                  <span class="pstat-lbl">O'rtacha ball</span>
                </div>
                <div class="pstat">
                  <span class="pstat-val">{{ passedCount() }}</span>
                  <span class="pstat-lbl">O'tgan</span>
                </div>
              </div>
            </div>

            <!-- Tabs -->
            <div class="tabs">
              <button class="tab" [class.active]="activeTab() === 'overview'" (click)="activeTab.set('overview')">
                Umumiy ko'rinish
              </button>
              <button class="tab" [class.active]="activeTab() === 'attempts'" (click)="activeTab.set('attempts')">
                Topshiriqlar
                <span class="tab-badge">{{ submittedAttempts().length }}</span>
              </button>
              <button class="tab" [class.active]="activeTab() === 'modules'" (click)="activeTab.set('modules')">
                Modullar
                <span class="tab-badge">{{ selectedReport()!.enrollments.length }}</span>
              </button>
              <button class="tab" [class.active]="activeTab() === 'lessons'" (click)="activeTab.set('lessons')">
                Darslar
                <span class="tab-badge">{{ selectedReport()!.lessonProgress.length }}</span>
              </button>
            </div>

            <!-- Tab: Overview -->
            @if (activeTab() === 'overview') {
              <div class="tab-content">
                <div class="stats-grid">
                  <div class="stat-card indigo">
                    <div class="stat-icon">📚</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ selectedReport()!.enrollments.length }}</span>
                      <span class="stat-lbl">Yozilgan modullar</span>
                    </div>
                  </div>
                  <div class="stat-card green">
                    <div class="stat-icon">✅</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ completedModules() }}</span>
                      <span class="stat-lbl">Tugatilgan modullar</span>
                    </div>
                  </div>
                  <div class="stat-card blue">
                    <div class="stat-icon">📝</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ submittedAttempts().length }}</span>
                      <span class="stat-lbl">Topshirilgan topshiriqlar</span>
                    </div>
                  </div>
                  <div class="stat-card purple">
                    <div class="stat-icon">🏆</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ passedCount() }}</span>
                      <span class="stat-lbl">O'tilgan topshiriqlar</span>
                    </div>
                  </div>
                  <div class="stat-card orange">
                    <div class="stat-icon">⭐</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ avgScore() }}%</span>
                      <span class="stat-lbl">O'rtacha foiz</span>
                    </div>
                  </div>
                  <div class="stat-card teal">
                    <div class="stat-icon">📖</div>
                    <div class="stat-body">
                      <span class="stat-val">{{ completedLessons() }}</span>
                      <span class="stat-lbl">Tugatilgan darslar</span>
                    </div>
                  </div>
                </div>

                <!-- Progress by module -->
                @if (selectedReport()!.enrollments.length > 0) {
                  <div class="section">
                    <h3 class="section-title">Modullardagi progress</h3>
                    <div class="module-progress-list">
                      @for (enr of selectedReport()!.enrollments; track enr.id) {
                        <div class="module-prog-item">
                          <div class="mod-title">{{ enr.module_title }}</div>
                          <div class="prog-row">
                            <div class="prog-bar">
                              <div class="prog-fill" [style.width.%]="enr.progress_percent"></div>
                            </div>
                            <span class="prog-pct">{{ enr.progress_percent }}%</span>
                          </div>
                          @if (enr.completed_at) {
                            <span class="completed-badge">✓ Tugatilgan</span>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            }

            <!-- Tab: Attempts -->
            @if (activeTab() === 'attempts') {
              <div class="tab-content">
                @if (submittedAttempts().length === 0) {
                  <div class="empty-tab">
                    <p>Hali topshirilgan topshiriqlar yo'q</p>
                  </div>
                } @else {
                  <div class="table-wrap">
                    <table class="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Topshiriq nomi</th>
                          <th>Urinish</th>
                          <th>Ball</th>
                          <th>Foiz</th>
                          <th>Holat</th>
                          <th>Topshirilgan vaqt</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (attempt of submittedAttempts(); track attempt.id; let i = $index) {
                          <tr>
                            <td class="num">{{ i + 1 }}</td>
                            <td class="title-cell">{{ attempt.assignment_title }}</td>
                            <td class="center">{{ attempt.attempt_number }}</td>
                            <td class="center">
                              <span class="score">{{ attempt.score ?? '—' }} / {{ attempt.max_score }}</span>
                            </td>
                            <td class="center">
                              @if (attempt.percentage !== null) {
                                <span class="pct-badge" [class.pass]="(attempt.percentage || 0) >= 60" [class.fail]="(attempt.percentage || 0) < 60">
                                  {{ attempt.percentage }}%
                                </span>
                              } @else {
                                <span class="na">—</span>
                              }
                            </td>
                            <td class="center">
                              @if (attempt.is_passed === true) {
                                <span class="status-pass">✓ O'tdi</span>
                              } @else if (attempt.is_passed === false) {
                                <span class="status-fail">✗ O'tmadi</span>
                              } @else {
                                <span class="status-pending">Tekshirilmoqda</span>
                              }
                            </td>
                            <td class="date">{{ formatDate(attempt.submitted_at!) }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </div>
            }

            <!-- Tab: Modules -->
            @if (activeTab() === 'modules') {
              <div class="tab-content">
                @if (selectedReport()!.enrollments.length === 0) {
                  <div class="empty-tab">
                    <p>Hali hech qanday modulga yozilmagan</p>
                  </div>
                } @else {
                  <div class="table-wrap">
                    <table class="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Modul nomi</th>
                          <th>Progress</th>
                          <th>Yozilgan sana</th>
                          <th>Tugagan sana</th>
                          <th>Holat</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (enr of selectedReport()!.enrollments; track enr.id; let i = $index) {
                          <tr>
                            <td class="num">{{ i + 1 }}</td>
                            <td class="title-cell">{{ enr.module_title }}</td>
                            <td>
                              <div class="inline-prog">
                                <div class="prog-bar sm">
                                  <div class="prog-fill" [style.width.%]="enr.progress_percent"></div>
                                </div>
                                <span class="prog-pct sm">{{ enr.progress_percent }}%</span>
                              </div>
                            </td>
                            <td class="date">{{ formatDate(enr.enrolled_at) }}</td>
                            <td class="date">{{ enr.completed_at ? formatDate(enr.completed_at) : '—' }}</td>
                            <td class="center">
                              @if (enr.completed_at) {
                                <span class="status-pass">✓ Tugatilgan</span>
                              } @else if (enr.progress_percent > 0) {
                                <span class="status-pending">Davom etmoqda</span>
                              } @else {
                                <span class="status-new">Boshlanmagan</span>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </div>
            }

            <!-- Tab: Lessons -->
            @if (activeTab() === 'lessons') {
              <div class="tab-content">
                @if (selectedReport()!.lessonProgress.length === 0) {
                  <div class="empty-tab">
                    <p>Hali dars progressi yo'q</p>
                  </div>
                } @else {
                  <div class="table-wrap">
                    <table class="table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Dars nomi</th>
                          <th>Progress</th>
                          <th>Boshlangan</th>
                          <th>Tugatilgan</th>
                          <th>Holat</th>
                          <th>Javoblar</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (lp of selectedReport()!.lessonProgress; track lp.id; let i = $index) {
                          <tr>
                            <td class="num">{{ i + 1 }}</td>
                            <td class="title-cell">{{ lp.lesson_title }}</td>
                            <td>
                              <div class="inline-prog">
                                <div class="prog-bar sm">
                                  <div class="prog-fill" [style.width.%]="lp.completion_percent"></div>
                                </div>
                                <span class="prog-pct sm">{{ lp.completion_percent }}%</span>
                              </div>
                            </td>
                            <td class="date">{{ lp.started_at ? formatDate(lp.started_at) : '—' }}</td>
                            <td class="date">{{ lp.completed_at ? formatDate(lp.completed_at) : '—' }}</td>
                            <td class="center">
                              @if (lp.completed_at) {
                                <span class="status-pass">✓ Tugatilgan</span>
                              } @else if (lp.started_at) {
                                <span class="status-pending">Davom etmoqda</span>
                              } @else {
                                <span class="status-new">Boshlanmagan</span>
                              }
                            </td>
                            <td class="center">
                              @if (lp.started_at) {
                                <button class="btn-review" (click)="openLessonReview(lp)">Ko'rish</button>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              </div>
            }
          }
        </main>
      </div>

      @if (lessonReviewOpen()) {
        <div class="rv-overlay" (click)="closeLessonReview()">
          <div class="rv-modal" (click)="$event.stopPropagation()">
            <div class="rv-header">
              <h2 class="rv-title">{{ lessonReviewTitle() }}</h2>
              <button class="rv-close" (click)="closeLessonReview()">✕</button>
            </div>
            <div class="rv-body">
              @if (lessonReviewLoading()) {
                <div class="rv-loading"><div class="spinner"></div><p>Yuklanmoqda...</p></div>
              } @else if (lessonReviewItems().length === 0) {
                <div class="rv-empty"><p>Bu darsda topshiriqlar topilmadi</p></div>
              } @else {
                @for (item of lessonReviewItems(); track item.id) {
                  <div class="rv-asgn">
                    <!-- Assignment header -->
                    <div class="rv-asgn-header">
                      <span class="rv-asgn-title">{{ item.title }}</span>
                      <span class="rv-type-badge">{{ item.type_name }}</span>
                      @if (item.attempt?.submitted_at) {
                        <span class="rv-score-badge">{{ item.attempt.score ?? 0 }} / {{ item.attempt.max_score }} ball</span>
                        <span class="rv-date">{{ formatDate(item.attempt.submitted_at) }}</span>
                      } @else if (item.attempt) {
                        <span class="rv-in-progress">Jarayonda</span>
                      } @else {
                        <span class="rv-not-attempted">Boshlanmagan</span>
                      }
                    </div>

                    <!-- Parts (each part may have its own type) -->
                    @for (part of item.parts; track part.id) {
                      @if (item.parts.length > 1 && part.title) {
                        <div class="rv-part-title">
                          {{ part.title }}
                          @if (part.instructions) {
                            <div class="rv-part-instr" [innerHTML]="part.instructions"></div>
                          }
                        </div>
                      }
                      <div class="rv-part-body">
                        @switch (part.type_name) {

                          @case ('self_evaluation') {
                            <table class="rv-se-table">
                              <thead><tr>
                                <th class="rv-se-num">#</th>
                                <th>Bayonot</th>
                                @for (opt of (part.questions[0]?.question_data?.options || []); track $index) {
                                  <th class="rv-se-opt-th">{{ opt }}</th>
                                }
                              </tr></thead>
                              <tbody>
                                @for (q of part.questions; track q.id; let si = $index) {
                                  <tr>
                                    <td class="rv-se-num">{{ si + 1 }}</td>
                                    <td [innerHTML]="q.question_text"></td>
                                    @for (opt of (q.question_data?.options || []); track $index) {
                                      <td class="rv-se-opt-cell">
                                        {{ q.answer?.answer_data?.answers?.[0] === opt ? '✓' : '' }}
                                      </td>
                                    }
                                  </tr>
                                }
                              </tbody>
                            </table>
                          }

                          @case ('rubric_display') {
                            <table class="rv-rubric-table">
                              <thead><tr><th>#</th><th>Mezon (Criteria)</th><th>Ulush</th><th>Holat</th></tr></thead>
                              <tbody>
                                @for (q of part.questions; track q.id; let ri = $index) {
                                  <tr>
                                    <td>{{ ri + 1 }}</td>
                                    <td [innerHTML]="q.question_text"></td>
                                    <td class="rv-rub-wt">{{ q.question_data?.weight ?? 0 }}%</td>
                                    <td>{{ q.answer?.answer_data?.read ? '✓ O\'qildi' : '—' }}</td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                          }

                          @case ('matching') {
                            <div class="rv-match-list">
                              @for (q of part.questions; track q.id; let qi = $index) {
                                <div class="rv-match-row" [class.rv-match-ok]="q.answer?.is_correct === true" [class.rv-match-bad]="q.answer?.is_correct === false">
                                  <span class="rv-match-num">{{ qi + 1 }}</span>
                                  <div class="rv-match-term" [innerHTML]="q.question_text"></div>
                                  <span class="rv-match-arrow">→</span>
                                  <div class="rv-match-def">{{ q.answer?.answer_data?.selected || '—' }}</div>
                                  @if (q.answer?.is_correct === true) { <span class="rv-ok">✓</span> }
                                  @else if (q.answer?.is_correct === false) { <span class="rv-err">✗</span> }
                                </div>
                              }
                            </div>
                          }

                          @case ('study_plan') {
                            @if (part.questions[0]) {
                              <table class="rv-sp-table">
                                <thead><tr>
                                  <th>{{ part.questions[0].question_data?.row_label_header || 'Kun' }}</th>
                                  @for (col of (part.questions[0].question_data?.columns || []); track $index) {
                                    <th>{{ col }}</th>
                                  }
                                </tr></thead>
                                <tbody>
                                  @for (row of (part.questions[0].question_data?.row_labels || []); track $index) {
                                    <tr>
                                      <td class="rv-sp-day">{{ row }}</td>
                                      @for (col of (part.questions[0].question_data?.columns || []); track $index) {
                                        <td class="rv-sp-cell">{{ part.questions[0].answer?.answer_data?.cells?.[row]?.[col] || '—' }}</td>
                                      }
                                    </tr>
                                  }
                                </tbody>
                              </table>
                            }
                          }

                          @case ('goal_setting') {
                            @if (part.questions[0]) {
                              <table class="rv-gs-table">
                                <thead><tr><th class="rv-gs-num">#</th><th>{{ part.questions[0].question_data?.column_label || 'Maqsad' }}</th></tr></thead>
                                <tbody>
                                  @for (row of (part.questions[0].answer?.answer_data?.rows || []); track $index; let ri = $index) {
                                    <tr><td class="rv-gs-num">{{ ri + 1 }}</td><td>{{ row || '—' }}</td></tr>
                                  }
                                  @if (!(part.questions[0].answer?.answer_data?.rows?.length)) {
                                    <tr><td colspan="2" class="rv-no-answer-cell">Javob berilmagan</td></tr>
                                  }
                                </tbody>
                              </table>
                            }
                          }

                          @case ('project_responsibilities') {
                            @if (part.questions[0]) {
                              <div class="rv-proj-wrap">
                                @for (field of (part.questions[0].question_data?.fields || []); track $index; let fi = $index) {
                                  <div class="rv-proj-field">
                                    <div class="rv-proj-label">{{ field.label }}</div>
                                    @if (field.type === 'text') {
                                      <div class="rv-proj-value">{{ part.questions[0].answer?.answer_data?.fields?.[fi]?.text || '—' }}</div>
                                    } @else {
                                      @for (li of makeRange(field.items || 3); track li) {
                                        <div class="rv-proj-item">• {{ part.questions[0].answer?.answer_data?.fields?.[fi]?.list?.[li] || '—' }}</div>
                                      }
                                    }
                                  </div>
                                }
                              </div>
                            }
                          }

                          @case ('reading') {
                            @if (part.questions[0]) {
                              <div class="rv-reading-wrap">
                                <div class="rv-reading-content" [innerHTML]="part.questions[0].question_data?.content || ''"></div>
                                <div class="rv-read-status">
                                  @if (part.questions[0].answer?.answer_data?.read) {
                                    <span class="rv-read-done">✓ O'qildi</span>
                                  } @else { <span class="rv-not-read">O'qilmagan</span> }
                                </div>
                              </div>
                            }
                          }

                          @case ('watch_video') {
                            @if (part.questions[0]) {
                              <div class="rv-video-status">
                                @if (part.questions[0].answer?.answer_data?.watched) {
                                  <span class="rv-read-done">✓ Ko'rildi</span>
                                } @else {
                                  <span class="rv-not-read">{{ part.questions[0].answer?.answer_data?.watched_pct || 0 }}% ko'rildi</span>
                                }
                              </div>
                            }
                          }

                          @default {
                            <!-- multiple_choice, true_false, fill_blank, short_answer, essay -->
                            <div class="rv-questions">
                              @for (q of part.questions; track q.id; let qi = $index) {
                                <div class="rv-q" [class.rv-q-correct]="q.answer?.is_correct === true" [class.rv-q-wrong]="q.answer?.is_correct === false">
                                  <div class="rv-q-text"><span class="rv-q-num">{{ qi + 1 }}</span> <span [innerHTML]="q.question_text"></span></div>
                                  <div class="rv-q-answer">
                                    {{ renderQuestionAnswer(q, part.type_name) }}
                                    @switch (part.type_name) {
                                      @case ('multiple_choice') {
                                        <div class="rv-mc">
                                          @for (opt of (q.question_data?.options || []); track $index; let oi = $index) {
                                            <div class="rv-opt"
                                              [class.rv-opt-correct]="oi === q.correct_answer"
                                              [class.rv-opt-selected]="oi === q.answer?.answer_data?.selected && oi !== q.correct_answer">
                                              <span class="rv-opt-letter">{{ 'ABCDE'[oi] }}</span>
                                              @if (oi === q.correct_answer) { <span class="rv-ok">✓</span> }
                                              @else if (oi === q.answer?.answer_data?.selected) { <span class="rv-err">✗</span> }
                                              {{ opt }}
                                            </div>
                                          }
                                        </div>
                                      }
                                      @case ('true_false') {
                                        <div class="rv-tf">
                                          Javob: <strong>{{ q.answer?.answer_data?.selected === true ? 'True' : q.answer?.answer_data?.selected === false ? 'False' : '—' }}</strong>
                                          @if (q.answer?.is_correct === true) { <span class="rv-ok ml4">✓</span> }
                                          @else if (q.answer?.is_correct === false) { <span class="rv-err ml4">✗</span> }
                                        </div>
                                      }
                                      @case ('fill_blank') {
                                        @if (q.question_data?.template) {
                                          <div class="rv-fill-template">{{ q.question_data.template }}</div>
                                        }
                                        <div class="rv-fill">
                                          @for (a of (q.answer?.answer_data?.answers || []); track $index; let bi = $index) {
                                            <span class="rv-blank-chip" [class.rv-blank-ok]="q.answer?.is_correct === true" [class.rv-blank-err]="q.answer?.is_correct === false">Bo'sh {{ bi+1 }}: {{ a }}</span>
                                          }
                                          @if (!(q.answer?.answer_data?.answers?.length)) { <span class="rv-no-ans">Javob berilmagan</span> }
                                        </div>
                                      }
                                      @case ('short_answer') {
                                        <div class="rv-essay-text">{{ q.answer?.answer_data?.text || '—' }}</div>
                                        @if (q.answer?.points_earned != null) { <div class="rv-pts">Ball: <strong>{{ q.answer.points_earned }}</strong> / {{ q.points }}</div> }
                                        @if (q.answer?.feedback) { <div class="rv-feedback">💬 {{ q.answer.feedback }}</div> }
                                      }
                                      @case ('essay') {
                                        <div class="rv-essay-text">{{ q.answer?.answer_data?.text || '—' }}</div>
                                        @if (q.answer?.points_earned != null) { <div class="rv-pts">Ball: <strong>{{ q.answer.points_earned }}</strong> / {{ q.points }}</div> }
                                        @if (q.answer?.score_breakdown) {
                                          <div class="rv-breakdown">
                                            @for (entry of objectEntries(q.answer.score_breakdown); track entry[0]) {
                                              <span class="rv-br-item">{{ entry[0] }}: {{ entry[1] }}/1</span>
                                            }
                                          </div>
                                        }
                                        @if (q.answer?.feedback) { <div class="rv-feedback">💬 {{ q.answer.feedback }}</div> }
                                      }
                                      @default {
                                        @if (!q.answer) { <span class="rv-no-ans">Javob berilmagan</span> }
                                        @else { <div class="rv-generic">{{ reviewAnswerText(q) }}</div> }
                                      }
                                    }
                                  </div>
                                </div>
                              }
                            </div>
                          }
                        }
                      </div>
                    }

                    <!-- Direct questions (no part) -->
                    @if (item.questions.length > 0) {
                      <div class="rv-part-body">
                        @switch (item.type_name) {

                          @case ('self_evaluation') {
                            <table class="rv-se-table">
                              <thead><tr>
                                <th class="rv-se-num">#</th><th>Bayonot</th>
                                @for (opt of (item.questions[0]?.question_data?.options || []); track $index) {
                                  <th class="rv-se-opt-th">{{ opt }}</th>
                                }
                              </tr></thead>
                              <tbody>
                                @for (q of item.questions; track q.id; let si = $index) {
                                  <tr>
                                    <td class="rv-se-num">{{ si + 1 }}</td>
                                    <td [innerHTML]="q.question_text"></td>
                                    @for (opt of (q.question_data?.options || []); track $index) {
                                      <td class="rv-se-opt-cell">{{ q.answer?.answer_data?.answers?.[0] === opt ? '✓' : '' }}</td>
                                    }
                                  </tr>
                                }
                              </tbody>
                            </table>
                          }

                          @case ('rubric_display') {
                            <table class="rv-rubric-table">
                              <thead><tr><th>#</th><th>Mezon</th><th>Ulush</th><th>Holat</th></tr></thead>
                              <tbody>
                                @for (q of item.questions; track q.id; let ri = $index) {
                                  <tr>
                                    <td>{{ ri+1 }}</td>
                                    <td [innerHTML]="q.question_text"></td>
                                    <td class="rv-rub-wt">{{ q.question_data?.weight ?? 0 }}%</td>
                                    <td>{{ q.answer?.answer_data?.read ? '✓ O\'qildi' : '—' }}</td>
                                  </tr>
                                }
                              </tbody>
                            </table>
                          }

                          @case ('matching') {
                            <div class="rv-match-list">
                              @for (q of item.questions; track q.id; let qi = $index) {
                                <div class="rv-match-row" [class.rv-match-ok]="q.answer?.is_correct === true" [class.rv-match-bad]="q.answer?.is_correct === false">
                                  <span class="rv-match-num">{{ qi+1 }}</span>
                                  <div class="rv-match-term" [innerHTML]="q.question_text"></div>
                                  <span class="rv-match-arrow">→</span>
                                  <div class="rv-match-def">{{ q.answer?.answer_data?.selected || '—' }}</div>
                                  @if (q.answer?.is_correct === true) { <span class="rv-ok">✓</span> }
                                  @else if (q.answer?.is_correct === false) { <span class="rv-err">✗</span> }
                                </div>
                              }
                            </div>
                          }

                          @case ('study_plan') {
                            @if (item.questions[0]) {
                              <table class="rv-sp-table">
                                <thead><tr>
                                  <th>{{ item.questions[0].question_data?.row_label_header || 'Kun' }}</th>
                                  @for (col of (item.questions[0].question_data?.columns || []); track $index) { <th>{{ col }}</th> }
                                </tr></thead>
                                <tbody>
                                  @for (row of (item.questions[0].question_data?.row_labels || []); track $index) {
                                    <tr>
                                      <td class="rv-sp-day">{{ row }}</td>
                                      @for (col of (item.questions[0].question_data?.columns || []); track $index) {
                                        <td class="rv-sp-cell">{{ item.questions[0].answer?.answer_data?.cells?.[row]?.[col] || '—' }}</td>
                                      }
                                    </tr>
                                  }
                                </tbody>
                              </table>
                            }
                          }

                          @case ('goal_setting') {
                            @if (item.questions[0]) {
                              <table class="rv-gs-table">
                                <thead><tr><th class="rv-gs-num">#</th><th>{{ item.questions[0].question_data?.column_label || 'Maqsad' }}</th></tr></thead>
                                <tbody>
                                  @for (row of (item.questions[0].answer?.answer_data?.rows || []); track $index; let ri = $index) {
                                    <tr><td class="rv-gs-num">{{ ri+1 }}</td><td>{{ row || '—' }}</td></tr>
                                  }
                                  @if (!(item.questions[0].answer?.answer_data?.rows?.length)) {
                                    <tr><td colspan="2" class="rv-no-answer-cell">Javob berilmagan</td></tr>
                                  }
                                </tbody>
                              </table>
                            }
                          }

                          @case ('project_responsibilities') {
                            @if (item.questions[0]) {
                              <div class="rv-proj-wrap">
                                @for (field of (item.questions[0].question_data?.fields || []); track $index; let fi = $index) {
                                  <div class="rv-proj-field">
                                    <div class="rv-proj-label">{{ field.label }}</div>
                                    @if (field.type === 'text') {
                                      <div class="rv-proj-value">{{ item.questions[0].answer?.answer_data?.fields?.[fi]?.text || '—' }}</div>
                                    } @else {
                                      @for (li of makeRange(field.items || 3); track li) {
                                        <div class="rv-proj-item">• {{ item.questions[0].answer?.answer_data?.fields?.[fi]?.list?.[li] || '—' }}</div>
                                      }
                                    }
                                  </div>
                                }
                              </div>
                            }
                          }

                          @case ('reading') {
                            @if (item.questions[0]) {
                              <div class="rv-reading-wrap">
                                <div class="rv-reading-content" [innerHTML]="item.questions[0].question_data?.content || ''"></div>
                                <div class="rv-read-status">
                                  @if (item.questions[0].answer?.answer_data?.read) { <span class="rv-read-done">✓ O'qildi</span> }
                                  @else { <span class="rv-not-read">O'qilmagan</span> }
                                </div>
                              </div>
                            }
                          }

                          @case ('watch_video') {
                            @if (item.questions[0]) {
                              <div class="rv-video-status">
                                @if (item.questions[0].answer?.answer_data?.watched) { <span class="rv-read-done">✓ Ko'rildi</span> }
                                @else { <span class="rv-not-read">{{ item.questions[0].answer?.answer_data?.watched_pct || 0 }}% ko'rildi</span> }
                              </div>
                            }
                          }

                          @default {
                            <div class="rv-questions">
                              @for (q of item.questions; track q.id; let qi = $index) {
                                <div class="rv-q" [class.rv-q-correct]="q.answer?.is_correct === true" [class.rv-q-wrong]="q.answer?.is_correct === false">
                                  <div class="rv-q-text"><span class="rv-q-num">{{ qi+1 }}</span> <span [innerHTML]="q.question_text"></span></div>
                                  <div class="rv-q-answer">
                                    @switch (item.type_name) {
                                      @case ('multiple_choice') {
                                        <div class="rv-mc">
                                          @for (opt of (q.question_data?.options || []); track $index; let oi = $index) {
                                            <div class="rv-opt"
                                              [class.rv-opt-correct]="oi === q.correct_answer"
                                              [class.rv-opt-selected]="oi === q.answer?.answer_data?.selected && oi !== q.correct_answer">
                                              <span class="rv-opt-letter">{{ 'ABCDE'[oi] }}</span>
                                              @if (oi === q.correct_answer) { <span class="rv-ok">✓</span> }
                                              @else if (oi === q.answer?.answer_data?.selected) { <span class="rv-err">✗</span> }
                                              {{ opt }}
                                            </div>
                                          }
                                        </div>
                                      }
                                      @case ('true_false') {
                                        <div class="rv-tf">
                                          Javob: <strong>{{ q.answer?.answer_data?.selected === true ? 'True' : q.answer?.answer_data?.selected === false ? 'False' : '—' }}</strong>
                                          @if (q.answer?.is_correct === true) { <span class="rv-ok ml4">✓</span> }
                                          @else if (q.answer?.is_correct === false) { <span class="rv-err ml4">✗</span> }
                                        </div>
                                      }
                                      @case ('fill_blank') {
                                        @if (q.question_data?.template) { <div class="rv-fill-template">{{ q.question_data.template }}</div> }
                                        <div class="rv-fill">
                                          @for (a of (q.answer?.answer_data?.answers || []); track $index; let bi = $index) {
                                            <span class="rv-blank-chip" [class.rv-blank-ok]="q.answer?.is_correct === true" [class.rv-blank-err]="q.answer?.is_correct === false">Bo'sh {{ bi+1 }}: {{ a }}</span>
                                          }
                                          @if (!(q.answer?.answer_data?.answers?.length)) { <span class="rv-no-ans">Javob berilmagan</span> }
                                        </div>
                                      }
                                      @case ('short_answer') {
                                        <div class="rv-essay-text">{{ q.answer?.answer_data?.text || '—' }}</div>
                                        @if (q.answer?.points_earned != null) { <div class="rv-pts">Ball: <strong>{{ q.answer.points_earned }}</strong> / {{ q.points }}</div> }
                                        @if (q.answer?.feedback) { <div class="rv-feedback">💬 {{ q.answer.feedback }}</div> }
                                      }
                                      @case ('essay') {
                                        <div class="rv-essay-text">{{ q.answer?.answer_data?.text || '—' }}</div>
                                        @if (q.answer?.points_earned != null) { <div class="rv-pts">Ball: <strong>{{ q.answer.points_earned }}</strong> / {{ q.points }}</div> }
                                        @if (q.answer?.score_breakdown) {
                                          <div class="rv-breakdown">
                                            @for (entry of objectEntries(q.answer.score_breakdown); track entry[0]) {
                                              <span class="rv-br-item">{{ entry[0] }}: {{ entry[1] }}/1</span>
                                            }
                                          </div>
                                        }
                                        @if (q.answer?.feedback) { <div class="rv-feedback">💬 {{ q.answer.feedback }}</div> }
                                      }
                                      @default {
                                        @if (!q.answer) { <span class="rv-no-ans">Javob berilmagan</span> }
                                        @else { <div class="rv-generic">{{ reviewAnswerText(q) }}</div> }
                                      }
                                    }
                                  </div>
                                </div>
                              }
                            </div>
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
    </div>
  `,
  styles: [`
    :host { display: block; }

    .page { padding: 1.5rem 2rem; max-width: 1400px; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 1.5rem;
    }
    .page-header h1 { font-size: 1.5rem; font-weight: 700; color: #1e293b; margin: 0 0 0.25rem; }
    .page-header p { font-size: 0.875rem; color: #64748b; margin: 0; }

    .btn-export {
      display: flex; align-items: center; gap: 6px;
      background: #16a34a; color: white; border: none; border-radius: 8px;
      padding: 0.6rem 1.25rem; font-size: 0.875rem; font-weight: 600;
      cursor: pointer; transition: all 0.15s; white-space: nowrap;
    }
    .btn-export:hover { background: #15803d; }

    .layout { display: flex; gap: 1.25rem; min-height: calc(100vh - 180px); }

    /* Student Panel */
    .student-panel {
      width: 280px; flex-shrink: 0;
      background: white; border-radius: 12px; border: 1px solid #e2e8f0;
      display: flex; flex-direction: column; overflow: hidden;
    }

    .panel-header { padding: 0.875rem; border-bottom: 1px solid #f1f5f9; }

    .search-wrap { position: relative; }
    .search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
    .search-input {
      width: 100%; padding: 0.5rem 0.5rem 0.5rem 2rem;
      border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.8rem; box-sizing: border-box;
      outline: none; color: #1e293b;
    }
    .search-input:focus { border-color: #6366f1; }

    .student-list { flex: 1; overflow-y: auto; padding: 0.5rem; }

    .student-item {
      display: flex; align-items: center; gap: 10px;
      padding: 0.625rem 0.75rem; border-radius: 8px; cursor: pointer;
      width: 100%; text-align: left; background: none; border: none;
      transition: background 0.12s;
    }
    .student-item:hover { background: #f8fafc; }
    .student-item.active { background: #ede9fe; }
    .student-item.skeleton { height: 56px; background: #f1f5f9; animation: pulse 1.5s infinite; }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }

    .student-avatar {
      width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      color: white; font-weight: 700; font-size: 0.75rem;
    }

    .student-info { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .student-name { font-size: 0.8rem; font-weight: 600; color: #1e293b; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .student-email { font-size: 0.7rem; color: #94a3b8; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    .badge-inactive {
      font-size: 0.65rem; background: #fee2e2; color: #dc2626;
      padding: 2px 6px; border-radius: 4px; flex-shrink: 0;
    }

    .empty-list {
      display: flex; flex-direction: column; align-items: center; gap: 8px;
      padding: 2rem 1rem; color: #94a3b8; text-align: center;
    }
    .empty-list p { font-size: 0.8rem; margin: 0; }

    .panel-footer {
      padding: 0.625rem 0.875rem; border-top: 1px solid #f1f5f9;
      font-size: 0.75rem; color: #94a3b8;
    }

    /* Report Area */
    .report-area { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1rem; }

    .empty-report, .loading-report {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      background: white; border-radius: 12px; border: 1px solid #e2e8f0;
      color: #94a3b8; gap: 12px; min-height: 400px;
    }
    .empty-report h3 { font-size: 1.1rem; color: #64748b; margin: 0; }
    .empty-report p { font-size: 0.875rem; margin: 0; }

    .spinner {
      width: 36px; height: 36px; border: 3px solid #e2e8f0;
      border-top-color: #6366f1; border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    /* Profile Card */
    .profile-card {
      background: white; border-radius: 12px; border: 1px solid #e2e8f0;
      padding: 1.25rem 1.5rem; display: flex; align-items: center; gap: 1.25rem;
    }

    .profile-avatar {
      width: 56px; height: 56px; border-radius: 50%; flex-shrink: 0;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      display: flex; align-items: center; justify-content: center;
      color: white; font-weight: 700; font-size: 1.1rem;
    }

    .profile-info { flex: 1; }
    .profile-info h2 { font-size: 1.1rem; font-weight: 700; color: #1e293b; margin: 0 0 0.25rem; }
    .profile-info p { font-size: 0.8rem; color: #64748b; margin: 0 0 0.4rem; }

    .status-badge {
      font-size: 0.7rem; padding: 2px 8px; border-radius: 12px;
      background: #fee2e2; color: #dc2626;
    }
    .status-badge.active { background: #dcfce7; color: #16a34a; }

    .profile-stats { display: flex; gap: 1.5rem; }
    .pstat { display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .pstat-val { font-size: 1.25rem; font-weight: 700; color: #1e293b; }
    .pstat-lbl { font-size: 0.7rem; color: #94a3b8; white-space: nowrap; }

    /* Tabs */
    .tabs {
      display: flex; gap: 4px; background: white; border-radius: 10px;
      border: 1px solid #e2e8f0; padding: 4px;
    }
    .tab {
      flex: 1; display: flex; align-items: center; justify-content: center; gap: 6px;
      padding: 0.5rem; border-radius: 7px; border: none; background: none; cursor: pointer;
      font-size: 0.8rem; font-weight: 500; color: #64748b; transition: all 0.15s;
    }
    .tab:hover { background: #f8fafc; color: #1e293b; }
    .tab.active { background: #ede9fe; color: #6366f1; font-weight: 600; }

    .tab-badge {
      background: #e2e8f0; color: #64748b;
      font-size: 0.65rem; padding: 1px 6px; border-radius: 10px; font-weight: 600;
    }
    .tab.active .tab-badge { background: #c4b5fd; color: #6366f1; }

    /* Tab Content */
    .tab-content { background: white; border-radius: 12px; border: 1px solid #e2e8f0; padding: 1.25rem; }

    .empty-tab { display: flex; justify-content: center; padding: 2.5rem; color: #94a3b8; font-size: 0.875rem; }

    /* Stats Grid */
    .stats-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.875rem; margin-bottom: 1.5rem; }

    .stat-card {
      border-radius: 10px; padding: 1rem 1.25rem;
      display: flex; align-items: center; gap: 12px;
    }
    .stat-card.indigo { background: #ede9fe; }
    .stat-card.green { background: #dcfce7; }
    .stat-card.blue { background: #dbeafe; }
    .stat-card.purple { background: #f3e8ff; }
    .stat-card.orange { background: #fff7ed; }
    .stat-card.teal { background: #ccfbf1; }

    .stat-icon { font-size: 1.5rem; }
    .stat-body { display: flex; flex-direction: column; }
    .stat-val { font-size: 1.5rem; font-weight: 700; color: #1e293b; line-height: 1; }
    .stat-lbl { font-size: 0.75rem; color: #64748b; margin-top: 4px; }

    /* Section */
    .section { }
    .section-title { font-size: 0.95rem; font-weight: 600; color: #1e293b; margin: 0 0 0.875rem; }

    .module-progress-list { display: flex; flex-direction: column; gap: 0.75rem; }
    .module-prog-item { }
    .mod-title { font-size: 0.85rem; font-weight: 500; color: #1e293b; margin-bottom: 0.35rem; }
    .prog-row { display: flex; align-items: center; gap: 10px; }
    .prog-bar { flex: 1; height: 8px; background: #e2e8f0; border-radius: 4px; overflow: hidden; }
    .prog-fill { height: 100%; background: linear-gradient(90deg, #6366f1, #8b5cf6); border-radius: 4px; transition: width 0.3s; }
    .prog-pct { font-size: 0.75rem; font-weight: 600; color: #6366f1; min-width: 36px; text-align: right; }
    .completed-badge { font-size: 0.7rem; color: #16a34a; font-weight: 500; margin-top: 2px; display: block; }

    /* Inline Progress */
    .inline-prog { display: flex; align-items: center; gap: 8px; }
    .prog-bar.sm { flex: 1; min-width: 80px; height: 6px; }
    .prog-pct.sm { font-size: 0.7rem; min-width: 30px; }

    /* Table */
    .table-wrap { overflow-x: auto; }
    .table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .table th {
      text-align: left; padding: 0.625rem 0.875rem;
      background: #f8fafc; border-bottom: 2px solid #e2e8f0;
      font-weight: 600; color: #64748b; font-size: 0.75rem; white-space: nowrap;
    }
    .table td { padding: 0.625rem 0.875rem; border-bottom: 1px solid #f1f5f9; color: #1e293b; }
    .table tr:last-child td { border-bottom: none; }
    .table tr:hover td { background: #fafafa; }

    td.num { color: #94a3b8; width: 36px; }
    td.center { text-align: center; }
    td.date { color: #64748b; font-size: 0.75rem; white-space: nowrap; }
    td.title-cell { font-weight: 500; max-width: 220px; }

    .score { font-weight: 600; color: #1e293b; }
    .na { color: #94a3b8; }

    .pct-badge {
      display: inline-block; padding: 2px 8px; border-radius: 12px;
      font-size: 0.75rem; font-weight: 600;
    }
    .pct-badge.pass { background: #dcfce7; color: #16a34a; }
    .pct-badge.fail { background: #fee2e2; color: #dc2626; }

    .status-pass { color: #16a34a; font-weight: 600; font-size: 0.75rem; }
    .status-fail { color: #dc2626; font-weight: 600; font-size: 0.75rem; }
    .status-pending { color: #d97706; font-weight: 600; font-size: 0.75rem; }
    .status-new { color: #94a3b8; font-weight: 500; font-size: 0.75rem; }

    /* Lesson Review Button */
    .btn-review {
      padding: 4px 12px; border-radius: 6px; border: 1px solid #6366f1;
      background: white; color: #6366f1; font-size: 0.75rem; font-weight: 600;
      cursor: pointer; transition: all 0.15s; white-space: nowrap;
    }
    .btn-review:hover { background: #6366f1; color: white; }

    /* Lesson Review Modal */
    .rv-overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45); z-index: 1000;
      display: flex; align-items: center; justify-content: center; padding: 1rem;
    }
    .rv-modal {
      background: white; border-radius: 16px; width: 100%; max-width: 760px;
      max-height: 85vh; display: flex; flex-direction: column; box-shadow: 0 20px 60px rgba(0,0,0,0.2);
    }
    .rv-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid #e2e8f0; flex-shrink: 0;
    }
    .rv-title { font-size: 1.1rem; font-weight: 700; color: #1e293b; margin: 0; }
    .rv-close {
      width: 32px; height: 32px; border-radius: 50%; border: none;
      background: #f1f5f9; color: #64748b; cursor: pointer; font-size: 1rem;
      display: flex; align-items: center; justify-content: center;
    }
    .rv-close:hover { background: #fee2e2; color: #dc2626; }
    .rv-body { flex: 1; overflow-y: auto; padding: 1.25rem 1.5rem; display: flex; flex-direction: column; gap: 1rem; }
    .rv-loading { display: flex; flex-direction: column; align-items: center; gap: 12px; padding: 2rem; color: #64748b; }
    .rv-empty { text-align: center; padding: 2rem; color: #94a3b8; font-size: 0.875rem; }

    /* Assignment block */
    .rv-asgn { border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
    .rv-asgn-header {
      display: flex; align-items: center; gap: 10px; padding: 0.75rem 1rem;
      background: #f8fafc; border-bottom: 1px solid #e2e8f0; flex-wrap: wrap;
    }
    .rv-asgn-title { font-size: 0.875rem; font-weight: 600; color: #1e293b; flex: 1; }
    .rv-type-badge { font-size: 0.7rem; background: #e2e8f0; color: #64748b; padding: 2px 8px; border-radius: 10px; }
    .rv-score-badge { font-size: 0.75rem; font-weight: 700; color: #6366f1; background: #ede9fe; padding: 2px 8px; border-radius: 10px; }
    .rv-date { font-size: 0.7rem; color: #94a3b8; }
    .rv-not-attempted { font-size: 0.75rem; color: #94a3b8; font-style: italic; }

    /* Questions */
    .rv-questions { padding: 0.75rem; display: flex; flex-direction: column; gap: 0.625rem; }
    .rv-q { background: #f8fafc; border-radius: 8px; padding: 0.75rem; border-left: 3px solid #e2e8f0; }
    .rv-q.rv-q-correct { border-left-color: #16a34a; background: #f0fdf4; }
    .rv-q.rv-q-wrong { border-left-color: #dc2626; background: #fef2f2; }
    .rv-q-text { font-size: 0.8rem; font-weight: 500; color: #1e293b; margin-bottom: 0.5rem; display: flex; gap: 8px; }
    .rv-q-num { color: #94a3b8; flex-shrink: 0; }
    .rv-q-answer { margin-left: 20px; }
    .rv-no-answer { margin-left: 20px; font-size: 0.75rem; color: #94a3b8; font-style: italic; }

    /* Essay */
    .rv-essay-text { font-size: 0.8rem; color: #374151; background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 0.5rem 0.75rem; margin-bottom: 0.5rem; white-space: pre-wrap; }
    .rv-pts { font-size: 0.75rem; color: #6366f1; font-weight: 600; margin-bottom: 4px; }
    .rv-breakdown { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 4px; }
    .rv-br-item { font-size: 0.7rem; background: #ede9fe; color: #6366f1; padding: 2px 8px; border-radius: 10px; }
    .rv-feedback { font-size: 0.75rem; color: #374151; background: #fffbeb; border-left: 3px solid #f59e0b; padding: 6px 10px; border-radius: 4px; margin-top: 4px; }

    /* Multiple choice */
    .rv-mc { display: flex; flex-direction: column; gap: 4px; }
    .rv-opt { font-size: 0.78rem; color: #374151; padding: 4px 8px; border-radius: 6px; background: white; border: 1px solid #e2e8f0; }
    .rv-opt.rv-opt-correct { background: #dcfce7; border-color: #16a34a; color: #15803d; font-weight: 600; }
    .rv-opt.rv-opt-selected { background: #fee2e2; border-color: #dc2626; color: #dc2626; }

    /* True/False */
    .rv-tf { font-size: 0.8rem; color: #374151; display: flex; align-items: center; gap: 8px; }
    .rv-ok { color: #16a34a; font-weight: 700; }
    .rv-err { color: #dc2626; font-weight: 700; }

    /* Fill blank */
    .rv-fill { display: flex; gap: 6px; flex-wrap: wrap; }
    .rv-blank-chip { font-size: 0.75rem; background: #dbeafe; color: #1d4ed8; padding: 2px 8px; border-radius: 10px; }

    /* Matching, generic */
    .rv-match, .rv-generic { font-size: 0.8rem; color: #374151; }

    /* Part title */
    .rv-part-title { font-size: 0.82rem; font-weight: 700; color: #6366f1; padding: 0.6rem 1rem; background: #f5f3ff; border-top: 1px solid #e2e8f0; }
    .rv-part-instr { font-size: 0.75rem; color: #64748b; font-weight: 400; margin-top: 2px; }
    .rv-part-body { padding: 0.75rem; }
    .rv-in-progress { font-size: 0.75rem; color: #d97706; font-weight: 600; background: #fff7ed; padding: 2px 8px; border-radius: 10px; }

    /* Matching list */
    .rv-match-list { display: flex; flex-direction: column; gap: 6px; }
    .rv-match-row { display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 8px; background: #f8fafc; border: 1px solid #e2e8f0; font-size: 0.8rem; }
    .rv-match-row.rv-match-ok { background: #f0fdf4; border-color: #86efac; }
    .rv-match-row.rv-match-bad { background: #fef2f2; border-color: #fca5a5; }
    .rv-match-num { color: #94a3b8; min-width: 20px; font-weight: 600; }
    .rv-match-term { flex: 1; color: #1e293b; font-weight: 500; }
    .rv-match-arrow { color: #94a3b8; }
    .rv-match-def { flex: 1; color: #374151; background: white; border: 1px solid #e2e8f0; border-radius: 6px; padding: 3px 8px; }
    .ml4 { margin-left: 4px; }

    /* Self-evaluation table */
    .rv-se-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .rv-se-table th { background: #f8fafc; padding: 6px 10px; border: 1px solid #e2e8f0; font-weight: 600; color: #64748b; text-align: center; }
    .rv-se-table th:first-child, .rv-se-table th:nth-child(2) { text-align: left; }
    .rv-se-table td { padding: 6px 10px; border: 1px solid #e2e8f0; vertical-align: middle; }
    .rv-se-num { width: 36px; text-align: center; color: #94a3b8; font-weight: 600; }
    .rv-se-opt-th { width: 60px; white-space: nowrap; }
    .rv-se-opt-cell { text-align: center; color: #16a34a; font-weight: 700; font-size: 1rem; }

    /* Rubric table */
    .rv-rubric-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .rv-rubric-table th { background: #f8fafc; padding: 6px 10px; border: 1px solid #e2e8f0; font-weight: 600; color: #64748b; }
    .rv-rubric-table td { padding: 6px 10px; border: 1px solid #e2e8f0; }
    .rv-rub-wt { text-align: center; color: #6366f1; font-weight: 600; }

    /* Study plan table */
    .rv-sp-table { width: 100%; border-collapse: collapse; font-size: 0.78rem; }
    .rv-sp-table th { background: #f8fafc; padding: 6px 10px; border: 1px solid #e2e8f0; font-weight: 600; color: #64748b; }
    .rv-sp-table td { padding: 6px 10px; border: 1px solid #e2e8f0; }
    .rv-sp-day { font-weight: 600; color: #374151; background: #f8fafc; white-space: nowrap; }
    .rv-sp-cell { color: #374151; }

    /* Goal setting */
    .rv-gs-table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .rv-gs-table th { background: #f8fafc; padding: 6px 10px; border: 1px solid #e2e8f0; font-weight: 600; color: #64748b; }
    .rv-gs-table td { padding: 6px 10px; border: 1px solid #e2e8f0; }
    .rv-gs-num { width: 36px; text-align: center; color: #94a3b8; font-weight: 600; }
    .rv-no-answer-cell { text-align: center; color: #94a3b8; font-style: italic; padding: 1rem; }

    /* Project responsibilities */
    .rv-proj-wrap { display: flex; flex-direction: column; gap: 10px; }
    .rv-proj-field { background: #f8fafc; border-radius: 8px; padding: 10px 12px; border: 1px solid #e2e8f0; }
    .rv-proj-label { font-size: 0.75rem; font-weight: 700; color: #6366f1; margin-bottom: 6px; }
    .rv-proj-value { font-size: 0.8rem; color: #374151; }
    .rv-proj-item { font-size: 0.78rem; color: #374151; padding: 2px 0; }

    /* Reading */
    .rv-reading-wrap { }
    .rv-reading-content { font-size: 0.8rem; color: #374151; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 12px; max-height: 200px; overflow-y: auto; margin-bottom: 8px; }
    .rv-read-status, .rv-video-status { display: flex; align-items: center; gap: 8px; }
    .rv-read-done { font-size: 0.8rem; font-weight: 600; color: #16a34a; background: #dcfce7; padding: 3px 10px; border-radius: 10px; }
    .rv-not-read { font-size: 0.8rem; color: #94a3b8; background: #f1f5f9; padding: 3px 10px; border-radius: 10px; }

    /* Opt letter */
    .rv-opt-letter { font-weight: 700; color: #6366f1; margin-right: 4px; min-width: 18px; display: inline-block; }
    .rv-no-ans { font-size: 0.75rem; color: #94a3b8; font-style: italic; }
    .rv-fill-template { font-size: 0.78rem; color: #64748b; font-style: italic; margin-bottom: 6px; }
    .rv-blank-ok { background: #dcfce7; color: #15803d; }
    .rv-blank-err { background: #fee2e2; color: #dc2626; }
  `]
})
export class TeacherReportsComponent implements OnInit {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private api = environment.apiUrl;

  students = signal<Student[]>([]);
  loadingStudents = signal(true);
  loadingReport = signal(false);
  selectedStudentId = signal<string | null>(null);
  selectedReport = signal<StudentReport | null>(null);
  activeTab = signal<ActiveTab>('overview');
  searchQuery = signal('');
  lessonReviewOpen = signal(false);
  lessonReviewTitle = signal('');
  lessonReviewLoading = signal(false);
  lessonReviewItems = signal<ReviewItem[]>([]);

  filteredStudents = computed(() => {
    const q = this.searchQuery().toLowerCase().trim();
    if (!q) return this.students();
    return this.students().filter(s =>
      s.full_name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
    );
  });

  submittedAttempts = computed(() => {
    const report = this.selectedReport();
    if (!report) return [];
    return report.attempts.filter(a => a.submitted_at !== null);
  });

  avgScore = computed(() => {
    const attempts = this.submittedAttempts().filter(a => a.percentage !== null);
    if (attempts.length === 0) return 0;
    const sum = attempts.reduce((acc, a) => acc + (a.percentage ?? 0), 0);
    return Math.round(sum / attempts.length);
  });

  passedCount = computed(() => this.submittedAttempts().filter(a => a.is_passed === true).length);

  completedModules = computed(() => {
    const report = this.selectedReport();
    if (!report) return 0;
    return report.enrollments.filter(e => e.completed_at !== null).length;
  });

  completedLessons = computed(() => {
    const report = this.selectedReport();
    if (!report) return 0;
    return report.lessonProgress.filter(lp => lp.completed_at !== null).length;
  });

  ngOnInit() {
    this.loadStudents();
  }

  loadStudents() {
    const teacherId = this.auth.teacher()?.id || environment.teacherId;
    this.loadingStudents.set(true);
    this.http.get<any>(`${this.api}/students/?teacher_id=${teacherId}`)
      .pipe(catchError(() => of([])))
      .subscribe(res => {
        const students: Student[] = Array.isArray(res) ? res : (res?.results || []);
        this.students.set(students);
        this.loadingStudents.set(false);
      });
  }

  selectStudent(student: Student) {
    if (this.selectedStudentId() === student.id) return;
    this.selectedStudentId.set(student.id);
    this.selectedReport.set(null);
    this.activeTab.set('overview');
    this.loadStudentReport(student);
  }

  loadStudentReport(student: Student) {
    this.loadingReport.set(true);
    const toArr = (res: any) => Array.isArray(res) ? res : (res?.results || []);
    forkJoin({
      enrollments: this.http.get<any>(`${this.api}/enrollments/?student_id=${student.id}`)
        .pipe(catchError(() => of([])), map(toArr)),
      attempts: this.http.get<any>(`${this.api}/attempts/?student_id=${student.id}`)
        .pipe(catchError(() => of([])), map(toArr)),
      lessonProgress: this.http.get<any>(`${this.api}/lesson-progress/?student_id=${student.id}`)
        .pipe(catchError(() => of([])), map(toArr))
    }).subscribe(({ enrollments, attempts, lessonProgress }) => {
      this.selectedReport.set({ student, enrollments, attempts, lessonProgress });
      this.loadingReport.set(false);
    });
  }

  openLessonReview(lp: any) {
    this.lessonReviewOpen.set(true);
    this.lessonReviewTitle.set(lp.lesson_title);
    this.lessonReviewLoading.set(true);
    this.lessonReviewItems.set([]);

    const report = this.selectedReport()!;
    const attemptMap = new Map<string, any>();
    report.attempts.forEach((att: any) => {
      const ex = attemptMap.get(att.assignment);
      // prefer submitted; among same status prefer highest attempt_number
      if (!ex
        || (att.submitted_at && !ex.submitted_at)
        || (!!att.submitted_at === !!ex.submitted_at && att.attempt_number > ex.attempt_number)) {
        attemptMap.set(att.assignment, att);
      }
    });

    this.http.get<any>(`${this.api}/assignments/?lesson_id=${lp.lesson}`)
      .pipe(
        catchError(() => of([])),
        map(r => (Array.isArray(r) ? r : r.results || []).sort((a: any, b: any) => a.order_index - b.order_index)),
        switchMap(assignments => {
          if (!assignments.length) return of([]);
          const tasks = assignments.map((a: any) => {
            const attempt = attemptMap.get(a.id) || null;
            const detail$ = this.http.get<any>(`${this.api}/assignments/${a.id}/`).pipe(catchError(() => of(a)));
            const answers$ = attempt
              ? this.http.get<any>(`${this.api}/answers/?attempt_id=${attempt.id}`)
                  .pipe(catchError(() => of([])), map((r: any) => Array.isArray(r) ? r : r.results || []))
              : of([]);
            return forkJoin({ detail: detail$, answers: answers$ }).pipe(
              map(({ detail, answers }) => {
                const ansMap = new Map<string, any>();
                (answers as any[]).forEach(ans => ansMap.set(ans.question, ans));
                const parts = ((detail?.parts || []) as any[])
                  .sort((x: any, y: any) => x.order_index - y.order_index)
                  .map((p: any) => ({
                    ...p,
                    type_name: p.assignment_type_detail?.name || a.assignment_type?.name || '',
                    questions: ((p.questions || []) as any[])
                      .sort((x: any, y: any) => x.order_index - y.order_index)
                      .map((q: any) => ({ ...q, answer: ansMap.get(q.id) || null }))
                  }));
                const directQuestions = ((detail?.questions || []) as any[])
                  .sort((x: any, y: any) => x.order_index - y.order_index)
                  .map((q: any) => ({ ...q, answer: ansMap.get(q.id) || null }));
                return {
                  id: a.id,
                  title: a.title,
                  type_name: a.assignment_type?.name || '',
                  attempt,
                  parts,
                  questions: directQuestions
                } as ReviewItem;
              })
            );
          });
          return forkJoin(tasks);
        })
      )
      .subscribe({
        next: items => { this.lessonReviewItems.set(items as ReviewItem[]); this.lessonReviewLoading.set(false); },
        error: () => this.lessonReviewLoading.set(false)
      });
  }

  closeLessonReview() {
    this.lessonReviewOpen.set(false);
    this.lessonReviewItems.set([]);
  }

  reviewAnswerText(q: any): string {
    const ans = q.answer?.answer_data;
    if (!ans) return '—';
    if (ans.text) return ans.text;
    if (ans.selected !== undefined) return String(ans.selected);
    if (ans.value !== undefined) return ans.value === true ? 'True' : 'False';
    if (ans.answers) return (ans.answers as string[]).join(', ');
    return '—';
  }

  objectEntries(obj: any): [string, any][] {
    return obj ? Object.entries(obj) : [];
  }

  makeRange(n: number): number[] {
    return Array.from({ length: n }, (_, i) => i);
  }

  renderQuestionAnswer(_q: any, _type: string): string { return ''; }

  initials(name: string): string {
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    return d.toLocaleDateString('uz-UZ', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  async exportToExcel() {
    const report = this.selectedReport();
    if (!report) return;

    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();

    // Sheet 1: Umumiy ma'lumot
    const overviewData = [
      ['Talaba ismi', report.student.full_name],
      ['Email', report.student.email],
      ['Holat', report.student.is_active ? 'Faol' : 'Nofaol'],
      ['Yozilgan modullar', report.enrollments.length],
      ['Tugatilgan modullar', this.completedModules()],
      ['Topshirilgan topshiriqlar', this.submittedAttempts().length],
      ["O'tilgan topshiriqlar", this.passedCount()],
      ["O'rtacha foiz", `${this.avgScore()}%`],
      ['Tugatilgan darslar', this.completedLessons()],
    ];
    const wsOverview = XLSX.utils.aoa_to_sheet(overviewData);
    wsOverview['!cols'] = [{ wch: 28 }, { wch: 36 }];
    XLSX.utils.book_append_sheet(wb, wsOverview, 'Umumiy');

    // Sheet 2: Topshiriqlar
    const attemptsHeaders = ['#', 'Topshiriq nomi', 'Urinish', 'Ball', 'Max ball', 'Foiz', 'Holat', 'Topshirilgan vaqt'];
    const attemptsRows = this.submittedAttempts().map((a, i) => [
      i + 1,
      a.assignment_title,
      a.attempt_number,
      a.score ?? '',
      a.max_score,
      a.percentage !== null ? `${a.percentage}%` : '',
      a.is_passed === true ? "O'tdi" : a.is_passed === false ? "O'tmadi" : 'Tekshirilmoqda',
      a.submitted_at ? this.formatDate(a.submitted_at) : ''
    ]);
    const wsAttempts = XLSX.utils.aoa_to_sheet([attemptsHeaders, ...attemptsRows]);
    wsAttempts['!cols'] = [{ wch: 4 }, { wch: 36 }, { wch: 10 }, { wch: 8 }, { wch: 10 }, { wch: 8 }, { wch: 14 }, { wch: 18 }];
    XLSX.utils.book_append_sheet(wb, wsAttempts, 'Topshiriqlar');

    // Sheet 3: Modullar
    const modulesHeaders = ['#', 'Modul nomi', 'Progress (%)', 'Yozilgan sana', 'Tugagan sana', 'Holat'];
    const modulesRows = report.enrollments.map((e, i) => [
      i + 1,
      e.module_title,
      e.progress_percent,
      this.formatDate(e.enrolled_at),
      e.completed_at ? this.formatDate(e.completed_at) : '',
      e.completed_at ? 'Tugatilgan' : e.progress_percent > 0 ? 'Davom etmoqda' : 'Boshlanmagan'
    ]);
    const wsModules = XLSX.utils.aoa_to_sheet([modulesHeaders, ...modulesRows]);
    wsModules['!cols'] = [{ wch: 4 }, { wch: 36 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsModules, 'Modullar');

    // Sheet 4: Darslar
    const lessonsHeaders = ['#', 'Dars nomi', 'Progress (%)', 'Boshlangan', 'Tugatilgan', 'Holat'];
    const lessonsRows = report.lessonProgress.map((lp, i) => [
      i + 1,
      lp.lesson_title,
      lp.completion_percent,
      lp.started_at ? this.formatDate(lp.started_at) : '',
      lp.completed_at ? this.formatDate(lp.completed_at) : '',
      lp.completed_at ? 'Tugatilgan' : lp.started_at ? 'Davom etmoqda' : 'Boshlanmagan'
    ]);
    const wsLessons = XLSX.utils.aoa_to_sheet([lessonsHeaders, ...lessonsRows]);
    wsLessons['!cols'] = [{ wch: 4 }, { wch: 36 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, wsLessons, 'Darslar');

    const fileName = `${report.student.full_name.replace(/\s+/g, '_')}_hisobot.xlsx`;
    XLSX.writeFile(wb, fileName);
  }
}
