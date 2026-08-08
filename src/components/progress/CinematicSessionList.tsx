import React, { useState, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export interface SessionItem {
  id: string | number;
  exercise_name: string;
  category_name: string;
  category_slug: string;
  duration_sec: number;
  completed_at: string;
  reps?: number;
  pain_zone?: string;
  icon?: string;
  isNew?: boolean;
}

export interface CinematicSessionListProps {
  sessionsList?: SessionItem[];
  theme?: 'dark' | 'light';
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
    { id: 'mock-101', exercise_name: 'Physiological Sigh', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 30, completed_at: makeToday(17, 45), reps: 3, pain_zone: 'Lungs & Stress', icon: '🫁' },
    { id: 'mock-102', exercise_name: 'Shoulder Blade Squeeze', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeToday(16, 20), reps: 12, pain_zone: 'Upper Back', icon: '🏋️' },
    { id: 'mock-103', exercise_name: 'Seated Cat-Cow Stretch', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 90, completed_at: makeToday(15, 10), reps: 10, pain_zone: 'Thoracic Spine', icon: '🧘' },
    { id: 'mock-104', exercise_name: 'Near-Far Focus Reset', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 45, completed_at: makeToday(14, 0), reps: 5, pain_zone: 'Eye Strain', icon: '👁️' },
    { id: 'mock-105', exercise_name: 'Seated Ankle Pumps', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeToday(12, 45), reps: 20, pain_zone: 'Lower Legs', icon: '🦵' },
    { id: 'mock-106', exercise_name: 'Chin Tucks & Neck Rolls', category_name: 'General Mobility', category_slug: 'general', duration_sec: 45, completed_at: makeToday(11, 30), reps: 8, pain_zone: 'Cervical Spine', icon: '⚡' },
    { id: 'mock-107', exercise_name: 'Wrist Flexor Stretch', category_name: 'General Mobility', category_slug: 'general', duration_sec: 60, completed_at: makeToday(10, 15), reps: 10, pain_zone: 'Wrists & Forearms', icon: '🖐️' },
    { id: 'mock-108', exercise_name: 'Box Breathing 4-4-4-4', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 120, completed_at: makeToday(9, 10), reps: 4, pain_zone: 'Focus & Stress', icon: '🫁' },
    { id: 'mock-109', exercise_name: 'Thoracic Rotation Stretch', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 75, completed_at: makeToday(8, 30), reps: 10, pain_zone: 'Mid Back', icon: '🧘' },
    { id: 'mock-110', exercise_name: 'Standing Desk Hip Opener', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 90, completed_at: makeToday(7, 45), reps: 8, pain_zone: 'Hip Flexors', icon: '🦵' },

    // ── PAST 7 DAYS MOVEMENTS (8 Additional Items -> Week Total = 18 Items -> 3 Pages) ──
    { id: 'mock-201', exercise_name: 'Brugger Relief Position', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(1, 16, 30), reps: 10, pain_zone: 'Posture Reset', icon: '🏋️' },
    { id: 'mock-202', exercise_name: 'Diaphragmatic Breathing', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 90, completed_at: makeDaysAgo(1, 11, 15), reps: 5, pain_zone: 'Diaphragm', icon: '🫁' },
    { id: 'mock-203', exercise_name: '20-20-20 Eye Blink Rest', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 30, completed_at: makeDaysAgo(2, 14, 20), reps: 3, pain_zone: 'Eye Fatigue', icon: '👁️' },
    { id: 'mock-204', exercise_name: 'Seated Hamstring Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(3, 15, 45), reps: 8, pain_zone: 'Hamstrings', icon: '🦵' },
    { id: 'mock-205', exercise_name: 'Desk Pec Doorway Stretch', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(4, 10, 0), reps: 6, pain_zone: 'Chest & Shoulders', icon: '🏋️' },
    { id: 'mock-206', exercise_name: 'Spinal Decompression Hang', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 45, completed_at: makeDaysAgo(5, 13, 30), reps: 4, pain_zone: 'Lower Back', icon: '🧘' },
    { id: 'mock-207', exercise_name: 'Calf Raises & Heel Drops', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(6, 9, 45), reps: 15, pain_zone: 'Calves', icon: '🦵' },
    { id: 'mock-208', exercise_name: 'Side Neck Lateral Flexion', category_name: 'General Mobility', category_slug: 'general', duration_sec: 45, completed_at: makeDaysAgo(6, 17, 10), reps: 8, pain_zone: 'Trapezius', icon: '⚡' },

    // ── OLDER MOVEMENTS (>7 Days) (8 Additional Items -> All Total = 26 Items -> 4 Pages) ──
    { id: 'mock-301', exercise_name: '4-7-8 Relaxing Breath', category_name: 'Breathing & Mindset', category_slug: 'breathing', duration_sec: 120, completed_at: makeDaysAgo(8, 18, 0), reps: 4, pain_zone: 'Parasympathetic', icon: '🫁' },
    { id: 'mock-302', exercise_name: 'Seated Figure-4 Glute Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 90, completed_at: makeDaysAgo(9, 14, 0), reps: 6, pain_zone: 'Piriformis & Hips', icon: '🦵' },
    { id: 'mock-303', exercise_name: 'Scapular Wall Slides', category_name: 'Shoulders & Chest', category_slug: 'shoulders-chest', duration_sec: 60, completed_at: makeDaysAgo(11, 11, 30), reps: 10, pain_zone: 'Scapula', icon: '🏋️' },
    { id: 'mock-304', exercise_name: 'Ocular Palming Warmth', category_name: 'Eyes & Focus', category_slug: 'eyes-focus', duration_sec: 60, completed_at: makeDaysAgo(13, 16, 15), reps: 2, pain_zone: 'Visual Cortex', icon: '👁️' },
    { id: 'mock-305', exercise_name: 'Standing Quad Stretch', category_name: 'Legs & Ankles', category_slug: 'legs-ankles', duration_sec: 60, completed_at: makeDaysAgo(15, 12, 0), reps: 6, pain_zone: 'Quadriceps', icon: '🦵' },
    { id: 'mock-306', exercise_name: 'Lumbar Extension Reach', category_name: 'Back & Core', category_slug: 'back-core', duration_sec: 45, completed_at: makeDaysAgo(18, 10, 45), reps: 8, pain_zone: 'Lumbar Spine', icon: '🧘' },
    { id: 'mock-307', exercise_name: 'Wrist Extension Carpal Stretch', category_name: 'General Mobility', category_slug: 'general', duration_sec: 60, completed_at: makeDaysAgo(21, 15, 30), reps: 12, pain_zone: 'Carpal Tunnel', icon: '🖐️' },
    { id: 'mock-308', exercise_name: 'Full Body Micro Decompression', category_name: 'General Mobility', category_slug: 'general', duration_sec: 120, completed_at: makeDaysAgo(25, 9, 0), reps: 1, pain_zone: 'Full Body', icon: '⚡' },
  ];
};

/**
 * Format timestamp into clean human readable format
 */
const formatCompletedAt = (dateString: string): string => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;

    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

    if (isToday) return `Today, ${timeStr}`;
    if (isYesterday) return `Yesterday, ${timeStr}`;

    const daysDiff = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff < 7) {
      const weekday = date.toLocaleDateString([], { weekday: 'short' });
      return `${weekday}, ${timeStr}`;
    }

    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch {
    return dateString;
  }
};

/**
 * Returns default emoji icon for an exercise category if not specified
 */
const getMovementIcon = (session: SessionItem): string => {
  if (session.icon) return session.icon;
  switch (session.category_slug) {
    case 'breathing':
    case 'breathing-mindset':
      return '🫁';
    case 'shoulders-chest':
      return '🏋️';
    case 'back-core':
      return '🧘';
    case 'legs-ankles':
      return '🦵';
    case 'eyes-focus':
      return '👁️';
    default:
      return '⚡';
  }
};

export default function CinematicSessionList({
  sessionsList,
  theme = 'dark',
  activeTab: controlledTab,
  onTabChange: controlledOnTabChange,
}: CinematicSessionListProps) {
  // ── 1. Tab State (Controlled vs Autonomous) ──
  const [internalTab, setInternalTab] = useState<TabType>('all');
  const activeTab = controlledTab ?? internalTab;

  // ── 2. Independent Per-Tab Pagination State ──
  // Maintains independent page state for { today: number, week: number, all: number }
  const [pageState, setPageState] = useState<Record<TabType, number>>({
    today: 1,
    week: 1,
    all: 1,
  });

  const listScrollRef = useRef<HTMLDivElement>(null);

  // ── 3. Data Source Resolution (Prop vs Fallback Mock Data) ──
  const mockDataset = useMemo(() => getMockSessions(), []);
  const allSessions = useMemo(() => {
    return sessionsList && sessionsList.length > 0 ? sessionsList : mockDataset;
  }, [sessionsList, mockDataset]);

  // ── 4. Filter Data By Selected Tab ──
  const filteredSessions = useMemo(() => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekStart = todayStart - 7 * 24 * 60 * 60 * 1000;

    return allSessions.filter((session) => {
      const time = new Date(session.completed_at).getTime();
      if (isNaN(time)) return true;
      if (activeTab === 'today') return time >= todayStart;
      if (activeTab === 'week') return time >= weekStart;
      return true;
    });
  }, [allSessions, activeTab]);

  // ── 5. Pagination Calculation ──
  const totalItems = filteredSessions.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));

  // Current page for active tab (bounded safely)
  const rawPage = pageState[activeTab] || 1;
  const currentPage = Math.min(rawPage, totalPages);

  // Slice paginated items for render (max 7 items per page)
  const paginatedItems = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE;
    return filteredSessions.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredSessions, currentPage]);

  // ── 6. Event Handlers ──
  const handleTabChange = (newTab: TabType) => {
    if (controlledOnTabChange) {
      controlledOnTabChange(newTab);
    }
    setInternalTab(newTab);

    // Scroll list container to top smoothly on tab change
    if (listScrollRef.current) {
      listScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    setPageState((prev) => ({
      ...prev,
      [activeTab]: newPage,
    }));

    // Scroll list container to top smoothly on page change
    if (listScrollRef.current) {
      listScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Keyboard Navigation for Tab List (WAI-ARIA Pattern)
  const handleKeyDownTab = (e: React.KeyboardEvent, tab: TabType) => {
    const tabs: TabType[] = ['today', 'week', 'all'];
    const currentIndex = tabs.indexOf(tab);

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextTab = tabs[(currentIndex + 1) % tabs.length];
      handleTabChange(nextTab);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevTab = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      handleTabChange(prevTab);
    } else if (e.key === 'Home') {
      e.preventDefault();
      handleTabChange('today');
    } else if (e.key === 'End') {
      e.preventDefault();
      handleTabChange('all');
    }
  };

  const themeClass = theme === 'light' ? 'mm-theme-light' : 'mm-theme-dark';

  return (
    <div className={`mm-sessions-root ${themeClass}`}>
      {/* Component Styles Scope */}
      <style>{`
        .mm-sessions-root {
          font-family: 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
          width: 100%;
          box-sizing: border-box;
        }

        /* ── Dark Theme Tokens ── */
        .mm-theme-dark {
          --mm-bg-surface: #1A1A1A;
          --mm-border: rgba(255, 255, 255, 0.06);
          --mm-text-primary: #FFFFFF;
          --mm-text-secondary: rgba(255, 255, 255, 0.5);
          --mm-accent-emerald: #10B981;
          --mm-accent-bg: rgba(16, 185, 129, 0.1);
          --mm-accent-glow: 0 0 20px rgba(16, 185, 129, 0.15);
          --mm-border-glow: 0 0 0 1px rgba(16, 185, 129, 0.3);
          --mm-tab-nav-bg: rgba(255, 255, 255, 0.05);
          --mm-tab-active-bg: #1A1A1A;
          --mm-hover-bg: rgba(255, 255, 255, 0.04);
          --mm-card-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
          --mm-page-hover-bg: rgba(255, 255, 255, 0.06);
        }

        /* ── Light Theme Tokens ── */
        .mm-theme-light {
          --mm-bg-surface: #FFFFFF;
          --mm-border: rgba(0, 0, 0, 0.06);
          --mm-text-primary: #111111;
          --mm-text-secondary: rgba(0, 0, 0, 0.5);
          --mm-accent-emerald: #10B981;
          --mm-accent-bg: rgba(16, 185, 129, 0.08);
          --mm-accent-glow: 0 0 20px rgba(16, 185, 129, 0.12);
          --mm-border-glow: 0 0 0 1px rgba(16, 185, 129, 0.3);
          --mm-tab-nav-bg: rgba(0, 0, 0, 0.05);
          --mm-tab-active-bg: #FFFFFF;
          --mm-hover-bg: rgba(0, 0, 0, 0.025);
          --mm-card-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
          --mm-page-hover-bg: rgba(0, 0, 0, 0.06);
        }

        /* Outer Card Surface */
        .mm-sessions-card {
          background: var(--mm-bg-surface);
          border: 1px solid var(--mm-border);
          border-radius: 24px;
          padding: 28px 32px;
          box-shadow: var(--mm-card-shadow);
          display: flex;
          flex-direction: column;
          gap: 20px;
          box-sizing: border-box;
          transition: background-color 0.25s ease, border-color 0.25s ease;
        }

        /* Header Layout */
        .mm-sessions-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 16px;
        }

        .mm-sessions-title {
          font-size: 20px;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--mm-text-primary);
          margin: 0;
        }

        .mm-sessions-subtitle {
          font-size: 13px;
          color: var(--mm-text-secondary);
          margin: 2px 0 0 0;
        }

        /* Clerk-Inspired Tab Navigation Container */
        .mm-tab-pill-container {
          background: var(--mm-tab-nav-bg);
          border-radius: 12px;
          padding: 4px;
          display: flex;
          align-items: center;
          gap: 4px;
          position: relative;
        }

        .mm-tab-btn {
          position: relative;
          background: transparent;
          border: none;
          color: var(--mm-text-secondary);
          padding: 6px 16px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          outline: none;
          transition: color 0.2s ease, opacity 0.2s ease;
          user-select: none;
          z-index: 1;
        }

        .mm-tab-btn:hover:not(.is-active) {
          color: var(--mm-text-primary);
          opacity: 0.8;
        }

        .mm-tab-btn.is-active {
          color: var(--mm-text-primary);
          font-weight: 600;
        }

        .mm-tab-active-indicator {
          position: absolute;
          inset: 0;
          background: var(--mm-tab-active-bg);
          border-radius: 10px;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
          z-index: 0;
        }

        /* Scrollable List Container */
        .mm-list-container {
          display: flex;
          flex-direction: column;
          gap: 12px;
          max-height: 520px;
          overflow-y: auto;
          overflow-x: hidden;
          padding-right: 2px;
          scroll-behavior: smooth;
        }

        .mm-list-container::-webkit-scrollbar {
          width: 4px;
        }
        .mm-list-container::-webkit-scrollbar-track {
          background: transparent;
        }
        .mm-list-container::-webkit-scrollbar-thumb {
          background: var(--mm-border);
          border-radius: 4px;
        }

        /* Movement Card (Elecctro + Clerk) */
        .mm-movement-card {
          background: var(--mm-bg-surface);
          border: 1px solid var(--mm-border);
          border-radius: 16px;
          padding: 16px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          box-sizing: border-box;
          transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1),
                      box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1),
                      border-color 0.2s cubic-bezier(0.4, 0, 0.2, 1);
          cursor: pointer;
        }

        .mm-movement-card:hover {
          transform: translateY(-2px);
          border-color: rgba(16, 185, 129, 0.3);
          box-shadow: var(--mm-card-shadow), var(--mm-border-glow);
        }

        /* Card Left: 40px Icon Circle */
        .mm-card-left {
          display: flex;
          align-items: center;
          gap: 14px;
          min-width: 0;
          flex: 1;
        }

        .mm-icon-circle {
          width: 40px;
          height: 40px;
          min-width: 40px;
          border-radius: 50%;
          background: var(--mm-accent-bg);
          color: var(--mm-accent-emerald);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 18px;
        }

        /* Card Middle: Info Column */
        .mm-info-col {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
          flex: 1;
        }

        .mm-movement-name {
          font-size: 15px;
          font-weight: 500;
          color: var(--mm-text-primary);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .mm-movement-meta {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          color: var(--mm-text-secondary);
          flex-wrap: wrap;
        }

        .mm-meta-category {
          color: var(--mm-text-secondary);
          font-weight: 500;
        }

        .mm-meta-dot {
          opacity: 0.4;
          font-size: 10px;
        }

        /* Card Right: Badge / Chevron */
        .mm-card-right {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .mm-duration-badge {
          background: var(--mm-accent-bg);
          color: var(--mm-accent-emerald);
          font-size: 12px;
          font-weight: 600;
          padding: 4px 10px;
          border-radius: 999px;
          border: 1px solid rgba(16, 185, 129, 0.2);
          white-space: nowrap;
          font-variant-numeric: tabular-nums;
        }

        .mm-chevron-icon {
          color: var(--mm-text-secondary);
          font-size: 16px;
          opacity: 0.6;
          transition: transform 0.2s ease, opacity 0.2s ease;
        }

        .mm-movement-card:hover .mm-chevron-icon {
          opacity: 1;
          transform: translateX(2px);
          color: var(--mm-accent-emerald);
        }

        /* Empty State */
        .mm-empty-state {
          padding: 48px 24px;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }

        .mm-empty-illustration {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: var(--mm-accent-bg);
          color: var(--mm-accent-emerald);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 28px;
          margin-bottom: 8px;
        }

        .mm-empty-title {
          font-size: 15px;
          font-weight: 500;
          color: var(--mm-text-primary);
          margin: 0;
        }

        .mm-empty-subline {
          font-size: 13px;
          color: var(--mm-text-secondary);
          margin: 0;
        }

        /* Pagination Bar UI (Minimal Centered) */
        .mm-pagination-bar {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          margin-top: 8px;
          padding-top: 8px;
          user-select: none;
        }

        .mm-page-arrow-btn {
          width: 32px;
          height: 32px;
          min-width: 32px;
          border-radius: 50%;
          border: 1px solid var(--mm-border);
          background: transparent;
          color: var(--mm-text-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          outline: none;
          transition: all 0.15s ease-out;
        }

        .mm-page-arrow-btn:hover:not(:disabled) {
          background: var(--mm-page-hover-bg);
          border-color: rgba(16, 185, 129, 0.3);
          color: var(--mm-accent-emerald);
        }

        .mm-page-arrow-btn:disabled {
          opacity: 0.3;
          cursor: not-allowed;
        }

        .mm-page-numbers-group {
          display: flex;
          align-items: center;
          gap: 4px;
        }

        .mm-page-num-btn {
          min-width: 32px;
          height: 32px;
          padding: 0 8px;
          border-radius: 8px;
          border: 1px solid transparent;
          background: transparent;
          color: var(--mm-text-secondary);
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          outline: none;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s ease-out;
          box-sizing: border-box;
        }

        .mm-page-num-btn:hover:not(.is-active) {
          background: var(--mm-page-hover-bg);
          color: var(--mm-text-primary);
        }

        .mm-page-num-btn.is-active {
          background: var(--mm-accent-bg);
          color: var(--mm-accent-emerald);
          font-weight: 600;
          border-color: rgba(16, 185, 129, 0.25);
        }

        .mm-page-summary-text {
          font-size: 12px;
          color: var(--mm-text-secondary);
          text-align: center;
          margin-top: 2px;
          opacity: 0.8;
        }

        /* Mobile Adjustments */
        @media (max-width: 640px) {
          .mm-sessions-card {
            padding: 20px 16px;
            border-radius: 20px;
          }

          .mm-sessions-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
          }

          .mm-tab-pill-container {
            width: 100%;
          }

          .mm-tab-btn {
            flex: 1;
            text-align: center;
          }

          .mm-movement-card {
            padding: 14px 16px;
          }

          .mm-card-right {
            gap: 6px;
          }
        }
      `}</style>

      {/* Main Outer Surface Card */}
      <div className="mm-sessions-card">
        {/* Section Header with Clerk-Inspired Navigation */}
        <div className="mm-sessions-header">
          <div>
            <h3 className="mm-sessions-title">Recent Exercise Sessions</h3>
            <p className="mm-sessions-subtitle">Detailed log of executed movements</p>
          </div>

          {/* Accessible Pill Tab List */}
          <div
            className="mm-tab-pill-container"
            role="tablist"
            aria-label="Filter movement sessions by time"
          >
            {(['today', 'week', 'all'] as const).map((tab) => {
              const isActive = activeTab === tab;
              const tabLabel = tab.charAt(0).toUpperCase() + tab.slice(1);
              return (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  className={`mm-tab-btn ${isActive ? 'is-active' : ''}`}
                  onClick={() => handleTabChange(tab)}
                  onKeyDown={(e) => handleKeyDownTab(e, tab)}
                  data-testid={`session-tab-${tab}`}
                >
                  {/* Sliding Active Pill Indicator */}
                  {isActive && (
                    <motion.div
                      layoutId="mmActiveTabIndicator"
                      className="mm-tab-active-indicator"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <span style={{ position: 'relative', zIndex: 2 }}>{tabLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Movement List Container */}
        <div className="mm-list-container" ref={listScrollRef}>
          {totalItems === 0 ? (
            /* Friendly Empty State Placeholder */
            <div className="mm-empty-state" data-testid="sessions-empty-state">
              <div className="mm-empty-illustration">🧘</div>
              <h4 className="mm-empty-title">No movements yet</h4>
              <p className="mm-empty-subline">Complete a session to see it here</p>
            </div>
          ) : (
            /* NetEase DHXY Staggered Fluid List Entrance */
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeTab}-page-${currentPage}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                {paginatedItems.map((session, idx) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: idx * 0.04,
                      ease: [0.4, 0, 0.2, 1],
                    }}
                    whileTap={{ scale: 0.98 }}
                    className="mm-movement-card"
                    data-testid={`movement-card-${session.id}`}
                  >
                    {/* Left: 40px Icon Circle */}
                    <div className="mm-card-left">
                      <div className="mm-icon-circle">
                        <span>{getMovementIcon(session)}</span>
                      </div>

                      {/* Middle: Movement Title + Meta Text */}
                      <div className="mm-info-col">
                        <span className="mm-movement-name">{session.exercise_name}</span>
                        <div className="mm-movement-meta">
                          <span className="mm-meta-category">
                            {session.category_name.split(' & ')[0]}
                          </span>
                          <span className="mm-meta-dot">•</span>
                          <span>{session.duration_sec}s</span>
                          {session.reps && (
                            <>
                              <span className="mm-meta-dot">•</span>
                              <span>{session.reps} reps</span>
                            </>
                          )}
                          <span className="mm-meta-dot">•</span>
                          <span>{formatCompletedAt(session.completed_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Duration Badge + Chevron */}
                    <div className="mm-card-right">
                      <div className="mm-duration-badge">
                        {session.duration_sec}s ✓
                      </div>
                      <span className="mm-chevron-icon">›</span>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>

        {/* Minimal Centered Pagination Bar (Appears ONLY when totalItems > 7) */}
        {totalPages > 1 && (
          <div className="mm-pagination-wrapper">
            <div className="mm-pagination-bar" role="navigation" aria-label="Movement list pagination">
              {/* Previous Page Arrow Button */}
              <button
                className="mm-page-arrow-btn"
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                aria-label="Previous page"
                data-testid="pagination-prev"
              >
                ‹
              </button>

              {/* Page Numbers */}
              <div className="mm-page-numbers-group">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`mm-page-num-btn ${currentPage === p ? 'is-active' : ''}`}
                    onClick={() => handlePageChange(p)}
                    aria-label={`Page ${p}`}
                    aria-current={currentPage === p ? 'page' : undefined}
                    data-testid={`pagination-page-${p}`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Next Page Arrow Button */}
              <button
                className="mm-page-arrow-btn"
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                aria-label="Next page"
                data-testid="pagination-next"
              >
                ›
              </button>
            </div>

            {/* Pagination Summary Subtitle */}
            <div className="mm-page-summary-text">
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, totalItems)} of {totalItems} movements
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
