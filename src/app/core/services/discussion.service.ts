import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { DiscussionMessage } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }
const extract = <T>(res: Paginated<T> | T[]) => Array.isArray(res) ? res : res.results;

@Injectable({ providedIn: 'root' })
export class DiscussionService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/discussion-messages`;

  getByQuestion(questionId: string, studentId?: string) {
    let url = `${this.base}/?question_id=${questionId}`;
    if (studentId) url += `&student_id=${studentId}`;
    return this.http.get<Paginated<DiscussionMessage> | DiscussionMessage[]>(url)
      .pipe(map(extract));
  }

  send(data: { question: string; student: string; sender_type: 'student' | 'teacher'; message: string }) {
    return this.http.post<DiscussionMessage>(this.base + '/', data);
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/${id}/`);
  }
}
