// src/services/ai/glmService.js
// Waterfall AI: Gemini Flash (Google) → Groq llama-3.3-70b
// Gemini API uses a unique request/response format — handled natively here.
// Exported as `glmService` to keep existing imports working.

import { AI_CONFIG } from '../../config/aiConfig.js';
import { SYSTEM_PROMPTS } from '../../utils/healthPrompts.js';
import { rateLimiter } from './rateLimiter.js';

// ── Error message map ────────────────────────────────────────────────────────
function humanError(status, body = '') {
  console.error(`[AI] HTTP ${status}`, body.slice(0, 300));

  if (status === 429 || body.includes('RESOURCE_EXHAUSTED')) {
    return '⏳ Rate limit reached — Groq backup kicking in...';
  }
  if (status === 401 || status === 403) {
    return '🔑 Authentication failed. Check your API key.';
  }
  if (status === 400) return '⚠️ Bad request. Please try again.';
  if (status >= 500) return '🔧 Server error. Please try again shortly.';
  return `⚠️ API error (HTTP ${status}).`;
}

// ── Gemini API helpers ───────────────────────────────────────────────────────
// Converts OpenAI-style messages → Gemini `contents` format
function toGeminiContents(messages) {
  const system = messages.find(m => m.role === 'system');
  const turns   = messages.filter(m => m.role !== 'system');

  const contents = turns.map(m => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  return { contents, system };
}

function geminiBody(messages, model, stream, opts = {}) {
  const { contents, system } = toGeminiContents(messages);

  const body = {
    contents,
    generationConfig: {
      temperature:     opts.temperature ?? AI_CONFIG.gemini.temperature,
      maxOutputTokens: opts.maxTokens   ?? AI_CONFIG.gemini.maxTokens,
    },
  };

  // Attach system instruction if present
  if (system) {
    body.systemInstruction = { parts: [{ text: system.content }] };
  }

  return JSON.stringify(body);
}

// ── Groq (OpenAI-compatible) body ────────────────────────────────────────────
function groqBody(messages, model, stream, opts = {}) {
  return JSON.stringify({
    model,
    messages,
    temperature: opts.temperature ?? AI_CONFIG.groq.temperature,
    max_tokens:  opts.maxTokens   ?? AI_CONFIG.groq.maxTokens,
    stream,
  });
}

// ── GLMService class ─────────────────────────────────────────────────────────
class GLMService {
  constructor() {
    // Keys have been moved to the backend (micromove-api).
    // glmService no longer reads VITE_GEMINI_API_KEY / VITE_GROQ_API_KEY
    // to prevent secret exposure in the browser bundle.
    // Direct AI calls (health-coach, analyze-workout) now go through
    // POST /api/ai/health-coach and POST /api/ai/analyze-workout.
    this.geminiKey = '';
    this.groqKey   = '';

    this.geminiModel = AI_CONFIG.gemini.defaultModel;
    this.groqModel   = AI_CONFIG.groq.defaultModel;
    this.maxRetries  = AI_CONFIG.rateLimit.maxRetries;
    this.retryDelay  = AI_CONFIG.rateLimit.retryDelay;
  }

  _hasGemini() { return !!this.geminiKey; }
  _hasGroq()   { return !!this.groqKey; }
  _sleep(ms)   { return new Promise(r => setTimeout(r, ms)); }

  // ── Non-streaming ──────────────────────────────────────────────────────────

  async chat(messages, options = {}) {
    // Try Gemini first
    if (this._hasGemini()) {
      try {
        const result = await this._geminiChat(messages, options);
        return result;
      } catch (err) {
        console.warn('[AI] Gemini failed, falling back to Groq:', err.message);
      }
    }
    // Fallback → Groq
    if (this._hasGroq()) {
      return this._groqChat(messages, options);
    }
    throw new Error('AI calls must go through the backend proxy (/api/ai/*). Keys are server-side only.');
  }

  // ── Streaming ──────────────────────────────────────────────────────────────

  async chatStream(messages, onChunk, options = {}) {
    // Try Gemini first
    if (this._hasGemini()) {
      try {
        const result = await this._geminiStream(messages, onChunk, options);
        return result;
      } catch (err) {
        console.warn('[AI] Gemini stream failed, falling back to Groq:', err.message);
        // Call onChunk with empty to reset any partial state
      }
    }
    // Fallback → Groq
    if (this._hasGroq()) {
      return this._groqStream(messages, onChunk, options);
    }
    throw new Error('No AI provider configured.');
  }

  // ── Gemini: non-streaming ──────────────────────────────────────────────────

  async _geminiChat(messages, opts = {}) {
    await rateLimiter.waitForSlot();
    const url = `${AI_CONFIG.gemini.baseUrl}/${this.geminiModel}:generateContent`;
    console.log(`[AI] chat → Gemini / ${this.geminiModel}`);

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': this.geminiKey,
          },
          body: geminiBody(messages, this.geminiModel, false, opts),
          signal: AbortSignal.timeout(30000),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          if (res.status === 429 && attempt < this.maxRetries) {
            attempt++;
            await this._sleep(this.retryDelay * attempt);
            continue;
          }
          throw new Error(humanError(res.status, text));
        }

        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
        console.log('[AI] Gemini chat success:', text.length, 'chars');
        return text;
      } catch (err) {
        if (attempt >= this.maxRetries) throw err;
        attempt++;
        await this._sleep(this.retryDelay * attempt);
      }
    }
    return '';
  }

  // ── Gemini: streaming (SSE) ────────────────────────────────────────────────

  async _geminiStream(messages, onChunk, opts = {}) {
    await rateLimiter.waitForSlot();
    // Gemini streaming: streamGenerateContent?alt=sse
    const url = `${AI_CONFIG.gemini.baseUrl}/${this.geminiModel}:streamGenerateContent?alt=sse`;
    console.log(`[AI] stream → Gemini / ${this.geminiModel}`);

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': this.geminiKey,
          },
          body: geminiBody(messages, this.geminiModel, true, opts),
          signal: AbortSignal.timeout(60000),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          console.error(`[AI] Gemini stream HTTP ${res.status}:`, text.slice(0, 300));
          if (res.status === 429 && attempt < this.maxRetries) {
            attempt++;
            await this._sleep(this.retryDelay * attempt);
            continue;
          }
          throw new Error(humanError(res.status, text));
        }

        // ── Read Gemini SSE ──────────────────────────────────────────────────
        const reader  = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let fullText = '';
        let buffer   = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            const payload = trimmed.slice(6);
            if (payload === '[DONE]') break;

            try {
              const parsed = JSON.parse(payload);
              // Gemini SSE chunk: candidates[0].content.parts[0].text
              const chunk = parsed.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
              if (chunk) {
                fullText += chunk;
                onChunk(chunk, fullText);
              }
            } catch { /* malformed chunk — skip */ }
          }
        }

        console.log(`[AI] Gemini stream complete: ${fullText.length} chars`);
        return fullText;
      } catch (err) {
        console.error('[AI] Gemini stream error:', err.message);
        if (attempt >= this.maxRetries) throw err;
        attempt++;
        await this._sleep(this.retryDelay * attempt);
      }
    }
    return '';
  }

  // ── Groq: non-streaming ────────────────────────────────────────────────────

  async _groqChat(messages, opts = {}) {
    await rateLimiter.waitForSlot();
    const url = `${AI_CONFIG.groq.baseUrl}/chat/completions`;
    console.log(`[AI] chat → Groq / ${this.groqModel}`);

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.groqKey}`,
          },
          body: groqBody(messages, this.groqModel, false, opts),
          signal: AbortSignal.timeout(30000),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          if ((res.status === 429 || res.status === 503) && attempt < this.maxRetries) {
            attempt++;
            await this._sleep(this.retryDelay * attempt);
            continue;
          }
          throw new Error(humanError(res.status, text));
        }

        const data = await res.json();
        return data.choices?.[0]?.message?.content ?? '';
      } catch (err) {
        if (attempt >= this.maxRetries) throw err;
        attempt++;
        await this._sleep(this.retryDelay * attempt);
      }
    }
    return '';
  }

  // ── Groq: streaming ───────────────────────────────────────────────────────

  async _groqStream(messages, onChunk, opts = {}) {
    await rateLimiter.waitForSlot();
    const url = `${AI_CONFIG.groq.baseUrl}/chat/completions`;
    console.log(`[AI] stream → Groq / ${this.groqModel}`);

    let attempt = 0;
    while (attempt <= this.maxRetries) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.groqKey}`,
          },
          body: groqBody(messages, this.groqModel, true, opts),
          signal: AbortSignal.timeout(60000),
        });

        if (!res.ok) {
          const text = await res.text().catch(() => '');
          console.error(`[AI] Groq stream HTTP ${res.status}:`, text.slice(0, 200));
          if ((res.status === 429 || res.status === 503) && attempt < this.maxRetries) {
            attempt++;
            await this._sleep(this.retryDelay * attempt);
            continue;
          }
          throw new Error(humanError(res.status, text));
        }

        const reader  = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let fullText = '';
        let buffer   = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            const payload = trimmed.slice(6);
            if (payload === '[DONE]') break;

            try {
              const parsed = JSON.parse(payload);
              const chunk  = parsed.choices?.[0]?.delta?.content ?? '';
              if (chunk) {
                fullText += chunk;
                onChunk(chunk, fullText);
              }
            } catch { /* skip */ }
          }
        }

        console.log(`[AI] Groq stream complete: ${fullText.length} chars`);
        return fullText;
      } catch (err) {
        console.error('[AI] Groq stream error:', err.message);
        if (attempt >= this.maxRetries) throw err;
        attempt++;
        await this._sleep(this.retryDelay * attempt);
      }
    }
    return '';
  }

  // ── Public helpers (used by useAIHealthCoach hook) ────────────────────────

  async healthCoachQuery(userMessage, context = {}, history = []) {
    const ctx = this._contextBlock(context);
    const sys = {
      role: 'system',
      content: SYSTEM_PROMPTS.healthCoach + (ctx ? `\n\nUser Context:\n${ctx}` : '')
        + '\n\nIMPORTANT: Use relevant emojis naturally throughout your responses to make them warm and engaging. ❤️💪🌟',
    };
    const recent = history.slice(-10);
    return [sys, ...recent, { role: 'user', content: userMessage }];
  }

  async analyzeWorkout(workoutData = {}) {
    return [
      {
        role: 'system',
        content: SYSTEM_PROMPTS.workoutAnalyzer
          + '\n\nUse emojis to make the analysis feel motivating and energetic! 🏋️🔥✨',
      },
      {
        role: 'user',
        content: `Analyze my recent workout:\n\n${this._workoutBlock(workoutData)}`,
      },
    ];
  }

  // ── Context formatters ────────────────────────────────────────────────────

  _contextBlock({ userProfile, recentWorkouts } = {}) {
    const lines = [];
    if (userProfile) {
      if (userProfile.plan)             lines.push(`- Plan: ${userProfile.plan}`);
      if (userProfile.streakDays != null) lines.push(`- Streak: ${userProfile.streakDays} days`);
      if (userProfile.healthScore != null) lines.push(`- Health Score: ${userProfile.healthScore}/100`);
      if (userProfile.breaksToday  != null) lines.push(`- Breaks Today: ${userProfile.breaksToday}`);
    }
    if (recentWorkouts?.length) {
      lines.push('Recent sessions:');
      recentWorkouts.slice(0, 3).forEach((w, i) =>
        lines.push(`  ${i + 1}. ${w.exercise || 'Movement Break'} (${w.duration || '90s'})`),
      );
    }
    return lines.join('\n');
  }

  _workoutBlock(d) {
    const lines = [];
    if (d.duration)            lines.push(`Duration: ${d.duration}`);
    if (d.completedSessions)   lines.push(`Sessions: ${d.completedSessions}`);
    if (d.streakDays  != null) lines.push(`Streak: ${d.streakDays} days`);
    if (d.healthScore != null) lines.push(`Health score: ${d.healthScore}/100`);
    if (d.exercises?.length) { lines.push('Exercises:'); d.exercises.forEach(e => lines.push(`  - ${e}`)); }
    return lines.length ? lines.join('\n') : 'No specific workout data available.';
  }

  status() {
    return {
      gemini: this._hasGemini() ? `configured (${this.geminiModel})` : 'not configured',
      groq:   this._hasGroq()   ? `configured (${this.groqModel})`   : 'not configured',
    };
  }
}

export const glmService = new GLMService();
