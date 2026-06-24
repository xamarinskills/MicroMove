import React, { useState, useMemo, useEffect } from 'react';
import { useBadges, BadgeCatalogueItem } from '../../hooks/useBadges';
import { useProgress } from '../../hooks/useProgress';
import { motion, useReducedMotion, Variants, AnimatePresence, animate } from 'framer-motion';
import './Badges.css';

// ── Framer Motion Animation Variants ────────────────────────────────────────

const transitionFast = { duration: 0.12, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] };
const transitionMedium = { duration: 0.22, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] };
const transitionPremium = { duration: 0.32, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] };
const transitionSpring = { type: 'spring' as const, stiffness: 260, damping: 24 };

// Count-up animation component
function AnimatedCounter({ value, duration = 1.2 }: { value: number; duration?: number }) {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      }
    });
    return () => controls.stop();
  }, [value, duration]);

  return <>{displayValue}</>;
}

const containerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.025
    }
  }
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: transitionSpring 
  },
  hover: (custom: { status: string; reduce: boolean }) => {
    if (custom.reduce) return {};
    if (custom.status === 'locked') {
      return {
        y: -2,
        transition: { type: 'spring' as const, stiffness: 400, damping: 25 }
      };
    }
    return {
      y: -6,
      scale: 1.025,
      transition: { type: 'spring' as const, stiffness: 260, damping: 20 }
    };
  }
};

const rankVariants: Variants = {
  initial: { scale: 1, rotate: 0 },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return {
      scale: 1.25,
      rotate: [0, -8, 8, -4, 4, 0],
      transition: { duration: 0.45, ease: "easeInOut" }
    };
  }
};

const emojiVariants: Variants = {
  initial: { scale: 1, rotate: 0 },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return { scale: 1.1, rotate: -5, transition: { type: 'spring', stiffness: 350, damping: 18 } };
  }
};

const iconFloatVariants: Variants = {
  initial: { y: 0, scale: 1, rotate: 0 },
  animate: (reduce: boolean) => {
    if (reduce) return {};
    return {
      y: [0, -3, 0],
      transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' }
    };
  },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return { scale: 1.12, rotate: 6, transition: transitionSpring };
  }
};

const iconBounceVariants: Variants = {
  initial: { y: 0, scale: 1, rotate: 0 },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return {
      y: -4,
      scale: 1.15,
      rotate: [0, -6, 6, 0],
      transition: { type: 'spring', stiffness: 300, damping: 12 }
    };
  }
};

const iconPulseVariants: Variants = {
  initial: { scale: 1, rotate: 0 },
  animate: (reduce: boolean) => {
    if (reduce) return {};
    return {
      scale: [1, 1.05, 1],
      transition: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
    };
  },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return { scale: 1.15, rotate: -5, transition: transitionSpring };
  }
};

const rowVariants: Variants = {
  hidden: { opacity: 0, x: -10 },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: transitionSpring
  },
  hover: (reduce: boolean) => {
    if (reduce) return {};
    return {
      x: 3,
      transition: transitionMedium
    };
  }
};

const tooltipVariants: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.95, x: '-50%' },
  hover: { opacity: 1, y: 0, scale: 1, x: '-50%', transition: transitionFast }
};

const progressFillVariants: Variants = {
  hidden: { width: 0 },
  visible: (targetWidth: number) => ({
    width: `${targetWidth}%`,
    transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] }
  })
};

// ── Helpers ────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = ['#C8F135', '#35F1C8', '#F1358C', '#F1A935', '#358CF1'];

const hexToRgb = (hex: string) => {
  const shorthandRegex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i;
  const fullHex = hex.replace(shorthandRegex, (_, r, g, b) => r + r + g + g + b + b);
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(fullHex);
  return result
    ? `${parseInt(result[1], 16)}, ${parseInt(result[2], 16)}, ${parseInt(result[3], 16)}`
    : '200, 241, 53';
};

function formatRequirementText(badge: BadgeCatalogueItem): string {
  const value = badge.condition_value || 0;
  if (badge.condition_type === 'session_count') {
    return `${value} break${value > 1 ? 's' : ''} completed`;
  }
  if (badge.condition_type === 'streak_days') {
    return `${value}-day streak`;
  }
  const categoryLower = (badge.category || '').toLowerCase();
  if (categoryLower === 'hydration') {
    return `${value} hydration${value > 1 ? 's' : ''} logged`;
  }
  if (categoryLower === 'eyecare' || categoryLower === 'eye care') {
    return `${value} eye break${value > 1 ? 's' : ''}`;
  }
  if (categoryLower === 'exercises') {
    return `${value} exercise${value > 1 ? 's' : ''} completed`;
  }
  if (categoryLower === 'setup') {
    return 'Profile setup';
  }
  // Fallback: first sentence of description
  return badge.description.split('.')[0] || 'Achievement';
}

function relativeDate(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function ConfettiPieces() {
  const pieces = Array.from({ length: 20 }, (_, i) => ({
    id: i,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    left: `${Math.random() * 100}%`,
    delay: `${Math.random() * 1.5}s`,
    duration: `${2 + Math.random() * 1.5}s`,
  }));
  return (
    <div className="confetti-wrap">
      {pieces.map((p) => (
        <div
          key={p.id}
          className="confetti-piece"
          style={{ background: p.color, left: p.left, animationDelay: p.delay, animationDuration: p.duration }}
        />
      ))}
    </div>
  );
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function Badges() {
  const shouldReduceMotion = useReducedMotion();
  
  // Optimized mouse-move gradient coordinate tracker
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);
  };

  const {
    catalogue, userBadges, leaderboard,
    showCelebration, setShowCelebration, setLeaderboardEnabled,
    notifyBadge, isEarned, getProgress, getEarnedDate, totalPoints, totalEarned,
  } = useBadges();

  const { overview } = useProgress();

  const [activeTab, setActiveTab] = useState<'badges' | 'leaderboard'>('badges');
  const [activeCat, setActiveCat] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const [hoveredBadgeId, setHoveredBadgeId] = useState<string | null>(null);

  const catalogueData = catalogue.data ?? [];
  const userBadgesData = userBadges.data;

  // Dismiss tooltips on outside clicks (mobile tap support)
  useEffect(() => {
    const handleOutsideClick = () => {
      setActiveTooltipId(null);
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleCardClick = (badgeId: string) => {
    setActiveTooltipId(activeTooltipId === badgeId ? null : badgeId);
  };

  // Derive categories from catalogue dynamically with labels, emojis, and accent colors
  const categories = useMemo(() => {
    const map = new Map<string, { label: string; emoji: string; accent_color?: string }>();
    for (const b of catalogueData) {
      const label = b.category_label || b.category.charAt(0).toUpperCase() + b.category.slice(1);
      if (!map.has(label)) {
        let catEmoji = '🎯';
        const labelLower = label.toLowerCase();
        if (labelLower === 'consistency') catEmoji = '📈';
        else if (labelLower === 'hydration') catEmoji = '💧';
        else if (labelLower === 'eye care' || labelLower === 'eyecare') catEmoji = '👁️';
        else if (labelLower === 'exercises') catEmoji = '🏋️';
        else if (labelLower === 'streaks') catEmoji = '🔥';
        else if (labelLower === 'milestones' || labelLower === 'milestone') catEmoji = '🏆';
        else if (b.emoji) catEmoji = b.emoji;

        map.set(label, {
          label,
          emoji: catEmoji,
          accent_color: b.accent_color
        });
      }
    }
    return Array.from(map.values());
  }, [catalogueData]);

  const totalCatalogue = catalogueData.length;

  // Filter + sort
  const filteredBadges = useMemo(() => {
    let list = activeCat === 'all' 
      ? catalogueData 
      : catalogueData.filter((b) => {
          const label = b.category_label || b.category.charAt(0).toUpperCase() + b.category.slice(1);
          return label === activeCat;
        });
    if (sortBy === 'unlocked') {
      list = [...list].sort((a, b) => {
        const aStatus = isEarned(a.id) ? 0 : getProgress(a.id) > 0 ? 1 : 2;
        const bStatus = isEarned(b.id) ? 0 : getProgress(b.id) > 0 ? 1 : 2;
        return aStatus - bStatus;
      });
    } else if (sortBy === 'progress') {
      list = [...list].sort((a, b) => getProgress(b.id) - getProgress(a.id));
    } else if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [catalogueData, activeCat, sortBy, userBadgesData]);

  // Recent earned (last 5 by earned_at desc)
  const recentEarned = useMemo(() => {
    if (!userBadgesData?.earned) return [];
    return [...userBadgesData.earned]
      .sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime())
      .slice(0, 5);
  }, [userBadgesData]);

  const handleTabSwitch = (tab: 'badges' | 'leaderboard') => {
    setActiveTab(tab);
    if (tab === 'leaderboard') setLeaderboardEnabled(true);
  };

  const handleDismissCelebration = () => {
    if (showCelebration) {
      notifyBadge.mutate(showCelebration.id);
      setShowCelebration(null);
    }
  };

  const overallPct = totalCatalogue > 0 ? Math.round((totalEarned / totalCatalogue) * 100) : 0;
  const inProgressCount = userBadgesData?.in_progress?.length ?? 0;

  // Task 1.2 + 1.3: loading and error guards for the badge grid
  const isPageLoading = catalogue.isLoading || userBadges.isLoading;
  const isPageError   = catalogue.isError   || userBadges.isError;

  const firstBadge = catalogueData[0];
  const ringGradStart = firstBadge?.gradient_start || '#C8F135';
  const ringGradEnd = firstBadge?.gradient_end || '#35F1C8';

  const currentStreak = overview.data?.current_streak ?? 0;
  const longestStreak = overview.data?.longest_streak ?? 0;
  const totalBreaks = overview.data?.total_breaks ?? 0;

  // Categories with progress
  const categoriesWithProgress = useMemo(() => {
    const activeCats = new Set<string>();
    catalogueData.forEach((badge) => {
      const earned = isEarned(badge.id);
      const progress = getProgress(badge.id);
      if (earned || progress > 0) {
        const label = badge.category_label || badge.category.charAt(0).toUpperCase() + badge.category.slice(1);
        activeCats.add(label);
      }
    });
    return activeCats.size;
  }, [catalogueData, isEarned, getProgress]);

  // Phase 4: Dynamic next streak badge — sourced from the live catalogue.
  // Finds the closest unearned streak_days badge above the user's current streak.
  const nextStreakBadge = useMemo(() => {
    return catalogueData
      .filter((b) =>
        b.condition_type === 'streak_days' &&
        !isEarned(b.id) &&
        (b.condition_value || 0) > currentStreak
      )
      .sort((a, b) => (a.condition_value || 0) - (b.condition_value || 0))[0] || null;
  }, [catalogueData, currentStreak, userBadgesData]);

  const daysToNext = Math.max(0, (nextStreakBadge?.condition_value || 30) - currentStreak);
  const nextBadgeName = nextStreakBadge?.name || 'Unstoppable';

  return (
    <div className="content">
      {/* ── SUMMARY HERO ── */}
      <div 
        className="summary-hero mouse-active"
        onMouseMove={handleMouseMove}
        style={{
          '--accent-rgb': hexToRgb(ringGradStart),
        } as React.CSSProperties}
      >
        <div className="sh-inner">
          {/* Left */}
          <div className="sh-left">
            <div className="sh-greeting">
              <motion.div 
                className="gdot" 
                animate={shouldReduceMotion ? {} : { scale: [1, 1.2, 1], opacity: [1, 0.4, 1] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
              />
              Your Achievement Hub
            </div>
            <motion.h1 
              className="sh-title"
              whileHover={shouldReduceMotion ? {} : { color: '#ffffff' }}
              transition={transitionFast}
            >
              <AnimatedCounter value={totalEarned} /> Badges<br /><span>Earned.</span>
            </motion.h1>
            <p className="sh-sub">
              You've unlocked {totalEarned} of {totalCatalogue} badges. Keep hitting your breaks to earn more — you're {daysToNext} days from your next unlock.
            </p>
            <div className="overall-prog-wrap">
              <div className="opl-row">
                <span className="opl-lbl">Overall Progress</span>
                <span className="opl-val">{totalEarned} / {totalCatalogue} unlocked</span>
              </div>
              <div className="overall-bar">
                <motion.div 
                  className="overall-bar-fill" 
                  initial={{ width: 0 }}
                  animate={{ width: `${overallPct}%` }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  style={{ 
                    background: `linear-gradient(90deg, ${ringGradStart}, ${ringGradEnd})`
                  }}
                />
              </div>
              <div className="overall-bar-subtext">
                {overallPct}% complete · {totalCatalogue - totalEarned} badges remaining · Next: {nextBadgeName} ({daysToNext} days away)
              </div>
            </div>
          </div>

          {/* Centre stats */}
          <div className="sh-stats">
            <motion.div 
              className="sh-stat"
              whileHover={shouldReduceMotion ? {} : { y: -2, scale: 1.01 }}
              transition={transitionMedium}
            >
              <div className="sh-stat-v" style={{ color: 'var(--accent)', textShadow: shouldReduceMotion ? 'none' : '0 0 10px rgba(200, 241, 53, 0.2)' }}>
                <AnimatedCounter value={categoriesWithProgress} />/{categories.length} <span style={{ fontSize: '1rem', opacity: .5 }}>cat</span>
              </div>
              <div className="sh-stat-l">Categories with progress</div>
            </motion.div>
            <motion.div 
              className="sh-stat"
              whileHover={shouldReduceMotion ? {} : { y: -2, scale: 1.01 }}
              transition={transitionMedium}
            >
              <div className="sh-stat-v" style={{ color: 'var(--accent4)', textShadow: shouldReduceMotion ? 'none' : '0 0 10px rgba(241, 169, 53, 0.2)' }}>
                <AnimatedCounter value={inProgressCount} /> <span style={{ fontSize: '1rem', opacity: .5 }}>in-prog</span>
              </div>
              <div className="sh-stat-l">Badges actively in progress</div>
            </motion.div>
            <motion.div 
              className="sh-stat"
              whileHover={shouldReduceMotion ? {} : { y: -2, scale: 1.01 }}
              transition={transitionMedium}
            >
              <div className="sh-stat-v" style={{ color: 'var(--accent2)', textShadow: shouldReduceMotion ? 'none' : '0 0 10px rgba(53, 241, 200, 0.2)' }}>
                <AnimatedCounter value={totalBreaks} /> <span style={{ fontSize: '1rem', opacity: .5 }}>actions</span>
              </div>
              <div className="sh-stat-l">Total qualifying actions logged</div>
            </motion.div>
          </div>

          {/* Right: streak ring */}
          <div className="sh-right">
            <motion.div 
              className="streak-ring-wrap"
              whileHover={shouldReduceMotion ? {} : { scale: 1.03 }}
              transition={transitionMedium}
            >
              <svg className="sring-svg" viewBox="0 0 160 160" width="160" height="160">
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={ringGradStart} />
                    <stop offset="100%" stopColor={ringGradEnd} />
                  </linearGradient>
                </defs>
                <circle className="sring-bg" cx="80" cy="80" r="70" />
                <motion.circle 
                  className="sring-fill" 
                  cx="80" 
                  cy="80" 
                  r="70" 
                  initial={{ strokeDashoffset: 440 }}
                  animate={{ strokeDashoffset: 440 - (440 * Math.min(currentStreak / (nextStreakBadge?.condition_value || 30), 1)) }}
                  transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    strokeDasharray: '440',
                  }}
                />
              </svg>
              <motion.div 
                className="sring-center"
                animate={shouldReduceMotion ? {} : { scale: [1, 1.02, 1] }}
                transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
              >
                <div className="sring-n"><AnimatedCounter value={currentStreak} /></div>
                <div className="sring-l">day streak</div>
              </motion.div>
            </motion.div>
            <div className="sring-sub">
              Personal best {longestStreak}d <motion.span style={{ display: 'inline-block' }} whileHover={shouldReduceMotion ? {} : { y: -2, scale: 1.15 }} transition={transitionFast}>🔥</motion.span><br />
              <strong>{daysToNext} days</strong> to {nextBadgeName}
            </div>
          </div>
        </div>
      </div>

      {/* ── RECENTLY UNLOCKED ── */}
      {recentEarned.length > 0 && (
        <div className="recent-section">
          <div className="section-hdr">
            <div className="section-title"><div className="dot"></div>Recently Unlocked</div>
            <div className="section-sub">Your latest achievements — keep the momentum going</div>
          </div>
          <div className="recent-row">
            {recentEarned.map((earned, i) => {
              const badge = catalogueData.find((b) => b.id === earned.badge_id || b.id === earned.id);
              if (!badge) return null;
              
              const accentColor = badge.accent_color || '#C8F135';
              const rgb = hexToRgb(accentColor);
              const categoryLabel = badge.category_label || badge.category.charAt(0).toUpperCase() + badge.category.slice(1);
              
              return (
                <motion.div 
                  key={earned.id || earned.badge_id || `recent-${i}`} 
                  className="recent-badge mouse-active" 
                  onMouseMove={handleMouseMove}
                  style={{ 
                    animationDelay: `${i * 0.045}s`,
                    '--accent-rgb': rgb,
                  } as React.CSSProperties}
                  whileHover={shouldReduceMotion ? {} : 'hover'}
                  whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
                  transition={transitionSpring}
                  onClick={() => {
                    if (isEarned(badge.id)) {
                      setShowCelebration(badge);
                    }
                  }}
                >
                  <div className="rb-emo-wrap">
                    <motion.span 
                      className="rb-emo" 
                      role="img" 
                      aria-label={badge.name}
                      variants={iconBounceVariants}
                      custom={shouldReduceMotion}
                      style={{ display: 'block' }}
                    >
                      {badge.emoji || '🏅'}
                    </motion.span>
                    <div className="rb-shine" role="img" aria-label="Earned">✓</div>
                  </div>
                  <div className="rb-body">
                    <div 
                      className="rb-cat-tag" 
                      style={{ 
                        background: `rgba(${rgb}, 0.1)`, 
                        border: `1px solid rgba(${rgb}, 0.2)`, 
                        color: accentColor 
                      }}
                    >
                      {categoryLabel}
                    </div>
                    <div className="rb-name">{badge.name}</div>
                    <div className="rb-desc">{badge.description.substring(0, 60)}…</div>
                    <div className="rb-when">🕐 {relativeDate(earned.earned_at)}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PAGE TABS ── */}
      <div className="page-tabs">
        <motion.button 
          className={`page-tab ${activeTab === 'badges' ? 'active' : ''}`} 
          whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
          whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
          transition={transitionFast}
          onClick={() => handleTabSwitch('badges')}
        >
          🏅 Badges
        </motion.button>
        <motion.button 
          className={`page-tab ${activeTab === 'leaderboard' ? 'active' : ''}`} 
          whileHover={shouldReduceMotion ? {} : { scale: 1.02 }}
          whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
          transition={transitionFast}
          onClick={() => handleTabSwitch('leaderboard')}
        >
          🏆 Leaderboard
        </motion.button>
      </div>

      {activeTab === 'badges' && (
        <>
          {/* ── FILTER BAR ── */}
          <div className="filter-bar">
            <div className="cat-tabs">
              <motion.button 
                className={`cat-tab ct-all ${activeCat === 'all' ? 'active' : ''}`} 
                onClick={() => setActiveCat('all')}
                whileHover={shouldReduceMotion ? {} : { scale: 1.04 }}
                whileTap={shouldReduceMotion ? {} : { scale: 0.97 }}
                transition={transitionSpring}
                style={activeCat === 'all' ? {
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  color: '#EFF1F8',
                  fontWeight: 600,
                } : undefined}
              >
                🔥 All <span className="tab-cnt">{totalCatalogue}</span>
              </motion.button>
              {categories.map((cat) => {
                const count = catalogueData.filter((b) => {
                  const label = b.category_label || b.category.charAt(0).toUpperCase() + b.category.slice(1);
                  return label === cat.label;
                }).length;
                const accentColor = cat.accent_color || '#C8F135';
                const rgb = hexToRgb(accentColor);
                const activeStyle = activeCat === cat.label ? {
                  background: `rgba(${rgb}, 0.08)`,
                  borderColor: `rgba(${rgb}, 0.25)`,
                  color: accentColor,
                  fontWeight: 600,
                } : undefined;
                return (
                  <motion.button
                    key={cat.label}
                    className={`cat-tab ct-${cat.label.toLowerCase().replace(/\s+/g, '')} ${activeCat === cat.label ? 'active' : ''}`}
                    style={{
                      ...activeStyle,
                      '--accent-rgb': rgb,
                    } as React.CSSProperties}
                    whileHover={shouldReduceMotion ? {} : { scale: 1.04 }}
                    whileTap={shouldReduceMotion ? {} : { scale: 0.97 }}
                    transition={transitionSpring}
                    onClick={() => setActiveCat(cat.label)}
                  >
                    {cat.emoji} {cat.label} <span className="tab-cnt">{count}</span>
                  </motion.button>
                );
              })}
            </div>
            <div className="filter-right">
              <select className="sort-sel" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="default">Sort: Default</option>
                <option value="unlocked">Unlocked First</option>
                <option value="progress">Most Progress</option>
                <option value="name">A → Z</option>
              </select>
            </div>
          </div>

          {/* ── BADGE GRID ── */}
          {isPageError ? (
            /* Task 1.3 — error state */
            <div className="badge-grid">
              <div className="badge-error-state">
                <div style={{ fontSize: '2rem', marginBottom: '10px' }}>⚠️</div>
                <div style={{ marginBottom: '12px' }}>Failed to load badges. Please refresh.</div>
                <button
                  className="cat-tab"
                  onClick={() => { catalogue.refetch(); userBadges.refetch(); }}
                >
                  Try Again
                </button>
              </div>
            </div>
          ) : isPageLoading ? (
            /* Task 1.2 — shimmer skeleton grid while queries load */
            <div className="badge-grid">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="badge-card-skeleton" />
              ))}
            </div>
          ) : (
            /* Loaded — render the animated badge grid */
            <motion.div
              className="badge-grid"
              key={`${activeCat}-${sortBy}`}
              variants={containerVariants}
              initial="hidden"
              animate="visible"
            >
              {filteredBadges.length === 0 ? (
                <div className="badge-grid-empty">
                  <div className="empty-ico">🔍</div>
                  <div>No badges found in this category.</div>
                </div>
              ) : (
                filteredBadges.map((badge, i) => {
                const earned = isEarned(badge.id);
                const progress = getProgress(badge.id);
                const earnedDate = getEarnedDate(badge.id);
                const isSecret = badge.is_secret && !earned;
                const status = earned ? 'earned' : progress > 0 ? 'in-progress' : 'locked';

                const requiredVal = badge.condition_value || 0;
                const currentVal = Math.round((progress / 100) * requiredVal);

                const accentColor = badge.accent_color || '#C8F135';
                const rgb = hexToRgb(accentColor);
                
                const cardStyle = {
                  '--accent-color': accentColor,
                  '--accent-rgb': rgb,
                  '--progress-color': badge.progress_color || accentColor,
                  '--hover-border-color': badge.card_border_color || 'rgba(255, 255, 255, 0.07)',
                } as React.CSSProperties;

                const reqText = formatRequirementText(badge);

                const catLower = (badge.category || '').toLowerCase();
                const iconVar = catLower === 'streaks' || catLower === 'streak'
                  ? iconPulseVariants
                  : catLower === 'milestones' || catLower === 'milestone'
                    ? iconBounceVariants
                    : iconFloatVariants;

                return (
                  <motion.div
                    key={badge.id}
                    className={`badge-card ${status}`}
                    variants={cardVariants}
                    custom={{ status, reduce: shouldReduceMotion }}
                    whileHover="hover"
                    whileTap={shouldReduceMotion ? {} : { scale: 0.98 }}
                    style={cardStyle}
                    onMouseEnter={() => setHoveredBadgeId(badge.id)}
                    onMouseLeave={() => setHoveredBadgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardClick(badge.id);
                    }}
                  >
                    <div className="bc-top-bar-wrapper">
                      <div 
                        className="bc-top-bar" 
                        style={{ 
                          background: `linear-gradient(90deg, ${badge.gradient_start || accentColor}, ${badge.gradient_end || '#35F1C8'})` 
                        }} 
                      />
                    </div>
                    <div className="badge-card-shimmer" />
                    {!isSecret && (
                      <AnimatePresence>
                        {(hoveredBadgeId === badge.id || activeTooltipId === badge.id) && (
                          <motion.div 
                            key={`tooltip-${badge.id}`}
                            className="tooltip" 
                            inherit={false}
                            initial={{ opacity: 0, y: 4, scale: 0.95, x: '-50%' }}
                            animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
                            exit={{ opacity: 0, y: 4, scale: 0.95, x: '-50%' }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                          >
                            {badge.tooltip || (badge.points > 0 ? `Earns +${badge.points} XP` : 'Achievement')}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                    <div className="bc-header">
                      <span className="badge-emo-wrap">
                        <motion.span 
                          className="badge-emo"
                          variants={iconVar}
                          animate={shouldReduceMotion ? "initial" : "animate"}
                          custom={shouldReduceMotion}
                          role="img"
                          aria-label={isSecret ? 'Secret badge' : badge.name}
                          style={{ display: 'block' }}
                        >
                          {isSecret ? '🔒' : (badge.emoji || badge.icon_url || '🏅')}
                        </motion.span>
                        {earned && <div className="unlock-sparkle" role="img" aria-label="Earned">✓</div>}
                      </span>
                      <div className="bc-status">
                        <div className={`status-pill sp-${status === 'earned' ? 'unlocked' : status === 'in-progress' ? 'progress' : 'locked'}`}>
                          <div 
                            className="sp-dot" 
                            style={{ 
                              background: status === 'earned' 
                                ? accentColor 
                                : status === 'in-progress' 
                                  ? '#F1A935' 
                                  : '#8B96A8' 
                            }} 
                          />
                          {status === 'earned' ? 'EARNED' : status === 'in-progress' ? 'IN PROGRESS' : 'LOCKED'}
                        </div>
                      </div>
                    </div>
                    
                    <div 
                      className="badge-cat-lbl" 
                      style={{ color: accentColor }}
                    >
                      {isSecret ? 'SECRET' : (badge.category_label || badge.category || '').toUpperCase()}
                    </div>

                    <div className="badge-name">{isSecret ? '???' : badge.name}</div>
                    
                    <div className="badge-desc">
                      {isSecret ? 'Keep earning to reveal this secret badge.' : badge.description}
                    </div>

                    {!isSecret && badge.difficulty && (
                      <span className={`badge-difficulty bd-${badge.difficulty.toLowerCase()}`}>
                        ⬡ {badge.difficulty.charAt(0).toUpperCase() + badge.difficulty.slice(1).toLowerCase()}
                      </span>
                    )}

                    {/* Progress Section */}
                    {earned ? (
                      <div className="badge-prog-section">
                        <div className="bp-row">
                          <span className="bp-lbl">Completed</span>
                          <span className="bp-val" style={{ color: accentColor }}>100%</span>
                        </div>
                        <div className="badge-prog-bg">
                          <motion.div 
                            className="badge-prog-fill" 
                            custom={100}
                            variants={progressFillVariants}
                            initial={shouldReduceMotion ? 'visible' : 'hidden'}
                            whileInView="visible"
                            viewport={{ once: true }}
                            style={{ background: badge.progress_color || accentColor }}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="badge-prog-section">
                        <div className="bp-row">
                          <span className="bp-lbl">{currentVal} / {requiredVal}</span>
                          <span className="bp-val" style={{ color: accentColor }}>{progress}%</span>
                        </div>
                        <div className="badge-prog-bg">
                          <motion.div 
                            className="badge-prog-fill" 
                            custom={progress}
                            variants={progressFillVariants}
                            initial={shouldReduceMotion ? 'visible' : 'hidden'}
                            whileInView="visible"
                            viewport={{ once: true }}
                            style={{ background: badge.progress_color || 'rgba(255, 255, 255, 0.06)' }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Footer */}
                    {earned ? (
                      <div className="badge-footer">
                        <div className="bf-earned" style={{ color: accentColor }}>
                          ✓ Earned {earnedDate ? new Date(earnedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'recently'}
                        </div>
                        <div className="bf-req">{reqText}</div>
                      </div>
                    ) : (
                      <div className="badge-footer">
                        <div className="bf-req">📋 {reqText}</div>
                      </div>
                    )}
                  </motion.div>
                );
              })
              )}
            </motion.div>
          )}

        </>
      )}

      {activeTab === 'leaderboard' && (
        <motion.div 
          className="leaderboard-list"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Loading skeleton */}
          {leaderboard.isLoading && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>Loading leaderboard…</div>
          )}

          {/* Error state */}
          {leaderboard.isError && !leaderboard.isLoading && (
            <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--muted)' }}>
              <div style={{ fontSize: '1.6rem', marginBottom: '10px' }}>⚠️</div>
              <div style={{ marginBottom: '12px' }}>Failed to load leaderboard.</div>
              <button className="cat-tab" onClick={() => leaderboard.refetch()}>Retry</button>
            </div>
          )}

          {/* Empty state — no public profiles yet */}
          {!leaderboard.isLoading && !leaderboard.isError && (leaderboard.data?.leaderboard ?? []).length === 0 && (
            <div style={{ textAlign: 'center', padding: '52px 20px', color: 'var(--muted)' }}>
              <div style={{ fontSize: '2.4rem', marginBottom: '12px' }}>🏆</div>
              <div style={{ fontWeight: 600, fontSize: '.92rem', color: 'var(--text)', marginBottom: '6px' }}>Leaderboard is warming up</div>
              <div style={{ fontSize: '.76rem', lineHeight: 1.7 }}>
                Enable <strong style={{ color: 'var(--accent)' }}>Public Profile</strong> in Settings → Privacy to appear here.
              </div>
            </div>
          )}

          {/* Leaderboard rows — Task 1.1: read entry.user.display_name and entry.points */}
          {(leaderboard.data?.leaderboard ?? []).map((entry: any) => {
            const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : null;
            const displayName = entry.user?.display_name || entry.display_name || 'Anonymous';
            const pts = entry.points ?? entry.total_points ?? 0;
            const initials = displayName.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
            
            const isTop3 = entry.rank <= 3;
            const rowStyle = isTop3 ? {
              '--accent-rgb': entry.rank === 1 ? '200, 241, 53' : entry.rank === 2 ? '53, 241, 200' : '241, 169, 53'
            } as React.CSSProperties : undefined;

            return (
              <motion.div 
                key={`lb-${entry.rank}`} 
                className={`lb-row ${isTop3 ? 'top-3 mouse-active' : ''}`}
                onMouseMove={isTop3 ? handleMouseMove : undefined}
                style={rowStyle}
                variants={rowVariants}
                custom={shouldReduceMotion}
                whileHover="hover"
                whileTap={shouldReduceMotion ? {} : { scale: 0.99 }}
                transition={transitionSpring}
              >
                <motion.div 
                  className="lb-rank" 
                  style={{ color: isTop3 ? 'var(--accent)' : 'var(--muted)', display: 'inline-block' }}
                  variants={rankVariants}
                  custom={shouldReduceMotion}
                >
                  {medal || `#${entry.rank}`}
                </motion.div>
                <motion.div 
                  className="lb-avatar" 
                  aria-label={displayName}
                  whileHover={shouldReduceMotion ? {} : { scale: 1.1, rotate: 5 }}
                  transition={transitionFast}
                  style={{ overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  {entry.user?.avatar_url || entry.avatar_url ? (
                    <img 
                      src={entry.user?.avatar_url || entry.avatar_url} 
                      alt={displayName} 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }} 
                    />
                  ) : (
                    initials
                  )}
                </motion.div>
                <div className="lb-name">{displayName}</div>
                <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{entry.badge_count ?? 0} badges</div>
                <motion.div 
                  className="lb-pts"
                  whileHover={shouldReduceMotion ? {} : { scale: 1.05 }}
                  transition={transitionFast}
                >
                  {pts} XP
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* ── UNLOCK CELEBRATION MODAL ── */}
      <AnimatePresence>
        {showCelebration && (
          <motion.div 
            className="unlock-overlay open"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transitionMedium}
            onClick={handleDismissCelebration}
          >
            <motion.div 
              className="unlock-modal"
              initial={{ scale: 0.85, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 20, opacity: 0 }}
              transition={transitionSpring}
              onClick={(e) => e.stopPropagation()}
            >
              <ConfettiPieces />
              <span className="um-badge-shine">
                {showCelebration?.emoji || showCelebration?.icon_url || '🏅'}
              </span>
              <div className="um-label">🎉 Badge Unlocked!</div>
              <div className="um-name">{showCelebration?.name}</div>
              <div className="um-desc">{showCelebration?.description}</div>
              {showCelebration?.points && (
                <div className="um-pts">+{showCelebration.points} XP earned</div>
              )}
              <button className="um-dismiss" onClick={handleDismissCelebration}>
                Awesome! Keep Going →
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
