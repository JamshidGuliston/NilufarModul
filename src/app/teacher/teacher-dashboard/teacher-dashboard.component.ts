import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface NavItem {
  icon: string;
  label: string;
  route: string;
  active?: boolean;
}

interface StatCard {
  title: string;
  value: string;
  icon: string;
  trend?: string;
}

interface Lesson {
  title: string;
  status: 'published' | 'needs-review';
}

interface StudentFeedback {
  name: string;
  task: string;
  feedback: string;
  tags: string[];
  hasErrors: boolean;
}

interface CalendarEvent {
  time: string;
  day: number;
  type: string;
  label: string;
  color: string;
}

interface Student {
  name: string;
  achievement: string;
  avatar: string;
  rank: number;
}

@Component({
  selector: 'app-teacher-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="dashboard">
      <!-- Sidebar -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="logo">
            <div class="logo-icon">
              <svg viewBox="0 0 60 50" fill="none">
                <path d="M5 10C5 5 10 2 15 2H45C50 2 55 5 55 10V40C55 45 50 48 45 48H15C10 48 5 45 5 40V10Z" fill="#6366f1"/>
                <path d="M15 15H45M15 25H35M15 35H40" stroke="white" stroke-width="3" stroke-linecap="round"/>
                <circle cx="48" cy="38" r="8" fill="#10b981"/>
              </svg>
            </div>
            <div class="logo-text">
              <span>ECON</span>
              <span>ENGLISH</span>
            </div>
          </div>
        </div>
        
        <nav class="sidebar-nav">
          <a *ngFor="let item of navItems"
             [routerLink]="item.route"
             class="nav-item"
             [class.active]="item.active">
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.label }}</span>
          </a>
        </nav>

        <div class="sidebar-bottom">
          <div class="sidebar-user">
            <div class="sidebar-avatar">
              {{ teacherInitials() }}
            </div>
            <div class="sidebar-user-info">
              <span class="sidebar-user-name">{{ auth.teacher()?.full_name || 'Teacher' }}</span>
              <span class="sidebar-user-email">{{ auth.teacher()?.email || '' }}</span>
            </div>
          </div>
          <button class="sidebar-logout" (click)="auth.logout()">
            🚪
          </button>
        </div>
      </aside>
      
      <!-- Main Content -->
      <main class="main-content">
        <!-- Header -->
        <header class="dashboard-header">
          <div class="header-title">
            <h1>TEACHER DASHBOARD</h1>
            <p>ADMINISTRATIVE OVERVIEW & CURRICULUM MANAGEMENT</p>
          </div>
          <div class="header-actions">
            <div class="location-badge">
              <span>📍</span>
              <span>UZBEKISTAN</span>
            </div>
            <button class="icon-btn">🌐</button>
            <button class="icon-btn notification">
              🔔
              <span class="badge">3</span>
            </button>
            <div class="user-profile">
              <div class="user-info">
                <span class="user-name">O'qituvchi</span>
                <span class="user-role">{{ auth.teacher()?.full_name || 'Teacher' }}</span>
              </div>
              <div class="user-avatar">
                @if (auth.teacher()?.avatar) {
                  <img [src]="auth.teacher()!.avatar" alt="Teacher">
                } @else {
                  <span style="display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:#6366f1;color:white;font-weight:700;border-radius:50%;">{{ teacherInitials() }}</span>
                }
              </div>
            </div>
          </div>
        </header>
        
        <!-- Dashboard Content -->
        <div class="dashboard-grid">
          <!-- Left Column -->
          <div class="dashboard-main">
            <!-- Stats Cards -->
            <div class="stats-row">
              <div class="stat-card" *ngFor="let stat of stats; let i = index" [style.animation-delay]="i * 0.1 + 's'">
                <div class="stat-header">
                  <span class="stat-title">{{ stat.title }}</span>
                  <button class="more-btn">⋮</button>
                </div>
                <div class="stat-value">
                  <span class="stat-icon">{{ stat.icon }}</span>
                  <span class="stat-number">{{ stat.value }}</span>
                </div>
              </div>
            </div>
            
            <!-- Module Overview -->
            <div class="module-section">
              <div class="section-header">
                <h3>MODULE OVERVIEW: ECONOMIC SYSTEMS</h3>
                <div class="section-actions">
                  <button class="icon-btn-small">🔍</button>
                  <button class="icon-btn-small">⋮</button>
                </div>
              </div>
              <div class="module-content">
                <div class="lessons-list">
                  <div class="lesson-item" *ngFor="let lesson of lessons">
                    <div class="lesson-icon">📄</div>
                    <span class="lesson-title">{{ lesson.title }}</span>
                    <span class="lesson-status" [class.published]="lesson.status === 'published'">
                      {{ lesson.status === 'published' ? '✓ Published' : '⚠ Needs Review' }}
                    </span>
                  </div>
                </div>
                <div class="create-lesson">
                  <div class="create-icon">✎</div>
                  <h4>CREATE NEW LESSON</h4>
                  <p>All lesson components online all lesson</p>
                  <button class="create-btn">CREATE NEW LESSON</button>
                </div>
              </div>
            </div>
            
            <!-- Study Plan -->
            <div class="study-plan-section">
              <div class="section-header">
                <h3>STUDY PLAN</h3>
                <div class="calendar-nav">
                  <button class="nav-arrow">‹</button>
                  <button class="nav-arrow">›</button>
                </div>
              </div>
              <div class="calendar">
                <div class="calendar-header">
                  <div class="time-column"></div>
                  <div class="day-column" *ngFor="let day of weekDays">
                    <span class="day-name">{{ day.name }}</span>
                    <span class="day-number">{{ day.number }}</span>
                  </div>
                </div>
                <div class="calendar-body">
                  <div class="time-slot" *ngFor="let time of timeSlots">
                    <div class="time-label">{{ time }}</div>
                    <div class="day-slots">
                      <div class="slot" *ngFor="let day of [0,1,2,3,4,5,6]"></div>
                    </div>
                  </div>
                  <div class="calendar-events">
                    <div class="event" 
                         *ngFor="let event of calendarEvents"
                         [style.gridColumn]="event.day + 2"
                         [style.gridRow]="getTimeRow(event.time)"
                         [style.background]="event.color">
                      {{ event.label }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Right Column -->
          <div class="dashboard-sidebar">
            <!-- Student Performance -->
            <div class="performance-section">
              <div class="section-header">
                <h3>STUDENT PERFORMANCE & AI FEEDBACK REVIEW</h3>
                <button class="icon-btn-small">⋮</button>
              </div>
              <div class="feedback-list">
                <div class="feedback-item" *ngFor="let feedback of studentFeedback">
                  <div class="feedback-header">
                    <div class="student-avatar-small">
                      <img src="https://i.pravatar.cc/150?img={{feedback.name.length + 10}}" alt="">
                    </div>
                    <div class="student-info-small">
                      <span class="student-name-small">{{ feedback.name }}</span>
                      <span class="task-name">{{ feedback.task }}</span>
                    </div>
                  </div>
                  <div class="feedback-content">
                    <p>{{ feedback.feedback }}</p>
                    <div class="feedback-tags">
                      <span class="tag" *ngFor="let tag of feedback.tags">{{ tag }}</span>
                    </div>
                    <div class="feedback-actions" *ngIf="feedback.hasErrors">
                      <span class="error-badge">!</span>
                      <span class="error-text">AI identified Grammar and Economic Concept errors.</span>
                    </div>
                  </div>
                  <div class="feedback-buttons">
                    <button class="btn-review">REVIEW NOW</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Far Right Column -->
          <div class="dashboard-extras">
            <!-- Upcoming Events -->
            <div class="events-section">
              <h3>UPCOMING EVENTS</h3>
              <div class="event-card">
                <div class="event-date">
                  <span class="date-number">15</span>
                  <span class="date-label">EVENTS</span>
                </div>
                <div class="event-info">
                  <p>13 March at no...</p>
                </div>
              </div>
            </div>
            
            <!-- Top Students -->
            <div class="top-students-section">
              <h3>TOP STUDENTS</h3>
              <div class="student-list">
                <div class="student-item" *ngFor="let student of topStudents; let i = index">
                  <div class="student-rank">{{ i === 0 ? '🏆' : i === 1 ? '🥈' : '•' }}</div>
                  <div class="student-info">
                    <span class="student-name">{{ student.name }}</span>
                    <span class="student-achievement">{{ student.achievement }}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Messages -->
            <div class="messages-section">
              <h3>MESSAGES</h3>
              <div class="message-item">
                <span class="message-icon">💬</span>
                <span>Mend to message</span>
              </div>
              <div class="message-item">
                <span class="message-icon">✉️</span>
                <span>Mend message</span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Footer -->
        <footer class="dashboard-footer">
          <div class="footer-left">
            <div class="logo-small">
              <span>ECON ENGLISH</span>
            </div>
            <span class="footer-divider">|</span>
            <span class="footer-text">Teacher Panel</span>
          </div>
          <div class="footer-center">
            <span>Total of 145 students active in the current module</span>
          </div>
          <div class="footer-right">
            <a href="#">Student Directory</a>
            <a href="#">Curriculum</a>
            <div class="social-icons">
              <span>📷</span>
              <span>f</span>
              <span>🐦</span>
              <span>▶️</span>
            </div>
            <span>© 2026 ECON ENGLISH</span>
          </div>
        </footer>
      </main>
    </div>
  `,
  styles: [`
    .dashboard {
      display: flex;
      min-height: 100vh;
      background: #f1f5f9;
    }
    
    /* Sidebar */
    .sidebar {
      width: 240px;
      background: white;
      border-right: 1px solid #e2e8f0;
      display: flex;
      flex-direction: column;
    }
    
    .sidebar-header {
      padding: 24px;
      border-bottom: 1px solid #e2e8f0;
    }
    
    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .logo-icon {
      width: 40px;
      height: 34px;
    }
    
    .logo-text {
      display: flex;
      flex-direction: column;
      font-size: 14px;
      font-weight: 700;
      color: #1e293b;
      line-height: 1.2;
    }
    
    .sidebar-nav {
      padding: 16px 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
      flex: 1;
    }

    .sidebar-bottom {
      padding: 12px 16px;
      border-top: 1px solid rgba(255,255,255,0.08);
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .sidebar-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white;
      font-weight: 700;
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .sidebar-user { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }

    .sidebar-user-info {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .sidebar-user-name {
      font-size: 0.8rem;
      font-weight: 600;
      color: #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-user-email {
      font-size: 0.7rem;
      color: #94a3b8;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sidebar-logout {
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.1rem;
      padding: 6px;
      border-radius: 6px;
      transition: background 0.15s;
      flex-shrink: 0;
    }

    .sidebar-logout:hover { background: rgba(239,68,68,0.2); }
    
    .nav-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      color: #64748b;
      text-decoration: none;
      transition: all 0.3s ease;
      font-size: 14px;
      font-weight: 500;
    }
    
    .nav-item:hover,
    .nav-item.active {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
    }
    
    .nav-icon {
      font-size: 20px;
    }
    
    /* Main Content */
    .main-content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    
    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 30px;
      background: white;
      border-bottom: 1px solid #e2e8f0;
    }
    
    .header-title h1 {
      font-size: 18px;
      font-weight: 700;
      color: #1e293b;
      margin: 0;
    }
    
    .header-title p {
      font-size: 12px;
      color: #64748b;
      margin: 4px 0 0;
    }
    
    .header-actions {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    
    .location-badge {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: #f8fafc;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .icon-btn {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid #e2e8f0;
      background: white;
      font-size: 18px;
      cursor: pointer;
      position: relative;
      transition: all 0.3s ease;
    }
    
    .icon-btn:hover {
      background: #f8fafc;
    }
    
    .icon-btn .badge {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 18px;
      height: 18px;
      background: #ef4444;
      color: white;
      font-size: 10px;
      font-weight: 700;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .user-profile {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .user-info {
      display: flex;
      flex-direction: column;
      text-align: right;
    }
    
    .user-name {
      font-size: 14px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .user-role {
      font-size: 12px;
      color: #64748b;
    }
    
    .user-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      overflow: hidden;
    }
    
    .user-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    /* Dashboard Grid */
    .dashboard-grid {
      flex: 1;
      display: grid;
      grid-template-columns: 2fr 1.2fr 0.8fr;
      gap: 24px;
      padding: 24px;
      overflow-y: auto;
    }
    
    .dashboard-main,
    .dashboard-sidebar,
    .dashboard-extras {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    
    /* Stats Row */
    .stats-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
    }
    
    .stat-card {
      background: white;
      border-radius: 16px;
      padding: 20px;
      animation: fadeInUp 0.5s ease-out forwards;
      opacity: 0;
    }
    
    @keyframes fadeInUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }
    
    .stat-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    
    .stat-title {
      font-size: 12px;
      font-weight: 600;
      color: #64748b;
    }
    
    .more-btn {
      background: none;
      border: none;
      color: #94a3b8;
      cursor: pointer;
    }
    
    .stat-value {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .stat-icon {
      width: 40px;
      height: 40px;
      border-radius: 10px;
      background: #f0fdf4;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
    }
    
    .stat-number {
      font-size: 28px;
      font-weight: 700;
      color: #1e293b;
    }
    
    /* Module Section */
    .module-section {
      background: linear-gradient(135deg, #1e1b4b 0%, #312e81 100%);
      border-radius: 16px;
      padding: 24px;
      color: white;
    }
    
    .section-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .section-header h3 {
      font-size: 14px;
      font-weight: 700;
      margin: 0;
    }
    
    .section-actions {
      display: flex;
      gap: 8px;
    }
    
    .icon-btn-small {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      border: none;
      background: rgba(255,255,255,0.1);
      color: white;
      cursor: pointer;
    }
    
    .module-content {
      display: grid;
      grid-template-columns: 1.2fr 0.8fr;
      gap: 20px;
    }
    
    .lessons-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .lesson-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px 16px;
      background: rgba(255,255,255,0.1);
      border-radius: 10px;
    }
    
    .lesson-icon {
      font-size: 18px;
    }
    
    .lesson-title {
      flex: 1;
      font-size: 13px;
      font-weight: 500;
    }
    
    .lesson-status {
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 20px;
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
    }
    
    .lesson-status.published {
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
    }
    
    .create-lesson {
      background: rgba(255,255,255,0.05);
      border-radius: 12px;
      padding: 24px;
      text-align: center;
      border: 2px dashed rgba(255,255,255,0.2);
    }
    
    .create-icon {
      width: 50px;
      height: 50px;
      border-radius: 12px;
      background: rgba(99, 102, 241, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      margin: 0 auto 16px;
      font-size: 24px;
    }
    
    .create-lesson h4 {
      font-size: 14px;
      font-weight: 600;
      margin: 0 0 8px;
    }
    
    .create-lesson p {
      font-size: 11px;
      color: rgba(255,255,255,0.6);
      margin: 0 0 16px;
    }
    
    .create-btn {
      padding: 10px 24px;
      border-radius: 20px;
      border: none;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    
    /* Study Plan */
    .study-plan-section {
      background: white;
      border-radius: 16px;
      padding: 24px;
    }
    
    .calendar-nav {
      display: flex;
      gap: 8px;
    }
    
    .nav-arrow {
      width: 28px;
      height: 28px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      background: white;
      cursor: pointer;
    }
    
    .calendar {
      position: relative;
    }
    
    .calendar-header {
      display: grid;
      grid-template-columns: 50px repeat(7, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    
    .day-column {
      text-align: center;
    }
    
    .day-name {
      display: block;
      font-size: 11px;
      color: #94a3b8;
      text-transform: uppercase;
    }
    
    .day-number {
      display: block;
      font-size: 14px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .calendar-body {
      position: relative;
    }
    
    .time-slot {
      display: grid;
      grid-template-columns: 50px 1fr;
      gap: 8px;
      height: 50px;
      border-bottom: 1px solid #f1f5f9;
    }
    
    .time-label {
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      align-items: center;
    }
    
    .day-slots {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 4px;
    }
    
    .slot {
      border-radius: 4px;
    }
    
    .calendar-events {
      position: absolute;
      top: 0;
      left: 58px;
      right: 0;
      bottom: 0;
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      grid-template-rows: repeat(4, 50px);
      gap: 4px;
      pointer-events: none;
    }
    
    .event {
      padding: 4px 8px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 600;
      color: white;
      display: flex;
      align-items: center;
      pointer-events: auto;
    }
    
    /* Performance Section */
    .performance-section {
      background: white;
      border-radius: 16px;
      padding: 24px;
    }
    
    .feedback-list {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    
    .feedback-item {
      padding: 16px;
      background: #f8fafc;
      border-radius: 12px;
    }
    
    .feedback-header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }
    
    .student-avatar-small {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      overflow: hidden;
    }
    
    .student-avatar-small img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    
    .student-info-small {
      display: flex;
      flex-direction: column;
    }
    
    .student-name-small {
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .task-name {
      font-size: 11px;
      color: #64748b;
    }
    
    .feedback-content p {
      font-size: 12px;
      color: #64748b;
      line-height: 1.5;
      margin: 0 0 12px;
    }
    
    .feedback-tags {
      display: flex;
      gap: 8px;
      margin-bottom: 12px;
    }
    
    .tag {
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 10px;
      font-weight: 600;
      background: #e0e7ff;
      color: #6366f1;
    }
    
    .feedback-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 12px;
    }
    
    .error-badge {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #ef4444;
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 700;
    }
    
    .error-text {
      font-size: 11px;
      color: #ef4444;
    }
    
    .feedback-buttons {
      display: flex;
      gap: 8px;
    }
    
    .btn-review {
      flex: 1;
      padding: 10px;
      border-radius: 8px;
      border: none;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      color: white;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
    }
    
    /* Extras */
    .events-section,
    .top-students-section,
    .messages-section {
      background: white;
      border-radius: 16px;
      padding: 20px;
    }
    
    .events-section h3,
    .top-students-section h3,
    .messages-section h3 {
      font-size: 13px;
      font-weight: 700;
      color: #1e293b;
      margin: 0 0 16px;
    }
    
    .event-card {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    
    .event-date {
      width: 50px;
      height: 50px;
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      color: white;
    }
    
    .date-number {
      font-size: 18px;
      font-weight: 700;
    }
    
    .date-label {
      font-size: 9px;
      text-transform: uppercase;
    }
    
    .event-info p {
      font-size: 12px;
      color: #64748b;
      margin: 0;
    }
    
    .student-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .student-item {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .student-rank {
      font-size: 16px;
    }
    
    .student-info {
      display: flex;
      flex-direction: column;
    }
    
    .student-name {
      font-size: 13px;
      font-weight: 600;
      color: #1e293b;
    }
    
    .student-achievement {
      font-size: 11px;
      color: #64748b;
    }
    
    .message-item {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 12px;
      color: #64748b;
    }
    
    .message-item:last-child {
      border-bottom: none;
    }
    
    /* Footer */
    .dashboard-footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 16px 30px;
      background: white;
      border-top: 1px solid #e2e8f0;
    }
    
    .footer-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .logo-small {
      font-size: 14px;
      font-weight: 700;
      color: #1e293b;
    }
    
    .footer-divider {
      color: #cbd5e1;
    }
    
    .footer-text {
      font-size: 12px;
      color: #64748b;
      padding: 4px 12px;
      background: #f1f5f9;
      border-radius: 4px;
    }
    
    .footer-center {
      font-size: 12px;
      color: #64748b;
    }
    
    .footer-right {
      display: flex;
      align-items: center;
      gap: 20px;
    }
    
    .footer-right a {
      font-size: 12px;
      color: #64748b;
      text-decoration: none;
    }
    
    .social-icons {
      display: flex;
      gap: 12px;
    }
    
    .social-icons span {
      font-size: 14px;
    }
    
    @media (max-width: 1200px) {
      .dashboard-grid {
        grid-template-columns: 1fr 1fr;
      }
      
      .dashboard-extras {
        display: none;
      }
    }
    
    @media (max-width: 900px) {
      .sidebar {
        display: none;
      }
      
      .dashboard-grid {
        grid-template-columns: 1fr;
      }
      
      .stats-row {
        grid-template-columns: 1fr;
      }
      
      .module-content {
        grid-template-columns: 1fr;
      }
      
      .dashboard-footer {
        flex-direction: column;
        gap: 12px;
        text-align: center;
      }
    }
  `]
})
export class TeacherDashboardComponent {
  auth = inject(AuthService);

  teacherInitials() {
    const name = this.auth.teacher()?.full_name || 'T';
    return name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  navItems: NavItem[] = [
    { icon: '⊞', label: 'DASHBOARD', route: '/teacher', active: true },
    { icon: '📚', label: 'COURSES', route: '/teacher/courses' },
    { icon: '🎯', label: 'GOALS', route: '/teacher/goals' },
    { icon: '📊', label: 'PROGRESS', route: '/teacher/progress' },
    { icon: '👥', label: 'COMMUNITY', route: '/teacher/community' },
    { icon: '👤', label: 'PROFILE', route: '/teacher/profile' },
    { icon: '⚙️', label: 'SETTINGS', route: '/teacher/settings' }
  ];
  
  stats: StatCard[] = [
    { title: 'Active Student Count', value: '145 students', icon: '👥' },
    { title: 'Overall Student Average Score', value: '8.2 / 10', icon: '📊' },
    { title: 'Module Completion Rate', value: '68%', icon: '📈' }
  ];
  
  lessons: Lesson[] = [
    { title: 'Lesson 1: Introduction', status: 'published' },
    { title: 'Reading: Overview', status: 'needs-review' },
    { title: 'Vocabulary Quiz', status: 'needs-review' },
    { title: 'AI Paragraph Task', status: 'needs-review' }
  ];
  
  studentFeedback: StudentFeedback[] = [
    {
      name: 'Student Annah',
      task: 'Mariin Man Task',
      feedback: 'A market economy is where decisions are made by individuals. However economy...',
      tags: ['Grammar', 'Economic Concept'],
      hasErrors: true
    },
    {
      name: 'Mariin Man Task',
      task: 'Economic Analysis',
      feedback: 'A market economy is where decisions are made by individuals. However economy...',
      tags: ['Critical Thinking'],
      hasErrors: true
    }
  ];
  
  weekDays = [
    { name: 'Sun', number: 9 },
    { name: 'Mon', number: 10 },
    { name: 'Tue', number: 11 },
    { name: 'Wed', number: 12 },
    { name: 'Thu', number: 13 },
    { name: 'Fri', number: 14 },
    { name: 'Sat', number: 15 }
  ];
  
  timeSlots = ['09:00', '10:00', '11:00', '12:00'];
  
  calendarEvents: CalendarEvent[] = [
    { time: '09:00', day: 1, type: 'lecture', label: 'LECTURE', color: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' },
    { time: '10:00', day: 1, type: 'practice', label: 'PRACTICE', color: 'linear-gradient(135deg, #f59e0b 0%, #fbbf24 100%)' },
    { time: '10:00', day: 2, type: 'group', label: 'GROUP WORK', color: 'linear-gradient(135deg, #ec4899 0%, #f472b6 100%)' },
    { time: '09:00', day: 3, type: 'lecture', label: 'LECTURE', color: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)' },
    { time: '10:00', day: 4, type: 'group', label: 'GROUP WORK', color: 'linear-gradient(135deg, #10b981 0%, #34d399 100%)' },
    { time: '09:00', day: 6, type: 'feedback', label: 'AI FEEDBACK', color: 'linear-gradient(135deg, #8b5cf6 0%, #a78bfa 100%)' }
  ];
  
  topStudents: Student[] = [
    { name: 'Aleksey Petrov', achievement: 'Concepage, 2 succ', avatar: '', rank: 1 },
    { name: 'Malika Aliyeva', achievement: 'Concepage, 2 succ', avatar: '', rank: 2 },
    { name: 'Rusin Annah', achievement: 'Scantron and stun', avatar: '', rank: 3 },
    { name: 'Mariw Santlay', achievement: 'Speakam: an econo', avatar: '', rank: 4 }
  ];
  
  getTimeRow(time: string): number {
    const index = this.timeSlots.indexOf(time);
    return index + 1;
  }
}
