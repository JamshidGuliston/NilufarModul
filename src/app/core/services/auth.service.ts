import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

export interface Teacher {
  id: string;
  email: string;
  full_name: string;
  avatar: string | null;
  bio: string | null;
  settings: any;
  domain: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const TOKEN_KEY = 'teacher_token';
const TEACHER_KEY = 'teacher_profile';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _token = signal<string | null>(this.resolveToken());
  private _teacher = signal<Teacher | null>(
    JSON.parse(localStorage.getItem(TEACHER_KEY) || 'null')
  );

  readonly isLoggedIn = signal(!!this.resolveToken());
  readonly teacher = this._teacher.asReadonly();

  constructor(private http: HttpClient, private router: Router) {
    if (environment.production) {
      // Production: environment.apiToken ni localStorage ga yozib qo'yamiz
      localStorage.setItem(TOKEN_KEY, environment.apiToken as string);
      this._token.set(environment.apiToken as string);
      this.isLoggedIn.set(true);
    }

    // Token bor lekin profil yo'q bo'lsa — me/ dan yuklaymiz
    if (this._token() && !this._teacher()) {
      setTimeout(() => this.fetchMe(), 0);
    }
  }

  private resolveToken(): string | null {
    if (environment.production) {
      return environment.apiToken as string;
    }
    return localStorage.getItem(TOKEN_KEY);
  }

  get token(): string | null {
    return this._token();
  }

  fetchMe() {
    this.http
      .get<Teacher>(`${environment.apiUrl}/teachers/me/`)
      .subscribe({
        next: (profile) => {
          localStorage.setItem(TEACHER_KEY, JSON.stringify(profile));
          this._teacher.set(profile);
        },
        error: () => {
          // Token yaroqsiz — logout
          this.logout();
        }
      });
  }

  login(email: string, password: string) {
    return this.http
      .post<Teacher & { api_token: string }>(
        `${environment.apiUrl}/teachers/login/`,
        { email, password }
      )
      .pipe(
        tap((res) => {
          const { api_token, ...profile } = res;
          localStorage.setItem(TOKEN_KEY, api_token);
          localStorage.setItem(TEACHER_KEY, JSON.stringify(profile));
          this._token.set(api_token);
          this._teacher.set(profile as Teacher);
          this.isLoggedIn.set(true);
        }),
        catchError((err) => throwError(() => err))
      );
  }

  updateTeacherProfile(profile: Teacher) {
    localStorage.setItem(TEACHER_KEY, JSON.stringify(profile));
    this._teacher.set(profile);
  }

  updateToken(newToken: string) {
    localStorage.setItem(TOKEN_KEY, newToken);
    this._token.set(newToken);
  }

  logout() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TEACHER_KEY);
    this._token.set(null);
    this._teacher.set(null);
    this.isLoggedIn.set(false);
    this.router.navigate(['/teacher']);
  }
}
