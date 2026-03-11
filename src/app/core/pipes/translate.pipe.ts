import { Pipe, PipeTransform, inject, ChangeDetectorRef, effect } from '@angular/core';
import { TranslationService } from '../services/translation.service';

@Pipe({
    name: 'translate',
    standalone: true,
    pure: false
})
export class TranslatePipe implements PipeTransform {
    private translationService = inject(TranslationService);
    private cdr = inject(ChangeDetectorRef);

    constructor() {
        effect(() => {
            this.translationService.currentLang(); // subscribe to changes
            this.cdr.markForCheck();
        });
    }

    transform(key: string): string {
        return this.translationService.translate(key);
    }
}
