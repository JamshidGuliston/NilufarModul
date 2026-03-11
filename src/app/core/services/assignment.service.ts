import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Assignment, AssignmentDetail, AssignmentType } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

const extract = <T>(res: Paginated<T> | T[]) => Array.isArray(res) ? res : res.results;

@Injectable({ providedIn: 'root' })
export class AssignmentService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/assignments`;

  getByLesson(lessonId: string) {
    return this.http.get<Paginated<Assignment> | Assignment[]>(`${this.base}/?lesson_id=${lessonId}`)
      .pipe(map(extract));
  }
  getOne(id: string) { return this.http.get<Assignment>(`${this.base}/${id}/`); }
  getDetail(id: string) { return this.http.get<AssignmentDetail>(`${this.base}/${id}/`); }
  create(data: any) { return this.http.post<Assignment>(`${this.base}/`, data); }
  update(id: string, data: any) { return this.http.put<Assignment>(`${this.base}/${id}/`, data); }
  delete(id: string) { return this.http.delete(`${this.base}/${id}/`); }

  getTypes() {
    return this.http.get<Paginated<AssignmentType> | AssignmentType[]>(`${environment.apiUrl}/assignment-types/`)
      .pipe(map(extract));
  }
}
