import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SessionItem {
  id: string | number;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  pain_zone?: string;
  isNew?: boolean;
}

export interface CinematicSessionListProps {
  sessionsList?: SessionItem[];
  activeTab?: 'today' | 'week' | 'all';
  onTabChange?: (tab: 'today' | 'week' | 'all') => void;
}

type TabType = 'today' | 'week' | 'all';

const PAGE_SIZE = 7;

/**
 * Generates 26 realistic exercise session items spanning Today, Week (past 7 days), and All.
 * Ensures Today (10 items), Week (18 items), and All (26 items) all have > 7 items out-of-the-box
 * so pagination (7 per page) is immediately active and testable on ALL THREE tabs.
 */
const getMockSessions = (): SessionItem[] => {
  const now = new Date();
  const makeToday = (hours: number, minutes: number) => {
    const d = new Date(now);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  };
  const makeDaysAgo = (days: number, hours: number, minutes: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() - days);
    d.setHours(hours, minutes, 0, 0);
    return d.toISOString();
  };

  return [
    // ── TODAY'S MOVEMENTS (10 Items -> 2 Pages) ──
    { id: 'mock-101', exercise_name: 'Physiological Sigh', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 30, completed_at: makeToday(17, 45), pain_zone: 'Lungs & Stress' },
    { id: 'mock-102', exercise_name: 'Shoulder Blade Squeeze', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeToday(16, 20), pain_zone: 'Upper Back' },
    { id: 'mock-103', exercise_name: 'Seated Cat-Cow Stretch', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 90, completed_at: makeToday(15, 10), pain_zone: 'Thoracic Spine' },
    { id: 'mock-104', exercise_name: 'Near-Far Focus Reset', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 45, completed_at: makeToday(14, 0), pain_zone: 'Eye Strain' },
    { id: 'mock-105', exercise_name: 'Seated Ankle Pumps', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeToday(12, 45), pain_zone: 'Lower Legs' },
    { id: 'mock-106', exercise_name: 'Chin Tucks & Neck Rolls', category_name: 'General Mobility', category_slug: 'general', duration_sec: 45, completed_at: makeToday(11, 30), pain_zone: 'Cervical Spine' },
    { id: 'mock-107', exercise_name: 'Wrist Flexor Stretch', category_name: 'General Mobility', category_slug: 'general', duration_sec: 60, completed_at: makeToday(10, 15), pain_zone: 'Wrists & Forearms' },
    { id: 'mock-108', exercise_name: 'Box Breathing 4-4-4-4', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 120, completed_at: makeToday(9, 10), pain_zone: 'Focus & Stress' },
    { id: 'mock-109', exercise_name: 'Thoracic Rotation Stretch', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 75, completed_at: makeToday(8, 30), pain_zone: 'Mid Back' },
    { id: 'mock-110', exercise_name: 'Standing Desk Hip Opener', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 90, completed_at: makeToday(7, 45), pain_zone: 'Hip Flexors' },

    // ── PAST 7 DAYS MOVEMENTS (8 Additional Items -> Week Total = 18 Items -> 3 Pages) ──
    { id: 'mock-201', exercise_name: 'Brugger Relief Position', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(1, 16, 30), pain_zone: 'Posture Reset' },
    { id: 'mock-202', exercise_name: 'Diaphragmatic Breathing', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 90, completed_at: makeDaysAgo(1, 11, 15), pain_zone: 'Diaphragm' },
    { id: 'mock-203', exercise_name: '20-20-20 Eye Blink Rest', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 30, completed_at: makeDaysAgo(2, 14, 20), pain_zone: 'Eye Fatigue' },
    { id: 'mock-204', exercise_name: 'Seated Hamstring Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(3, 15, 45), pain_zone: 'Hamstrings' },
    { id: 'mock-205', exercise_name: 'Desk Pec Doorway Stretch', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(4, 10, 0), pain_zone: 'Chest & Shoulders' },
    { id: 'mock-206', exercise_name: 'Spinal Decompression Hang', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 45, completed_at: makeDaysAgo(5, 13, 30), pain_zone: 'Lower Back' },
    { id: 'mock-207', exercise_name: 'Calf Raises & Heel Drops', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(6, 9, 45), pain_zone: 'Calves' },
    { id: 'mock-208', exercise_name: 'Side Neck Lateral Flexion', category_name: 'General Mobility', category_slug: 'general', duration_sec: 45, completed_at: makeDaysAgo(6, 17, 10), pain_zone: 'Trapezius' },

    // ── OLDER MOVEMENTS (>7 Days) (8 Additional Items -> All Total = 26 Items -> 4 Pages) ──
    { id: 'mock-301', exercise_name: '4-7-8 Relaxing Breath', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 120, completed_at: makeDaysAgo(8, 18, 0), pain_zone: 'Parasympathetic' },
    { id: 'mock-302', exercise_name: 'Seated Figure-4 Glute Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 90, completed_at: makeDaysAgo(9, 14, 0), pain_zone: 'Piriformis & Hips' },
    { id: 'mock-303', exercise_name: 'Scapular Wall Slides', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(11, 11, 30), pain_zone: 'Scapula' },
    { id: 'mock-304', exercise_name: 'Ocular Palming Warmth', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 60, completed_at: makeDaysAgo(13, 16, 15), pain_zone: 'Visual Cortex' },
    { id: 'mock-305', exercise_name: 'Standing Quad Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(15, 12, 0), pain_zone: 'Quadriceps' },
    { id: 'mock-306', exercise_name: 'Lumbar Extension Reach', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 45, completed_at: makeDaysAgo(18, 10, 45), pain_zone: 'Lumbar Spine' },
    { id: 'mock-307', exercise_name: 'Wrist Extension Carpal Stretch', category_name: 'General Mobility', category_slug: 'general', duration_sec: 60, completed_at: makeDaysAgo(21, 15, 30), pain_zone: 'Carpal Tunnel' },
    { id: 'mock-308', exercise_name: 'Full Body Micro Decompression', category_name: 'General Mobility', category_slug: 'general', duration_sec: 120, completed_at: makeDaysAgo(25, 9, 0), pain_zone: 'Full Body' },
  ];
};

const formatSessionDateTime = (dateStr: string) => {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) {
    return { dateStr: '—', timeStr: '—', fullStr: '—' };
  }

  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = d.toDateString() === yesterday.toDateString();

  let dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  if (isToday) {
    dateLabel = 'Today';
  } else if (isYesterday) {
    dateLabel = 'Yesterday';
  } else if (d.getFullYear() !== now.getFullYear()) {
    dateLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  const timeLabel = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  const fullLabel = `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at ${timeLabel}`;

  return {
    dateStr: dateLabel,
    timeStr: timeLabel,
    fullStr: fullLabel,
  };
};

export default function CinematicSessionList({
  sessionsList,
  activeTab: controlledTab,
  onTabChange: controlledOnTabChange,
}: CinematicSessionListProps) {
  // ── 1. Tab State ──
  const [internalTab, setInternalTab] = useState<TabType>('all');
  const activeTab = controlledTab ?? internalTab;

  // ── 2. Independent Per-Tab Pagination State ──
  // Maintains independent page state for { today: 1, week: 1, all: 1 }
  const [pageState, setPageState] = useState<Record<TabType, number>>({
    today: 1,
    week: 1,
    all: 1,
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  // ── 3. Data Source Resolution (Prop vs Fallback Mock Data) ──
  const mockDataset = useMemo(() => getMockSessions(), []);
  const [sessionsState, setSessionsState] = useState<SessionItem[]>(() => {
    return sessionsList && sessionsList.length > 0 ? sessionsList : mockDataset;
  });

  // Sync state if prop updates with non-empty list
  useMemo(() => {
    if (sessionsList && sessionsList.length > 0) {
      setSessionsState(sessionsList);
    }
  }, [sessionsList]);

  // ── 4. Filter Data By Selected Tab ──
  const filteredItems = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = todayStart - 7 * 24 * 60 * 60 * 1000;

    return sessionsState.filter((s) => {
      const time = new Date(s.completed_at).getTime();
      if (isNaN(time)) return true;
      if (activeTab === 'today') return time >= todayStart;
      if (activeTab === 'week') return time >= weekStart;
      return true;
    });
  }, [sessionsState, activeTab]);

  // ── 5. Pagination Calculation (7 items per page) ──
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  // Current page for active tab (bounded safely)
  const rawPage = pageState[activeTab] || 1;
  const currentPage = Math.min(rawPage, totalPages);

  // Paginated items slice (max 7 items per page)
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredItems.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredItems, currentPage]);

  // ── 6. Category Tag Colors (Original MicroMove Style) ──
  const getCategoryTagClass = (slug: string) => {
    switch (slug) {
      case 'general':
        return 'tag-lime';
      case 'breathing':
      case 'breathing-mindset':
        return 'tag-teal';
      case 'legs-ankles':
        return 'tag-purple';
      case 'back-core':
        return 'tag-blue';
      case 'shoulders-chest':
        return 'tag-ember';
      case 'eyes-focus':
        return 'tag-blue';
      default:
        return 'tag-lime';
    }
  };

  // Simulate completion of a new session
  const handleSimulateCompletion = () => {
    const exercises = [
      { name: 'Physiological Sigh', cat: 'Breathing & Mindset', slug: 'breathing', dur: 30, zone: 'Lungs' },
      { name: 'Shoulder Blade Squeeze', cat: 'Shoulders & Chest', slug: 'shoulders-chest', dur: 60, zone: 'Upper Back' },
      { name: 'Seated Ankle Pumps', cat: 'Legs & Ankles', slug: 'legs-ankles', dur: 90, zone: 'Ankles' },
      { name: 'Near-Far Focus Reset', cat: 'Eyes & Focus', slug: 'eyes-focus', dur: 20, zone: 'Eyes' },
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
      isNew: true,
    };

    setSessionsState((prev) => [newSession, ...prev]);
  };

  // ── 7. Event Handlers ──
  const handleTabChange = (newTab: TabType) => {
    if (controlledOnTabChange) {
      controlledOnTabChange(newTab);
    }
    setInternalTab(newTab);

    // Scroll list container to top smoothly
    if (typeof scrollRef.current?.scrollTo === 'function') {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPageState((prev) => ({
      ...prev,
      [activeTab]: newPage,
    }));

    // Scroll list container to top smoothly
    if (typeof scrollRef.current?.scrollTo === 'function') {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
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
          {/* Simulate Action */}
          <button className="simulate-session-btn" onClick={handleSimulateCompletion}>
            ⚡ Simulate Completion
          </button>

          {/* Tabs Navigation (Today, Week, All) */}
          <div className="sessions-filter-tabs" role="tablist" aria-label="Filter sessions by time">
            {(['today', 'week', 'all'] as const).map((tab) => (
              <button
                key={tab}
                role="tab"
                aria-selected={activeTab === tab}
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
      <div className="sessions-scroll-wrapper" ref={scrollRef}>
        <div className="sessions-flex-list">
          {totalItems === 0 ? (
            <div style={{ padding: '48px 16px', textAlign: 'center', color: 'rgba(255, 255, 255, 0.5)', fontSize: '14px' }}>
              <span style={{ fontSize: '28px', display: 'block', marginBottom: '8px' }}>🧘</span>
              No exercise sessions logged yet. Complete a micro-break to start building your history!
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-page-${currentPage}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                {paginatedItems.map((session, idx) => {
                  const isSimulated = session.isNew;
                  const dt = formatSessionDateTime(session.completed_at);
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
                        delay: isSimulated ? 0 : idx * 0.04,
                      }}
                      className={`session-glass-row ${isSimulated ? 'row-new-flash' : ''}`}
                      data-testid={`movement-card-${session.id}`}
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

                      {/* Date & Time Completed */}
                      <div className="session-col-time" title={dt.fullStr}>
                        <div className="session-datetime-group">
                          <span className="session-date-txt">{dt.dateStr}</span>
                          <span className="session-time-txt session-val-tabular">{dt.timeStr}</span>
                        </div>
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
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Footer Info & Pagination Controls */}
      <div className="sessions-footer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '16px' }}>
        <span className="sessions-footer-count">
          Showing {totalItems > 0 ? (currentPage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(currentPage * PAGE_SIZE, totalItems)} of {totalItems} sessions logged
        </span>

        {/* Minimal Centered Pagination Bar (Appears ONLY when totalItems > 7 / totalPages > 1) */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }} role="navigation" aria-label="Pagination">
            {/* Previous Page Arrow Button */}
            <button
              className="pg-pagination-arrow"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                border: '1px solid var(--border)',
                background: 'var(--card2)',
                color: 'var(--text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage === 1 ? 0.3 : 1,
                transition: 'all 0.15s ease-out',
                outline: 'none',
              }}
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="Previous page"
              data-testid="pagination-prev"
            >
              ‹
            </button>

            {/* Page Numbers */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => {
                const isActive = currentPage === p;
                return (
                  <button
                    key={p}
                    className={`pg-pagination-num ${isActive ? 'active' : ''}`}
                    style={{
                      minWidth: '32px',
                      height: '32px',
                      padding: '0 8px',
                      borderRadius: '8px',
                      border: '1px solid',
                      borderColor: isActive ? 'var(--accent)' : 'transparent',
                      background: isActive ? 'rgba(var(--accent-rgb), 0.14)' : 'transparent',
                      color: isActive ? 'var(--accent)' : 'var(--muted)',
                      fontSize: '14px',
                      fontWeight: isActive ? 700 : 500,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease-out',
                      outline: 'none',
                    }}
                    onClick={() => handlePageChange(p)}
                    aria-label={`Page ${p}`}
                    aria-current={isActive ? 'page' : undefined}
                    data-testid={`pagination-page-${p}`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>

            {/* Next Page Arrow Button */}
            <button
              className="pg-pagination-arrow"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                border: '1px solid var(--border)',
                background: 'var(--card2)',
                color: 'var(--text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage === totalPages ? 0.3 : 1,
                transition: 'all 0.15s ease-out',
                outline: 'none',
              }}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              aria-label="Next page"
              data-testid="pagination-next"
            >
              ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
