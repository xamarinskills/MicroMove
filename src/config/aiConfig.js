// src/config/aiConfig.js
// AI provider configuration for MicroMove Health Coach
// Waterfall: Gemini Flash → Groq llama-3.3-70b

export const AI_CONFIG = {
  // ── Google Gemini (Primary — Free tier 1,500 req/day) ────────────────────
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
    models: {
      flash:  'gemini-2.0-flash',
      latest: 'gemini-flash-latest',
      lite:   'gemini-2.0-flash-lite',
      pro:    'gemini-1.5-pro',
    },
    defaultModel: 'gemini-2.0-flash',
    temperature: 0.7,
    maxTokens: 2048,
  },

  // ── Groq (Fallback — 14,400 req/day, no credit card) ────────────────────
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    models: {
      fast: 'llama-3.1-8b-instant',
      plus: 'llama-3.3-70b-versatile',
    },
    defaultModel: 'llama-3.3-70b-versatile',
    temperature: 0.7,
    maxTokens: 2048,
  },

  rateLimit: {
    maxRequestsPerMinute: 50,
    maxRequestsPerSecond: 3,
    retryDelay: 1500,
    maxRetries: 2,
  },

  features: {
    streamingEnabled: true,
    healthAnalysisEnabled: true,
    quickActionsEnabled: true,
  },
};
