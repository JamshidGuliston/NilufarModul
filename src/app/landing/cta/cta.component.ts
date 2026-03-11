import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-cta',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <section class="cta-section">
      <div class="glow-orb orb-purple"></div>
      <div class="glow-orb orb-emerald"></div>
      
      <div class="container">
        <div class="cta-card glass-panel reveal-up">
          <div class="card-content">
            <span class="section-tag">{{ 'CTA.TAG' | translate }}</span>
            <h2 class="cta-title" [innerHTML]="'CTA.TITLE' | translate"></h2>
            <p class="cta-subtitle">
              {{ 'CTA.SUBTITLE' | translate }}
            </p>
            <div class="action-buttons">
              <button class="btn btn-primary" routerLink="/student">
                {{ 'CTA.BTN' | translate }}
                <span class="btn-arrow">→</span>
              </button>
            </div>
          </div>
          <div class="card-bg-grid"></div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .cta-section {
      padding: 100px 0 150px;
      background: transparent;
      position: relative;
      overflow: hidden;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
    }
    
    .glow-orb {
      position: absolute; border-radius: 50%; filter: blur(80px); z-index: 0; opacity: var(--glow-opacity);
    }
    .orb-purple { width: 50vw; height: 50vw; bottom: -20vw; right: -10vw; background: rgba(99,102,241,0.5); }
    .orb-emerald { width: 40vw; height: 40vw; top: 0; left: -10vw; background: rgba(16,185,129,0.3); }
    
    .container { max-width: 1000px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 2; }
    
    .glass-panel {
      background: var(--glass-bg);
      backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--glass-border); border-radius: 32px;
      padding: 80px 40px; text-align: center; position: relative; overflow: hidden;
      box-shadow: var(--glass-shadow);
    }
    
    .card-bg-grid {
      position: absolute; inset: 0; z-index: 0; opacity: 0.2; pointer-events: none;
      background-size: 30px 30px;
      background-image: linear-gradient(to right, var(--glass-border) 1px, transparent 1px),
                        linear-gradient(to bottom, var(--glass-border) 1px, transparent 1px);
      mask-image: radial-gradient(circle at center, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%);
      -webkit-mask-image: radial-gradient(circle at center, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 80%);
    }
    
    .card-content { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; }
    
    .section-tag {
      font-size: 13px; font-weight: 700; color: #10b981; letter-spacing: 3px;
      background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.2);
      padding: 6px 16px; border-radius: 99px; margin-bottom: 24px; display: inline-block;
    }
    
    .cta-title {
      font-size: 56px; font-weight: 800; color: var(--text-main); line-height: 1.1; margin-bottom: 24px; letter-spacing: -1px;
    }
    
    .gradient-text {
      background: linear-gradient(135deg, #10b981 0%, #3b82f6 50%, #8b5cf6 100%);
      -webkit-background-clip: text; -webkit-text-fill-color: transparent; padding-bottom: 8px;
    }
    
    .cta-subtitle {
       font-size: 18px; color: var(--text-muted); max-width: 600px; margin: 0 auto 40px; line-height: 1.6;
    }
    
    .action-buttons { display: flex; justify-content: center; }
    
    .btn {
      padding: 18px 40px; font-size: 18px; font-weight: 600; border-radius: 16px;
      cursor: pointer; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: none;
      display: inline-flex; align-items: center; gap: 12px;
    }
    
    .btn-primary {
      background: var(--text-main); color: var(--bg-base);
      box-shadow: 0 10px 30px -10px rgba(125,125,125,0.5);
    }
    
    .btn-primary:hover {
      transform: translateY(-3px) scale(1.02);
      box-shadow: 0 20px 40px -10px rgba(125,125,125,0.8);
      opacity: 0.9;
    }
    
    .btn-arrow { font-size: 20px; transition: transform 0.3s ease; }
    .btn-primary:hover .btn-arrow { transform: translateX(5px); }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(40px); }
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }

    @media (max-width: 768px) {
      .glass-panel { padding: 60px 24px; }
      .cta-title { font-size: 36px; }
      .btn { padding: 16px 32px; font-size: 16px; }
    }
  `]
})
export class CtaComponent { }

