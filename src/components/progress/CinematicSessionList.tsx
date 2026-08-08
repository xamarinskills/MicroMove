import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SessionItem {
  id: string | number;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
}

interface CinematicSessionListProps {
  sessionsList: SessionItem[];
  activeTab?: 'today' | 'week' | 'all';
  onTabChange?: (tab: 'today' | 'week' | 'all') => void;
}

export default function CinematicSessionList({
  sessionsList,
  activeTab: activeTabProp,
  onTabChange
}: CinematicSessionListProps) {
  const [internalTab, setInternalTab] = useState<'today' | 'week' | 'all'>('all');
  const [visibleCount, setVisibleCount] = useState(7);

  // Use controlled prop if provided, else internal state
  const activeTab = activeTabProp ?? internalTab;
  const handleTabChange = (tab: 'today' | 'week' | 'all') => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalTab(tab);
    }
    setVisibleCount(7); // reset pagination on tab switch
  };

  // Since tabs now trigger a real API refetch, sessionsList already contains
  // only the filtered results. Show all items passed in (no client-side filter needed).
  const filteredItems = sessionsList || [];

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


  return (
    <div className="cinematic-sessions-panel premium-card">
      {/* Header */}
      <div className="sessions-panel-header">
        <div>
          <h3 className="sessions-title">Recent Exercise Sessions</h3>
          <p className="sessions-subtitle">Detailed log of executed movements</p>
        </div>
        
        <div className="sessions-header-controls">
          {/* Tabs */}
          <div className="sessions-filter-tabs">
            {(['today', 'week', 'all'] as const).map(tab => (
              <button
                key={tab}
                className={`session-tab-btn ${activeTab === tab ? 'tab-active' : ''}`}
                onClick={() => handleTabChange(tab)}
                data-testid={`session-tab-${tab}`}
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
          {filteredItems.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center', color: 'rgba(255, 255, 255, 0.5)', fontSize: '14px' }}>
              <span style={{ fontSize: '24px', display: 'block', marginBottom: '8px' }}>🧘</span>
              No exercise sessions logged yet. Complete a micro-break to start building your history!
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {filteredItems.slice(0, visibleCount).map((session, idx) => (
                <motion.div
                  key={session.id}
                  layoutId={String(session.id)}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{
                    type: 'spring',
                    stiffness: 140,
                    damping: 15,
                    delay: idx * 0.04
                  }}
                  className="session-glass-row"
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
              )}
          </AnimatePresence>
          )}
        </div>
      </div>

      {/* Footer info + Load More */}
      <div className="sessions-footer">
        <span className="sessions-footer-count">
          Showing {Math.min(filteredItems.length, visibleCount)} of {filteredItems.length} sessions
        </span>
        {filteredItems.length > visibleCount && (
          <button
            className="sessions-load-more-btn"
            onClick={() => setVisibleCount(c => c + 7)}
            data-testid="sessions-load-more"
          >
            Load more
          </button>
        )}
      </div>
    </div>
  );
}
