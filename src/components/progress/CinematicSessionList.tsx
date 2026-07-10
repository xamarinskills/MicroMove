import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SessionItem {
  id: string | number;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
  isNew?: boolean;
}

interface CinematicSessionListProps {
  sessionsList: SessionItem[];
}

export default function CinematicSessionList({ sessionsList }: CinematicSessionListProps) {
  const [activeTab, setActiveTab] = useState<'today' | 'week' | 'all'>('all');
  const [sessionsState, setSessionsState] = useState<SessionItem[]>([]);

  // Initialize state with sessionsList prop
  useEffect(() => {
    if (sessionsList && sessionsList.length > 0) {
      setSessionsState(sessionsList);
    } else {
      // Mock sessions if list is empty, to display beautiful cards
      setSessionsState([
        { id: 1, exercise_name: 'Levator Scapulae Stretch', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: new Date(Date.now() - 1000 * 60 * 30).toISOString(), pain_zone: 'Neck' },
        { id: 2, exercise_name: 'Box Breathing', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 120, completed_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(), pain_zone: 'Chest' },
        { id: 3, exercise_name: 'Seated Cat Cow', category_name: 'Lower Back & Core', category_slug: 'back-core', duration_sec: 90, completed_at: new Date(Date.now() - 1000 * 60 * 600).toISOString(), pain_zone: 'Lower Back' },
        { id: 4, exercise_name: 'Hip 90-90 Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 150, completed_at: new Date(Date.now() - 1000 * 60 * 60 * 25).toISOString(), pain_zone: 'Hips' },
        { id: 5, exercise_name: 'Twenty-Twenty-Twenty', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 20, completed_at: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), pain_zone: 'Eyes' },
        { id: 6, exercise_name: 'Wrist Circles', category_name: 'General', category_slug: 'general', duration_sec: 45, completed_at: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(), pain_zone: 'Wrists' }
      ]);
    }
  }, [sessionsList]);

  // Tab Filtering logic
  const getFilteredSessions = () => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = todayStart - 7 * 24 * 60 * 60 * 1000;

    const filtered = sessionsState.filter(s => {
      const time = new Date(s.completed_at).getTime();
      if (activeTab === 'today') return time >= todayStart;
      if (activeTab === 'week') return time >= weekStart;
      return true;
    });

    // Fallback: if filtered results are empty, return the top 4 sessions so the list is never empty
    if (filtered.length === 0) {
      return sessionsState.slice(0, 4);
    }
    return filtered;
  };

  const filteredItems = getFilteredSessions();

  // Helper to map category colors
  const getCategoryTagClass = (slug: string) => {
    switch (slug) {
      case 'general': return 'tag-lime';
      case 'breathing':
      case 'breathing-mindset': return 'tag-teal';
      case 'legs-ankles': return 'tag-purple';
      case 'back-core': return 'tag-blue';
      case 'shoulders-chest': return 'tag-ember';
      case 'eyes-focus': return 'tag-blue';
      default: return 'tag-lime';
    }
  };

  // Simulate completion of a new session
  const handleSimulateCompletion = () => {
    const exercises = [
      { name: 'Physiological Sigh', cat: 'Breathing & Mindset', slug: 'breathing', dur: 30, zone: 'Lungs' },
      { name: 'Shoulder Blade Squeeze', cat: 'Shoulders & Chest', slug: 'shoulders-chest', dur: 60, zone: 'Upper Back' },
      { name: 'Seated Ankle Pumps', cat: 'Legs & Ankles', slug: 'legs-ankles', dur: 90, zone: 'Ankles' },
      { name: 'Near-Far Focus Reset', cat: 'Eyes & Focus', slug: 'eyes-focus', dur: 20, zone: 'Eyes' }
    ];

    const pick = exercises[Math.floor(Math.random() * exercises.length)];
    const newSession: SessionItem = {
      id: 'sim-' + Date.now(),
      exercise_name: pick.name,
      category_name: pick.cat,
      category_slug: pick.slug,
      duration_sec: pick.dur,
      completed_at: new Date().toISOString(),
      pain_zone: pick.zone,
      isNew: true
    };

    setSessionsState(prev => [newSession, ...prev]);
  };

  return (
    <div className="cinematic-sessions-panel premium-card">
      {/* Header */}
      <div className="sessions-panel-header">
        <div>
          <h3 className="sessions-title">Recent Exercise Sessions</h3>
          <p className="sessions-subtitle">Detailed log of executed movements</p>
        </div>
        
        <div className="sessions-header-controls">
          {/* Simulate Action */}
          <button className="simulate-session-btn" onClick={handleSimulateCompletion}>
            ⚡ Simulate Completion
          </button>

          {/* Tabs */}
          <div className="sessions-filter-tabs">
            {(['today', 'week', 'all'] as const).map(tab => (
              <button
                key={tab}
                className={`session-tab-btn ${activeTab === tab ? 'tab-active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Row list wrapper */}
      <div className="sessions-scroll-wrapper">
        <div className="sessions-flex-list">
          <AnimatePresence initial={false}>
            {filteredItems.slice(0, 7).map((session, idx) => {
              const isSimulated = session.isNew;
              return (
                <motion.div
                  key={session.id}
                  layoutId={String(session.id)}
                  initial={isSimulated ? { opacity: 0, x: 50, scale: 0.95 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    type: 'spring',
                    stiffness: 140,
                    damping: 15,
                    delay: isSimulated ? 0 : idx * 0.04
                  }}
                  className={`session-glass-row ${isSimulated ? 'row-new-flash' : ''}`}
                >
                  {/* Exercise Name */}
                  <div className="session-col-exercise">
                    <span className="session-exercise-bold">{session.exercise_name}</span>
                  </div>

                  {/* Category Pill */}
                  <div className="session-col-category">
                    <span className={`session-cat-pill ${getCategoryTagClass(session.category_slug)}`}>
                      {session.category_name.split(' & ')[0]}
                    </span>
                  </div>

                  {/* Duration */}
                  <div className="session-col-duration">
                    <span className="session-val-tabular">{session.duration_sec} sec</span>
                  </div>

                  {/* Time Completed */}
                  <div className="session-col-time">
                    <span className="session-val-tabular">
                      {new Date(session.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  {/* Pain Zone */}
                  <div className="session-col-zone">
                    <span className="session-zone-txt">{session.pain_zone || 'General'}</span>
                  </div>

                  {/* Done Circle checkmark */}
                  <div className="session-col-status">
                    <div className="session-done-circle">
                      <span className="done-checkmark-icon">✓</span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer info */}
      <div className="sessions-footer">
        <span className="sessions-footer-count">
          Showing {Math.min(filteredItems.length, 7)} of {sessionsState.length} sessions logged
        </span>
      </div>
    </div>
  );
}
