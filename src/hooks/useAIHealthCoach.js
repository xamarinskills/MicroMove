// src/hooks/useAIHealthCoach.js
// React hook — manages messages, streaming state, and conversation history.
// All AI calls go through the secure backend proxy at /api/ai/health-coach
// and /api/ai/analyze-workout. Keys are NEVER loaded in the browser.

import { useState, useRef, useCallback } from 'react';
import { api } from '../lib/api.js';
import { ROUTES } from '../lib/api.js';

/**
 * @param {Object} userContext  - { userProfile, recentWorkouts }
 */
export function useAIHealthCoach(userContext = {}) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [streamingText] = useState(''); // kept for API compat; backend is non-streaming

  // Persistent conversation history for multi-turn context (not in state to avoid re-renders)
  const conversationHistoryRef = useRef([]);

  // ── sendMessage ────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async (userMessage, _options = {}) => {
    if (!userMessage?.trim() || isLoading) return;

    const trimmed = userMessage.trim();
    setError(null);

    // Optimistically add the user message to the UI
    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const response = await api.post(ROUTES.AI.healthCoach, {
        message: trimmed,
        history: conversationHistoryRef.current,
        userContext,
      });

      const finalText = response?.data?.reply ?? '';

      // Persist to conversation history (keep last 10 exchanges = 20 turns)
      conversationHistoryRef.current = [
        ...conversationHistoryRef.current,
        { role: 'user',      content: trimmed    },
        { role: 'assistant', content: finalText  },
      ].slice(-20);

      const assistantMsg = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: finalText,
        timestamp: new Date().toISOString(),
        type: 'health_coach',
      };
      setMessages(prev => [...prev, assistantMsg]);
      return finalText;

    } catch (err) {
      const errorText = err.message || 'Coach Micro encountered an error. Please try again.';
      setError(errorText);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, userContext]);

  // ── analyzeWorkout ─────────────────────────────────────────────────────────

  const analyzeWorkout = useCallback(async (workoutData = {}) => {
    if (isLoading) return;

    setError(null);

    const triggerMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: 'Analyze my recent workout session',
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, triggerMsg]);
    setIsLoading(true);

    try {
      // Merge dashboard context into workout data
      const enrichedData = {
        ...workoutData,
        streakDays:  userContext.userProfile?.streakDays,
        healthScore: userContext.userProfile?.healthScore,
        exercises:   userContext.recentWorkouts?.map(w => w.exercise).filter(Boolean),
      };

      const response = await api.post(ROUTES.AI.analyzeWorkout, {
        workoutData: enrichedData,
      });

      const finalText = response?.data?.reply ?? '';

      const analysisMsg = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: finalText,
        timestamp: new Date().toISOString(),
        type: 'workout_analysis',
      };
      setMessages(prev => [...prev, analysisMsg]);
      return finalText;

    } catch (err) {
      setError(err.message || 'Unable to analyze workout right now. Please try again.');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, userContext]);

  // ── clearChat ──────────────────────────────────────────────────────────────

  const clearChat = useCallback(() => {
    setMessages([]);
    setError(null);
    conversationHistoryRef.current = [];
  }, []);

  return {
    messages,
    streamingText, // always '' — backend is non-streaming; kept for API compat
    isLoading,
    error,
    sendMessage,
    analyzeWorkout,
    clearChat,
  };
}
