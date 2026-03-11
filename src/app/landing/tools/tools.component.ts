import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Tool {
  titleKey: string;
  descKey: string;
  color: string;
}

import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-tools',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section id="tools" class="tools">
      <div class="background-elements">
        <div class="bg-blur blur-1"></div>
        <div class="bg-blur blur-2"></div>
      </div>
      
      <div class="container">
        <div class="section-header reveal-up">
          <div class="section-tag-wrapper">
            <span class="section-tag">{{ 'TOOLS.TAG' | translate }}</span>
            <div class="tag-line"></div>
          </div>
          <h2 class="section-title">{{ 'TOOLS.TITLE' | translate }}</h2>
        </div>
        
        <div class="tools-grid">
          <div class="tool-card glass-panel" *ngFor="let tool of tools; let i = index" 
               [style.animation-delay]="i * 0.15 + 's'"
               [style.--card-color]="tool.color">
            <div class="tool-glow"></div>
            <div class="tool-icon-wrapper" [style.background]="getIconBackground(tool.color)">
              <div class="tool-icon" [style.color]="tool.color" [ngSwitch]="i">
                <!-- AI ASSESSMENT -->
                <svg *ngSwitchCase="0" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path opacity="0.2" fill="currentColor" stroke="none" d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"/>
                  <path d="M12 8v4l3 3m5-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/>
                  <path d="M9 3l1-1 1 1M15 3l1-1 1 1" />
                </svg>

                <!-- INTERACTIVE QUIZZES -->
                <svg *ngSwitchCase="1" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <rect opacity="0.2" fill="currentColor" stroke="none" x="4" y="4" width="16" height="16" rx="3"/>
                  <rect x="4" y="4" width="16" height="16" rx="3"/>
                  <path d="M9 12l2 2 4-4"/>
                  <path d="M4 10h16"/>
                  <path d="M10 4v16"/>
                </svg>

                <!-- SMART TRACKER -->
                <svg *ngSwitchCase="2" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path opacity="0.2" fill="currentColor" stroke="none" d="M3 3v18h18V3H3z"/>
                  <path d="M3 3v18h18"/>
                  <path d="M7 16l4-4 4 4 6-6"/>
                  <path d="M18 10V4h-6"/>
                </svg>

                <!-- PEER FEEDBACK -->
                <svg *ngSwitchCase="3" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                  <path opacity="0.2" fill="currentColor" stroke="none" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                  <path d="M8 10h.01M12 10h.01M16 10h.01"/>
                </svg>
              </div>
            </div>
            <h3 class="tool-title">{{ tool.titleKey | translate }}</h3>
            <p class="tool-description">{{ tool.descKey | translate }}</p>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .tools {
      padding: 120px 0;
      background: transparent;
      position: relative;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
      overflow: hidden;
    }
    
    .background-elements { position: absolute; inset: 0; pointer-events: none; }
    .bg-blur { position: absolute; border-radius: 50%; filter: blur(100px); opacity: var(--glow-opacity); }
    .blur-1 { width: 50vw; height: 50vw; top: -10%; left: -10%; background: rgba(99,102,241,0.5); }
    .blur-2 { width: 40vw; height: 40vw; bottom: -10%; right: -10%; background: rgba(16,185,129,0.5); }
    
    .container {
      max-width: 1200px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 2;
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
    }
    
    .tools-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 30px; }
    
    .tool-card {
      padding: 40px 30px; text-align: center; position: relative;
      background: var(--glass-bg); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--glass-border); border-radius: 20px;
      transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      animation: fadeInUp 0.8s ease-out forwards; opacity: 0; overflow: hidden;
      box-shadow: var(--glass-shadow);
    }
    
    .tool-card::before {
      content: ''; position: absolute; inset: 0; border-radius: 20px; padding: 2px;
      background: linear-gradient(135deg, var(--glass-border), transparent);
      -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
      -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;
    }
    
    .tool-card:hover { transform: translateY(-15px) scale(1.02); border-color: var(--text-muted); box-shadow: var(--card-hover-shadow); }
    
    .tool-glow {
      position: absolute; inset: 0; background: radial-gradient(circle at 50% 0%, var(--card-color) 0%, transparent 60%);
      opacity: 0; transition: opacity 0.5s ease; z-index: -1; mix-blend-mode: screen; pointer-events: none;
    }
    .tool-card:hover .tool-glow { opacity: var(--glow-opacity); }
    
    .tool-icon-wrapper {
      width: 80px; height: 80px; border-radius: 20px;
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto 24px; position: relative; z-index: 1;
      border: 1px solid var(--glass-border); box-shadow: inset 0 2px 10px rgba(125,125,125,0.1);
    }
    
    .tool-icon { font-size: 32px; display: flex; align-items: center; justify-content: center; color: var(--text-main); }
    .tool-icon svg { width: 36px; height: 36px; }
    
    .tool-title {
      font-size: 16px; font-weight: 700; color: var(--text-main); margin-bottom: 12px;
      letter-spacing: 1px; text-transform: uppercase;
    }
    
    .tool-description { font-size: 14px; color: var(--text-muted); line-height: 1.6; }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); }
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }
    
    @media (max-width: 1024px) { .tools-grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 600px) { .tools-grid { grid-template-columns: 1fr; } }
  `]
})
export class ToolsComponent {
  tools: Tool[] = [
    {
      titleKey: 'TOOLS.TT_1',
      descKey: 'TOOLS.TD_1',
      color: '#6366f1'
    },
    {
      titleKey: 'TOOLS.TT_2',
      descKey: 'TOOLS.TD_2',
      color: '#f59e0b'
    },
    {
      titleKey: 'TOOLS.TT_3',
      descKey: 'TOOLS.TD_3',
      color: '#10b981'
    },
    {
      titleKey: 'TOOLS.TT_4',
      descKey: 'TOOLS.TD_4',
      color: '#ec4899'
    }
  ];

  getIconBackground(color: string): string {
    const hex = color.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) || 255;
    const g = parseInt(hex.substring(2, 4), 16) || 255;
    const b = parseInt(hex.substring(4, 6), 16) || 255;
    return `rgba(${r}, ${g}, ${b}, 0.15)`;
  }
}

