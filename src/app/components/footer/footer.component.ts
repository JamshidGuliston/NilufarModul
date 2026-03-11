import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TranslatePipe } from '../../core/pipes/translate.pipe';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, TranslatePipe],
  template: `
    <footer class="footer">
      <div class="footer-glow"></div>
      <div class="container">
        <div class="footer-grid">
          <div class="footer-brand">
            <div class="logo">
              <div class="logo-icon">
                <svg viewBox="0 0 60 50" fill="none">
                  <path d="M5 10C5 5 10 2 15 2H45C50 2 55 5 55 10V40C55 45 50 48 45 48H15C10 48 5 45 5 40V10Z" fill="url(#footGrad)"/>
                  <defs>
                    <linearGradient id="footGrad" x1="0%" y1="0%" x2="100%" y2="100%">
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
            <p class="brand-desc">{{ 'FOOTER.DESC' | translate }}</p>
          </div>
          
          <div class="footer-links">
            <div class="link-column">
              <h4>{{ 'FOOTER.PRODUCTS' | translate }}</h4>
              <ul>
                <li><a href="#home">{{ 'NAV.HOME' | translate }}</a></li>
                <li><a href="#module">{{ 'NAV.MODULE' | translate }}</a></li>
                <li><a href="#curriculum">{{ 'NAV.CURRICULUM' | translate }}</a></li>
                <li><a href="#tools">{{ 'NAV.TOOLS' | translate }}</a></li>
              </ul>
            </div>
            
            <div class="link-column">
              <h4>{{ 'FOOTER.RESOURCES' | translate }}</h4>
              <ul>
                <li><a href="#assessment">{{ 'NAV.ASSESSMENT' | translate }}</a></li>
                <li><a href="#">Student Login</a></li>
                <li><a href="#">Teacher Panel</a></li>
                <li><a href="#">Help Center</a></li>
              </ul>
            </div>
            
            <div class="link-column">
              <h4>{{ 'FOOTER.LEGAL' | translate }}</h4>
              <div class="social-links">
                <a href="#" class="social-link">
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </a>
                <a href="#" class="social-link">
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M23.953 4.57a10 10 0 01-2.825.775 4.958 4.958 0 002.163-2.723c-.951.555-2.005.959-3.127 1.184a4.92 4.92 0 00-8.384 4.482C7.69 8.095 4.067 6.13 1.64 3.162a4.822 4.822 0 00-.666 2.475c0 1.71.87 3.213 2.188 4.096a4.904 4.904 0 01-2.228-.616v.06a4.923 4.923 0 003.946 4.827 4.996 4.996 0 01-2.212.085 4.936 4.936 0 004.604 3.417 9.867 9.867 0 01-6.102 2.105c-.39 0-.779-.023-1.17-.067a13.995 13.995 0 007.557 2.209c9.053 0 13.998-7.496 13.998-13.985 0-.21 0-.42-.015-.63A9.935 9.935 0 0024 4.59z"/></svg>
                </a>
                <a href="#" class="social-link">
                  <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                </a>
              </div>
            </div>
          </div>
        </div>
        
        <div class="footer-bottom">
          <p>{{ 'FOOTER.COPYRIGHT' | translate }}</p>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .footer {
      background: #0f172a;
      padding: 80px 0 30px;
      position: relative;
      font-family: 'Inter', sans-serif;
      overflow: hidden;
      border-top: 1px solid rgba(255,255,255,0.05);
    }
    
    .footer-glow {
      position: absolute; width: 100%; height: 200px; bottom: 0; left: 0;
      background: radial-gradient(ellipse at bottom, rgba(99,102,241,0.1) 0%, transparent 70%);
      pointer-events: none;
    }
    
    .container {
      max-width: 1200px; margin: 0 auto; padding: 0 24px; position: relative; z-index: 1;
    }
    
    .footer-grid {
      display: grid; grid-template-columns: 1.5fr 2fr; gap: 80px; margin-bottom: 60px;
    }
    
    .logo {
      display: flex; align-items: center; gap: 12px; margin-bottom: 16px;
    }
    
    .logo-icon { width: 44px; height: 38px; }
    .logo-icon svg { width: 100%; height: 100%; }
    
    .logo-text { font-size: 20px; font-weight: 800; color: #f8fafc; letter-spacing: 0.5px; display: flex; align-items: center; gap: 4px;}
    .text-glow { color: #8b5cf6; text-shadow: 0 0 10px rgba(139, 92, 246, 0.5); }
    
    .brand-desc {
      color: #94a3b8; font-size: 15px; line-height: 1.6; max-width: 350px;
    }
    
    .footer-links {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 40px;
    }
    
    .link-column h4 {
      font-size: 14px; font-weight: 700; color: #f8fafc; margin-bottom: 24px;
      text-transform: uppercase; letter-spacing: 1px;
    }
    
    .link-column ul { list-style: none; padding: 0; margin: 0; }
    .link-column li { margin-bottom: 14px; }
    
    .link-column a {
      font-size: 15px; color: #94a3b8; text-decoration: none; transition: all 0.3s ease;
    }
    .link-column a:hover { color: #8b5cf6; padding-left: 5px; }
    
    .social-links { display: flex; gap: 16px; }
    
    .social-link {
      width: 40px; height: 40px; border-radius: 50%; background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255,255,255,0.1);
      display: flex; align-items: center; justify-content: center; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    
    .social-link svg { width: 18px; height: 18px; fill: #94a3b8; transition: all 0.3s ease; }
    
    .social-link:hover { background: #6366f1; border-color: #6366f1; transform: translateY(-3px); box-shadow: 0 10px 20px rgba(99,102,241,0.4); }
    .social-link:hover svg { fill: white; }
    
    .footer-bottom {
      border-top: 1px solid rgba(255, 255, 255, 0.08); padding-top: 30px; text-align: center;
    }
    
    .footer-bottom p { font-size: 14px; color: #64748b; }
    
    @media (max-width: 968px) {
      .footer-grid { grid-template-columns: 1fr; gap: 50px; }
      .brand-desc { max-width: 100%; }
      .footer-links { grid-template-columns: repeat(2, 1fr); }
    }
    
    @media (max-width: 568px) {
      .footer-links { grid-template-columns: 1fr; }
    }
  `]
})
export class FooterComponent { }
