// src/components/AIHealthCoach/AIHealthCoach.jsx
// Main floating AI Health Coach widget

import { useState } from 'react';
import { useAIHealthCoach } from '../../hooks/useAIHealthCoach.js';
import QuickActions from './QuickActions.jsx';
import ChatInterface from './ChatInterface.jsx';
import styles from './coach.module.css';

/**
 * @param {Object} props.userProfile     - { streakDays, healthScore, breaksToday, plan, conditions[] }
 * @param {Array}  props.recentWorkouts  - [{ exercise, duration, status }]
 */
export default function AIHealthCoach({ userProfile = {}, recentWorkouts = [] }) {
  const [isOpen, setIsOpen] = useState(false);

  const userContext = { userProfile, recentWorkouts };

  const {
    messages,
    streamingText,
    isLoading,
    error,
    sendMessage,
    analyzeWorkout,
    clearChat,
  } = useAIHealthCoach(userContext);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleQuickAction = action => {
    if (!isOpen) setIsOpen(true);

    if (action.type === 'analyze_workout') {
      // Build workout data from the provided context
      const workoutData = {
        completedSessions: userProfile.breaksToday ?? 0,
        streakDays: userProfile.streakDays ?? 0,
        healthScore: userProfile.healthScore ?? null,
        exercises: recentWorkouts.map(w => w.exercise).filter(Boolean),
        duration: recentWorkouts[0]?.duration ?? '90s',
        painScore: userProfile.painScore ?? null,
      };
      analyzeWorkout(workoutData);
    } else if (action.message) {
      sendMessage(action.message);
    }
  };

  const handleSendMessage = text => {
    sendMessage(text);
  };

  const handleClear = () => {
    clearChat();
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  const handleOpen = () => {
    setIsOpen(true);
  };

  // Count assistant messages for the unread badge (shown when closed)
  const assistantCount = messages.filter(m => m.role === 'assistant').length;

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <>
      {/* ── Floating Trigger Button (always visible) ───────────────────────── */}
      {!isOpen && (
        <button
          className={styles.triggerBtn}
          onClick={handleOpen}
          aria-label="Open AI Health Coach"
        >
          <span className={styles.triggerIcon}>🏋️</span>
          <span className={styles.triggerLabel}>AI Coach</span>
          {assistantCount > 0 && (
            <div className={styles.unreadBadge} aria-label={`${assistantCount} messages`}>
              {assistantCount}
            </div>
          )}
        </button>
      )}

      {/* ── Panel ─────────────────────────────────────────────────────────── */}
      {isOpen && (
        <div
          className={styles.panel}
          role="dialog"
          aria-label="AI Health Coach"
          aria-modal="false"
        >
          {/* Header */}
          <div className={styles.panelHeader}>
            <div className={styles.headerAvatar} aria-hidden="true">🏋️</div>

            <div className={styles.headerInfo}>
              <div className={styles.headerName}>Coach Micro</div>
              <div className={styles.headerStatus}>
                <span className={styles.statusDot} aria-hidden="true" />
                Online &bull; Free Tier
              </div>
            </div>

            <div className={styles.headerActions}>
              <button
                className={styles.iconBtn}
                onClick={handleClear}
                aria-label="Clear chat"
                title="Clear chat"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6l-1 14H6L5 6" />
                  <path d="M10 11v6M14 11v6" />
                  <path d="M9 6V4h6v2" />
                </svg>
              </button>

              <button
                className={styles.iconBtn}
                onClick={handleClose}
                aria-label="Close AI Coach"
                title="Close"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <QuickActions
            onAction={handleQuickAction}
            isLoading={isLoading}
          />

          {/* Chat Interface */}
          <ChatInterface
            messages={messages}
            streamingText={streamingText}
            isLoading={isLoading}
            error={error}
            onSendMessage={handleSendMessage}
          />

          {/* Footer Disclaimer */}
          <div className={styles.panelFooter}>
            ⚠️ AI Coach is not a medical professional — consult a doctor for health concerns
          </div>
        </div>
      )}
    </>
  );
}
