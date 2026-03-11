import { Component, HostListener, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslationService, LangCode } from '../../core/services/translation.service';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <header class="header" [class.scrolled]="isScrolled">
      <div class="container">
        <div class="logo">
          <div class="logo-icon">
            <svg viewBox="0 0 60 50" fill="none">
              <path d="M5 10C5 5 10 2 15 2H45C50 2 55 5 55 10V40C55 45 50 48 45 48H15C10 48 5 45 5 40V10Z" fill="url(#logoGrad)"/>
              <defs>
                <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#8b5cf6" />
                  <stop offset="100%" stop-color="#3b82f6" />
                </linearGradient>
              </defs>
              <path d="M15 15H45M15 25H35M15 35H40" stroke="white" stroke-width="3" stroke-linecap="round"/>
              <circle cx="48" cy="38" r="8" fill="#10b981"/>
              <path d="M45 38L47 40L51 36" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
          <span class="logo-text">ECON<span class="text-glow">ENGLISH</span></span>
        </div>
        
        <nav class="nav" [class.active]="mobileMenuOpen">
          <a href="#home" class="nav-link active">{{ 'NAV.HOME' | translate }}</a>
          <a href="#module" class="nav-link">{{ 'NAV.MODULE' | translate }}</a>
          <a href="#curriculum" class="nav-link">{{ 'NAV.CURRICULUM' | translate }}</a>
          <a href="#tools" class="nav-link">{{ 'NAV.TOOLS' | translate }}</a>
          <a href="#assessment" class="nav-link">{{ 'NAV.ASSESSMENT' | translate }}</a>
        </nav>
        
        <div class="actions">
          <button class="theme-toggle" (click)="toggleTheme()" [attr.aria-label]="'Toggle theme'">
            <svg *ngIf="isDarkTheme" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="5"></circle>
              <line x1="12" y1="1" x2="12" y2="3"></line>
              <line x1="12" y1="21" x2="12" y2="23"></line>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
              <line x1="1" y1="12" x2="3" y2="12"></line>
              <line x1="21" y1="12" x2="23" y2="12"></line>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
            <svg *ngIf="!isDarkTheme" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
          </button>
          
          <div class="lang-switcher">
            <button class="lang-btn" [class.active]="lang() === 'uz'" (click)="setLang('uz')">UZ</button>
            <span class="lang-divider">|</span>
            <button class="lang-btn" [class.active]="lang() === 'en'" (click)="setLang('en')">EN</button>
          </div>
          <button class="btn btn-outline" routerLink="/student">{{ 'NAV.LOGIN' | translate }}</button>
          <button class="btn btn-primary" routerLink="/student">{{ 'NAV.GET_STARTED' | translate }}</button>
        </div>
        
        <button class="mobile-toggle" [class.active]="mobileMenuOpen" (click)="toggleMobileMenu()">
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </header>
  `,
  styles: [`
    .header {
      position: fixed; top: 0; left: 0; right: 0; z-index: 1000;
      background: var(--nav-bg); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--header-border);
      transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1); padding: 16px 0; font-family: 'Inter', sans-serif;
    }
    
    .header.scrolled {
      padding: 12px 0; background: var(--nav-bg-scrolled); box-shadow: var(--glass-shadow);
    }
    
    .container { max-width: 1400px; margin: 0 auto; padding: 0 24px; display: flex; align-items: center; justify-content: space-between; }
    
    .logo { display: flex; align-items: center; gap: 12px; cursor: pointer; }
    .logo-icon { width: 44px; height: 38px; }
    .logo-icon svg { width: 100%; height: 100%; filter: drop-shadow(0 4px 6px rgba(0,0,0,0.1)); }
    
    .logo-text { font-size: 20px; font-weight: 800; color: var(--text-main); letter-spacing: 0.5px; display: flex; align-items: center; gap: 4px; transition: color 0.3s ease; }
    .text-glow { color: #8b5cf6; text-shadow: 0 0 10px rgba(139, 92, 246, 0.5); }
    
    .nav { display: flex; gap: 32px; }
    
    .nav-link {
      font-size: 13px; font-weight: 600; color: var(--text-muted); text-decoration: none; text-transform: uppercase;
      letter-spacing: 1px; transition: all 0.3s ease; position: relative; padding: 8px 0;
    }
    
    .nav-link:hover { color: var(--text-main); }
    .nav-link.active { color: var(--text-main); }
    
    .nav-link.active::after {
      content: ''; position: absolute; bottom: -2px; left: 0; right: 0; height: 2px;
      background: linear-gradient(90deg, #6366f1, #10b981); border-radius: 2px;
      box-shadow: 0 0 10px rgba(99,102,241,0.5);
    }
    
    .actions { display: flex; align-items: center; gap: 16px; }
    
    .theme-toggle {
      background: rgba(125, 125, 125, 0.1); border: 1px solid var(--header-border); border-radius: 50%;
      width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;
      cursor: pointer; color: var(--text-muted); transition: all 0.3s ease;
    }
    .theme-toggle:hover { color: var(--text-main); transform: scale(1.05); background: rgba(125, 125, 125, 0.2); }
    .theme-toggle svg { width: 18px; height: 18px; }
    
    .lang-switcher {
      display: flex; align-items: center; gap: 8px; padding: 6px 12px;
      background: rgba(125,125,125,0.05); border: 1px solid var(--header-border); border-radius: 20px;
    }
    
    .lang-btn {
      font-size: 12px; font-weight: 700; color: var(--text-muted); background: none; border: none; cursor: pointer; transition: all 0.3s ease;
    }
    .lang-btn:hover { color: var(--text-main); }
    .lang-btn.active { color: #10b981; text-shadow: 0 0 10px rgba(16,185,129,0.3); }
    .lang-divider { color: var(--text-muted); opacity: 0.5; font-size: 10px; }
    
    .btn {
      padding: 10px 24px; font-size: 13px; font-weight: 700; border-radius: 8px; letter-spacing: 0.5px;
      cursor: pointer; transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); border: none; text-transform: uppercase;
    }
    
    .btn-outline {
      background: rgba(125,125,125,0.05); color: var(--text-main); border: 1px solid var(--header-border);
    }
    .btn-outline:hover { background: rgba(125,125,125,0.1); border-color: rgba(125,125,125,0.2); }
    
    .btn-primary {
      background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%); color: white;
      box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3); border: 1px solid transparent;
    }
    .btn-primary:hover {
      transform: translateY(-2px); box-shadow: 0 8px 25px rgba(99, 102, 241, 0.5);
    }
    
    .mobile-toggle {
      display: none; flex-direction: column; gap: 6px; background: none; border: none; cursor: pointer; padding: 5px; z-index: 1001;
    }
    
    .mobile-toggle span {
      width: 26px; height: 2px; background: var(--text-main); transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1); border-radius: 2px;
    }
    
    .mobile-toggle.active span:nth-child(1) { transform: translateY(8px) rotate(45deg); }
    .mobile-toggle.active span:nth-child(2) { opacity: 0; }
    .mobile-toggle.active span:nth-child(3) { transform: translateY(-8px) rotate(-45deg); }
    
    @media (max-width: 1200px) {
      .nav {
        display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0;
        background: var(--nav-bg-scrolled); backdrop-filter: blur(20px);
        flex-direction: column; align-items: center; justify-content: center; gap: 40px;
        opacity: 0; pointer-events: none; transition: opacity 0.3s ease;
      }
      .nav.active { display: flex; opacity: 1; pointer-events: auto; }
      .nav-link { font-size: 24px; padding: 10px; }
      .mobile-toggle { display: flex; }
      .actions { display: none; }
    }
  `]
})
export class HeaderComponent implements OnInit {
  isScrolled = false;
  mobileMenuOpen = false;
  isDarkTheme = false;

  constructor(private translationService: TranslationService) { }

  get lang() {
    return this.translationService.currentLang;
  }

  ngOnInit() {
    // Check localStorage preference, default to light mode
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      this.isDarkTheme = true;
      document.body.classList.add('dark-theme');
    } else {
      this.isDarkTheme = false;
      document.body.classList.remove('dark-theme');
    }
  }

  @HostListener('window:scroll')
  onScroll() {
    this.isScrolled = window.scrollY > 50;
  }

  toggleTheme() {
    this.isDarkTheme = !this.isDarkTheme;
    if (this.isDarkTheme) {
      document.body.classList.add('dark-theme');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem('theme', 'light');
    }
  }

  toggleMobileMenu() {
    this.mobileMenuOpen = !this.mobileMenuOpen;
    if (this.mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  setLang(lang: string) {
    this.translationService.setLanguage(lang as LangCode);
  }
}

