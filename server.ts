import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  DIAGNOSTIC_CTEST_BLANKS,
  DIAGNOSTIC_READING_PASSAGE_FULL,
  DIAGNOSTIC_READING_QUESTIONS,
  DIAGNOSTIC_WORDS,
  DIAGNOSTIC_WRITING_PROMPT,
} from './src/lib/diagnosticData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' },
  },
});

const EVALUATION_SCHEMA = {
  type: 'object',
  properties: {
    estimatedScore: { type: 'integer', minimum: 10, maximum: 160 },
    cefr: { type: 'string', enum: ['A2', 'B1', 'B2', 'C1', 'C2'] },
    literacy: { type: 'integer', minimum: 10, maximum: 160 },
    comprehension: { type: 'integer', minimum: 10, maximum: 160 },
    conversation: { type: 'integer', minimum: 10, maximum: 160 },
    production: { type: 'integer', minimum: 10, maximum: 160 },
    writingDetScore: { type: 'integer', minimum: 10, maximum: 160 },
    writingFeedback: { type: 'string' },
    strengths: {
      type: 'array',
      items: { type: 'string' },
    },
    weaknesses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          area: { type: 'string' },
          detail: { type: 'string' },
          fix: { type: 'string' },
          skillKey: {
            type: 'string',
            enum: [
              'fill_blanks',
              'read_select',
              'interactive_reading',
              'write_photo',
              'writing_sample',
              'speak_prompt',
              'listen_type',
              'vocabulary',
            ],
          },
        },
        required: ['area', 'detail', 'fix', 'skillKey'],
      },
    },
    planSummary: { type: 'string' },
    studyBlocks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string' },
          focus: { type: 'string' },
          videoSkillKey: {
            type: 'string',
            enum: [
              'fill_blanks',
              'read_select',
              'interactive_reading',
              'write_photo',
              'writing_sample',
              'speak_prompt',
              'listen_type',
              'vocabulary',
            ],
          },
          videoWhy: { type: 'string' },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                minutes: { type: 'integer', minimum: 5, maximum: 180 },
                title: { type: 'string' },
                detail: { type: 'string' },
                skillKey: {
                  type: 'string',
                  enum: [
                    'fill_blanks',
                    'read_select',
                    'interactive_reading',
                    'write_photo',
                    'writing_sample',
                    'speak_prompt',
                    'listen_type',
                    'vocabulary',
                  ],
                },
              },
              required: ['minutes', 'title', 'detail', 'skillKey'],
            },
          },
        },
        required: ['label', 'focus', 'videoSkillKey', 'videoWhy', 'tasks'],
      },
    },
  },
  required: [
    'estimatedScore',
    'cefr',
    'literacy',
    'comprehension',
    'conversation',
    'production',
    'writingDetScore',
    'writingFeedback',
    'strengths',
    'weaknesses',
    'planSummary',
    'studyBlocks',
  ],
};

function clampDet(val: unknown, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(160, Math.max(10, Math.round(n / 5) * 5));
}

async function runWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /\b(500|502|503|504|overloaded|timeout)\b/i.test(msg);
      if (!isTransient || attempt === retries) break;
      await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
    }
  }
  throw lastErr;
}

interface EvaluateBody {
  goals?: {
    targetScore?: number;
    remainingDays?: number;
    dailyHours?: number;
  };
  cTestAnswers?: Record<string, string>;
  selectedWords?: Record<string, boolean>;
  readingAnswers?: Record<string, number>;
  writingSample?: string;
}

function registerApiRoutes(app: express.Express) {
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/diagnostic/evaluate', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(500).json({
        error:
          'Gemini API key is not configured yet. Please check Settings > Secrets to verify your GEMINI_API_KEY.',
      });
      return;
    }

    const body = (req.body || {}) as EvaluateBody;
    const rawWriting = typeof body.writingSample === 'string' ? body.writingSample.trim() : '';
    if (rawWriting.length > 3000) {
      res.status(400).json({ error: 'Writing sample is too long (max 3000 characters).' });
      return;
    }

    const writingWordCount = rawWriting ? rawWriting.split(/\s+/).length : 0;
    if (writingWordCount < 8) {
      res.status(400).json({
        error: 'Please write at least 8 words in the Writing Sample before analyzing.',
      });
      return;
    }

    const targetScore = Math.min(160, Math.max(60, Number(body.goals?.targetScore) || 120));
    const remainingDays = Math.min(120, Math.max(3, Math.round(Number(body.goals?.remainingDays) || 21)));
    const dailyHours = Math.min(4, Math.max(0.5, Number(body.goals?.dailyHours) || 1));
    const dailyMinutes = Math.max(20, Math.round(dailyHours * 60));

    // Objective server-side grading for C-Test, Read & Select, Interactive Reading
    const cTestAnswers = body.cTestAnswers && typeof body.cTestAnswers === 'object' ? body.cTestAnswers : {};
    const cTestResults: Array<{ word: string; expected: string; typed: string; correct: boolean }> = [];
    const missedCTestWords: string[] = [];
    let cTestCorrect = 0;

    for (const blank of DIAGNOSTIC_CTEST_BLANKS) {
      const typed = typeof cTestAnswers[blank.id] === 'string' ? cTestAnswers[blank.id].trim().toLowerCase().slice(0, 20) : '';
      const correct = typed === blank.suffix.toLowerCase();
      if (correct) cTestCorrect += 1;
      else missedCTestWords.push(blank.fullWord);
      cTestResults.push({ word: blank.fullWord, expected: blank.suffix, typed, correct });
    }

    const selectedWords = body.selectedWords && typeof body.selectedWords === 'object' ? body.selectedWords : {};
    const missedSelectWords: string[] = [];
    let readSelectCorrect = 0;

    for (const item of DIAGNOSTIC_WORDS) {
      const picked = Boolean(selectedWords[item.word]);
      if (picked === item.isReal) readSelectCorrect += 1;
      else missedSelectWords.push(item.word);
    }

    const readingAnswers = body.readingAnswers && typeof body.readingAnswers === 'object' ? body.readingAnswers : {};
    let readingCorrect = 0;
    const readingResults = DIAGNOSTIC_READING_QUESTIONS.map((q) => {
      const chosen = typeof readingAnswers[q.id] === 'number' ? readingAnswers[q.id] : -1;
      const correct = chosen === q.correctIndex;
      if (correct) readingCorrect += 1;
      return { id: q.id, type: q.type, chosen, correctIndex: q.correctIndex, correct };
    });

    const planMode = remainingDays <= 14 ? 'day-by-day' : 'week-by-week';
    const targetBlockCount =
      remainingDays <= 14
        ? Math.min(7, remainingDays)
        : Math.min(6, Math.max(2, Math.ceil(remainingDays / 7)));

    const systemInstruction = `You are a Duolingo English Test (DET) Specialist and Diagnostic Evaluator.
Evaluate the student's 4-part DET diagnostic test objectively on the real DET 10–160 scale (multiples of 5).
Be honest and rigorous about spelling accuracy, grammar, vocabulary precision, sentence complexity, and task completion in the writing sample.
For "studyBlocks", generate exactly ${targetBlockCount} ${planMode} blocks matching their ${remainingDays} remaining days and ~${dailyMinutes} minutes/day.
Each block must specify the most relevant "videoSkillKey" matching the student's weaknesses (choose from: fill_blanks, read_select, interactive_reading, write_photo, writing_sample, speak_prompt, listen_type, vocabulary), a 1-sentence "videoWhy", and 2–3 concrete daily tasks whose minutes add up roughly to ${dailyMinutes}.
Keep every text item concise, specific, encouraging, and directly tied to the student's actual errors.`;

    const prompt = `Student Goals:
- Target DET Score: ${targetScore} / 160
- Remaining Days: ${remainingDays}
- Daily Study Time: ${dailyMinutes} min (${dailyHours} hrs/day)

Objective Diagnostic Results:
1. Read & Complete (C-Test): ${cTestCorrect} / ${DIAGNOSTIC_CTEST_BLANKS.length}
   Details: ${JSON.stringify(cTestResults)}
2. Read & Select (12 words: 7 real, 5 fake): ${readSelectCorrect} / ${DIAGNOSTIC_WORDS.length}
   Missed words (either missed real word or selected fake word): ${JSON.stringify(missedSelectWords)}
3. Interactive Reading (Passage: "${DIAGNOSTIC_READING_PASSAGE_FULL}"): ${readingCorrect} / ${DIAGNOSTIC_READING_QUESTIONS.length}
   Details: ${JSON.stringify(readingResults)}
4. Writing Sample (Prompt: "${DIAGNOSTIC_WRITING_PROMPT}", ${writingWordCount} words, spellcheck disabled):
"""
${rawWriting}
"""

Return the complete JSON assessment with calibrated DET score (10–160), CEFR level, Literacy / Comprehension / Conversation / Production subscores (note: Conversation estimated conservatively since this is a text diagnostic), 2–3 strengths, 3–4 prioritized weaknesses with exact fix tips and video skillKey, and ${targetBlockCount} actionable ${planMode} study blocks.`;

    try {
      const interaction = await runWithRetry(() =>
        ai.interactions.create({
          model: MODEL,
          input: prompt,
          system_instruction: systemInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: EVALUATION_SCHEMA,
          },
          store: false,
        })
      );

      const text = interaction.output_text;
      if (!text) {
        res.status(502).json({ error: 'Gemini returned an empty evaluation response. Please try again.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse the AI evaluation JSON. Please retry.' });
        return;
      }

      const overallMid = clampDet(parsed.estimatedScore, 100);
      const low = Math.max(10, overallMid - 5);
      const high = Math.min(160, overallMid + 5);

      const cefrRaw = String(parsed.cefr || '');
      const validCefr = ['A2', 'B1', 'B2', 'C1', 'C2'].includes(cefrRaw)
        ? cefrRaw
        : overallMid >= 135
          ? 'C2'
          : overallMid >= 115
            ? 'C1'
            : overallMid >= 90
              ? 'B2'
              : overallMid >= 60
                ? 'B1'
                : 'A2';

      res.json({
        overallMid,
        overallRange: `${low}–${high}`,
        cefr: validCefr,
        literacy: clampDet(parsed.literacy, overallMid),
        comprehension: clampDet(parsed.comprehension, overallMid),
        conversation: clampDet(parsed.conversation, overallMid),
        production: clampDet(parsed.production, overallMid),
        writingDetScore: clampDet(parsed.writingDetScore, overallMid),
        writingFeedback: String(parsed.writingFeedback || ''),
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).slice(0, 4) : [],
        weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses.slice(0, 4) : [],
        planSummary: String(parsed.planSummary || ''),
        studyBlocks: Array.isArray(parsed.studyBlocks) ? parsed.studyBlocks : [],
        cTestCorrect,
        cTestTotal: DIAGNOSTIC_CTEST_BLANKS.length,
        readSelectCorrect,
        readSelectTotal: DIAGNOSTIC_WORDS.length,
        readingCorrect,
        readingTotal: DIAGNOSTIC_READING_QUESTIONS.length,
        writingWordCount,
        missedCTestWords,
        missedSelectWords,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
      console.error('[/api/diagnostic/evaluate] Error:', message);
      if (/API_KEY_INVALID|PERMISSION_DENIED|UNAUTHENTICATED|403|401/i.test(message)) {
        res.status(401).json({
          error:
            'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429|quota/i.test(message)) {
        res.status(429).json({
          error: 'AI evaluation rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(502).json({
        error: `AI evaluation could not complete right now: ${message}`,
      });
    }
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  registerApiRoutes(app);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (req: Request, res: Response) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'API route not found' });
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VerbaPrep server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
