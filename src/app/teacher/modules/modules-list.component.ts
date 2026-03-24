import { Component, signal, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ModuleService } from '../../core/services/module.service';
import { AuthService } from '../../core/services/auth.service';
import { Module } from '../../core/models/models';
import { RichTextEditorComponent } from '../../shared/rich-text-editor.component';
import { TranslatePipe } from '../../core/pipes/translate.pipe';
import { TranslationService } from '../../core/services/translation.service';

@Component({
  selector: 'app-modules-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RichTextEditorComponent, TranslatePipe],
  template: `
    @if (toast()) {
      <div class="toast" [class.error]="toastError()">{{ toast() }}</div>
    }

    <div class="page">
      <div class="page-header">
        <div>
          <h1>{{ 'TEACHER.MODULES_TITLE' | translate }}</h1>
          <p>{{ 'TEACHER.MODULES_SUBTITLE' | translate }}</p>
        </div>
        <button class="btn-primary" (click)="openCreate()">
          <span>+</span> {{ 'TEACHER.NEW_MODULE' | translate }}
        </button>
      </div>

      @if (error()) {
        <div class="error-banner">{{ error() }}</div>
      }

      @if (loading()) {
        <div class="grid">
          @for (s of [1,2,3]; track s) {
            <div class="skeleton-card">
              <div class="skel skel-thumb"></div>
              <div class="skel-body">
                <div class="skel skel-title"></div>
                <div class="skel skel-line"></div>
                <div class="skel skel-line short"></div>
              </div>
            </div>
          }
        </div>
      } @else if (modules().length === 0) {
        <div class="empty-state">
          <div class="empty-icon">📦</div>
          <h3>{{ 'TEACHER.EMPTY_MODULES' | translate }}</h3>
          <p>{{ 'TEACHER.EMPTY_MODULES_SUB' | translate }}</p>
          <button class="btn-primary" (click)="openCreate()">+ {{ 'TEACHER.CREATE_MODULE' | translate }}</button>
        </div>
      } @else {
        <div class="grid">
          @for (mod of modules(); track mod.id) {
            <div class="card">
              <div class="card-thumb" [style.background]="thumbColor(mod.id)">
                @if (mod.thumbnail) {
                  <img [src]="mod.thumbnail" [alt]="mod.title" (error)="handleImgError($event)">
                } @else {
                  <span class="thumb-letter">{{ mod.title[0] }}</span>
                }
              </div>
              <div class="card-body">
                <div class="card-badges">
                  <span class="badge badge-lessons">{{ mod.lessons_count }} {{ 'TEACHER.LESSON_UNIT' | translate }}</span>
                  @if (mod.is_published) {
                    <span class="badge badge-published">{{ 'TEACHER.PUBLISHED' | translate }}</span>
                  } @else {
                    <span class="badge badge-draft">{{ 'TEACHER.DRAFT' | translate }}</span>
                  }
                </div>
                <h3 class="card-title" (click)="goToLessons(mod.id)">{{ mod.title }}</h3>
                @if (mod.description) {
                  <p class="card-desc">{{ mod.description }}</p>
                }
                <div class="card-actions">
                  <button class="icon-btn edit" (click)="openEdit(mod)" [title]="'TEACHER.EDIT' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                    </svg>
                    {{ 'TEACHER.EDIT' | translate }}
                  </button>
                  <button class="icon-btn delete" (click)="deleteModule(mod)" [title]="'TEACHER.DELETE' | translate">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="15" height="15">
                      <polyline points="3 6 5 6 21 6"/>
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                      <path d="M10 11v6M14 11v6"/>
                      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
                    </svg>
                    {{ 'TEACHER.DELETE' | translate }}
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>

    @if (showModal()) {
      <div class="modal-backdrop" (click)="closeModal()">
        <div class="modal" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h2>{{ editingModule() ? ('TEACHER.EDIT_MODULE' | translate) : ('TEACHER.CREATE_MODULE' | translate) }}</h2>
            <button class="modal-close" (click)="closeModal()">✕</button>
          </div>

          <div class="modal-body">
            <div class="field">
              <label>{{ 'TEACHER.TITLE' | translate }} <span class="req">*</span></label>
              <input type="text" [(ngModel)]="form.title" [placeholder]="'TEACHER.MODULE_TITLE' | translate" [class.invalid]="formError && !form.title">
              @if (formError && !form.title) {
                <span class="field-error">{{ 'TEACHER.TITLE_REQUIRED' | translate }}</span>
              }
            </div>
            <div class="field">
              <label>{{ 'TEACHER.DESC' | translate }}</label>
              <app-rich-text
                [(value)]="form.description"
                [placeholder]="'TEACHER.MODULE_DESC' | translate"
                minHeight="110px">
              </app-rich-text>
            </div>
            <div class="field">
              <label>Thumbnail URL</label>
              <input type="url" [(ngModel)]="form.thumbnail" placeholder="https://...">
            </div>
            <div class="field-row">
              <label class="checkbox-label">
                <input type="checkbox" [(ngModel)]="form.is_sequential">
                <span>{{ 'TEACHER.SEQUENTIAL' | translate }}</span>
              </label>
              <label class="checkbox-label" for="mod_is_published">
                <input type="checkbox" id="mod_is_published" name="is_published" [(ngModel)]="form.is_published">
                <span>{{ 'TEACHER.PUBLISHED' | translate }}</span>
              </label>
            </div>
          </div>

          <div class="modal-footer">
            <button class="btn-ghost" (click)="closeModal()">{{ 'TEACHER.CANCEL' | translate }}</button>
            <button class="btn-primary" (click)="saveModule()" [disabled]="saving()">
              @if (saving()) { {{ 'TEACHER.SAVING' | translate }} } @else { {{ 'TEACHER.SAVE' | translate }} }
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page { padding: 2rem; width: 100%; box-sizing: border-box; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between;
      margin-bottom: 2rem;
    }
    .page-header h1 { font-size: 1.75rem; font-weight: 700; color: #111827; margin: 0 0 4px; }
    .page-header p { color: #6b7280; font-size: 0.9rem; margin: 0; }

    .btn-primary {
      display: flex; align-items: center; gap: 6px;
      padding: 0.65rem 1.25rem; background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white; border: none; border-radius: 10px; font-weight: 600;
      font-size: 0.9rem; cursor: pointer; transition: opacity 0.2s; white-space: nowrap;
    }
    .btn-primary:hover:not(:disabled) { opacity: 0.88; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .error-banner {
      background: #fef2f2; border: 1px solid #fecaca; color: #dc2626;
      padding: 0.875rem 1rem; border-radius: 10px; margin-bottom: 1.5rem; font-size: 0.9rem;
    }

    .grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem;
    }

    /* Skeleton */
    .skeleton-card {
      background: white; border-radius: 14px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06);
    }
    .skel { background: #e5e7eb; border-radius: 6px; animation: shimmer 1.4s infinite; }
    @keyframes shimmer {
      0% { opacity: 1; } 50% { opacity: 0.4; } 100% { opacity: 1; }
    }
    .skel-thumb { height: 160px; border-radius: 0; }
    .skel-body { padding: 1rem; display: flex; flex-direction: column; gap: 10px; }
    .skel-title { height: 18px; width: 70%; }
    .skel-line { height: 13px; width: 90%; }
    .skel-line.short { width: 50%; }

    /* Empty State */
    .empty-state {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 5rem 2rem; text-align: center;
    }
    .empty-icon { font-size: 4rem; margin-bottom: 1rem; }
    .empty-state h3 { font-size: 1.3rem; font-weight: 700; color: #374151; margin: 0 0 8px; }
    .empty-state p { color: #6b7280; margin: 0 0 1.5rem; }

    /* Card */
    .card {
      background: white; border-radius: 14px; overflow: hidden;
      box-shadow: 0 1px 4px rgba(0,0,0,0.06); transition: box-shadow 0.2s, transform 0.2s;
      display: flex; flex-direction: column;
    }
    .card:hover { box-shadow: 0 8px 30px rgba(0,0,0,0.12); transform: translateY(-2px); }

    .card-thumb {
      height: 160px; display: flex; align-items: center; justify-content: center;
      position: relative; overflow: hidden;
    }
    .card-thumb img { width: 100%; height: 100%; object-fit: cover; }
    .thumb-letter {
      font-size: 3rem; font-weight: 700; color: rgba(255,255,255,0.85);
      text-transform: uppercase;
    }

    .card-body { padding: 1rem; display: flex; flex-direction: column; gap: 8px; flex: 1; }

    .card-badges { display: flex; gap: 6px; flex-wrap: wrap; }
    .badge {
      display: inline-flex; align-items: center; padding: 2px 10px;
      border-radius: 100px; font-size: 0.72rem; font-weight: 600;
    }
    .badge-lessons { background: #ede9fe; color: #6d28d9; }
    .badge-published { background: #d1fae5; color: #065f46; }
    .badge-draft { background: #f3f4f6; color: #6b7280; }

    .card-title {
      font-size: 1rem; font-weight: 700; color: #111827; margin: 0;
      cursor: pointer; transition: color 0.15s;
    }
    .card-title:hover { color: #6366f1; }

    .card-desc {
      font-size: 0.82rem; color: #6b7280; margin: 0;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
    }

    .card-actions {
      display: flex; gap: 8px; margin-top: auto; padding-top: 8px;
      border-top: 1px solid #f3f4f6;
    }
    .icon-btn {
      display: flex; align-items: center; gap: 5px;
      padding: 5px 10px; border: none; border-radius: 7px;
      font-size: 0.78rem; font-weight: 500; cursor: pointer; transition: all 0.15s;
    }
    .icon-btn.edit { background: #ede9fe; color: #6d28d9; }
    .icon-btn.edit:hover { background: #ddd6fe; }
    .icon-btn.delete { background: #fef2f2; color: #dc2626; }
    .icon-btn.delete:hover { background: #fee2e2; }

    /* Modal */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,0.45);
      backdrop-filter: blur(4px); display: flex; align-items: center;
      justify-content: center; z-index: 200; padding: 1rem;
    }
    .modal {
      background: white; border-radius: 16px; width: 100%; max-width: 520px;
      box-shadow: 0 20px 60px rgba(0,0,0,0.25); animation: slideUp 0.25s ease;
    }
    @keyframes slideUp { from { opacity: 0; transform: translateY(20px); } }

    .modal-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 1.25rem 1.5rem; border-bottom: 1px solid #f3f4f6;
    }
    .modal-header h2 { font-size: 1.1rem; font-weight: 700; color: #111827; margin: 0; }
    .modal-close {
      background: none; border: none; font-size: 1.1rem; cursor: pointer;
      color: #9ca3af; padding: 4px; border-radius: 6px; line-height: 1;
    }
    .modal-close:hover { background: #f3f4f6; color: #374151; }

    .modal-body { padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem; }

    .field { display: flex; flex-direction: column; gap: 5px; }
    label { font-size: 0.82rem; font-weight: 600; color: #374151; }
    .req { color: #ef4444; }

    input[type="text"], input[type="url"], textarea, select {
      padding: 0.6rem 0.875rem; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-size: 0.9rem; outline: none;
      transition: border-color 0.2s; color: #111827; font-family: inherit;
      width: 100%; box-sizing: border-box;
    }
    input:focus, textarea:focus, select:focus {
      border-color: #6366f1; box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
    }
    input.invalid { border-color: #ef4444; }
    textarea { resize: vertical; }

    .field-error { font-size: 0.75rem; color: #ef4444; }

    .field-row { display: flex; gap: 1.5rem; }
    .checkbox-label {
      display: flex; align-items: center; gap: 8px; cursor: pointer;
      font-size: 0.875rem; font-weight: 500; color: #374151;
      user-select: none;
    }
    .checkbox-label input[type="checkbox"] { width: 16px; height: 16px; accent-color: #6366f1; cursor: pointer; }

    .modal-footer {
      display: flex; justify-content: flex-end; gap: 10px;
      padding: 1rem 1.5rem; border-top: 1px solid #f3f4f6;
    }
    .btn-ghost {
      padding: 0.6rem 1.25rem; background: none; border: 1.5px solid #e5e7eb;
      border-radius: 8px; font-weight: 600; font-size: 0.9rem;
      cursor: pointer; color: #374151; transition: all 0.15s;
    }
    .btn-ghost:hover { background: #f3f4f6; }

    /* Toast */
    .toast {
      position: fixed; top: 1.5rem; right: 1.5rem;
      background: #10b981; color: white; padding: 0.875rem 1.25rem;
      border-radius: 10px; font-weight: 600; font-size: 0.9rem;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15); z-index: 1000;
      animation: fadeIn 0.3s ease;
    }
    .toast.error { background: #ef4444; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } }

    @media (max-width: 1024px) { .grid { grid-template-columns: repeat(2, 1fr); } }
    @media (max-width: 640px) { .grid { grid-template-columns: 1fr; } }
  `]
})
export class ModulesListComponent implements OnInit {
  private moduleService = inject(ModuleService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private tr = inject(TranslationService);

  modules = signal<Module[]>([]);
  loading = signal(true);
  error = signal('');
  showModal = signal(false);
  editingModule = signal<Module | null>(null);
  saving = signal(false);
  toast = signal('');
  toastError = signal(false);
  formError = false;

  form = {
    title: '',
    description: '',
    thumbnail: '',
    is_sequential: false,
    is_published: false,
  };

  private thumbColors = [
    'linear-gradient(135deg, #6366f1, #8b5cf6)',
    'linear-gradient(135deg, #06b6d4, #3b82f6)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #10b981, #06b6d4)',
    'linear-gradient(135deg, #ec4899, #8b5cf6)',
    'linear-gradient(135deg, #f97316, #eab308)',
  ];

  thumbColor(id: string) {
    const idx = id.charCodeAt(0) % this.thumbColors.length;
    return this.thumbColors[idx];
  }

  ngOnInit() { this.loadModules(); }

  loadModules() {
    this.loading.set(true);
    this.error.set('');
    this.moduleService.getAll().subscribe({
      next: (data) => { this.modules.set(data); this.loading.set(false); },
      error: () => { this.error.set(this.tr.translate('TEACHER.ERROR_LOAD')); this.loading.set(false); }
    });
  }

  goToLessons(moduleId: string) {
    this.router.navigate(['/teacher/modules', moduleId, 'lessons']);
  }

  openCreate() {
    this.editingModule.set(null);
    this.form = { title: '', description: '', thumbnail: '', is_sequential: false, is_published: false };
    this.formError = false;
    this.showModal.set(true);
  }

  openEdit(mod: Module) {
    this.editingModule.set(mod);
    this.form = {
      title: mod.title,
      description: mod.description || '',
      thumbnail: mod.thumbnail || '',
      is_sequential: !!mod.is_sequential,
      is_published: !!mod.is_published,
    };
    this.formError = false;
    this.showModal.set(true);
  }

  closeModal() { this.showModal.set(false); }

  saveModule() {
    this.formError = !this.form.title.trim();
    if (this.formError) return;

    const payload: Partial<Module> = {
      title: this.form.title.trim(),
      description: this.form.description || null,
      thumbnail: this.form.thumbnail || null,
      is_sequential: this.form.is_sequential,
      is_published: this.form.is_published,
    };

    const editing = this.editingModule();
    this.saving.set(true);

    if (editing) {
      this.moduleService.update(editing.id, payload).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.SUCCESS_UPDATE'));
          this.loadModules();
        },
        error: (err) => {
          this.saving.set(false);
          this.showToast(err.error ? JSON.stringify(err.error) : this.tr.translate('TEACHER.ERROR_SAVE'), true);
        }
      });
    } else {
      const teacherId = this.auth.teacher()?.id;
      if (!teacherId) {
        this.saving.set(false);
        this.showToast("Foydalanuvchi ma'lumoti yuklanmagan. Sahifani yangilang.", true);
        return;
      }
      this.moduleService.create({ ...payload, teacher: teacherId }).subscribe({
        next: () => {
          this.saving.set(false);
          this.closeModal();
          this.showToast(this.tr.translate('TEACHER.SUCCESS_CREATE'));
          this.loadModules();
        },
        error: (err) => {
          this.saving.set(false);
          this.showToast(err.error ? JSON.stringify(err.error) : this.tr.translate('TEACHER.ERROR_CREATE'), true);
        }
      });
    }
  }

  deleteModule(mod: Module) {
    if (!confirm(this.tr.translate('TEACHER.CONFIRM_DELETE').replace('%s', mod.title))) return;
    this.moduleService.delete(mod.id).subscribe({
      next: () => { this.showToast(this.tr.translate('TEACHER.SUCCESS_DELETE')); this.loadModules(); },
      error: () => this.showToast(this.tr.translate('TEACHER.ERROR_DELETE'), true)
    });
  }

  handleImgError(event: Event) {
    (event.target as HTMLImageElement).style.display = 'none';
  }

  private showToast(msg: string, isError = false) {
    this.toast.set(msg);
    this.toastError.set(isError);
    setTimeout(() => this.toast.set(''), 3000);
  }
}
