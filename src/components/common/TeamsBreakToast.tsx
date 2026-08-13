import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { useDashboard } from '../../hooks/useDashboard';
import { useScheduleSettings } from '../../hooks/useScheduleSettings';
import { api } from '../../lib/api';
import { slugifyExerciseName } from '../../utils/slugify';

export default function TeamsBreakToast() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: dashData } = useDashboard();
  const { local: scheduleLocal } = useScheduleSettings();
  const [dismissedId, setDismissedId] = useState<string | null>(null);
  const [snoozing, setSnoozing] = useState(false);

  const todaySchedule = dashData?.today_schedule || [];

  // T5.2: DND awareness — check manual DND and lunch window
  const prefs = scheduleLocal?.preferences || {};
  const now = new Date();
  const dndUntil = prefs.dnd_until ? new Date(prefs.dnd_until) : null;
  const isDndActive = prefs.dnd_manual && dndUntil && dndUntil > now;

  if (isDndActive) return null;

  // T5.2: Lunch window awareness
  if (prefs.lunch_start && prefs.lunch_end) {
    const [lunchStartH, lunchStartM] = String(prefs.lunch_start).split(':').map(Number);
    const [lunchEndH, lunchEndM]     = String(prefs.lunch_end).split(':').map(Number);
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const startMins = lunchStartH * 60 + lunchStartM;
    const endMins   = lunchEndH * 60 + lunchEndM;
    if (nowMins >= startMins && nowMins < endMins) return null;
  }

  // T5.1: Find next actionable slot (include in_progress / current status)
  const activeSlot = todaySchedule.find(
    (s: any) => s.status === 'in_progress' || s.status === 'current' || s.status === 'scheduled'
  );

  if (!activeSlot || dismissedId === (activeSlot as any).id) {
    return null;
  }

  const timeIso = (activeSlot as any).time_iso || (activeSlot as any).scheduled_at || new Date().toISOString();
  const slotTimeMs = new Date(timeIso).getTime();
  const diffMs = slotTimeMs - Date.now();
  const diffMins = Math.ceil(diffMs / (1000 * 60));

  // Show banner only if break is within <= 5 minutes or active now (up to +10m)
  const isNotificationWindow = diffMins <= 5 && diffMins >= -10;
  if (!isNotificationWindow) return null;

  const isStartingNow  = diffMins <= 1;
  const exerciseName   = (activeSlot as any).exercise || (activeSlot as any).title || (activeSlot as any).exercise_name || '';
  const exerciseSlug   = (activeSlot as any).exercise_slug || (activeSlot as any).slug || slugifyExerciseName(exerciseName);
  const sessionId      = (activeSlot as any).id;

  // T5.1: Real snooze — calls /api/schedule/sessions/:id/snooze, then invalidates dashboard
  const handleSnooze = async () => {
    setSnoozing(true);
    setDismissedId(sessionId); // Optimistic dismiss

    if (sessionId && !String(sessionId).startsWith('gen-')) {
      try {
        await api.post(`/api/schedule/sessions/${sessionId}/snooze`, { snooze_min: 10 });
        queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      } catch (err) {
        console.warn('[TeamsBreakToast] Snooze API failed (dismissed locally anyway):', err);
      }
    }
    setSnoozing(false);
  };

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className="break-alert-floating-card"
        role="alert"
        aria-live="polite"
      >
        {/* Banner Header */}
        <div className="ba-header">
          <div className="ba-eyebrow-wrap">
            <span style={{ fontSize: '1rem' }}>⏰</span>
            <span className="ba-eyebrow">MICROMOVE BREAK ALERT</span>
          </div>
          <button
            onClick={() => setDismissedId(sessionId)}
            className="ba-close-btn"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>

        {/* Banner Body */}
        <div>
          <h3 className="ba-title">
            {exerciseName}
          </h3>
          <p className="ba-msg">
            {isStartingNow
              ? 'Break is starting now! Take 90 seconds to stretch & recharge.'
              : `Upcoming break in ${diffMins} min${diffMins > 1 ? 's' : ''}. Get ready!`}
          </p>
        </div>

        {/* Banner Actions */}
        <div className="ba-actions">
          <button
            onClick={() => {
              setDismissedId(sessionId);
              navigate(`/exercise/${exerciseSlug}/start`);
            }}
            className="ba-btn-primary"
            data-testid="break-toast-start-btn"
          >
            🏃 Start Break Now (90s)
          </button>
          <button
            onClick={handleSnooze}
            disabled={snoozing}
            className="ba-btn-snooze"
            style={{ opacity: snoozing ? 0.6 : 1, cursor: snoozing ? 'not-allowed' : 'pointer' }}
            data-testid="break-toast-snooze-btn"
          >
            {snoozing ? '...' : 'Snooze 10m'}
          </button>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
