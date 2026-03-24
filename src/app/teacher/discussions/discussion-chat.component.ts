import {
  Component, Input, Output, EventEmitter,
  signal, inject, OnInit, OnDestroy, computed, ElementRef, ViewChild, AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DiscussionService } from '../../core/services/discussion.service';
import { DiscussionMessage, Question } from '../../core/models/models';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

interface StudentThread {
  studentId: string;
  studentName: string;
  studentAvatar: string | null;
  lastMessage: string;
  lastTime: string;
  unread: number;
}

@Component({
  selector: 'app-discussion-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  template: `
    <div class="overlay" (click)="onOverlayClick($event)">
      <div class="panel">

        <!-- Panel header -->
        <div class="panel-header">
          <div class="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>{{ 'TEACHER.DISCUSSION' | translate }}</span>
            @if (question) {
              <span class="panel-subtitle" [innerHTML]="stripHtml(question.question_text) | slice:0:50"></span>
            }
          </div>
          <button class="close-btn" (click)="close.emit()">✕</button>
        </div>

        <div class="panel-body">

          <!-- Left: student list -->
          <div class="students-sidebar">
            <div class="sidebar-head">{{ 'TEACHER.STUDENTS' | translate }} ({{ threads().length }})</div>

            @if (loadingMessages()) {
              @for (s of [1,2,3]; track s) {
                <div class="student-skel"></div>
              }
            } @else if (threads().length === 0) {
              <div class="no-students">
                <span>💬</span>
                <p>{{ 'TEACHER.NO_MESSAGES' | translate }}</p>
              </div>
            } @else {
              @for (t of threads(); track t.studentId) {
                <div class="student-item"
                     [class.active]="selectedStudentId() === t.studentId"
                     (click)="selectStudent(t.studentId)">
                  <div class="student-avatar">
                    @if (t.studentAvatar) {
                      <img [src]="t.studentAvatar" [alt]="t.studentName">
                    } @else {
                      <span>{{ t.studentName[0] }}</span>
                    }
                  </div>
                  <div class="student-info">
                    <span class="student-name">{{ t.studentName }}</span>
                    <span class="student-last">{{ t.lastMessage | slice:0:30 }}{{ t.lastMessage.length > 30 ? '...' : '' }}</span>
                  </div>
                  @if (t.unread > 0) {
                    <span class="unread-badge">{{ t.unread }}</span>
                  }
                </div>
              }
            }
          </div>

          <!-- Right: chat area -->
          <div class="chat-area">
            @if (!selectedStudentId()) {
              <div class="chat-empty">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" stroke-width="1.5">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
                <p>{{ 'TEACHER.SELECT_STUDENT_CHAT' | translate }}</p>
              </div>
            } @else {
              <!-- Chat header -->
              <div class="chat-header">
                <div class="chat-header-avatar">{{ (selectedThread()?.studentName || '').charAt(0) }}</div>
                <span class="chat-header-name">{{ selectedThread()?.studentName }}</span>
              </div>

              <!-- Messages -->
              <div class="messages-wrap" #messagesWrap>
                @if (loadingChat()) {
                  <div class="chat-loading">{{ 'TEACHER.LOADING' | translate }}</div>
                } @else if (currentMessages().length === 0) {
                  <div class="chat-empty-msg">{{ 'TEACHER.NO_MESSAGES_WRITE' | translate }}</div>
                } @else {
                  @for (msg of currentMessages(); track msg.id) {
                    <div class="msg-row" [class.msg-teacher]="msg.sender_type === 'teacher'">
                      @if (msg.sender_type === 'student') {
                        <div class="msg-avatar">{{ msg.student_name[0] }}</div>
                      }
                      <div class="msg-bubble" [class.bubble-teacher]="msg.sender_type === 'teacher'">
                        <p class="msg-text">{{ msg.message }}</p>
                        <span class="msg-time">{{ formatTime(msg.created_at) }}</span>
                      </div>
                    </div>
                  }
                }
              </div>

              <!-- Input -->
              <div class="chat-input-row">
                <textarea
                  [(ngModel)]="replyText"
                  [placeholder]="'TEACHER.WRITE_REPLY_PLACEHOLDER' | translate"
                  rows="2"
                  (keydown.ctrl.enter)="sendReply()"
                  class="chat-input">
                </textarea>
                <button class="send-btn" (click)="sendReply()" [disabled]="!replyText.trim() || sending()">
                  @if (sending()) {
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin">
                      <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4"/>
                    </svg>
                  } @else {
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="22" y1="2" x2="11" y2="13"/>
                      <polygon points="22 2 15 22 11 13 2 9 22 2"/>
                    </svg>
                  }
                </button>
              </div>
            }
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .overlay {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      display: flex; align-items: center; justify-content: center;
      z-index: 600; padding: 1rem;
    }

    .panel {
      background: white; border-radius: 20px;
      width: 100%; max-width: 820px; height: 80vh; max-height: 640px;
      display: flex; flex-direction: column;
      box-shadow: 0 25px 80px rgba(0,0,0,0.25);
      overflow: hidden;
    }

    /* Header */
    .panel-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1rem 1.5rem;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; flex-shrink: 0;
    }
    .panel-title {
      display: flex; align-items: center; gap: 10px; min-width: 0;
    }
    .panel-title span:first-of-type { font-size: 1rem; font-weight: 700; }
    .panel-subtitle {
      font-size: 0.78rem; opacity: 0.8; white-space: nowrap;
      overflow: hidden; text-overflow: ellipsis; max-width: 300px;
    }
    .close-btn {
      background: rgba(255,255,255,0.2); border: none; color: white;
      width: 32px; height: 32px; border-radius: 50%; cursor: pointer;
      font-size: 0.9rem; display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .close-btn:hover { background: rgba(255,255,255,0.35); }

    /* Body */
    .panel-body {
      display: flex; flex: 1; overflow: hidden;
    }

    /* Students sidebar */
    .students-sidebar {
      width: 220px; flex-shrink: 0;
      border-right: 1px solid #e5e7eb;
      display: flex; flex-direction: column;
      overflow-y: auto;
    }
    .sidebar-head {
      padding: 0.75rem 1rem;
      font-size: 0.72rem; font-weight: 700; color: #9ca3af;
      text-transform: uppercase; letter-spacing: 0.5px;
      border-bottom: 1px solid #f3f4f6;
      flex-shrink: 0;
    }
    .student-item {
      display: flex; align-items: center; gap: 10px;
      padding: 0.75rem 1rem; cursor: pointer;
      border-bottom: 1px solid #f9fafb;
      transition: background 0.12s;
    }
    .student-item:hover { background: #f5f3ff; }
    .student-item.active { background: #ede9fe; }
    .student-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; font-size: 0.85rem; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; overflow: hidden;
    }
    .student-avatar img { width: 100%; height: 100%; object-fit: cover; }
    .student-info { flex: 1; min-width: 0; }
    .student-name { display: block; font-size: 0.83rem; font-weight: 600; color: #111827; }
    .student-last { display: block; font-size: 0.72rem; color: #9ca3af; margin-top: 1px; }
    .unread-badge {
      background: #6366f1; color: white;
      font-size: 0.65rem; font-weight: 700;
      width: 18px; height: 18px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .student-skel {
      height: 60px; margin: 4px 8px; border-radius: 8px;
      background: #e5e7eb; animation: shimmer 1.4s infinite;
    }
    .no-students {
      display: flex; flex-direction: column; align-items: center;
      padding: 2rem 1rem; color: #9ca3af; text-align: center;
    }
    .no-students span { font-size: 2rem; }
    .no-students p { font-size: 0.8rem; margin: 0.5rem 0 0; }

    /* Chat area */
    .chat-area {
      flex: 1; display: flex; flex-direction: column; overflow: hidden;
    }
    .chat-empty {
      flex: 1; display: flex; flex-direction: column;
      align-items: center; justify-content: center;
      color: #9ca3af; gap: 12px;
    }
    .chat-empty p { font-size: 0.875rem; }
    .chat-header {
      display: flex; align-items: center; gap: 10px;
      padding: 0.75rem 1rem;
      border-bottom: 1px solid #e5e7eb;
      flex-shrink: 0;
    }
    .chat-header-avatar {
      width: 34px; height: 34px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; font-size: 0.85rem; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
    }
    .chat-header-name { font-size: 0.9rem; font-weight: 700; color: #111827; }

    .messages-wrap {
      flex: 1; overflow-y: auto; padding: 1rem;
      display: flex; flex-direction: column; gap: 10px;
    }
    .chat-loading, .chat-empty-msg {
      text-align: center; color: #9ca3af; font-size: 0.85rem; margin: auto;
    }

    .msg-row {
      display: flex; gap: 8px; align-items: flex-end;
    }
    .msg-row.msg-teacher {
      flex-direction: row-reverse;
    }
    .msg-avatar {
      width: 28px; height: 28px; border-radius: 50%;
      background: #e5e7eb; color: #6b7280;
      font-size: 0.72rem; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .msg-bubble {
      max-width: 65%; background: #f3f4f6;
      border-radius: 16px 16px 16px 4px;
      padding: 0.6rem 0.875rem;
    }
    .bubble-teacher {
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border-radius: 16px 16px 4px 16px;
    }
    .msg-text {
      margin: 0; font-size: 0.875rem; color: #111827;
      line-height: 1.5; white-space: pre-wrap; word-break: break-word;
    }
    .bubble-teacher .msg-text { color: white; }
    .msg-time {
      display: block; font-size: 0.65rem; color: #9ca3af; margin-top: 3px;
      text-align: right;
    }
    .bubble-teacher .msg-time { color: rgba(255,255,255,0.7); }

    /* Input */
    .chat-input-row {
      display: flex; gap: 8px; padding: 0.75rem 1rem;
      border-top: 1px solid #e5e7eb; flex-shrink: 0;
      align-items: flex-end;
    }
    .chat-input {
      flex: 1; border: 1.5px solid #e5e7eb; border-radius: 12px;
      padding: 0.6rem 0.875rem; font-size: 0.875rem; font-family: inherit;
      resize: none; outline: none; line-height: 1.5;
      transition: border-color 0.2s;
    }
    .chat-input:focus { border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1); }
    .send-btn {
      width: 40px; height: 40px; border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      border: none; color: white; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0; transition: opacity 0.2s;
    }
    .send-btn:hover:not(:disabled) { opacity: 0.85; }
    .send-btn:disabled { opacity: 0.4; cursor: not-allowed; }
    .spin { animation: spin 1s linear infinite; }

    @keyframes shimmer { 0% { opacity:1; } 50% { opacity:0.4; } 100% { opacity:1; } }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  `]
})
export class DiscussionChatComponent implements OnInit, AfterViewChecked {
  @Input() question!: Question;
  @Output() close = new EventEmitter<void>();

  @ViewChild('messagesWrap') messagesWrap?: ElementRef<HTMLDivElement>;

  private discussionService = inject(DiscussionService);

  allMessages = signal<DiscussionMessage[]>([]);
  loadingMessages = signal(true);
  loadingChat = signal(false);
  sending = signal(false);
  selectedStudentId = signal<string | null>(null);
  replyText = '';
  private shouldScroll = false;

  threads = computed<StudentThread[]>(() => {
    const msgs = this.allMessages();
    const map = new Map<string, StudentThread>();
    for (const m of msgs) {
      if (!map.has(m.student)) {
        map.set(m.student, {
          studentId: m.student,
          studentName: m.student_name,
          studentAvatar: m.student_avatar,
          lastMessage: m.message,
          lastTime: m.created_at,
          unread: 0,
        });
      } else {
        const t = map.get(m.student)!;
        t.lastMessage = m.message;
        t.lastTime = m.created_at;
      }
    }
    return Array.from(map.values());
  });

  selectedThread = computed(() =>
    this.threads().find(t => t.studentId === this.selectedStudentId()) ?? null
  );

  currentMessages = computed(() => {
    const sid = this.selectedStudentId();
    if (!sid) return [];
    return this.allMessages().filter(m => m.student === sid);
  });

  ngOnInit() {
    this.loadAllMessages();
  }

  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  loadAllMessages() {
    this.loadingMessages.set(true);
    this.discussionService.getByQuestion(this.question.id).subscribe({
      next: (msgs) => {
        this.allMessages.set(msgs);
        this.loadingMessages.set(false);
        this.shouldScroll = true;
      },
      error: () => this.loadingMessages.set(false),
    });
  }

  selectStudent(studentId: string) {
    this.selectedStudentId.set(studentId);
    this.shouldScroll = true;
  }

  sendReply() {
    const msg = this.replyText.trim();
    const sid = this.selectedStudentId();
    if (!msg || !sid) return;

    this.sending.set(true);
    this.discussionService.send({
      question: this.question.id,
      student: sid,
      sender_type: 'teacher',
      message: msg,
    }).subscribe({
      next: (newMsg) => {
        this.allMessages.update(msgs => [...msgs, newMsg]);
        this.replyText = '';
        this.sending.set(false);
        this.shouldScroll = true;
      },
      error: () => this.sending.set(false),
    });
  }

  onOverlayClick(e: MouseEvent) {
    if ((e.target as HTMLElement).classList.contains('overlay')) {
      this.close.emit();
    }
  }

  private scrollToBottom() {
    const el = this.messagesWrap?.nativeElement;
    if (el) el.scrollTop = el.scrollHeight;
  }

  formatTime(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleString('uz-UZ', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
  }

  stripHtml(html: string): string {
    return (html || '').replace(/<[^>]*>/g, '').trim();
  }
}
