import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-module-overview',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section id="module" class="module-overview">
      <div class="glow-bg top-glow"></div>
      
      <div class="container">
        <div class="section-header reveal-up">
          <div class="section-tag-wrapper">
            <span class="section-tag">{{ 'MODULE.TAG' | translate }}</span>
            <div class="tag-line"></div>
          </div>
          <h2 class="section-title">{{ 'MODULE.TITLE' | translate }}</h2>
          <p class="section-subtitle">{{ 'MODULE.SUBTITLE' | translate }}</p>
        </div>
        
        <div class="fusion-area">
          <div class="fusion-card left-card slide-in-left">
            <div class="card-glow left-glow"></div>
            <div class="card-glass">
              <div class="icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" /></svg>
              </div>
              <h3>{{ 'MODULE.L_TITLE' | translate }}</h3>
              <ul class="feature-list">
                <li>
                  <span class="check"></span>
                  <span>{{ 'MODULE.L_1' | translate }}</span>
                </li>
                <li>
                  <span class="check"></span>
                  <span>{{ 'MODULE.L_2' | translate }}</span>
                </li>
                <li>
                  <span class="check"></span>
                  <span>{{ 'MODULE.L_3' | translate }}</span>
                </li>
                <li>
                  <span class="check"></span>
                  <span>{{ 'MODULE.L_4' | translate }}</span>
                </li>
              </ul>
            </div>
          </div>
          
          <div class="connector reveal-fade">
            <div class="wave-line">
              <svg viewBox="0 0 100 20" preserveAspectRatio="none">
                <path d="M0,10 Q25,0 50,10 T100,10" fill="none" stroke="url(#waveGrad)" stroke-width="2" class="anim-wave"/>
                <defs>
                  <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                     <stop offset="0%" stop-color="#4f46e5" />
                     <stop offset="100%" stop-color="#10b981" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <div class="center-core">
              <div class="core-rings">
                <div class="ring r1"></div>
                <div class="ring r2"></div>
              </div>
              <div class="core-inner">YOU</div>
            </div>
            <div class="wave-line">
              <svg viewBox="0 0 100 20" preserveAspectRatio="none">
                <path d="M0,10 Q25,20 50,10 T100,10" fill="none" stroke="url(#waveGrad2)" stroke-width="2" class="anim-wave reverse"/>
                <defs>
                  <linearGradient id="waveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                     <stop offset="0%" stop-color="#10b981" />
                     <stop offset="100%" stop-color="#8b5cf6" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
          </div>
          
          <div class="fusion-card right-card slide-in-right">
             <div class="card-glow right-glow"></div>
             <div class="card-glass">
              <div class="icon-wrapper">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" /></svg>
              </div>
              <h3>{{ 'MODULE.R_TITLE' | translate }}</h3>
              <ul class="feature-list">
                <li>
                  <span class="check check-alt"></span>
                  <span>{{ 'MODULE.R_1' | translate }}</span>
                </li>
                <li>
                  <span class="check check-alt"></span>
                  <span>{{ 'MODULE.R_2' | translate }}</span>
                </li>
                <li>
                  <span class="check check-alt"></span>
                  <span>{{ 'MODULE.R_3' | translate }}</span>
                </li>
                <li>
                  <span class="check check-alt"></span>
                  <span>{{ 'MODULE.R_4' | translate }}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  `,
  styles: [`
    .module-overview {
      padding: 120px 0;
      background: transparent;
      position: relative;
      overflow: hidden;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
    }
    
    .glow-bg {
      position: absolute;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .top-glow {
      top: -30%; left: 0; right: 0; height: 60%;
      background: radial-gradient(ellipse at center, rgba(30, 41, 59, 0.8) 0%, rgba(15, 23, 42, 0) 70%);
      opacity: var(--glow-opacity);
    }
    
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 24px;
      position: relative;
      z-index: 2;
    }
    
    .section-header {
      text-align: center;
      margin-bottom: 80px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    
    .section-tag-wrapper {
      display: flex; align-items: center; gap: 12px; margin-bottom: 16px;
    }
    .tag-line { width: 40px; height: 1px; background: var(--text-muted); opacity: 0.5; }
    .section-tag {
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      letter-spacing: 3px;
      text-transform: uppercase;
    }
    
    .section-title {
      font-size: 42px;
      font-weight: 800;
      background: linear-gradient(135deg, var(--text-main) 0%, var(--text-muted) 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      margin-bottom: 16px;
      line-height: 1.2;
    }
    
    .section-subtitle {
      font-size: 16px; color: var(--text-muted); max-width: 500px; line-height: 1.6;
    }
    
    .fusion-area {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0;
      position: relative;
    }
    
    .fusion-card {
      width: 340px;
      position: relative;
      z-index: 2;
      border-radius: 24px;
      transition: transform 0.4s ease;
    }
    .fusion-card:hover { transform: translateY(-10px); }
    
    .card-glow {
      position: absolute; inset: -1px; border-radius: 24px; z-index: -1;
      opacity: var(--glow-opacity); filter: blur(15px); transition: opacity 0.4s ease;
    }
    .fusion-card:hover .card-glow { opacity: 0.8; filter: blur(20px); }
    
    .left-glow { background: linear-gradient(135deg, #4f46e5, #818cf8); }
    .right-glow { background: linear-gradient(135deg, #8b5cf6, #d946ef); }
    
    .card-glass {
      background: var(--glass-bg);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid var(--glass-border);
      border-radius: 24px;
      padding: 40px 32px;
      height: 100%;
      position: relative;
      overflow: hidden;
      box-shadow: var(--glass-shadow);
    }
    .card-glass::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 1px;
      background: linear-gradient(90deg, rgba(255,255,255,0), var(--glass-border), rgba(255,255,255,0));
    }
    
    .icon-wrapper {
      width: 60px; height: 60px; border-radius: 16px;
      background: var(--glass-border); border: 1px solid var(--glass-border);
      display: flex; align-items: center; justify-content: center;
      margin-bottom: 24px; color: var(--text-main);
    }
    .left-card .icon-wrapper { color: #818cf8; box-shadow: inset 0 0 20px rgba(79, 70, 229, 0.2); }
    .right-card .icon-wrapper { color: #d946ef; box-shadow: inset 0 0 20px rgba(139, 92, 246, 0.2); }
    .icon-wrapper svg { width: 32px; height: 32px; }
    
    .card-glass h3 {
      font-size: 24px; font-weight: 700; color: var(--text-main); margin-bottom: 24px;
    }
    
    .feature-list { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 16px; }
    .feature-list li { display: flex; align-items: center; gap: 12px; font-size: 15px; color: var(--text-muted); }
    
    .check {
      width: 8px; height: 8px; border-radius: 50%;
      background: #818cf8; box-shadow: 0 0 10px #818cf8; flex-shrink: 0;
    }
    .check-alt { background: #d946ef; box-shadow: 0 0 10px #d946ef; }
    
    .connector {
      display: flex; align-items: center; flex: 1; max-width: 200px; position: relative; z-index: 1;
    }
    
    .wave-line { flex: 1; height: 40px; display: flex; align-items: center; }
    .wave-line svg { width: 100%; height: 20px; overflow: visible; }
    .anim-wave { animation: dash 3s linear infinite; stroke-dasharray: 10 5; }
    .anim-wave.reverse { animation: dash-reverse 3s linear infinite; }
    
    @keyframes dash { to { stroke-dashoffset: -15; } }
    @keyframes dash-reverse { to { stroke-dashoffset: 15; } }
    
    .center-core {
      position: relative; width: 80px; height: 80px; display: flex; align-items: center; justify-content: center;
      margin: 0 -10px; z-index: 5;
    }
    .core-inner {
      width: 60px; height: 60px; border-radius: 50%;
      background: var(--bg-base);
      border: 1px solid var(--glass-border);
      box-shadow: var(--glass-shadow);
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; font-weight: 800; color: var(--text-main); letter-spacing: 1px;
      z-index: 2; position: relative;
    }
    .core-rings { position: absolute; inset: -20px; pointer-events: none; }
    .ring {
      position: absolute; inset: 0; border-radius: 50%; border: 1px dashed var(--glass-border);
      animation: spin 10s linear infinite;
    }
    .r2 { inset: 5px; border-style: solid; border-color: transparent var(--glass-border) transparent var(--glass-border); animation-direction: reverse; animation-duration: 8s;}
    
    @keyframes spin { 100% { transform: rotate(360deg); } }
    
    .reveal-up { animation: fadeInUp 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); }
    .slide-in-left { animation: slideInLeft 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateX(-40px); animation-delay: 0.2s; }
    .slide-in-right { animation: slideInRight 1s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateX(40px); animation-delay: 0.4s; }
    .reveal-fade { animation: fadeIn 1s ease forwards; opacity: 0; animation-delay: 0.6s; }
    
    @keyframes fadeInUp { to { opacity: 1; transform: translateY(0); } }
    @keyframes slideInLeft { to { opacity: 1; transform: translateX(0); } }
    @keyframes slideInRight { to { opacity: 1; transform: translateX(0); } }
    @keyframes fadeIn { to { opacity: 1; } }

    @media (max-width: 968px) {
      .fusion-area { flex-direction: column; gap: 40px; }
      .connector { transform: rotate(90deg); margin: 20px 0; max-width: 150px; }
      .fusion-card { width: 100%; max-width: 400px; }
    }
  `]
})
export class ModuleOverviewComponent { }

