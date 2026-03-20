import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, catchError, of } from 'rxjs';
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
  private http = inject(HttpClient);
  private get url() {
    return `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-04-17:generateContent?key=${environment.geminiApiKey}`;
  }

  gradeShortAnswer(
    questionText: string,
    studentAnswer: string,
    correctHint?: string
  ): Observable<ShortAnswerGrade> {
    const prompt = `You are a strict English language teacher grading a student's short answer.

Question: ${questionText}
${correctHint ? `Expected answer / key: ${correctHint}` : ''}
Student answer: "${studentAnswer}"

STRICT scoring rules — apply these in order:
1. Score 0 immediately if the answer is: random characters, gibberish, keyboard mashing, a single irrelevant word, or completely unrelated to the question topic.
2. Score 0 if the answer is blank or just punctuation.
3. Score 0.5 if the answer shows the right general idea but is incomplete, vague, or has notable errors.
4. Score 1 ONLY if the answer is clearly correct and directly answers the question.

Be very strict: do NOT give credit for answers that merely look like words but show no understanding of the question.

Reply ONLY with valid JSON (no markdown):
{"score": 0 | 0.5 | 1, "feedback": "<2-3 sentences in Uzbek: explain why this score was given, what mistake was made (if any), and one piece of advice>"}`;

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
    const prompt = `You are a strict English essay grader. Grade each section of the student's essay.

Essay prompt / topic: ${questionText}
Student essay:
"""
${studentAnswer}
"""

If the entire essay is gibberish, random characters, or completely off-topic, give 0 for all sections.

Grade each section strictly:
- intro      (0 = missing/gibberish/off-topic, 0.5 = present but weak, 1 = clear & effective)
- body1      (0 = missing/gibberish/off-topic, 0.5 = present but underdeveloped, 1 = well-argued)
- body2      (0 = missing/gibberish/off-topic, 0.5 = present but underdeveloped, 1 = well-argued)
- conclusion (0 = missing/gibberish/off-topic, 0.5 = present but weak, 1 = strong & conclusive)

Reply ONLY with valid JSON (no markdown):
{"intro": 0|0.5|1, "body1": 0|0.5|1, "body2": 0|0.5|1, "conclusion": 0|0.5|1, "feedback": "<3-4 sentences in Uzbek: what was done well, what mistakes were made, and concrete advice for improvement>"}`;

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
    return this.http.post<any>(this.url, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.1, maxOutputTokens: 512 }
    }).pipe(
      map(res => res?.candidates?.[0]?.content?.parts?.[0]?.text || '{}'),
      catchError(() => of('{}'))
    );
  }

  private extractJson(text: string): any {
    try {
      const match = text.match(/\{[\s\S]*\}/);
      return match ? JSON.parse(match[0]) : {};
    } catch {
      return {};
    }
  }
}
