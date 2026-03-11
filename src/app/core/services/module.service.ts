import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Module } from '../models/models';

interface Paginated<T> { count: number; next: string | null; previous: string | null; results: T[]; }

@Injectable({ providedIn: 'root' })
export class ModuleService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/modules`;

  getAll() {
    return this.http.get<Paginated<Module> | Module[]>(`${this.base}/`).pipe(
      map(res => Array.isArray(res) ? res : (res as Paginated<Module>).results)
    );
  }
  getOne(id: string) { return this.http.get<Module>(`${this.base}/${id}/`); }
  create(data: Partial<Module>) { return this.http.post<Module>(`${this.base}/`, data); }
  update(id: string, data: Partial<Module>) { return this.http.patch<Module>(`${this.base}/${id}/`, data); }
  delete(id: string) { return this.http.delete(`${this.base}/${id}/`); }
}
