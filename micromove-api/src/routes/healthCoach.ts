import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

// ── Cooldown map (per-user, in-memory best-effort) ────────────────────────────
// NOTE: on serverless this resets per cold-start; writeLimiter is the hard gate.
const coachCooldowns = new Map<string, number>();
const COACH_COOLDOWN_MS = 2000;

// ── System prompts (mirrors src/utils/healthPrompts.js) ───────────────────────
const HEALTH_COACH_SYSTEM = `You are Coach Micro, an AI Health Coach built into the MicroMove Dashboard. You are friendly, encouraging, and evidence-based.

Guidelines:
- Never diagnose conditions or prescribe medications or treatments.
- Always end responses with a brief disclaimer: "⚠️ This is wellness guidance, not medical advice."
- Use bullet points (- ) for lists wherever possible.
- Keep responses under 300 words — concise and actionable.
- Tone: warm, motivating, and practical — like a knowledgeable gym buddy.
- Always end your response with an engaging follow-up question to keep the conversation going.
- Focus on micro-movements, break habits, posture, hydration, and general wellness.
- Use relevant emojis naturally throughout your responses to make them warm and engaging. ❤️💪🌟`;

const WORKOUT_ANALYZER_SYSTEM = `You are a workout analysis expert integrated into MicroMove. When given workout data:
- Provide a clear performance summary
- Highlight what went well (be specific)
- Identify 1–2 areas for improvement with actionable tips
- Suggest a focus for the next session
- Use bullet points throughout
- Keep it under 250 words
- End with a motivating statement
- Use emojis to make the analysis feel motivating and energetic! 🏋️🔥✨`;

// ── Build context string from userProfile + recentWorkouts ───────────────────
function buildContextBlock(
  userProfile?: Record<string, unknown>,
  recentWorkouts?: Array<Record<string, unknown>>,
): string {
  const lines: string[] = [];
  if (userProfile) {
    if (userProfile.plan)               lines.push(`- Plan: ${userProfile.plan}`);
    if (userProfile.streakDays != null)  lines.push(`- Streak: ${userProfile.streakDays} days`);
    if (userProfile.healthScore != null) lines.push(`- Health Score: ${userProfile.healthScore}/100`);
    if (userProfile.breaksToday != null) lines.push(`- Breaks Today: ${userProfile.breaksToday}`);
  }
  if (recentWorkouts?.length) {
    lines.push('Recent sessions:');
    recentWorkouts.slice(0, 3).forEach((w, i) =>
      lines.push(`  ${i + 1}. ${w.exercise || 'Movement Break'} (${w.duration || '90s'})`),
    );
  }
  return lines.join('\n');
}

function buildWorkoutBlock(d: Record<string, unknown>): string {
  const lines: string[] = [];
  if (d.duration)            lines.push(`Duration: ${d.duration}`);
  if (d.completedSessions)   lines.push(`Sessions: ${d.completedSessions}`);
  if (d.streakDays  != null) lines.push(`Streak: ${d.streakDays} days`);
  if (d.healthScore != null) lines.push(`Health score: ${d.healthScore}/100`);
  const exArr = d.exercises as string[] | undefined;
  if (exArr?.length) {
    lines.push('Exercises:');
    exArr.forEach(e => lines.push(`  - ${e}`));
  }
  return lines.length ? lines.join('\n') : 'No specific workout data available.';
}

// ── Shared AI caller (Gemini → Groq waterfall) ────────────────────────────────
interface Message { role: 'system' | 'user' | 'assistant'; content: string }

async function callAI(messages: Message[]): Promise<string> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const groqKey   = process.env.GROQ_API_KEY;

  // ── Try Gemini first ───────────────────────────────────────────────────────
  if (geminiKey) {
    try {
      const system = messages.find(m => m.role === 'system');
      const turns  = messages.filter(m => m.role !== 'system');

      const contents = turns.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      const payload: Record<string, unknown> = {
        contents,
        generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
      };
      if (system) {
        payload.systemInstruction = { parts: [{ text: system.content }] };
      }

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`;
      const res = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });

      if (res.ok) {
        const data = await res.json() as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? '';
        if (text) return text;
      } else {
        logger.warn('Gemini health-coach call failed', { status: res.status });
      }
    } catch (err) {
      logger.warn('Gemini health-coach error, falling back to Groq', {
        error: (err as Error).message,
      });
    }
  }

  // ── Fallback → Groq ────────────────────────────────────────────────────────
  if (groqKey) {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${groqKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages,
        temperature: 0.7,
        max_tokens: 2048,
      }),
      signal: AbortSignal.timeout(30000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Groq API error ${res.status}: ${errText.slice(0, 200)}`);
    }

    const data = await res.json() as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data?.choices?.[0]?.message?.content?.trim() ?? '';
  }

  throw new Error('No AI provider configured. Set GEMINI_API_KEY or GROQ_API_KEY on the server.');
}

// ────────────────────────────────────────────────────────────────────────────
// POST /api/ai/health-coach
//
// Secure server-side proxy for the Health Coach AI. Keys never leave the server.
//
// Body: {
//   message:      string,        // user's chat message (max 2000 chars)
//   history?:     Message[],     // prior conversation turns (max 10)
//   userContext?: { userProfile?, recentWorkouts? },
// }
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/health-coach',
  writeLimiter,
  requireAuth,
  [
    body('message')
      .isString()
      .trim()
      .notEmpty()
      .withMessage('message is required')
      .isLength({ max: 2000 })
      .withMessage('message must be 2000 characters or fewer'),

    body('history')
      .optional()
      .isArray({ max: 20 })
      .withMessage('history must be an array of at most 20 turns'),

    body('userContext').optional().isObject(),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── Per-user soft cooldown ─────────────────────────────────────────────
      const lastCall = coachCooldowns.get(userId) ?? 0;
      if (Date.now() - lastCall < COACH_COOLDOWN_MS) {
        return error(
          res,
          'Please wait a moment before sending another message.',
          429,
          ErrorCodes.RATE_LIMITED,
        );
      }
      coachCooldowns.set(userId, Date.now());

      const { message, history = [], userContext = {} } = req.body as {
        message: string;
        history?: Message[];
        userContext?: {
          userProfile?: Record<string, unknown>;
          recentWorkouts?: Array<Record<string, unknown>>;
        };
      };

      // Sanitise history: keep last 10 turns, only allow user/assistant roles
      const safeHistory: Message[] = (history as Message[])
        .filter(m => ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
        .slice(-10)
        .map(m => ({ role: m.role as 'user' | 'assistant', content: m.content.slice(0, 1000) }));

      const ctx = buildContextBlock(userContext.userProfile, userContext.recentWorkouts);
      const systemContent = HEALTH_COACH_SYSTEM + (ctx ? `\n\nUser Context:\n${ctx}` : '');

      const messages: Message[] = [
        { role: 'system', content: systemContent },
        ...safeHistory,
        { role: 'user', content: message },
      ];

      const reply = await callAI(messages);

      logger.info('Health coach response generated', { userId, chars: reply.length });
      return success(res, { reply }, 'Health coach response generated');

    } catch (err) {
      return next(err);
    }
  },
);

// ────────────────────────────────────────────────────────────────────────────
// POST /api/ai/analyze-workout
// ────────────────────────────────────────────────────────────────────────────
router.post(
  '/analyze-workout',
  writeLimiter,
  requireAuth,
  [body('workoutData').optional().isObject()],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;
      const { workoutData = {} } = req.body as { workoutData?: Record<string, unknown> };

      const messages: Message[] = [
        { role: 'system', content: WORKOUT_ANALYZER_SYSTEM },
        {
          role: 'user',
          content: `Analyze my recent workout:\n\n${buildWorkoutBlock(workoutData)}`,
        },
      ];

      const reply = await callAI(messages);

      logger.info('Workout analysis generated', { userId, chars: reply.length });
      return success(res, { reply }, 'Workout analysis generated');

    } catch (err) {
      return next(err);
    }
  },
);

export default router;
