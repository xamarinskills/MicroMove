import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useBadges, BadgeCatalogueItem } from '../../hooks/useBadges';
import { useProgress } from '../../hooks/useProgress';
import { motion, Variants, AnimatePresence, animate } from 'framer-motion';
import { useEffectiveReduceMotion } from '../../hooks/useEffectiveReduceMotion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import SpotlightSection, { buildSpotlightBadges } from './sections/SpotlightSection';
import VaultSection from './sections/VaultSection';
import RealmSection from './sections/RealmSection';
import LegacySection from './sections/LegacySection';
import CinematicUnlockOverlay from './components/CinematicUnlockOverlay';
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
  const lenisRef = useRef<Lenis | null>(null);
  const shouldReduceMotion = useEffectiveReduceMotion();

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
    catalogue, userBadges, leaderboard, myRank,
    showCelebration, setShowCelebration, setLeaderboardEnabled,
    notifyBadge, isEarned, getProgress, getEarnedDate, totalPoints, totalEarned,
  } = useBadges();

  const { overview } = useProgress();

  const [activeTab, setActiveTab] = useState<'badges' | 'leaderboard'>('badges');
  const [activeCat, setActiveCat] = useState('all');
  const [sortBy, setSortBy] = useState('default');
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const [hoveredBadgeId, setHoveredBadgeId] = useState<string | null>(null);

  // ── GSAP + Lenis init ─────────────────────────────────────────────────────
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    if (!shouldReduceMotion) {
      const lenis = new Lenis({
        duration: 1.2,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      });
      lenisRef.current = lenis;
      gsap.ticker.add((time: number) => lenis.raf(time * 1000));
      lenis.on('scroll', ScrollTrigger.update);
    }

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
  }, [shouldReduceMotion]);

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

  const shutterRef = useRef<HTMLDivElement>(null);

  const handleTabSwitch = (tab: 'badges' | 'leaderboard') => {
    if (tab === activeTab) return;
    if (tab === 'leaderboard') setLeaderboardEnabled(true);

    if (shouldReduceMotion) {
      setActiveTab(tab);
      return;
    }

    // Cinematic Tab Transition (Flash Cut shutter animation)
    const tl = gsap.timeline();

    // 1. Anticipation (Clicked tab press feedback scales content slightly)
    tl.to('.vault-tab.active', { scale: 0.95, duration: 0.1 });

    // 2. Camera Shutter Shuts (Flash Cut)
    tl.to(shutterRef.current, {
      opacity: 1,
      duration: 0.15,
      ease: 'power2.in',
      onComplete: () => {
        // Swap content
        setActiveTab(tab);
      }
    })
      // 3. Shutter Opens & Reveal new content
      .to(shutterRef.current, {
        opacity: 0,
        duration: 0.2,
        ease: 'power2.out',
        delay: 0.15
      });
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
  const isPageError = catalogue.isError || userBadges.isError;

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

  // ── Spotlight data ──────────────────────────────────────────────────────
  const spotlightBadges = useMemo(() => buildSpotlightBadges(
    catalogueData,
    userBadgesData?.earned ?? [],
    userBadgesData?.in_progress ?? [],
    isEarned,
    getProgress,
    getEarnedDate,
  ), [catalogueData, userBadgesData]);

  return (
    <div className="content badges-cinematic-page">
      {/* ── SUMMARY HERO — FROZEN, DO NOT EDIT ── */}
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
              whileHover={shouldReduceMotion ? {} : { color: 'var(--text)' }}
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

      {/* ── §2 SPOTLIGHT ── */}
      <SpotlightSection
        spotlightBadges={spotlightBadges}
        reduceMotion={shouldReduceMotion}
        onBadgeClick={(badge) => setShowCelebration(badge)}
      />

      {/* ── §3 VAULT ── */}
      <VaultSection
        filteredBadges={filteredBadges}
        categories={categories}
        activeCat={activeCat}
        setActiveCat={setActiveCat}
        sortBy={sortBy}
        setSortBy={setSortBy}
        activeTab={activeTab}
        setActiveTab={handleTabSwitch}
        totalCatalogue={totalCatalogue}
        isLoading={isPageLoading}
        isError={isPageError}
        onRetry={() => { catalogue.refetch(); userBadges.refetch(); }}
        leaderboard={leaderboard.data?.leaderboard ?? []}
        leaderboardLoading={leaderboard.isLoading}
        leaderboardError={leaderboard.isError}
        onLeaderboardRetry={() => leaderboard.refetch()}
        myRankData={myRank.data ?? null}
        isEarned={isEarned}
        getProgress={getProgress}
        getEarnedDate={getEarnedDate}
        onBadgeClick={(badge) => setShowCelebration(badge)}
        reduceMotion={shouldReduceMotion}
      />

      {/* ── §4 REALMS ── */}
      <RealmSection
        categories={categories}
        catalogue={catalogueData}
        isEarned={isEarned}
        getProgress={getProgress}
        reduceMotion={shouldReduceMotion}
      />

      {/* ── §5 LEGACY ── */}
      <LegacySection
        totalEarned={totalEarned}
        inProgressCount={inProgressCount}
        totalCatalogue={totalCatalogue}
        totalPoints={totalPoints}
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        reduceMotion={shouldReduceMotion}
      />

      {/* ── CINEMATIC UNLOCK OVERLAY ── */}
      <CinematicUnlockOverlay
        badge={showCelebration}
        onDismiss={handleDismissCelebration}
        reduceMotion={shouldReduceMotion}
      />

      {/* Camera Shutter Flash Cut Overlay */}
      <div ref={shutterRef} className="cin-shutter-flash" />
    </div>
  );
}
