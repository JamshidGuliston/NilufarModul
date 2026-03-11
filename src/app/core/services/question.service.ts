import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Question } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

const extract = <T>(res: Paginated<T> | T[]) => Array.isArray(res) ? res : res.results;

@Injectable({ providedIn: 'root' })
export class QuestionService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/questions`;

  getByAssignment(assignmentId: string) {
    return this.http.get<Paginated<Question> | Question[]>(`${this.base}/?assignment_id=${assignmentId}`)
      .pipe(map(extract));
  }
  create(data: Partial<Question>) { return this.http.post<Question>(`${this.base}/`, data); }
  update(id: string, data: Partial<Question>) { return this.http.put<Question>(`${this.base}/${id}/`, data); }
  delete(id: string) { return this.http.delete(`${this.base}/${id}/`); }
}
