import { Routes } from '@angular/router';
import { LandingPageComponent } from './landing/landing-page/landing-page.component';
import { StudentDashboardComponent } from './student/student-dashboard/student-dashboard.component';
import { StudentLoginComponent } from './student/login/student-login.component';
import { StudentProfileComponent } from './student/profile/student-profile.component';
import { StudentLayoutComponent } from './student/layout/student-layout.component';
import { StudentCoursesComponent } from './student/courses/student-courses.component';
import { StudentModuleLessonsComponent } from './student/courses/student-module-lessons.component';
import { StudentLessonComponent } from './student/lessons/student-lesson.component';
import { TeacherLoginComponent } from './teacher/login/teacher-login.component';
import { TeacherLayoutComponent } from './teacher/layout/teacher-layout.component';
import { ModulesListComponent } from './teacher/modules/modules-list.component';
import { LessonsPageComponent } from './teacher/lessons/lessons-page.component';
import { LessonDetailComponent } from './teacher/lessons/lesson-detail.component';
import { AssignmentBuilderComponent } from './teacher/assignments/assignment-builder.component';
import { TeacherSettingsComponent } from './teacher/settings/teacher-settings.component';
import { TeacherOverviewComponent } from './teacher/overview/teacher-overview.component';
import { StudentsPageComponent } from './teacher/students/students-page.component';
import { TeacherReportsComponent } from './teacher/reports/teacher-reports.component';
import { authGuard } from './core/guards/auth.guard';
import { studentGuard } from './core/guards/student.guard';
import { StudentAssignmentComponent } from './student/assignments/student-assignment.component';

export const routes: Routes = [
  { path: '', component: LandingPageComponent },
  { path: 'student/login', component: StudentLoginComponent },
  {
    path: 'student',
    component: StudentLayoutComponent,
    canActivate: [studentGuard],
    children: [
      { path: 'dashboard', component: StudentDashboardComponent },
      { path: 'courses', component: StudentCoursesComponent },
      { path: 'courses/:moduleId', component: StudentModuleLessonsComponent },
      { path: 'lessons/:lessonId', component: StudentLessonComponent },
      { path: 'assignments/:assignmentId', component: StudentAssignmentComponent },
      { path: 'profile', component: StudentProfileComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: '**', redirectTo: 'dashboard' },
    ]
  },
  { path: 'teacher', component: TeacherLoginComponent, pathMatch: 'full' },
  {
    path: 'teacher',
    component: TeacherLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: 'overview', component: TeacherOverviewComponent },
      { path: 'dashboard', component: ModulesListComponent },
      { path: 'modules/:moduleId/lessons', component: LessonsPageComponent },
      { path: 'lessons/:lessonId', component: LessonDetailComponent },
      { path: 'assignments/:assignmentId', component: AssignmentBuilderComponent },
      { path: 'settings', component: TeacherSettingsComponent },
      { path: 'students', component: StudentsPageComponent },
      { path: 'reports', component: TeacherReportsComponent },
    ]
  },
  { path: '**', redirectTo: '' }
];
