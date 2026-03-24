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
    return `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${environment.geminiApiKey}`;
  }

  gradeShortAnswer(
    questionText: string,
    studentAnswer: string,
    correctHint?: string
  ): Observable<ShortAnswerGrade> {
    const prompt = `You are an experienced AI grading specialist and language teacher. Evaluate the student's short answer.

Question: ${questionText}
${correctHint ? `Expected answer (key): ${correctHint}` : ''}
Student's answer: "${studentAnswer}"

STRICT GRADING CRITERIA:
1. If the answer is random characters (jibberish), completely unrelated to the question, or empty -> score: 0
2. If the answer contains some correct ideas but has many errors or is incomplete -> score: 0.5
3. If the answer is clear and correct -> score: 1

Your task is not just to assign a score, but to provide useful and clear feedback in English.
The feedback must explain why this score was given and, if there are mistakes, provide specific guidance on how to correct them.

Respond in the following JSON format:
{
  "score": <0, 0.5 or 1>,
  "feedback": "<2-3 sentence explanation and advice>"
}`;

    return this.callGemini(prompt).pipe(
      map(text => {
        const json = this.extractJson(text);
        const raw = Number(json.score);
        const score = ([0, 0.5, 1].includes(raw) ? raw : 0) as 0 | 0.5 | 1;
        return { score, feedback: String(json.feedback || '') };
      }),
      catchError(() => of({ score: 0 as 0 | 0.5 | 1, feedback: 'AI grading error' }))
    );
  }

  gradeEssay(
    questionText: string,
    studentAnswer: string
  ): Observable<EssayGrade> {
    const prompt = `You are a skilled AI essay grader. Evaluate the student's essay (or written response) by breaking it into sections.

Assignment / Topic: ${questionText}

Student's response:
"""
${studentAnswer}
"""

If the entire text consists of random characters, nonsensical words, or is completely off-topic, give 0 to all sections.

Grade each section strictly:
- intro (Introduction): 0 = absent/incoherent, 0.5 = present but weak, 1 = clear and effective
- body1 (Main body 1): 0 = absent/incoherent, 0.5 = present but underdeveloped, 1 = well-argued
- body2 (Main body 2): 0 = absent/incoherent, 0.5 = present but underdeveloped, 1 = well-argued
- conclusion (Conclusion): 0 = absent/incoherent, 0.5 = present but weak, 1 = strong and conclusive

Write the feedback in English. Mention what was done well, what errors were found, and how the student can improve.

Respond in the following JSON format:
{
  "intro": <0, 0.5, or 1>,
  "body1": <0, 0.5, or 1>,
  "body2": <0, 0.5, or 1>,
  "conclusion": <0, 0.5, or 1>,
  "feedback": "<textual explanation and advice>"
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
        total: 0, feedback: 'AI grading error'
      }))
    );
  }

  private callGemini(prompt: string): Observable<string> {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
    return from(
      fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        referrerPolicy: 'no-referrer',
        body
      }).then(r => r.json()).then(res => {
        const parts: any[] = res?.candidates?.[0]?.content?.parts || [];
        const textPart = parts.find((p: any) => !p.thought);
        const text = textPart?.text || '{}';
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
