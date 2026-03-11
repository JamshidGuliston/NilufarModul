import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface JourneyStep {
  number: string;
  title: string;
  subtitle: string;
  icon: string;
}

import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-journey-map',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section class="journey-map">
      <div class="grid-bg"></div>
      <div class="container">
        <div class="section-header reveal-up">
          <div class="section-tag-wrapper">
            <span class="section-tag">{{ 'JOURNEY.TAG' | translate }}</span>
            <div class="tag-line"></div>
          </div>
          <h2 class="section-title">{{ 'JOURNEY.TITLE' | translate }}</h2>
          <p class="section-subtitle">{{ 'JOURNEY.SUBTITLE' | translate }}</p>
        </div>
        
        <div class="timeline-container">
          <div class="timeline-line"></div>
          <div class="journey-steps">
            <div class="step-wrapper" *ngFor="let step of steps; let i = index" 
                 [style.animation-delay]="i * 0.2 + 's'"
                 [class.alternate]="i % 2 !== 0">
                 
              <div class="step-content glass-card slide-up-anim">
                <div class="step-glow" [ngStyle]="{'background': getGradient(i)}"></div>
                <div class="step-header">
                  <div class="step-icon-wrapper" [ngStyle]="{'background': getGradient(i)}">
                    <span class="step-icon">{{ step.icon }}</span>
                  </div>
                  <div class="step-num">{{ step.number }}</div>
                </div>
                <h3 class="step-title">{{ step.title }}</h3>
                <p class="step-subtitle">{{ step.subtitle }}</p>
              </div>
              
              <div class="timeline-dot slide-up-anim" [style.animation-delay]="(i * 0.2 + 0.3) + 's'">
                 <div class="dot-inner" [ngStyle]="{'background': getGradient(i)}"></div>
                 <div class="dot-ping" [ngStyle]="{'background': getGradient(i)}"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .journey-map {
      padding: 120px 0;
      background: transparent;
      position: relative;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
      overflow: hidden;
    }
    
    .grid-bg {
      position: absolute; inset: 0;
      background-size: 40px 40px;
      background-image: linear-gradient(to right, var(--glass-border) 1px, transparent 1px),
                        linear-gradient(to bottom, var(--glass-border) 1px, transparent 1px);
      mask-image: radial-gradient(ellipse at center, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%);
      -webkit-mask-image: radial-gradient(ellipse at center, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 70%);
      pointer-events: none;
    }
    
    .container {
      max-width: 1200px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 2;
    }
    
    .section-header { text-align: center; margin-bottom: 80px; display: flex; flex-direction: column; align-items: center; }
    
    .section-tag-wrapper { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .tag-line { width: 40px; height: 1px; background: var(--text-muted); opacity: 0.5; }
    .section-tag { font-size: 13px; font-weight: 600; color: var(--text-muted); letter-spacing: 3px; text-transform: uppercase; }
    
    .section-title {
      font-size: 42px; font-weight: 800;
      background: linear-gradient(135deg, var(--text-main) 0%, var(--text-muted) 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 16px; line-height: 1.2;
    }
    
    .section-subtitle { font-size: 16px; color: var(--text-muted); max-width: 500px; line-height: 1.6; }
    
    .timeline-container { position: relative; max-width: 900px; margin: 0 auto; }
    
    .timeline-line {
      position: absolute; left: 50%; transform: translateX(-50%); top: 0; bottom: 0; width: 2px;
      background: linear-gradient(to bottom, rgba(99,102,241,0.1), rgba(16,185,129,0.5), rgba(139,92,246,0.1));
    }
    
    .journey-steps { display: flex; flex-direction: column; gap: 40px; }
    
    .step-wrapper {
      position: relative; width: 100%; display: flex; justify-content: flex-start;
      align-items: center;
    }
    .step-wrapper.alternate { justify-content: flex-end; }
    
    .step-content { width: calc(50% - 50px); position: relative; }
    
    .glass-card {
      background: var(--glass-bg); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--glass-border); border-radius: 20px;
      padding: 30px; transition: transform 0.4s ease, border-color 0.4s ease;
      overflow: hidden;
      box-shadow: var(--glass-shadow);
    }
    .glass-card:hover { transform: translateY(-5px); border-color: var(--text-muted); }
    
    .step-glow {
      position: absolute; top: 0; left: 0; right: 0; height: 100%; opacity: 0;
      filter: blur(30px); transition: opacity 0.4s ease; z-index: -1;
    }
    .glass-card:hover .step-glow { opacity: var(--glow-opacity); }
    
    .step-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    
    .step-icon-wrapper {
      width: 48px; height: 48px; border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 15px rgba(0,0,0,0.3); color: white;
    }
    .step-icon { font-size: 24px; }
    
    .step-num { font-size: 48px; font-weight: 800; color: var(--glass-border); line-height: 1; }
    
    .step-title { font-size: 18px; font-weight: 700; color: var(--text-main); margin-bottom: 8px; letter-spacing: 0.5px; }
    .step-subtitle { font-size: 14px; color: var(--text-muted); line-height: 1.6; }
    
    .timeline-dot {
      position: absolute; left: 50%; transform: translate(-50%, 0); width: 24px; height: 24px;
      display: flex; align-items: center; justify-content: center; z-index: 2;
    }
    .dot-inner { width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 10px rgba(125,125,125,0.5); z-index: 2; }
    .dot-ping {
      position: absolute; inset: -4px; border-radius: 50%; opacity: 0.5;
      animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite; z-index: 1;
    }
    
    @keyframes ping {
      75%, 100% { transform: scale(2); opacity: 0; }
    }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); }
    .slide-up-anim { animation: fadeInUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(20px); }
    
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }

    @media (max-width: 768px) {
      .timeline-line { left: 24px; }
      .timeline-dot { left: 24px; transform: translate(-50%, 0); }
      .step-wrapper { justify-content: flex-end; }
      .step-wrapper.alternate { justify-content: flex-end; }
      .step-content { width: calc(100% - 60px); }
    }
  `]
})
export class JourneyMapComponent {
  steps: JourneyStep[] = [
    { number: '01', title: 'TASHXIS', subtitle: 'Detailed assessment of your current level to tailor a unique path just for you.', icon: '📝' },
    { number: '02', title: 'SMART GOALS', subtitle: 'Setting specific, measurable, relevant, and time-bound milestones.', icon: '🎯' },
    { number: '03', title: 'LEARNING PHASE', subtitle: 'Deep dive into economic principles while expanding your linguistic bounds.', icon: '🎓' },
    { number: '04', title: 'PRACTICAL INTEGRATION', subtitle: 'Applying newly gained expertise in real-world simulated environments.', icon: '📊' },
    { number: '05', title: 'FINAL PRESENTATION', subtitle: 'Masterful showcase of your combined economic and communication skills.', icon: '🏆' }
  ];

  getGradient(index: number): string {
    const gradients = [
      'linear-gradient(135deg, #6366f1, #8b5cf6)',
      'linear-gradient(135deg, #10b981, #34d399)',
      'linear-gradient(135deg, #f59e0b, #fbbf24)',
      'linear-gradient(135deg, #ef4444, #f87171)',
      'linear-gradient(135deg, #8b5cf6, #d946ef)'
    ];
    return gradients[index % gradients.length];
  }
}
