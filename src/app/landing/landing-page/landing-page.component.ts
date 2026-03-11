import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeaderComponent } from '../../components/header/header.component';
import { FooterComponent } from '../../components/footer/footer.component';
import { HeroComponent } from '../hero/hero.component';
import { ModuleOverviewComponent } from '../module-overview/module-overview.component';
import { JourneyMapComponent } from '../journey-map/journey-map.component';
import { CurriculumComponent } from '../curriculum/curriculum.component';
import { ToolsComponent } from '../tools/tools.component';
import { AssessmentComponent } from '../assessment/assessment.component';
import { CtaComponent } from '../cta/cta.component';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    FooterComponent,
    HeroComponent,
    ModuleOverviewComponent,
    JourneyMapComponent,
    CurriculumComponent,
    ToolsComponent,
    AssessmentComponent,
    CtaComponent
  ],
  template: `
    <div class="landing-page">
      <app-header></app-header>
      <main>
        <app-hero></app-hero>
        <app-module-overview></app-module-overview>
        <app-journey-map></app-journey-map>
        <app-curriculum></app-curriculum>
        <app-tools></app-tools>
        <app-assessment></app-assessment>
        <app-cta></app-cta>
      </main>
      <app-footer></app-footer>
    </div>
  `,
  styles: [`
    .landing-page {
      min-height: 100vh;
      overflow-x: hidden;
    }
  `]
})
export class LandingPageComponent { }
