import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useDashboard } from '../../hooks/useDashboard';
import { slugifyExerciseName } from '../../utils/slugify';

export default function TeamsBreakToast() {
  const navigate = useNavigate();
  const { data: dashData } = useDashboard();
  const [dismissedId, setDismissedId] = useState<string | null>(null);

  const nextSession = dashData?.next_session;
  const todaySchedule = dashData?.today_schedule || [];

  const activeSlot = todaySchedule.find((s: any) => s.status === 'in_progress' || s.status === 'scheduled');

  if (!activeSlot || dismissedId === (activeSlot as any).id) {
    return null;
  }

  // Compute countdown in minutes
  const timeIso = (activeSlot as any).time_iso || (activeSlot as any).scheduled_at || new Date().toISOString();
  const slotTimeMs = new Date(timeIso).getTime();
  const diffMs = slotTimeMs - Date.now();
  const diffMins = Math.ceil(diffMs / (1000 * 60));

  // Show banner only if break is within <= 5 minutes or active now (up to +10m)
  const isNotificationWindow = diffMins <= 5 && diffMins >= -10;

  if (!isNotificationWindow) {
    return null;
  }

  const isStartingNow = diffMins <= 1;
  const exerciseName = (activeSlot as any).exercise || (activeSlot as any).title || (activeSlot as any).exercise_name || '';
  const exerciseSlug = (activeSlot as any).exercise_slug || (activeSlot as any).slug || slugifyExerciseName(exerciseName);

  return (
    <AnimatePresence>
      <motion.aside
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          maxWidth: '380px',
          width: 'calc(100vw - 48px)',
          background: 'rgba(15, 18, 28, 0.96)',
          border: '1px solid rgba(200, 241, 53, 0.3)',
          borderRadius: '16px',
          padding: '16px 20px',
          boxShadow: '0 16px 40px rgba(0, 0, 0, 0.5), 0 0 24px rgba(200, 241, 53, 0.15)',
          backdropFilter: 'blur(16px)',
          color: '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px'
        }}
        role="alert"
        aria-live="polite"
      >
        {/* Banner Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, color: '#C8F135' }}>
            <span style={{ fontSize: '1rem' }}>⏰</span>
            <span>MICROMOVE BREAK ALERT</span>
          </div>
          <button
            onClick={() => setDismissedId(activeSlot.id)}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'rgba(255, 255, 255, 0.6)',
              cursor: 'pointer',
              fontSize: '1rem',
              lineHeight: 1,
              padding: '4px'
            }}
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>

        {/* Banner Body */}
        <div>
          <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#FFFFFF', marginBottom: '4px' }}>
            {activeSlot.exercise}
          </div>
          <div style={{ fontSize: '0.83rem', color: 'rgba(255, 255, 255, 0.7)', lineHeight: 1.4 }}>
            {isStartingNow
              ? 'Break is starting now! Take 90 seconds to stretch & recharge.'
              : `Upcoming break in ${diffMins} min${diffMins > 1 ? 's' : ''}. Get ready!`}
          </div>
        </div>

        {/* Banner Actions */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
          <button
            onClick={() => {
              navigate(`/exercise/${exerciseSlug}/start`);
            }}
            style={{
              flex: 1,
              background: 'var(--lime, #C8F135)',
              color: '#0A0D14',
              fontWeight: 800,
              fontSize: '0.82rem',
              padding: '10px 16px',
              borderRadius: '100px',
              border: 'none',
              cursor: 'pointer',
              transition: 'transform 0.15s ease',
              boxShadow: '0 4px 14px rgba(200, 241, 53, 0.3)'
            }}
          >
            🏃 Start Break Now (90s)
          </button>
          <button
            onClick={() => setDismissedId(activeSlot.id)}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              color: 'rgba(255, 255, 255, 0.8)',
              fontWeight: 600,
              fontSize: '0.82rem',
              padding: '10px 14px',
              borderRadius: '100px',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              cursor: 'pointer'
            }}
          >
            Snooze
          </button>
        </div>
      </motion.aside>
    </AnimatePresence>
  );
}
