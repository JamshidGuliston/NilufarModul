import {
  Component, Input, Output, EventEmitter,
  ViewChild, ElementRef, AfterViewInit, OnChanges, SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-rich-text',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="rte" [class.focused]="focused">

      <!-- Toolbar -->
      <div class="toolbar" (mousedown)="preventBlur($event)">

        <!-- Text formatting -->
        <button class="tb" [class.on]="st.bold"          (click)="exec('bold')"          title="Qalin (Ctrl+B)"><b>B</b></button>
        <button class="tb" [class.on]="st.italic"        (click)="exec('italic')"        title="Kursiv (Ctrl+I)"><i>I</i></button>
        <button class="tb" [class.on]="st.underline"     (click)="exec('underline')"     title="Tagchiziqli (Ctrl+U)"><u>U</u></button>
        <button class="tb" [class.on]="st.strike"        (click)="exec('strikeThrough')" title="Chizilgan"><s>S</s></button>

        <span class="sep"></span>

        <!-- Headings -->
        <button class="tb tb-text" (click)="fmtBlock('h2')"  title="Sarlavha 2">H2</button>
        <button class="tb tb-text" (click)="fmtBlock('h3')"  title="Sarlavha 3">H3</button>
        <button class="tb tb-text" (click)="fmtBlock('p')"   title="Oddiy matn">P</button>

        <span class="sep"></span>

        <!-- Lists -->
        <button class="tb" [class.on]="st.ul" (click)="exec('insertUnorderedList')" title="Ro'yxat">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="9" y1="6" x2="21" y2="6"/><line x1="9" y1="12" x2="21" y2="12"/><line x1="9" y1="18" x2="21" y2="18"/>
            <circle cx="3.5" cy="6"  r="1.5" fill="currentColor" stroke="none"/>
            <circle cx="3.5" cy="12" r="1.5" fill="currentColor" stroke="none"/>
            <circle cx="3.5" cy="18" r="1.5" fill="currentColor" stroke="none"/>
          </svg>
        </button>
        <button class="tb" [class.on]="st.ol" (click)="exec('insertOrderedList')" title="Raqamli ro'yxat">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="10" y1="6"  x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/>
            <text x="1" y="9"  font-size="7" fill="currentColor" stroke="none">1.</text>
            <text x="1" y="15" font-size="7" fill="currentColor" stroke="none">2.</text>
            <text x="1" y="21" font-size="7" fill="currentColor" stroke="none">3.</text>
          </svg>
        </button>

        <span class="sep"></span>

        <!-- Alignment -->
        <button class="tb" (click)="exec('justifyLeft')"   title="Chap">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="14" y2="12"/><line x1="3" y1="18" x2="17" y2="18"/>
          </svg>
        </button>
        <button class="tb" (click)="exec('justifyCenter')" title="Markazda">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/>
          </svg>
        </button>
        <button class="tb" (click)="exec('justifyRight')"  title="O'ng">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <line x1="3" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="7" y1="18" x2="21" y2="18"/>
          </svg>
        </button>

        <span class="sep"></span>

        <!-- Link -->
        <button class="tb" (click)="insertLink()" title="Havola qo'shish">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
          </svg>
        </button>

        <!-- Clear format -->
        <button class="tb tb-clear" (click)="exec('removeFormat')" title="Formatlashni tozalash">✕</button>
      </div>

      <!-- Editable area -->
      <div
        #editor
        class="editor"
        contenteditable="true"
        [style.min-height]="minHeight"
        (focus)="focused = true"
        (blur)="focused = false; onInput()"
        (input)="onInput()"
        (keydown)="onKeydown($event)"
        (mouseup)="syncStates()"
        (keyup)="syncStates()"
      ></div>

      <!-- Placeholder -->
      @if (isEmpty) {
        <div class="placeholder">{{ placeholder }}</div>
      }

      <!-- Word count -->
      @if (showWordCount) {
        <div class="word-count">{{ wordCount }} so'z</div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; }

    .rte {
      border: 1.5px solid #e5e7eb;
      border-radius: 10px;
      overflow: hidden;
      background: white;
      transition: border-color 0.2s, box-shadow 0.2s;
      position: relative;
    }
    .rte.focused {
      border-color: #6366f1;
      box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
    }

    /* Toolbar */
    .toolbar {
      display: flex;
      align-items: center;
      gap: 2px;
      padding: 5px 8px;
      background: #f8fafc;
      border-bottom: 1px solid #e5e7eb;
      flex-wrap: wrap;
      user-select: none;
    }

    .tb {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 28px;
      height: 28px;
      padding: 0 5px;
      background: none;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      color: #374151;
      font-family: inherit;
      font-size: 0.875rem;
      line-height: 1;
      transition: background 0.12s, color 0.12s;
    }
    .tb:hover { background: #e0e7ff; color: #4338ca; }
    .tb.on    { background: #e0e7ff; color: #4338ca; }
    .tb-text  { font-size: 0.75rem; font-weight: 700; letter-spacing: -0.3px; }
    .tb-clear { font-size: 0.75rem; color: #9ca3af; }
    .tb-clear:hover { color: #ef4444; background: #fef2f2; }

    .sep {
      width: 1px;
      height: 20px;
      background: #e5e7eb;
      margin: 0 3px;
      flex-shrink: 0;
    }

    /* Editor */
    .editor {
      padding: 12px 14px;
      outline: none;
      font-size: 0.9rem;
      line-height: 1.7;
      color: #111827;
      font-family: inherit;
      word-break: break-word;
    }
    .editor h2 { font-size: 1.25rem; font-weight: 700; margin: 0.4em 0; color: #111827; }
    .editor h3 { font-size: 1.05rem; font-weight: 600; margin: 0.35em 0; color: #1f2937; }
    .editor ul { margin: 0.3em 0; padding-left: 1.5em; }
    .editor ol { margin: 0.3em 0; padding-left: 1.5em; }
    .editor li { margin: 0.15em 0; }
    .editor a  { color: #6366f1; text-decoration: underline; }
    .editor blockquote {
      border-left: 3px solid #6366f1;
      padding-left: 12px;
      color: #6b7280;
      margin: 0.4em 0;
      font-style: italic;
    }
    .editor p { margin: 0; }

    /* Placeholder */
    .placeholder {
      position: absolute;
      top: 45px;
      left: 14px;
      color: #9ca3af;
      font-size: 0.875rem;
      pointer-events: none;
    }

    /* Word count */
    .word-count {
      padding: 3px 12px;
      font-size: 0.72rem;
      color: #9ca3af;
      text-align: right;
      background: #f8fafc;
      border-top: 1px solid #f3f4f6;
    }
  `]
})
export class RichTextEditorComponent implements AfterViewInit, OnChanges {
  @Input() value = '';
  @Input() placeholder = 'Matn kiriting...';
  @Input() minHeight = '120px';
  @Input() showWordCount = false;
  @Output() valueChange = new EventEmitter<string>();

  @ViewChild('editor') editorRef!: ElementRef<HTMLDivElement>;

  focused = false;
  isEmpty = true;
  wordCount = 0;

  st = {
    bold: false, italic: false, underline: false,
    strike: false, ul: false, ol: false,
  };

  private lastExternal = '';

  ngAfterViewInit() {
    const el = this.editorRef.nativeElement;
    el.innerHTML = this.value || '';
    this.lastExternal = this.value || '';
    this.syncEmpty();
    this.syncWordCount();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['value'] && this.editorRef) {
      const newVal = changes['value'].currentValue || '';
      if (newVal !== this.lastExternal) {
        this.editorRef.nativeElement.innerHTML = newVal;
        this.lastExternal = newVal;
        this.syncEmpty();
        this.syncWordCount();
      }
    }
  }

  preventBlur(e: MouseEvent) {
    e.preventDefault(); // editor fokusini saqlab qoladi
  }

  exec(command: string, value?: string) {
    document.execCommand(command, false, value);
    this.editorRef.nativeElement.focus();
    this.onInput();
    this.syncStates();
  }

  fmtBlock(tag: string) {
    document.execCommand('formatBlock', false, tag);
    this.editorRef.nativeElement.focus();
    this.onInput();
  }

  insertLink() {
    const url = prompt('Havola URL manzilini kiriting:');
    if (url?.trim()) {
      this.exec('createLink', url.trim());
    }
    this.editorRef.nativeElement.focus();
  }

  onInput() {
    const el = this.editorRef.nativeElement;
    const html = el.innerHTML;
    const cleaned = html === '<br>' ? '' : html;
    this.lastExternal = cleaned;
    this.valueChange.emit(cleaned);
    this.syncEmpty();
    this.syncWordCount();
  }

  onKeydown(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b': e.preventDefault(); this.exec('bold');      break;
        case 'i': e.preventDefault(); this.exec('italic');    break;
        case 'u': e.preventDefault(); this.exec('underline'); break;
      }
    }
  }

  syncStates() {
    try {
      this.st = {
        bold:    document.queryCommandState('bold'),
        italic:  document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        strike:  document.queryCommandState('strikeThrough'),
        ul:      document.queryCommandState('insertUnorderedList'),
        ol:      document.queryCommandState('insertOrderedList'),
      };
    } catch { /* ignore */ }
  }

  private syncEmpty() {
    const el = this.editorRef?.nativeElement;
    if (!el) return;
    const text = el.textContent || '';
    this.isEmpty = !text.trim() && !(el.innerHTML || '').includes('<img');
  }

  private syncWordCount() {
    const text = this.editorRef?.nativeElement.textContent || '';
    this.wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  }
}
