// src/hooks/useAIHealthCoach.js
// React hook — manages messages, streaming state, and conversation history

import { useState, useRef, useCallback } from 'react';
import { glmService } from '../services/ai/glmService.js';

/**
 * @param {Object} userContext  - { userProfile, recentWorkouts }
 */
export function useAIHealthCoach(userContext = {}) {
  const [messages, setMessages] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [streamingText, setStreamingText] = useState('');

  // Persistent conversation history for multi-turn context (not in state to avoid re-renders)
  const conversationHistoryRef = useRef([]);

  // ── sendMessage ────────────────────────────────────────────────────────────

  const sendMessage = useCallback(async (userMessage, options = {}) => {
    if (!userMessage?.trim() || isLoading) return;

    const trimmed = userMessage.trim();
    setError(null);
    setStreamingText('');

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
      // Build messages array with system prompt + history
      const messages = await glmService.healthCoachQuery(
        trimmed,
        userContext,
        conversationHistoryRef.current,
      );

      let finalText = '';

      if (options.stream === false) {
        // Non-streaming path
        finalText = await glmService.chat(messages, options);
        setStreamingText('');
      } else {
        // Streaming path (default)
        finalText = await glmService.chatStream(
          messages,
          (_chunk, accumulated) => {
            setStreamingText(accumulated);
          },
          options,
        );
        setStreamingText('');
      }

      // Persist to conversation history
      conversationHistoryRef.current = [
        ...conversationHistoryRef.current,
        { role: 'user', content: trimmed },
        { role: 'assistant', content: finalText },
      ].slice(-20); // Keep last 20 turns (10 exchanges)

      // Add assistant message to UI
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
      setStreamingText('');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, userContext]);

  // ── analyzeWorkout ─────────────────────────────────────────────────────────

  const analyzeWorkout = useCallback(async (workoutData = {}) => {
    if (isLoading) return;

    setError(null);
    setStreamingText('');

    // Add a "thinking" user trigger message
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
        streakDays: userContext.userProfile?.streakDays,
        healthScore: userContext.userProfile?.healthScore,
        exercises: userContext.recentWorkouts?.map(w => w.exercise).filter(Boolean),
      };

      const messages = await glmService.analyzeWorkout(enrichedData);

      let finalText = '';
      finalText = await glmService.chatStream(
        messages,
        (_chunk, accumulated) => {
          setStreamingText(accumulated);
        },
      );
      setStreamingText('');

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
      setStreamingText('');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, userContext]);

  // ── clearChat ──────────────────────────────────────────────────────────────

  const clearChat = useCallback(() => {
    setMessages([]);
    setStreamingText('');
    setError(null);
    conversationHistoryRef.current = [];
  }, []);

  return {
    messages,
    streamingText,
    isLoading,
    error,
    sendMessage,
    analyzeWorkout,
    clearChat,
  };
}
