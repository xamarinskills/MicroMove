import { Router, Request, Response, NextFunction } from 'express';
import { body } from 'express-validator';
import { success, error, ErrorCodes } from '@/utils/response';
import { requireAuth } from '@/middleware/auth';
import { writeLimiter } from '@/middleware/rateLimiter';
import { handleValidationErrors } from '@/middleware/validate';
import { logger } from '@/utils/logger';

const router = Router();

// Per-user AI cooldown map: userId → last call timestamp (ms)
// Prevents flooding Gemini at more than 1 call per 4 seconds per user
const aiCooldowns = new Map<string, number>();
const AI_COOLDOWN_MS = 4000;

/**
 * POST /api/ai/posture-check
 *
 * Server-side proxy to Gemini 2.0 Flash for posture coaching.
 * The Gemini API key NEVER leaves the server.
 *
 * Input:  { image_base64: string, exercise: { name, category, pain_areas } }
 * Output: { coaching_text: string }
 */
router.post(
  '/posture-check',
  writeLimiter,
  requireAuth,
  [
    body('image_base64')
      .isString()
      .notEmpty()
      .withMessage('image_base64 is required'),
    body('exercise.name')
      .isString()
      .notEmpty()
      .withMessage('exercise.name is required'),
  ],
  handleValidationErrors,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const userId = req.user!.id;

      // ── Per-user cooldown: max 1 call per 4 seconds ──────────────────────
      const lastCall = aiCooldowns.get(userId) ?? 0;
      const now = Date.now();
      if (now - lastCall < AI_COOLDOWN_MS) {
        return error(
          res,
          'Please wait a moment before requesting another posture check.',
          429,
          ErrorCodes.RATE_LIMITED,
        );
      }
      aiCooldowns.set(userId, now);

      const { image_base64, exercise } = req.body as {
        image_base64: string;
        exercise: {
          name: string;
          category?: string;
          pain_areas?: string[];
          phase?: string;
          current_step?: string;
        };
      };

      const geminiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
      if (!geminiKey) {
        logger.error('GEMINI_API_KEY not configured in server environment');
        return error(
          res,
          'AI coaching is temporarily unavailable.',
          503,
          ErrorCodes.INTERNAL_ERROR,
        );
      }

      // ── Build Gemini request ─────────────────────────────────────────────
      const systemInstruction =
        'You are a friendly wellness coach for desk workers in the MicroMove app. ' +
        'Keep all responses under 25 words. Be encouraging, never alarming. ' +
        'Focus only on posture and body position corrections. ' +
        'If the user is in a good, centered, visible posture and ready to perform the exercise, ' +
        'you MUST end your message with the exact word "READY" in all-caps.';

      let userPrompt = `User is doing the exercise "${exercise.name}"` +
        (exercise.category ? ` (${exercise.category})` : '') +
        (exercise.pain_areas?.length ? `. Pain areas: ${exercise.pain_areas.join(', ')}.` : '.');

      if (exercise.phase === 'readiness') {
        userPrompt += ' They are in the starting readiness check. Analyze their posture in this image in relation to the starting position for the exercise. Tell them ONE specific thing to adjust, or if their posture looks correct, say they look ready and output "READY" at the end.';
      } else {
        userPrompt += ` They are currently performing this active step: "${exercise.current_step || 'performing exercise'}". Analyze their posture in this image in relation to this active step, and tell them ONE specific thing to adjust to maintain correct form.`;
      }

      const geminiPayload = {
        system_instruction: { parts: [{ text: systemInstruction }] },
        contents: [
          {
            role: 'user',
            parts: [
              {
                inline_data: {
                  mime_type: 'image/jpeg',
                  data: image_base64,
                },
              },
              { text: userPrompt },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.4,
          maxOutputTokens: 60,
          topP: 0.9,
        },
      };

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${geminiKey}`;

      const geminiRes = await fetch(geminiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geminiPayload),
      });

      if (!geminiRes.ok) {
        const errText = await geminiRes.text();
        logger.error('Gemini API error', { status: geminiRes.status, body: errText });
        return error(
          res,
          'AI coaching is temporarily unavailable. Please try again.',
          502,
          ErrorCodes.INTERNAL_ERROR,
        );
      }

      const geminiData = await geminiRes.json() as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const coachingText =
        geminiData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ??
        "You're looking good! Let's start when you're ready.";

      return success(res, { coaching_text: coachingText }, 'AI coaching retrieved successfully');
    } catch (err) {
      return next(err);
    }
  },
);

export default router;
