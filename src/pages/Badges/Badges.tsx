import React, { useState, useMemo, useEffect } from 'react';
import { useBadges, BadgeCatalogueItem } from '../../hooks/useBadges';
import { useProgress } from '../../hooks/useProgress';
import { motion, useReducedMotion, Variants, AnimatePresence } from 'framer-motion';
import './Badges.css';

// ── Framer Motion Animation Variants ────────────────────────────────────────

const containerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.03
    }
  }
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0, 
    transition: { type: 'spring', stiffness: 300, damping: 24 } 
  },
  hover: {
    y: -6,
    scale: 1.015,
    transition: { duration: 0.25, ease: 'easeOut' }
  }
};

const emojiVariants: Variants = {
  initial: { scale: 1, rotate: 0 },
  hover: { scale: 1.12, rotate: -5, transition: { type: 'spring', stiffness: 400, damping: 20 } }
};

const tooltipVariants: Variants = {
  hidden: { opacity: 0, y: 4, scale: 0.95, x: '-50%' },
  hover: { opacity: 1, y: 0, scale: 1, x: '-50%', transition: { duration: 0.2, ease: 'easeOut' } }
};

const progressFillVariants: Variants = {
  hidden: { width: 0 },
  visible: (targetWidth: number) => ({
    width: `${targetWidth}%`,
    transition: { duration: 1.0, ease: 'easeOut' }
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

  // Find next streak target
  const streakMilestones = [7, 14, 17, 30];
  const nextMilestone = streakMilestones.find(m => m > currentStreak) || 30;
  const daysToNext = Math.max(0, nextMilestone - currentStreak);

  // Next milestone badge name
  const nextBadgeName = useMemo(() => {
    if (nextMilestone === 7) return 'Week Warrior';
    if (nextMilestone === 14) return 'Fortnight Force';
    if (nextMilestone === 17) return 'Iron Consistency';
    return 'Unstoppable';
  }, [nextMilestone]);

  return (
    <div className="content">
      {/* ── SUMMARY HERO ── */}
      <div className="summary-hero">
        <div className="sh-inner">
          {/* Left */}
          <div className="sh-left">
            <div className="sh-greeting"><div className="gdot"></div>Your Achievement Hub</div>
            <h1 className="sh-title">{totalEarned} Badges<br /><span>Earned.</span></h1>
            <p className="sh-sub">
              You've unlocked {totalEarned} of {totalCatalogue} badges. Keep hitting your breaks to earn more — you're {daysToNext} days from your next unlock.
            </p>
            <div className="overall-prog-wrap">
              <div className="opl-row">
                <span className="opl-lbl">Overall Progress</span>
                <span className="opl-val">{totalEarned} / {totalCatalogue} unlocked</span>
              </div>
              <div className="overall-bar">
                <div 
                  className="overall-bar-fill" 
                  style={{ 
                    width: `${overallPct}%`,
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
            <div className="sh-stat">
              <div className="sh-stat-v" style={{ color: 'var(--accent)' }}>
                {categoriesWithProgress}/{categories.length} <span style={{ fontSize: '1rem', opacity: .5 }}>cat</span>
              </div>
              <div className="sh-stat-l">Categories with progress</div>
            </div>
            <div className="sh-stat">
              <div className="sh-stat-v" style={{ color: 'var(--accent4)' }}>
                {inProgressCount} <span style={{ fontSize: '1rem', opacity: .5 }}>in-prog</span>
              </div>
              <div className="sh-stat-l">Badges actively in progress</div>
            </div>
            <div className="sh-stat">
              <div className="sh-stat-v" style={{ color: 'var(--accent2)' }}>
                {totalBreaks} <span style={{ fontSize: '1rem', opacity: .5 }}>actions</span>
              </div>
              <div className="sh-stat-l">Total qualifying actions logged</div>
            </div>
          </div>

          {/* Right: streak ring */}
          <div className="sh-right">
            <div className="streak-ring-wrap">
              <svg className="sring-svg" viewBox="0 0 160 160" width="160" height="160">
                <defs>
                  <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor={ringGradStart} />
                    <stop offset="100%" stopColor={ringGradEnd} />
                  </linearGradient>
                </defs>
                <circle className="sring-bg" cx="80" cy="80" r="70" />
                <circle 
                  className="sring-fill" 
                  cx="80" 
                  cy="80" 
                  r="70" 
                  style={{
                    strokeDasharray: '440',
                    strokeDashoffset: 440 - (440 * Math.min(currentStreak / nextMilestone, 1))
                  }}
                />
              </svg>
              <div className="sring-center">
                <div className="sring-n">{currentStreak}</div>
                <div className="sring-l">day streak</div>
              </div>
            </div>
            <div className="sring-sub">
              Personal best {longestStreak}d 🔥<br />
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
                <div 
                  key={earned.id || earned.badge_id || `recent-${i}`} 
                  className="recent-badge" 
                  style={{ animationDelay: `${i * 0.045}s` }}
                  onClick={() => {
                    if (isEarned(badge.id)) {
                      setShowCelebration(badge);
                    }
                  }}
                >
                  <div className="rb-emo-wrap">
                    <span className="rb-emo">{badge.emoji || '🏅'}</span>
                    <div className="rb-shine">✓</div>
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
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PAGE TABS ── */}
      <div className="page-tabs">
        <button className={`page-tab ${activeTab === 'badges' ? 'active' : ''}`} onClick={() => handleTabSwitch('badges')}>🏅 Badges</button>
        <button className={`page-tab ${activeTab === 'leaderboard' ? 'active' : ''}`} onClick={() => handleTabSwitch('leaderboard')}>🏆 Leaderboard</button>
      </div>

      {activeTab === 'badges' && (
        <>
          {/* ── FILTER BAR ── */}
          <div className="filter-bar">
            <div className="cat-tabs">
              <button 
                className={`cat-tab ct-all ${activeCat === 'all' ? 'active' : ''}`} 
                onClick={() => setActiveCat('all')}
                style={activeCat === 'all' ? {
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  color: '#EFF1F8',
                  fontWeight: 600,
                } : undefined}
              >
                🔥 All <span className="tab-cnt">{totalCatalogue}</span>
              </button>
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
                  <button
                    key={cat.label}
                    className={`cat-tab ct-${cat.label.toLowerCase().replace(/\s+/g, '')} ${activeCat === cat.label ? 'active' : ''}`}
                    style={activeStyle}
                    onClick={() => setActiveCat(cat.label)}
                  >
                    {cat.emoji} {cat.label} <span className="tab-cnt">{count}</span>
                  </button>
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

                return (
                  <motion.div
                    key={badge.id}
                    className={`badge-card ${status}`}
                    variants={cardVariants}
                    whileHover={shouldReduceMotion ? {} : 'hover'}
                    whileTap={{ scale: 0.99 }}
                    style={cardStyle}
                    onMouseEnter={() => setHoveredBadgeId(badge.id)}
                    onMouseLeave={() => setHoveredBadgeId(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardClick(badge.id);
                    }}
                  >
                    <div 
                      className="bc-top-bar" 
                      style={{ 
                        background: `linear-gradient(90deg, ${badge.gradient_start || accentColor}, ${badge.gradient_end || '#35F1C8'})` 
                      }} 
                    />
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
                          variants={emojiVariants}
                        >
                          {isSecret ? '🔒' : (badge.emoji || badge.icon_url || '🏅')}
                        </motion.span>
                        {earned && <div className="unlock-sparkle">✓</div>}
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
        </>
      )}

      {activeTab === 'leaderboard' && (
        <div className="leaderboard-list">
          {leaderboard.isLoading && (
            <div style={{ textAlign: 'center', padding: '40px', color: 'var(--muted)' }}>Loading leaderboard…</div>
          )}
          {(leaderboard.data?.leaderboard ?? []).map((entry) => {
            const medal = entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : null;
            const initials = (entry.display_name || '').split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
            return (
              <div key={entry.user_id} className={`lb-row ${entry.rank <= 3 ? 'top-3' : ''}`}>
                <div className="lb-rank" style={{ color: entry.rank <= 3 ? 'var(--accent)' : 'var(--muted)' }}>
                  {medal || `#${entry.rank}`}
                </div>
                <div className="lb-avatar">{initials}</div>
                <div className="lb-name">{entry.display_name || 'Anonymous'}</div>
                <div style={{ fontSize: '.72rem', color: 'var(--muted)' }}>{entry.badge_count} badges</div>
                <div className="lb-pts">{entry.total_points} XP</div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── UNLOCK CELEBRATION MODAL ── */}
      <div className={`unlock-overlay ${showCelebration ? 'open' : ''}`}>
        <div className="unlock-modal">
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
        </div>
      </div>
    </div>
  );
}
