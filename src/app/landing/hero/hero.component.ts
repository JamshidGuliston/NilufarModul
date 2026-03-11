import { Component, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';

import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-hero',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  template: `
    <section id="home" class="hero">
      <div class="blob blob-1"></div>
      <div class="blob blob-2"></div>
      <div class="blob blob-3"></div>
      
      <div class="glass-orb orb-1"></div>
      <div class="glass-orb orb-2"></div>
      <div class="glass-orb orb-3"></div>
      
      <div class="container">
        <div class="hero-content">
          <div class="badge" [@fadeInUp]>
            <span class="badge-dot"></span>
            {{ 'HERO.BADGE' | translate }}
          </div>
          <h1 class="hero-title">
            <span class="line slide-up-1">{{ 'HERO.TITLE_1' | translate }}</span>
            <span class="line slide-up-2">{{ 'HERO.TITLE_2' | translate }}</span>
            <span class="line gradient slide-up-3">{{ 'HERO.TITLE_3' | translate }}</span>
          </h1>
          <p class="hero-subtitle slide-up-4">
            {{ 'HERO.SUBTITLE' | translate }}
          </p>
          <div class="hero-cta slide-up-5">
            <button class="btn btn-primary" (click)="scrollToSection('module')">
              {{ 'HERO.BTN_EXPLORE' | translate }}
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
            </button>
            <button class="btn btn-secondary" (click)="scrollToSection('curriculum')">
              {{ 'HERO.BTN_VIEW' | translate }}
            </button>
          </div>
        </div>
        
        <div class="hero-visual reveal-scale">
          <div class="glass-panel main-panel">
            <div class="panel-header">
              <div class="window-controls">
                <span></span><span></span><span></span>
              </div>
              <div class="panel-title">{{ 'HERO.PANEL_TITLE' | translate }}</div>
            </div>
            <div class="panel-body">
              <svg viewBox="0 0 400 200" class="premium-chart">
                <defs>
                  <linearGradient id="chartGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stop-color="rgba(99, 102, 241, 0.4)"/>
                    <stop offset="100%" stop-color="rgba(99, 102, 241, 0.0)"/>
                  </linearGradient>
                  <linearGradient id="lineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#8b5cf6"/>
                    <stop offset="50%" stop-color="#6366f1"/>
                    <stop offset="100%" stop-color="#10b981"/>
                  </linearGradient>
                </defs>
                <path class="chart-area" d="M0,150 Q100,120 150,140 T300,80 T400,40 L400,200 L0,200 Z" fill="url(#chartGrad)"/>
                <path class="chart-line-path" d="M0,150 Q100,120 150,140 T300,80 T400,40" fill="none" stroke="url(#lineGrad)" stroke-width="4" stroke-linecap="round"/>
                
                <circle class="point p1" cx="150" cy="140" r="6"/>
                <circle class="point p2" cx="300" cy="80" r="6"/>
                <circle class="point p3" cx="400" cy="40" r="6"/>
              </svg>
            </div>
          </div>
          
          <div class="glass-panel float-panel-1 float-anim-1">
            <div class="stat-icon">📈</div>
            <div class="stat-info">
              <div class="stat-value">{{ 'HERO.STAT_1_VAL' | translate }}</div>
              <div class="stat-label">{{ 'HERO.STAT_1_LBL' | translate }}</div>
            </div>
          </div>
          
          <div class="glass-panel float-panel-2 float-anim-2">
            <div class="stat-icon">🎓</div>
            <div class="stat-info">
              <div class="stat-value">{{ 'HERO.STAT_2_VAL' | translate }}</div>
              <div class="stat-label">{{ 'HERO.STAT_2_LBL' | translate }}</div>
            </div>
          </div>
        </div>
      </div>
      
      <div class="bottom-gradient"></div>
    </section>
  `,
  styles: [`
    .hero {
      min-height: 100vh;
      background: transparent;
      position: relative;
      display: flex;
      align-items: center;
      padding: 120px 0 80px;
      overflow: hidden;
      color: var(--text-main);
      font-family: 'Inter', sans-serif;
    }
    
    .blob {
      position: absolute;
      border-radius: 50%;
      filter: blur(80px);
      z-index: 0;
      opacity: var(--glow-opacity);
      animation: pulse-slow 8s infinite alternate;
      transition: opacity 0.5s ease;
    }
    .blob-1 {
      top: -10%; left: -10%; width: 50vw; height: 50vw;
      background: rgba(99, 102, 241, 0.8);
    }
    .blob-2 {
      bottom: -20%; right: -10%; width: 60vw; height: 60vw;
      background: rgba(16, 185, 129, 0.8);
    }
    .blob-3 {
      top: 40%; left: 50%; width: 40vw; height: 40vw; transform: translate(-50%, -50%);
      background: rgba(139, 92, 246, 0.8);
      animation-delay: 2s;
    }
    
    .glass-orb {
      position: absolute;
      border-radius: 50%;
      background: linear-gradient(135deg, rgba(125,125,125,0.1), rgba(125,125,125,0));
      backdrop-filter: blur(10px);
      border: 1px solid var(--glass-border);
      box-shadow: var(--glass-shadow);
      z-index: 1;
    }
    .orb-1 { width: 120px; height: 120px; top: 15%; right: 10%; animation: float-anim-1 6s infinite ease-in-out; }
    .orb-2 { width: 80px; height: 80px; bottom: 20%; left: 15%; animation: float-anim-2 8s infinite ease-in-out alternate; }
    .orb-3 { width: 50px; height: 50px; top: 40%; right: 40%; animation: float-anim-1 5s infinite ease-in-out reverse; }
    
    @keyframes pulse-slow {
      0% { transform: scale(1); opacity: 0.5; }
      100% { transform: scale(1.1); opacity: 1; }
    }
    
    .container {
      max-width: 1400px;
      margin: 0 auto;
      padding: 0 24px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 80px;
      align-items: center;
      position: relative;
      z-index: 2;
    }
    
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      background: var(--glass-border);
      border: 1px solid var(--glass-border);
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text-muted);
      margin-bottom: 24px;
      backdrop-filter: blur(10px);
    }
    .badge-dot {
      width: 8px; height: 8px;
      background: #10b981;
      border-radius: 50%;
      box-shadow: 0 0 10px rgba(16,185,129,0.5);
    }
    
    .hero-title {
      font-size: 64px;
      font-weight: 800;
      line-height: 1.1;
      margin-bottom: 24px;
      letter-spacing: -1px;
    }
    
    .hero-title .line { display: block; }
    .hero-title .gradient {
      background: linear-gradient(135deg, #10b981 0%, #3b82f6 50%, #8b5cf6 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      padding-bottom: 8px;
    }
    
    .hero-subtitle {
      font-size: 18px;
      font-weight: 400;
      color: var(--text-muted);
      line-height: 1.7;
      margin-bottom: 40px;
      max-width: 500px;
    }
    
    .hero-cta { display: flex; gap: 16px; align-items: center; }
    
    .btn {
      padding: 16px 32px;
      font-size: 16px;
      font-weight: 600;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      border: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
    }
    
    .btn-primary {
      background: #6366f1;
      color: white;
      box-shadow: 0 8px 25px -5px rgba(99, 102, 241, 0.3), inset 0 1px 1px rgba(255,255,255,0.2);
    }
    
    .btn-primary:hover {
      background: #4f46e5;
      transform: translateY(-2px);
      box-shadow: 0 12px 30px -5px rgba(99, 102, 241, 0.5), inset 0 1px 1px rgba(255,255,255,0.2);
    }
    
    .btn-secondary {
      background: var(--glass-border);
      color: var(--text-main);
      border: 1px solid var(--glass-border);
      backdrop-filter: blur(10px);
    }
    .btn-secondary:hover {
      background: rgba(125,125,125, 0.1);
      transform: translateY(-2px);
    }
    
    .slide-up-1 { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); animation-delay: 0.1s;}
    .slide-up-2 { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); animation-delay: 0.2s;}
    .slide-up-3 { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); animation-delay: 0.3s;}
    .slide-up-4 { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); animation-delay: 0.4s;}
    .slide-up-5 { animation: slideUp 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; opacity: 0; transform: translateY(30px); animation-delay: 0.5s;}
    
    @keyframes slideUp {
      to { opacity: 1; transform: translateY(0); }
    }
    
    .hero-visual {
      position: relative;
      height: 500px;
    }
    
    .reveal-scale {
      animation: revealScale 1s cubic-bezier(0.16, 1, 0.3, 1) forwards;
      opacity: 0; transform: scale(0.95);
      animation-delay: 0.3s;
    }
    @keyframes revealScale {
      to { opacity: 1; transform: scale(1); }
    }
    
    .glass-panel {
      background: var(--glass-bg);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--glass-border);
      border-radius: 20px;
      box-shadow: var(--glass-shadow);
    }
    
    .main-panel {
      width: 100%; height: 320px;
      position: absolute; top: 50%; transform: translateY(-50%);
      overflow: hidden;
      display: flex; flex-direction: column;
    }
    
    .panel-header {
      padding: 16px 20px;
      display: flex; gap: 12px; align-items: center;
      border-bottom: 1px solid var(--glass-border);
      background: rgba(125,125,125,0.02);
    }
    
    .window-controls { display: flex; gap: 6px; }
    .window-controls span { width: 10px; height: 10px; border-radius: 50%; opacity: 0.8; }
    .window-controls span:nth-child(1) { background: #ef4444; }
    .window-controls span:nth-child(2) { background: #f59e0b; }
    .window-controls span:nth-child(3) { background: #10b981; }
    
    .panel-title { font-size: 12px; color: var(--text-muted); font-weight: 600; font-family: monospace; }
    
    .panel-body { flex: 1; position: relative; padding: 20px; }
    
    .premium-chart { width: 100%; height: 100%; overflow: visible; }
    .chart-area { animation: sweepIn 1.5s ease-out forwards; transform-origin: left; opacity: 0; }
    .chart-line-path { stroke-dasharray: 1000; stroke-dashoffset: 1000; animation: drawLine 2s cubic-bezier(0.3, 1, 0.3, 1) forwards; animation-delay: 0.5s; }
    
    .point {
      fill: var(--bg-base);
      stroke: #10b981;
      stroke-width: 3;
      opacity: 0;
      animation: popIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
    }
    .p1 { stroke: #6366f1; animation-delay: 1.2s; }
    .p2 { stroke: #8b5cf6; animation-delay: 1.6s; }
    .p3 { stroke: #10b981; animation-delay: 2.0s; box-shadow: 0 0 10px #10b981; }
    
    @keyframes drawLine { to { stroke-dashoffset: 0; } }
    @keyframes popIn { 0% { opacity: 0; transform: scale(0); } 100% { opacity: 1; transform: scale(1); } }
    @keyframes sweepIn { 0% { opacity: 0; clip-path: inset(0 100% 0 0); } 100% { opacity: 1; clip-path: inset(0 0 0 0); } }
    
    .float-panel-1 {
      position: absolute; right: -20px; top: 80px;
      padding: 16px 24px;
      display: flex; align-items: center; gap: 16px;
      z-index: 10;
    }
    .float-panel-2 {
      position: absolute; left: -30px; bottom: 80px;
      padding: 16px 24px;
      display: flex; align-items: center; gap: 16px;
      z-index: 10;
    }
    
    .stat-icon {
      font-size: 28px; width: 48px; height: 48px;
      background: var(--glass-border); border-radius: 12px;
      display: flex; align-items: center; justify-content: center;
    }
    .stat-value { font-size: 20px; font-weight: 700; color: var(--text-main); }
    .stat-label { font-size: 13px; color: var(--text-muted); }
    
    .float-anim-1 { animation: float1 6s infinite ease-in-out; }
    .float-anim-2 { animation: float2 5s infinite ease-in-out; }
    
    @keyframes float1 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-15px); } }
    @keyframes float2 { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(15px); } }

    .bottom-gradient {
      position: absolute; bottom: 0; left: 0; right: 0; height: 150px;
      background: linear-gradient(to top, var(--bg-base), transparent); pointer-events: none; z-index: 5;
    }
    
    @media (max-width: 1024px) {
      .hero-title { font-size: 48px; }
      .container { gap: 40px; }
    }
    @media (max-width: 860px) {
      .container { grid-template-columns: 1fr; text-align: center; }
      .hero-title { font-size: 42px; }
      .hero-subtitle { margin: 0 auto 40px; }
      .hero-cta { justify-content: center; }
      .hero-visual { max-width: 500px; margin: 0 auto; margin-top: 40px; }
      .float-panel-1 { right: 10px; }
      .float-panel-2 { left: 10px; }
    }
  `]
})
export class HeroComponent {
  scrollToSection(id: string) {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  }
}
