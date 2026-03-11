import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AssignmentPart } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

const extract = <T>(res: Paginated<T> | T[]) => Array.isArray(res) ? res : res.results;

@Injectable({ providedIn: 'root' })
export class AssignmentPartService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/assignment-parts`;

  getByAssignment(assignmentId: string) {
    return this.http.get<Paginated<AssignmentPart> | AssignmentPart[]>(
      `${this.base}/?assignment_id=${assignmentId}`
    ).pipe(map(extract));
  }

  create(data: Partial<AssignmentPart>) {
    return this.http.post<AssignmentPart>(`${this.base}/`, data);
  }

  update(id: string, data: Partial<AssignmentPart>) {
    return this.http.put<AssignmentPart>(`${this.base}/${id}/`, data);
  }

  delete(id: string) {
    return this.http.delete(`${this.base}/${id}/`);
  }
}
