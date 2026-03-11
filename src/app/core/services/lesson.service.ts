import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Lesson } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

const extract = <T>(res: Paginated<T> | T[]) => Array.isArray(res) ? res : res.results;

@Injectable({ providedIn: 'root' })
export class LessonService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/lessons`;

  getRootLessons(moduleId: string) {
    return this.http.get<Paginated<Lesson> | Lesson[]>(`${this.base}/?module_id=${moduleId}&root=true`)
      .pipe(map(extract));
  }
  getChildren(parentId: string) {
    return this.http.get<Paginated<Lesson> | Lesson[]>(`${this.base}/?parent_id=${parentId}`)
      .pipe(map(extract));
  }
  getOne(id: string) { return this.http.get<Lesson>(`${this.base}/${id}/`); }
  create(data: Partial<Lesson>) { return this.http.post<Lesson>(`${this.base}/`, data); }
  update(id: string, data: Partial<Lesson>) { return this.http.put<Lesson>(`${this.base}/${id}/`, data); }
  patch(id: string, data: Partial<Lesson>) { return this.http.patch<Lesson>(`${this.base}/${id}/`, data); }
  delete(id: string) { return this.http.delete(`${this.base}/${id}/`); }
}
