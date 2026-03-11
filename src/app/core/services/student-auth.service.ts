import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../environments/environment';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';

export interface Student {
    id: string;
    teacher: string;
    teacher_name: string;
    email: string;
    full_name: string;
    avatar: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

const STUDENT_TOKEN_KEY = 'student_token';
const STUDENT_KEY = 'student_profile';

@Injectable({ providedIn: 'root' })
export class StudentAuthService {
    private _token = signal<string | null>(localStorage.getItem(STUDENT_TOKEN_KEY));
    private _student = signal<Student | null>(
        JSON.parse(localStorage.getItem(STUDENT_KEY) || 'null')
    );

    readonly isLoggedIn = signal(!!localStorage.getItem(STUDENT_TOKEN_KEY));
    readonly student = this._student.asReadonly();

    constructor(private http: HttpClient, private router: Router) { }

    get token(): string | null {
        return this._token();
    }

    login(email: string, password: string) {
        return this.http
            .post<Student & { api_token: string }>(
                `${environment.apiUrl}/students/login/`,
                { email, password, teacher_id: environment.teacherId }
            )
            .pipe(
                tap((res) => {
                    const { api_token, ...profile } = res;
                    localStorage.setItem(STUDENT_TOKEN_KEY, api_token);
                    localStorage.setItem(STUDENT_KEY, JSON.stringify(profile));
                    this._token.set(api_token);
                    this._student.set(profile);
                    this.isLoggedIn.set(true);
                }),
                catchError((err) => throwError(() => err))
            );
    }

    register(email: string, password: string, fullName: string) {
        return this.http
            .post<Student>(
                `${environment.apiUrl}/students/`,
                {
                    email,
                    password,
                    full_name: fullName,
                    teacher: environment.teacherId
                },
                {
                    headers: {
                        'Authorization': `Token ${environment.apiToken}`
                    }
                }
            );
    }

    updateStudentProfile(profile: Student) {
        localStorage.setItem(STUDENT_KEY, JSON.stringify(profile));
        this._student.set(profile);
    }

    logout() {
        localStorage.removeItem(STUDENT_TOKEN_KEY);
        localStorage.removeItem(STUDENT_KEY);
        this._token.set(null);
        this._student.set(null);
        this.isLoggedIn.set(false);
        this.router.navigate(['/student/login']);
    }
}
