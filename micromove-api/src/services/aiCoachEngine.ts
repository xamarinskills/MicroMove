import { supabaseAdmin } from '@/config/supabase';
import { logger } from '@/utils/logger';

export interface AICoachInsight {
  region: string;
  insight_text: string;
  risk_level?: 'High' | 'Medium' | 'Low';
  risk_pct?: number;
  recommendations: {
    exercise_id: string;
    exercise_name: string;
    reason: string;
  }[];
}

export class AICoachEngine {
  /**
   * Main entry point: returns active insights for the user (using cached ones if not expired).
   */
  static async getInsights(userId: string, _reqToken: string): Promise<AICoachInsight[]> {
    try {
      // 1. Check database cache
      const { data: cached, error: cacheErr } = await supabaseAdmin
        .from('ai_insights')
        .select('*')
        .eq('user_id', userId)
        .gte('expires_at', new Date().toISOString());

      if (!cacheErr && cached && cached.length > 0) {
        logger.info('AI Insights: cache hit', { userId, count: cached.length });
        return cached.map(row => ({
          region: row.region,
          insight_text: row.insight_text,
          risk_level: row.recommendations?.risk_level ?? 'Medium',
          risk_pct: row.recommendations?.risk_pct ?? 50,
          recommendations: row.recommendations?.exercises ?? []
        }));
      }

      logger.info('AI Insights: cache miss or expired, generating...', { userId });

      // 2. Fetch context (conditions, metrics, exercises, restrictions)
      const { data: userConditions } = await supabaseAdmin
        .from('user_conditions')
        .select('severity, onset_date, conditions(id, name, body_region)')
        .eq('user_id', userId)
        .eq('is_active', true);

      const { data: painLogs } = await supabaseAdmin
        .from('progress_logs')
        .select('value, recorded_at')
        .eq('user_id', userId)
        .eq('metric', 'pain_score')
        .order('recorded_at', { ascending: false })
        .limit(5);

      const { data: exercises } = await supabaseAdmin
        .from('exercises')
        .select('id, name, description, pain_areas');

      // Fetch blocked exercise IDs
      const { data: blockedRefs } = await supabaseAdmin
        .from('exercise_restrictions')
        .select('exercise_id')
        .in('condition_id', (userConditions || []).map((uc: any) => uc.conditions?.id).filter(Boolean))
        .eq('is_blocked', true);

      const blockedIds = new Set((blockedRefs || []).map((ref: any) => ref.exercise_id));

      const activeExercises = (exercises || []).filter(ex => !blockedIds.has(ex.id));

      // 3. Construct prompt
      const promptContext = {
        conditions: (userConditions || []).map((uc: any) => ({
          name: uc.conditions?.name,
          region: uc.conditions?.body_region,
          severity: uc.severity
        })),
        recent_pain_scores: (painLogs || []).map((log: any) => log.value),
        available_exercises: activeExercises.map(ex => ({
          id: ex.id,
          name: ex.name,
          pain_areas: ex.pain_areas
        }))
      };

      const systemPrompt = `You are a supportive, motivational AI Posture and Health Coach for the MicroMove wellness platform.
Analyze the user's posture pain conditions, recent pain history, and available target exercises.
You must return a valid JSON object matching the schema below. Keep descriptions encouraging and include emojis.

Response Schema:
{
  "general": {
    "insight_text": "Overall posture tips, motivation, progress updates, warning signs. Include emojis."
  },
  "regions": [
    {
      "region": "neck" | "shoulders" | "lower_back" | "wrist",
      "risk_level": "High" | "Medium" | "Low",
      "risk_pct": number (between 0 and 100),
      "insight_text": "Encouraging region-specific insight and postural corrective advice. Include emojis.",
      "recommendations": [
        {
          "exercise_id": "UUID from available_exercises list targeting this region",
          "exercise_name": "Exercise name",
          "reason": "Why this exercise is recommended for their pain"
        }
      ]
    }
  ]
}

Only recommend exercises from the provided available_exercises list. If no exercises target a region, you can omit the recommendations list or pick general stretching.
Do not return any markdown formatting or wrapper around the JSON.`;

      const userMessage = `Here is my health profile: ${JSON.stringify(promptContext)}`;

      // 4. Invoke LLM (Gemini or OpenAI or Groq)
      const rawAiResponse = await this.callLLM([
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage }
      ]);

      const parsed = JSON.parse(rawAiResponse);
      const insightsToSave: any[] = [];
      const resultInsights: AICoachInsight[] = [];

      // Save general insight
      if (parsed.general) {
        insightsToSave.push({
          user_id: userId,
          region: 'general',
          insight_text: parsed.general.insight_text,
          recommendations: { exercises: [] },
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        });
        resultInsights.push({
          region: 'general',
          insight_text: parsed.general.insight_text,
          recommendations: []
        });
      }

      // Save regional insights
      if (parsed.regions && Array.isArray(parsed.regions)) {
        parsed.regions.forEach((reg: any) => {
          const expiration = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
          insightsToSave.push({
            user_id: userId,
            region: reg.region,
            insight_text: reg.insight_text,
            recommendations: {
              risk_level: reg.risk_level,
              risk_pct: reg.risk_pct,
              exercises: reg.recommendations || []
            },
            expires_at: expiration
          });

          resultInsights.push({
            region: reg.region,
            insight_text: reg.insight_text,
            risk_level: reg.risk_level,
            risk_pct: reg.risk_pct,
            recommendations: reg.recommendations || []
          });
        });
      }

      // 5. Cache to DB
      if (insightsToSave.length > 0) {
        const { error: saveErr } = await supabaseAdmin
          .from('ai_insights')
          .upsert(insightsToSave, { onConflict: 'user_id,region' });
        
        if (saveErr) {
          logger.error('Failed to cache AI insights to DB', { error: saveErr.message, userId });
        }
      }

      return resultInsights;
    } catch (err: any) {
      logger.error('Failed to generate AI insights', { error: err.message, userId });
      // Fallback response
      return [
        {
          region: 'general',
          insight_text: '💡 High seating hours logged. Focus on your alignment, roll your shoulders back, and drink a glass of water.',
          recommendations: []
        }
      ];
    }
  }

  /**
   * Helper to execute LLM call with key fallbacks
   */
  private static async callLLM(messages: { role: string; content: string }[]): Promise<string> {
    const openaiKey = process.env.OPENAI_API_KEY || '';
    const geminiKey = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
    const groqKey   = process.env.VITE_GROQ_API_KEY || process.env.GROQ_API_KEY || '';

    // 1. Try Gemini first (most likely key to be present and active)
    if (geminiKey) {
      try {
        logger.info('[AI Coach] Calling Gemini API...');
        const geminiMessages = messages.filter(m => m.role !== 'system');
        const systemMsg = messages.find(m => m.role === 'system');

        const contents = geminiMessages.map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }]
        }));

        const body: Record<string, any> = {
          contents,
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 2048,
            responseMimeType: "application/json"
          }
        };

        if (systemMsg) {
          body.systemInstruction = { parts: [{ text: systemMsg.content }] };
        }

        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body)
        });

        if (res.ok) {
          const data: any = await res.json();
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            return text;
          }
        }
        logger.warn('[AI Coach] Gemini returned non-200 or empty response', { status: res.status });
      } catch (err: any) {
        logger.warn('[AI Coach] Gemini failed, falling back...', { error: err.message });
      }
    }

    // 2. Try OpenAI API
    if (openaiKey) {
      try {
        logger.info('[AI Coach] Calling OpenAI API...');
        const res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${openaiKey}`
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini',
            messages,
            temperature: 0.3,
            response_format: { type: 'json_object' }
          })
        });

        if (res.ok) {
          const data: any = await res.json();
          return data.choices?.[0]?.message?.content || '{}';
        }
        logger.warn('[AI Coach] OpenAI returned non-200', { status: res.status });
      } catch (err: any) {
        logger.warn('[AI Coach] OpenAI failed, falling back...', { error: err.message });
      }
    }

    // 3. Try Groq API
    if (groqKey) {
      try {
        logger.info('[AI Coach] Calling Groq API...');
        const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-specdec',
            messages,
            temperature: 0.3,
            response_format: { type: 'json_object' }
          })
        });

        if (res.ok) {
          const data: any = await res.json();
          return data.choices?.[0]?.message?.content || '{}';
        }
      } catch (err: any) {
        logger.warn('[AI Coach] Groq failed', { error: err.message });
      }
    }

    // 4. Default Static JSON Fallback if all APIs fail
    logger.warn('[AI Coach] All AI providers failed. Returning static mock JSON.');
    return JSON.stringify({
      general: {
        insight_text: "💡 Practice the 20-20-20 rule to rest your eyes and stand up to stretch every 50 minutes."
      },
      regions: [
        {
          region: "neck",
          risk_level: "High",
          risk_pct: 78,
          insight_text: "Focus on neck stretching and alignment today. Roll your shoulders back and downward. 🧘‍♀️",
          recommendations: []
        }
      ]
    });
  }
}
