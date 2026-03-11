import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface CurriculumItem {
  title: string;
  tasks: string[];
}

import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-curriculum',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section id="curriculum" class="curriculum">
      <div class="ambient-light"></div>
      
      <div class="container">
        <div class="section-header reveal-up">
          <div class="section-tag-wrapper">
            <span class="section-tag">{{ 'CURRICULUM.TAG' | translate }}</span>
            <div class="tag-line"></div>
          </div>
          <h2 class="section-title">{{ 'CURRICULUM.TITLE' | translate }}</h2>
        </div>
        
        <div class="curriculum-slider">
          <button class="nav-btn prev" (click)="prevSlide()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          
          <div class="slider-viewport">
            <div class="slider-track" [style.transform]="'translateX(' + (-currentIndex * 100) + '%)'">
              <div class="curriculum-card" *ngFor="let item of items; let i = index">
                <div class="card-inner glass-panel">
                  <div class="card-header">
                    <span class="module-number">Module 0{{i + 1}}</span>
                    <h3 class="card-title">{{ item.title }}</h3>
                  </div>
                  <div class="card-body">
                    <h4 class="task-heading">KEY OUTCOMES</h4>
                    <ul class="task-list">
                      <li *ngFor="let task of item.tasks; let tIndex = index" [style.animation-delay]="(tIndex * 0.1) + 's'">
                        <div class="check-icon">
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        </div>
                        {{ task }}
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <button class="nav-btn next" (click)="nextSlide()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
        
        <div class="slider-dots">
          <span class="dot" *ngFor="let item of items; let i = index" 
                [class.active]="i === currentIndex"
                (click)="goToSlide(i)"></span>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .curriculum {
      padding: 120px 0;
      background: transparent;
      position: relative;
      overflow: hidden;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
    }
    
    .ambient-light {
      position: absolute; top: 10%; left: 50%; transform: translateX(-50%);
      width: 60vw; height: 60vw; border-radius: 50%;
      background: radial-gradient(circle, rgba(99,102,241,0.15) 0%, rgba(15,23,42,0) 70%);
      pointer-events: none;
    }
    
    .container {
      max-width: 1000px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 2;
    }
    
    .section-header { text-align: center; margin-bottom: 60px; display: flex; flex-direction: column; align-items: center; }
    
    .section-tag-wrapper { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .tag-line { width: 40px; height: 1px; background: var(--glass-border); opacity: 0.5; }
    .section-tag { font-size: 13px; font-weight: 600; color: var(--text-muted); letter-spacing: 3px; text-transform: uppercase; }
    
    .section-title {
      font-size: 42px; font-weight: 800;
      background: linear-gradient(135deg, var(--text-main) 0%, var(--text-muted) 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    
    .curriculum-slider {
      display: flex; align-items: center; gap: 24px; position: relative;
    }
    
    .nav-btn {
      width: 56px; height: 56px; border-radius: 50%;
      background: var(--glass-bg); border: 1px solid var(--glass-border);
      color: var(--text-main); display: flex; align-items: center; justify-content: center;
      cursor: pointer; transition: all 0.3s ease; flex-shrink: 0; backdrop-filter: blur(10px);
    }
    .nav-btn:hover { background: #6366f1; border-color: #6366f1; transform: scale(1.05); color: white; }
    .nav-btn svg { width: 24px; height: 24px; }
    
    .slider-viewport {
      flex: 1; overflow: hidden; border-radius: 24px;
    }
    
    .slider-track {
      display: flex; transition: transform 0.6s cubic-bezier(0.25, 1, 0.5, 1);
    }
    
    .curriculum-card {
      min-width: 100%; padding: 10px;
    }
    
    .glass-panel {
      background: var(--glass-bg); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--glass-border); border-radius: 24px;
      padding: 48px; box-shadow: var(--glass-shadow);
      position: relative; overflow: hidden;
    }
    
    .glass-panel::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 2px;
      background: linear-gradient(90deg, transparent, rgba(99,102,241,0.5), transparent);
    }
    
    .card-header { margin-bottom: 32px; border-bottom: 1px solid var(--glass-border); padding-bottom: 24px; }
    
    .module-number {
      font-size: 14px; font-weight: 600; color: #10b981; letter-spacing: 2px; margin-bottom: 12px; display: block;
    }
    
    .card-title { font-size: 32px; font-weight: 700; color: var(--text-main); line-height: 1.3; }
    
    .task-heading {
      font-size: 14px; font-weight: 600; color: #8b5cf6; margin-bottom: 24px; letter-spacing: 1.5px;
    }
    
    .task-list { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    
    .task-list li {
      display: flex; align-items: flex-start; gap: 16px; font-size: 16px; color: var(--text-muted); line-height: 1.5;
    }
    
    .check-icon {
      width: 28px; height: 28px; border-radius: 50%;
      background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3);
      color: #10b981; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .check-icon svg { width: 14px; height: 14px; }
    
    .slider-dots { display: flex; justify-content: center; gap: 12px; margin-top: 40px; }
    
    .dot {
      width: 40px; height: 4px; border-radius: 2px; background: var(--glass-border);
      cursor: pointer; transition: all 0.3s ease;
    }
    .dot.active { background: #6366f1; width: 60px; box-shadow: 0 0 10px rgba(99,102,241,0.5); }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); }
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }

    @media (max-width: 768px) {
      .curriculum-slider { flex-direction: column; }
      .nav-btn { width: 48px; height: 48px; margin: 10px; }
      .glass-panel { padding: 32px 24px; }
      .task-list { grid-template-columns: 1fr; }
      .card-title { font-size: 24px; }
    }
  `]
})
export class CurriculumComponent {
  currentIndex = 0;

  items: CurriculumItem[] = [
    {
      title: 'ECONOMIC SYSTEMS & MARKETS',
      tasks: [
        'Analyze traditional and market systems',
        'Command economy vs free market debates',
        'Online collaborative case studies',
        'Simulated investment portfolios'
      ]
    },
    {
      title: 'SUPPLY, DEMAND & EQUILIBRIUM',
      tasks: [
        'Interactive market simulations',
        'Real-time price adjustments analysis',
        'Group negotiation exercises',
        'Advanced quiz assessments'
      ]
    },
    {
      title: 'GLOBAL TRADE & FOREX',
      tasks: [
        'Understand currency pairs & valuation',
        'Impact of macro events on economy',
        'Live pitching of trade ideas',
        'Comprehensive final presentation'
      ]
    }
  ];

  nextSlide() {
    this.currentIndex = (this.currentIndex + 1) % this.items.length;
  }

  prevSlide() {
    this.currentIndex = (this.currentIndex - 1 + this.items.length) % this.items.length;
  }

  goToSlide(index: number) {
    this.currentIndex = index;
  }
}

