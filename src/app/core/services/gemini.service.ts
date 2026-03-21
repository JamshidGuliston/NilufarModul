import { Injectable } from '@angular/core';
import { Observable, from, catchError, of, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ShortAnswerGrade {
  score: 0 | 0.5 | 1;
  feedback: string;
}

export interface EssayGrade {
  intro: 0 | 0.5 | 1;
  body1: 0 | 0.5 | 1;
  body2: 0 | 0.5 | 1;
  conclusion: 0 | 0.5 | 1;
  total: number; // 0–4
  feedback: string;
}

@Injectable({ providedIn: 'root' })
export class GeminiService {
  private get url() {
    return `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${environment.geminiApiKey}`;
  }

  gradeShortAnswer(
    questionText: string,
    studentAnswer: string,
    correctHint?: string
  ): Observable<ShortAnswerGrade> {
    const prompt = `Siz tajribali AI baholash mutaxassisi (AI grading specialist) va til o'qituvchisiz. O'quvchining qisqa javobini baholang.

Topshiriq / Savol: ${questionText}
${correctHint ? `Kutilayotgan javob (kalit): ${correctHint}` : ''}
O'quvchi javobi: "${studentAnswer}"

QAT'IY BAHOLASH MEZONI:
1. Agar javob tasodifiy harflar (jibberish), savolga umuman aloqasi yo'q bo'lsa yoki bo'sh bo'lsa -> score: 0
2. Agar javobda ozgina to'g'ri fikr bo'lsa-yu, ammo xatoliklar ko'p yoki to'liq bo'lmasa -> score: 0.5
3. Agar javob aniq va to'g'ri bo'lsa -> score: 1

Sizning vazifangiz shunchaki baho qo'yish emas, balki foydali va tushunarli feedback (qayta aloqa) berishdir.
Feedback o'zbek tilida bo'lishi, nega bunday baho qo'yilgani va xatosi (agar bo'lsa) qanday to'g'irlanishi haqida aniq ko'rsatma berishi kerak.

Quyidagi JSON formatida javob bering:
{
  "score": <0, 0.5 yoki 1>,
  "feedback": "<2-3 ta gapdan iborat izoh va maslahat>"
}`;

    return this.callGemini(prompt).pipe(
      map(text => {
        const json = this.extractJson(text);
        const raw = Number(json.score);
        const score = ([0, 0.5, 1].includes(raw) ? raw : 0) as 0 | 0.5 | 1;
        return { score, feedback: String(json.feedback || '') };
      }),
      catchError(() => of({ score: 0 as 0 | 0.5 | 1, feedback: 'AI baholashda xatolik' }))
    );
  }

  gradeEssay(
    questionText: string,
    studentAnswer: string
  ): Observable<EssayGrade> {
    const prompt = `Siz malakali AI insho tekshiruvchi mutaxassissiz. O'quvchining yozgan inshosi (yoki matni)ni kesimlarga bo'lib baholang.

Topshiriq / Mavzu: ${questionText}

O'quvchi javobi:
"""
${studentAnswer}
"""

Agar butun matn tasodifiy harflar, mantiqsiz so'zlar yoki mavzudan umuman tashqarida bo'lsa, barcha qismlarga 0 bering.

Har bir qismni qat'iy baholang:
- intro (Kirish): 0 = yo'q/mantiqsiz, 0.5 = bor lekin zaif, 1 = aniq va samarali
- body1 (Asosiy qism 1): 0 = yo'q/mantiqsiz, 0.5 = bor lekin rivojlanmagan, 1 = yaxshi dalillangan
- body2 (Asosiy qism 2): 0 = yo'q/mantiqsiz, 0.5 = bor lekin rivojlanmagan, 1 = yaxshi dalillangan
- conclusion (Xulosa): 0 = yo'q/mantiqsiz, 0.5 = bor lekin zaif, 1 = kuchli va xulosalangan

Feedback o'zbek tilida yozilsin. Nima yaxshi chiqqani, qanday xatolar borligi va qanday qilib yaxshilash mumkinligi haqida maslahat bering.

Quyidagi JSON formatida javob bering:
{
  "intro": <0, 0.5, 1>,
  "body1": <0, 0.5, 1>,
  "body2": <0, 0.5, 1>,
  "conclusion": <0, 0.5, 1>,
  "feedback": "<matnli izoh va maslahat>"
}`;

    return this.callGemini(prompt).pipe(
      map(text => {
        const json = this.extractJson(text);
        const toScore = (v: any): 0 | 0.5 | 1 => {
          const n = Number(v);
          return ([0, 0.5, 1].includes(n) ? n : 0) as 0 | 0.5 | 1;
        };
        const intro = toScore(json.intro);
        const body1 = toScore(json.body1);
        const body2 = toScore(json.body2);
        const conclusion = toScore(json.conclusion);
        return {
          intro, body1, body2, conclusion,
          total: intro + body1 + body2 + conclusion,
          feedback: String(json.feedback || '')
        };
      }),
      catchError(() => of({
        intro: 0 as 0 | 0.5 | 1, body1: 0 as 0 | 0.5 | 1,
        body2: 0 as 0 | 0.5 | 1, conclusion: 0 as 0 | 0.5 | 1,
        total: 0, feedback: 'AI baholashda xatolik'
      }))
    );
  }

  private callGemini(prompt: string): Observable<string> {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 2048 }
    });
    return from(
      fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer',
        body
      }).then(r => r.json()).then(res => {
        const text = res?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
        console.log('[Gemini raw]', text);
        return text;
      })
    ).pipe(
      catchError(err => {
        console.error('Gemini xatosi:', err);
        return of('{}');
      })
    );
  }

  private extractJson(text: string): any {
    try {
      // Try direct parse first (JSON mode)
      return JSON.parse(text.trim());
    } catch {
      try {
        // Extract from markdown code block or raw text
        const match = text.match(/```(?:json)?\s*([\s\S]*?)```/) || text.match(/(\{[\s\S]*\})/);
        const raw = match ? (match[1] || match[0]) : null;
        return raw ? JSON.parse(raw.trim()) : {};
      } catch {
        console.error('[Gemini] JSON parse xatoligi:', text);
        return {};
      }
    }
  }
}
