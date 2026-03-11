import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

interface AssessmentItem {
  label: string;
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-assessment',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section id="assessment" class="assessment">
      <div class="glow-bg bottom-glow"></div>
      
      <div class="container">
        <div class="section-header reveal-up">
          <div class="section-tag-wrapper">
            <span class="section-tag">{{ 'ASSESSMENT.TAG' | translate }}</span>
            <div class="tag-line"></div>
          </div>
          <h2 class="section-title">{{ 'ASSESSMENT.TITLE' | translate }}</h2>
          <p class="section-subtitle">{{ 'ASSESSMENT.SUBTITLE' | translate }}</p>
        </div>
        
        <div class="assessment-content">
          <div class="chart-container slide-in-left">
            <div class="chart-glow"></div>
            <svg viewBox="0 0 200 200" class="pie-chart">
              <defs>
                <filter id="glow-filter" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>
              <g transform="translate(100, 100)">
                <circle class="pie-track" r="80" fill="none" stroke="var(--glass-border)" stroke-width="25"></circle>
                <circle *ngFor="let item of chartData; let i = index"
                        class="pie-segment"
                        r="80"
                        [attr.stroke]="item.color"
                        [attr.stroke-dasharray]="getCircumference(item.percentage)"
                        [attr.stroke-dashoffset]="getOffset(i)"
                        [attr.transform]="'rotate(' + getRotation(i) + ')'"
                        fill="none"
                        stroke-width="25"
                        stroke-linecap="round"
                        filter="url(#glow-filter)"
                        [style.animation-delay]="i * 0.2 + 's'"/>
              </g>
            </svg>
            <div class="chart-center glass-circle">
              <span class="center-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>
              </span>
            </div>
          </div>
          
          <div class="assessment-legend">
            <div class="legend-item glass-panel" *ngFor="let item of chartData; let i = index"
                 [style.animation-delay]="i * 0.15 + 's'">
              <div class="legend-color-wrapper">
                 <div class="legend-color" [style.background]="item.color" [style.boxShadow]="'0 0 10px ' + item.color"></div>
              </div>
              <div class="legend-info">
                <span class="legend-label">{{ item.label | translate }}</span>
                <span class="legend-percentage" [style.color]="item.color">{{ item.percentage }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .assessment {
      padding: 120px 0;
      background: transparent;
      position: relative;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
      overflow: hidden;
    }
    
    .glow-bg { position: absolute; width: 100%; height: 100%; pointer-events: none; }
    .bottom-glow {
      bottom: -30%; left: 0; right: 0; height: 60%;
      background: radial-gradient(ellipse at center, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0) 70%);
      opacity: var(--glow-opacity);
    }
    
    .container {
      max-width: 1100px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 2;
    }
    
    .section-header { text-align: center; margin-bottom: 80px; display: flex; flex-direction: column; align-items: center; }
    
    .section-tag-wrapper { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; }
    .tag-line { width: 40px; height: 1px; background: var(--glass-border); opacity: 0.5; }
    .section-tag { font-size: 13px; font-weight: 600; color: var(--text-muted); letter-spacing: 3px; text-transform: uppercase; }
    
    .section-title {
      font-size: 42px; font-weight: 800;
      background: linear-gradient(135deg, var(--text-main) 0%, var(--text-muted) 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 16px; line-height: 1.2;
    }
    .section-subtitle { font-size: 16px; color: var(--text-muted); max-width: 500px; line-height: 1.6; }
    
    .assessment-content {
      display: grid; grid-template-columns: 1fr 1fr; gap: 80px; align-items: center; justify-items: center;
    }
    
    .chart-container {
      position: relative; width: 350px; height: 350px;
    }
    
    .chart-glow {
       position: absolute; inset: 10px; border-radius: 50%;
       background: radial-gradient(circle at center, rgba(99,102,241,0.2) 0%, transparent 70%);
       filter: blur(20px); z-index: 0;
    }
    
    .pie-chart {
      width: 100%; height: 100%; transform: rotate(-90deg); position: relative; z-index: 1; overflow: visible;
    }
    
    .pie-segment {
      stroke-dasharray: 0 1000; animation: drawSegment 1.5s cubic-bezier(0.2, 0.8, 0.2, 1) forwards;
    }
    
    @keyframes drawSegment {
      to { stroke-dasharray: var(--target-array); }
    }
    
    .chart-center {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 110px; height: 110px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center; z-index: 2;
    }
    .glass-circle {
      background: var(--glass-bg); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--glass-border); box-shadow: var(--glass-shadow);
    }
    
    .center-icon {
      color: var(--text-main); display: flex; align-items: center; justify-content: center;
    }
    .center-icon svg { width: 44px; height: 44px; }
    
    .assessment-legend {
      display: flex; flex-direction: column; gap: 16px; width: 100%; max-width: 450px;
    }
    
    .legend-item {
      display: flex; align-items: center; gap: 20px; padding: 20px 24px;
      animation: slideInRight 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateX(40px);
      transition: all 0.3s ease;
    }
    
    .glass-panel {
      background: var(--glass-bg); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
      border: 1px solid var(--glass-border); border-radius: 16px;
      box-shadow: var(--glass-shadow);
    }
    
    .legend-item:hover {
      transform: translateX(-5px) scale(1.02); border-color: var(--text-muted); box-shadow: var(--card-hover-shadow);
    }
    
    .legend-color-wrapper {
      width: 32px; height: 32px; border-radius: 8px; background: var(--glass-border);
      border: 1px solid var(--glass-border); display: flex; align-items: center; justify-content: center;
    }
    .legend-color { width: 12px; height: 12px; border-radius: 50%; }
    
    .legend-info { display: flex; justify-content: space-between; align-items: center; flex: 1; }
    
    .legend-label { font-size: 15px; font-weight: 600; color: var(--text-main); letter-spacing: 0.5px; }
    
    .legend-percentage { font-size: 22px; font-weight: 800; }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); }
    .slide-in-left { animation: slideInLeft 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateX(-40px); }
    
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }
    @keyframes slideInRight { to { opacity: 1; transform: translateX(0); } }
    @keyframes slideInLeft { to { opacity: 1; transform: translateX(0); } }

    @media (max-width: 968px) {
      .assessment-content { grid-template-columns: 1fr; gap: 60px; }
      .chart-container { width: 300px; height: 300px; }
    }
  `]
})
export class AssessmentComponent {
  radius = 80;

  chartData: AssessmentItem[] = [
    { label: 'ASSESSMENT.LBL_1', percentage: 20, color: '#6366f1' },
    { label: 'ASSESSMENT.LBL_2', percentage: 25, color: '#10b981' },
    { label: 'ASSESSMENT.LBL_3', percentage: 20, color: '#f59e0b' },
    { label: 'ASSESSMENT.LBL_4', percentage: 20, color: '#ec4899' },
    { label: 'ASSESSMENT.LBL_5', percentage: 15, color: '#8b5cf6' }
  ];

  getCircumference(percentage: number): string {
    const circumference = 2 * Math.PI * this.radius;
    const value = (percentage / 100) * circumference;
    return `${value} ${circumference}`; // We use CSS variable inside the template ideally, but inline works with proper format
  }

  getOffset(index: number): number {
    const circumference = 2 * Math.PI * this.radius;
    let offset = 0;
    for (let i = 0; i < index; i++) {
      offset += (this.chartData[i].percentage / 100) * circumference;
    }
    return -offset;
  }

  getRotation(index: number): number {
    let rotation = 0;
    for (let i = 0; i < index; i++) {
      rotation += (this.chartData[i].percentage / 100) * 360;
    }
    // Add small gap by modifying rotation slightly if needed, but solid looks good with neon glow
    return rotation;
  }
}

