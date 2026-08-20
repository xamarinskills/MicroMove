// src/pages/Profile/ProfilePage.tsx
// MicroMove — My Profile page
// Production-quality, fully integrated with existing APIs + Framer Motion.
// Visual reference: Dummy-Desk-fit/page13_profile.html

import React, { useEffect, useRef, useState } from 'react';
import { motion, Variants, animate } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useEffectiveReduceMotion } from '../../hooks/useEffectiveReduceMotion';
import { useProfile, type WeeklyBar, type DotState } from '../../hooks/useProfile';
import { useSettings } from '../../hooks/useSettings';
import { useAuthStore } from '../../store/auth.store';
import { supabase } from '../../lib/supabase';
import './ProfilePage.css';

// ── Motion Variants ──────────────────────────────────────────────────────────
const pageVariants: Variants = {
  hidden:  { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.05 } },
};
const sectionVariants: Variants = {
  hidden:  { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
};
const cardVariants: Variants = {
  hidden:  { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } },
};
const kpiVariants: Variants = {
  hidden:  { opacity: 0, y: 16, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] } },
};

// ── Animated Counter ─────────────────────────────────────────────────────────
function AnimatedCounter({
  value,
  duration = 1.2,
  suffix = '',
}: {
  value: number;
  duration?: number;
  suffix?: string;
}) {
  const reduce = useEffectiveReduceMotion();
  const [display, setDisplay] = useState(reduce ? value : 0);

  useEffect(() => {
    if (reduce) { setDisplay(value); return; }
    const ctrl = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => ctrl.stop();
  }, [value, duration, reduce]);

  return <>{display.toLocaleString()}{suffix}</>;
}

// ── Animated Progress Bar ────────────────────────────────────────────────────
function AnimatedBar({
  pct,
  fillClass,
  delay = 0,
}: {
  pct: number;
  fillClass: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useEffectiveReduceMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) { el.style.width = `${pct}%`; return; }
    el.style.width = '0%';
    const timer = setTimeout(() => {
      el.style.width = `${pct}%`;
    }, delay);
    return () => clearTimeout(timer);
  }, [pct, delay, reduce]);

  return (
    <div className="pp-progress-track">
      <div ref={ref} className={`pp-progress-fill ${fillClass}`} style={{ width: '0%' }} />
    </div>
  );
}

// ── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({
  icon,
  label,
  value,
  deltaLabel,
  deltaPositive,
  colorClass,
}: {
  icon: string;
  label: string;
  value: number;
  deltaLabel: string;
  deltaPositive: boolean;
  colorClass: string;
}) {
  const reduce = useEffectiveReduceMotion();
  return (
    <motion.div
      className={`pp-kpi ${colorClass}`}
      variants={kpiVariants}
      whileHover={reduce ? {} : { y: -3, transition: { duration: 0.2 } }}
      data-testid={`pp-kpi-${colorClass}`}
    >
      <div className="pp-kpi-icon">{icon}</div>
      <div className="pp-kpi-label">{label}</div>
      <div className="pp-kpi-value">
        <AnimatedCounter value={value} />
      </div>
      <div className={`pp-kpi-delta ${deltaPositive ? 'pp-delta-up' : 'pp-delta-muted'}`}>
        {deltaPositive ? '↑' : ''}{' '}
        <span className="pp-delta-muted">{deltaLabel}</span>
      </div>
    </motion.div>
  );
}

// ── Weekly Chart ─────────────────────────────────────────────────────────────
function WeeklyActivityChart({ bars, total }: { bars: WeeklyBar[]; total: number }) {
  const reduce = useEffectiveReduceMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (reduce) { setMounted(true); return; }
    const t = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(t);
  }, [reduce]);

  if (!bars.length) {
    return <div className="pp-empty">No activity data this week yet.</div>;
  }

  return (
    <div>
      <div className="pp-chart-header">
        <div>
          <div className="pp-chart-week-label">This week</div>
          <div className="pp-chart-week-total">
            {total} <span>breaks</span>
          </div>
        </div>
        <div className="pp-chart-legend">
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              className="pp-chart-legend-dot"
              style={{ background: 'var(--accent)' }}
            />
            Breaks
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <span
              className="pp-chart-legend-dot"
              style={{ background: 'rgba(255,255,255,.12)' }}
            />
            Missed
          </span>
        </div>
      </div>
      <div className="pp-bars">
        {bars.map((b) => (
          <div key={b.day} className="pp-bar-col">
            <div className="pp-bar-val" style={{ color: b.isToday ? 'var(--accent)' : undefined }}>
              {b.breaks}
            </div>
            <div
              className={`pp-bar ${b.isToday ? 'today' : b.isFuture ? 'future' : 'past'}`}
              style={{ height: mounted ? `${b.heightPct}px` : '4px' }}
              data-testid={`pp-chart-bar-${b.day}`}
            />
            <div className="pp-bar-label">{b.day}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Streak Ring ──────────────────────────────────────────────────────────────
function StreakRing({ pct, streak }: { pct: number; streak: number }) {
  const reduce = useEffectiveReduceMotion();
  const circumference = 213;
  const offset = circumference - (pct / 100) * circumference;
  const [animated, setAnimated] = useState(false);

  useEffect(() => {
    if (reduce) { setAnimated(true); return; }
    const t = setTimeout(() => setAnimated(true), 200);
    return () => clearTimeout(t);
  }, [reduce]);

  return (
    <div className="pp-streak-ring-wrap" data-testid="pp-streak-ring">
      <svg viewBox="0 0 80 80">
        <circle className="pp-streak-ring-bg" cx="40" cy="40" r="34" />
        <circle
          className="pp-streak-ring-fill"
          cx="40" cy="40" r="34"
          style={{ strokeDashoffset: animated ? offset : circumference }}
        />
      </svg>
      <div className="pp-streak-center">
        <div className="pp-streak-num">{streak}</div>
        <div className="pp-streak-unit">days</div>
      </div>
    </div>
  );
}

// ── Profile Hero Avatar Ring (conic-gradient based on streak) ────────────────
function AvatarStreakRing({ streakPct }: { streakPct: number }) {
  const capped = Math.min(100, streakPct);
  const deg    = Math.round((capped / 100) * 360);
  return (
    <div
      className="pp-avatar-ring"
      style={{
        background: `conic-gradient(var(--accent) 0% ${deg}deg, rgba(255,255,255,.12) ${deg}deg 360deg)`,
      }}
    />
  );
}

// ── Main ProfilePage ─────────────────────────────────────────────────────────
export default function ProfilePage() {
  const navigate    = useNavigate();
  const reduce      = useEffectiveReduceMotion();
  const profile     = useProfile();
  const queryClient = useQueryClient();
  const { updateField, saveAll } = useSettings();
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [avatarImgError, setAvatarImgError] = useState(false);

  const {
    displayName,
    initials,
    avatarUrl,
    coverUrl,
    email,
    bio,
    jobTitle,
    department,
    plan,
    isPro,
    kpis,
    weeklyBars,
    bodyFocus,
    earnedBadges,
    inProgressBadges,
    recentActivity,
    streakInfo,
    dailyGoals,
    painStatus,
    quickSettings,
    planInfo,
    isLoading,
  } = profile;

  const [badgeTab, setBadgeTab] = useState<'earned' | 'in_progress'>('earned');

  const triggerAvatarUpload = () => {
    avatarInputRef.current?.click();
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB');
      return;
    }

    try {
      setIsUploading(true);
      const authUser = useAuthStore.getState().user;
      if (!authUser) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${authUser.id}/${Date.now()}.${fileExt}`;

      const { error: uploadErr } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      await updateField('profile', 'profile.avatar_url', publicUrl);
      await saveAll();
      setAvatarImgError(false);
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    } catch (err: any) {
      console.error('Avatar upload failed:', err);
      alert(`Avatar upload failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsUploading(false);
    }
  };

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="pp-page" data-testid="pp-loading">
        <div
          className="pp-skeleton"
          style={{ height: 340, borderRadius: 24, marginBottom: 28 }}
        />
        <div
          className="pp-skeleton"
          style={{ height: 120, borderRadius: 20, marginBottom: 28 }}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 356px', gap: 24 }}>
          <div className="pp-skeleton" style={{ height: 400, borderRadius: 20 }} />
          <div className="pp-skeleton" style={{ height: 400, borderRadius: 20 }} />
        </div>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <motion.div
      className="pp-page"
      variants={pageVariants}
      initial="hidden"
      animate="visible"
      data-testid="pp-page"
    >
      {/* ── PROFILE HERO ───────────────────────────────────────────────── */}
      <motion.div className="pp-hero" variants={sectionVariants} data-testid="pp-hero">
        {/* Banner */}
        <div className="pp-hero-banner">
          {coverUrl && (
            <img src={coverUrl} alt="Profile banner" className="pp-hero-banner-img" />
          )}
          <div className="pp-hero-banner-mesh" />
          <div className="pp-orb pp-orb-1" />
          <div className="pp-orb pp-orb-2" />
          <div className="pp-orb pp-orb-3" />
        </div>

        {/* Hero body */}
        <div className="pp-hero-body">
          <div className="pp-avatar-row">
            {/* Avatar with streak ring */}
            <div className="pp-avatar-wrap">
              <AvatarStreakRing streakPct={streakInfo.ringPct} />
              <div className="pp-avatar-ring-inner" />
              <div
                className="pp-avatar"
                data-testid="pp-avatar"
                onClick={triggerAvatarUpload}
                title="Click to upload profile photo"
              >
                {avatarUrl && !avatarImgError ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="pp-avatar-img"
                    onError={() => setAvatarImgError(true)}
                  />
                ) : (
                  <span className="pp-avatar-initials">{initials}</span>
                )}
                <div className="pp-avatar-overlay">
                  <span>📷</span>
                  <small>{isUploading ? 'Saving...' : 'Change'}</small>
                </div>
              </div>
              <div className="pp-online-dot" aria-hidden="true" />
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleAvatarUpload}
              />
            </div>

            {/* Name + bio + tags */}
            <div className="pp-hero-meta">
              <div className="pp-name-row">
                <h1 className="pp-name" data-testid="pp-display-name">{displayName}</h1>
                <span className="pp-badge-verified">✓ Verified</span>
                {isPro && (
                  <span className="pp-badge-plan" data-testid="pp-plan-badge">
                    {planInfo.badge} {planInfo.name}
                  </span>
                )}
              </div>

              {bio ? (
                <p className="pp-bio" data-testid="pp-bio">{bio}</p>
              ) : (
                <p className="pp-bio" style={{ opacity: 0.45 }}>
                  Add a short bio in Settings to personalise your profile.
                </p>
              )}

              <div className="pp-tags">
                <span className="pp-tag">
                  <span className="pp-tag-dot" aria-hidden="true" />
                  Active Now
                </span>
                {jobTitle && (
                  <span className="pp-tag" data-testid="pp-job-title">
                    💼 {jobTitle}
                  </span>
                )}
                {department && (
                  <span className="pp-tag" data-testid="pp-department">
                    🏢 {department}
                  </span>
                )}
                {email && (
                  <span className="pp-tag" data-testid="pp-email-tag">
                    ✉️ {email}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Hero action buttons */}
          <div className="pp-hero-actions">
            <button
              className="pp-action-btn primary"
              onClick={() => navigate('/settings')}
              data-testid="pp-edit-btn"
            >
              ✏️ Edit Profile
            </button>
            <button
              className="pp-action-btn"
              onClick={() => navigate('/progress')}
              data-testid="pp-report-btn"
            >
              📊 Full Report
            </button>
            <button
              className="pp-action-btn"
              onClick={() => navigate('/badges')}
              data-testid="pp-badges-btn"
            >
              🎖 Badges
            </button>
            <button
              className="pp-action-btn"
              onClick={() => navigate('/settings')}
              data-testid="pp-settings-btn"
            >
              ⚙️ Settings
            </button>
          </div>
        </div>
      </motion.div>

      {/* ── KPI STRIP ──────────────────────────────────────────────────── */}
      <motion.div
        className="pp-kpi-strip"
        variants={{ visible: { transition: { staggerChildren: 0.07 } } }}
      >
        <KpiCard
          icon="🔥"
          label="Current Streak"
          value={kpis.streak}
          deltaLabel={`Best: ${kpis.bestStreak} days all-time`}
          deltaPositive={kpis.streak > 0}
          colorClass="lime"
        />
        <KpiCard
          icon="🧘"
          label="Breaks This Week"
          value={kpis.breaksThisWeek}
          deltaLabel="this week"
          deltaPositive={kpis.breaksThisWeek > 0}
          colorClass="teal"
        />
        <KpiCard
          icon="💎"
          label="XP Points"
          value={kpis.totalXp}
          deltaLabel="total earned"
          deltaPositive={kpis.totalXp > 0}
          colorClass="blue"
        />
        <KpiCard
          icon="❤️"
          label="Health Score"
          value={kpis.healthScore}
          deltaLabel={
            kpis.healthScoreChange > 0
              ? `+${kpis.healthScoreChange} pts this week`
              : 'no change this week'
          }
          deltaPositive={kpis.healthScoreChange > 0}
          colorClass="gold"
        />
      </motion.div>

      {/* ── TWO-COL LAYOUT ─────────────────────────────────────────────── */}
      <div className="pp-two-col">

        {/* ───────── LEFT COLUMN ───────── */}
        <div>

          {/* 01 — Weekly Activity */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num">01</span>
                Weekly Activity
              </div>
              <Link to="/progress" className="pp-sec-link" data-testid="pp-link-progress">
                View all →
              </Link>
            </div>
            <div className="pp-card">
              <WeeklyActivityChart bars={weeklyBars} total={kpis.breaksThisWeek} />
            </div>
          </motion.div>

          {/* 02 — Body Focus Areas */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num">02</span>
                Body Focus Areas
              </div>
              <Link
                to="/pain-conditions"
                className="pp-sec-link"
                data-testid="pp-link-conditions"
              >
                Customize →
              </Link>
            </div>
            <div className="pp-card">
              {bodyFocus.length > 0 ? (
                <div className="pp-progress-list">
                  {bodyFocus.map((area, i) => (
                    <div className="pp-progress-row" key={area.name}>
                      <div className="pp-progress-header">
                        <div className="pp-progress-name">
                          {area.emoji} {area.name}
                        </div>
                        <div
                          className={`pp-progress-count ${area.fillClass.replace('pp-fill-', 'pp-count-')}`}
                        >
                          {area.count} exercises
                        </div>
                      </div>
                      <AnimatedBar
                        pct={area.pct}
                        fillClass={area.fillClass}
                        delay={i * 80}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pp-empty">
                  Complete exercises to see your body focus breakdown.
                </div>
              )}
            </div>
          </motion.div>

          {/* 03 — Achievements */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num">03</span>
                Achievements
              </div>
              <div className="pp-sec-actions">
                <div className="pp-badge-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={badgeTab === 'earned'}
                    className={`pp-badge-tab-btn ${badgeTab === 'earned' ? 'active' : ''}`}
                    onClick={() => setBadgeTab('earned')}
                    data-testid="pp-tab-earned-badges"
                  >
                    Earned ({earnedBadges.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={badgeTab === 'in_progress'}
                    className={`pp-badge-tab-btn ${badgeTab === 'in_progress' ? 'active' : ''}`}
                    onClick={() => setBadgeTab('in_progress')}
                    data-testid="pp-tab-inprog-badges"
                  >
                    In Progress ({inProgressBadges.length})
                  </button>
                </div>
                <Link to="/badges" className="pp-sec-link" data-testid="pp-link-badges">
                  All 58 badges →
                </Link>
              </div>
            </div>

            {badgeTab === 'earned' ? (
              earnedBadges.length === 0 ? (
                <div className="pp-card">
                  <div className="pp-empty">
                    🎖 Complete exercises to earn your first badge!
                  </div>
                </div>
              ) : (
                <div className="pp-badges-grid" data-testid="pp-badges-grid">
                  {earnedBadges.map((b) => (
                    <motion.div
                      key={b.id}
                      className="pp-badge-card unlocked"
                      style={{
                        borderColor: `${b.accentColor}33`,
                      }}
                      variants={cardVariants}
                      whileHover={reduce ? {} : { y: -4, transition: { duration: 0.2 } }}
                      data-testid={`pp-badge-${b.id}`}
                    >
                      {b.isNew && <span className="pp-badge-new">New!</span>}
                      <div
                        className="pp-badge-icon-wrap"
                        style={{ background: b.bgColor }}
                      >
                        <div
                          className="pp-badge-glow"
                          style={{ background: b.accentColor }}
                        />
                        {b.emoji}
                      </div>
                      <div className="pp-badge-name">{b.name}</div>
                      <div className="pp-badge-desc">{b.description}</div>
                      <div className="pp-badge-meta">
                        {b.category && (
                          <span className="pp-badge-pill">{b.category}</span>
                        )}
                        {b.points ? (
                          <span className="pp-badge-points">+{b.points} XP</span>
                        ) : null}
                      </div>
                    </motion.div>
                  ))}
                </div>
              )
            ) : (
              inProgressBadges.length === 0 ? (
                <div className="pp-card">
                  <div className="pp-empty">
                    🏆 All available badges completed! Amazing job!
                  </div>
                </div>
              ) : (
                <div className="pp-badges-grid" data-testid="pp-badges-grid-inprog">
                  {inProgressBadges.map((b) => (
                    <motion.div
                      key={b.id}
                      className="pp-badge-card locked"
                      variants={cardVariants}
                      whileHover={reduce ? {} : { y: -2, transition: { duration: 0.2 } }}
                      data-testid={`pp-badge-locked-${b.id}`}
                    >
                      <div className="pp-badge-icon-wrap">{b.emoji}</div>
                      <div className="pp-badge-name">{b.name}</div>
                      <div className="pp-badge-desc">{b.description}</div>
                      <div className="pp-badge-progress-bar">
                        <AnimatedBar pct={b.progressPct} fillClass="pp-fill-lime" />
                      </div>
                      <div className="pp-badge-lock-overlay">🔒 {b.remaining}</div>
                    </motion.div>
                  ))}
                </div>
              )
            )}
          </motion.div>

          {/* 04 — Recent Activity */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num">04</span>
                Recent Activity
              </div>
              <Link to="/progress" className="pp-sec-link" data-testid="pp-link-activity">
                View all →
              </Link>
            </div>
            <div className="pp-card">
              {recentActivity.length > 0 ? (
                <div className="pp-feed" data-testid="pp-feed">
                  {recentActivity.map((item) => (
                    <div
                      key={item.id}
                      className="pp-feed-item"
                      data-testid={`pp-feed-${item.id}`}
                    >
                      <div
                        className="pp-feed-icon"
                        style={{ background: item.iconBg }}
                      >
                        {item.icon}
                      </div>
                      <div className="pp-feed-body">
                        <div className="pp-feed-title">
                          <span className="pp-feed-name">{item.title}</span>
                          {item.category && (
                            <span className="pp-feed-cat-pill">{item.category}</span>
                          )}
                        </div>
                        <div className="pp-feed-meta">
                          <span className={`pp-feed-time ${item.isToday ? 'today' : ''}`}>
                            {item.time}
                          </span>
                          {item.meta && <span> · {item.meta}</span>}
                          {item.xpEarned ? (
                            <span className="pp-feed-xp"> · +{item.xpEarned} XP</span>
                          ) : null}
                        </div>
                      </div>
                      <div className={`pp-feed-dot ${item.dotColor}`} aria-hidden="true" />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pp-empty">
                  Complete your first exercise break to see activity here. 🚀
                </div>
              )}
            </div>
          </motion.div>
        </div>

        {/* ───────── RIGHT COLUMN ───────── */}
        <div>

          {/* Streak Card */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num" style={{ background: 'transparent', border: 'none', color: 'var(--dv2-text-sub)' }}>—</span>
                Streak
              </div>
            </div>
            <div className="pp-streak-card" data-testid="pp-streak-card">
              {/* Ring + info */}
              <div className="pp-streak-hero">
                <StreakRing pct={streakInfo.ringPct} streak={streakInfo.currentStreak} />
                <div>
                  <div className="pp-streak-info-title">{streakInfo.label}</div>
                  <div className="pp-streak-info-sub">
                    {streakInfo.currentStreak}-day active streak
                    <br />
                    Best: {streakInfo.bestStreak} days · Keep going!
                  </div>
                </div>
              </div>

              {/* Day dots */}
              <div className="pp-streak-dots" data-testid="pp-streak-dots">
                {streakInfo.dots.map((state: DotState, i: number) => (
                  <div key={i} className={`pp-s-dot ${state}`} aria-hidden="true" />
                ))}
              </div>

              <div className="pp-streak-hint">
                Day {streakInfo.currentStreak} today · {streakInfo.daysToMilestone} more for your{' '}
                {streakInfo.milestoneTarget}-day milestone badge 🏅
              </div>

              {/* Daily goals */}
              <div className="pp-goal-list" data-testid="pp-daily-goals">
                {dailyGoals.map((g) => (
                  <div className="pp-goal-item" key={g.label}>
                    <div className="pp-goal-header">
                      <div className="pp-goal-name">
                        {g.emoji} {g.label}
                      </div>
                      <div
                        className={`pp-goal-pct ${g.fillClass.replace('pp-fill-', 'pp-count-')}`}
                      >
                        {g.current} / {g.target}
                      </div>
                    </div>
                    <AnimatedBar pct={g.pct} fillClass={g.fillClass} />
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Pain Status */}
          {painStatus.length > 0 && (
            <motion.div className="pp-sec" variants={sectionVariants}>
              <div className="pp-sec-head">
                <div className="pp-sec-title">
                  <span className="pp-sec-num" style={{ background: 'transparent', border: 'none', color: 'var(--dv2-text-sub)' }}>—</span>
                  Pain Status
                </div>
                <Link
                  to="/pain-conditions"
                  className="pp-sec-link"
                  data-testid="pp-link-pain"
                >
                  Log pain →
                </Link>
              </div>
              <div className="pp-card" data-testid="pp-pain-status">
                <div className="pp-pain-avg">
                  Pain trend this week —{' '}
                  <strong>improving</strong>
                </div>
                <div className="pp-pain-areas">
                  {painStatus.map((p, i) => (
                    <div className="pp-pain-row" key={p.area}>
                      <div className="pp-pain-name">{p.area}</div>
                      <div className="pp-pain-track">
                        <div
                          className={`pp-pain-fill ${p.fillClass}`}
                          style={{ width: `${p.pct}%` }}
                        />
                      </div>
                      <div className="pp-pain-score" style={{ color: p.color }}>
                        {p.score.toFixed(1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* Quick Settings */}
          <motion.div className="pp-sec" variants={sectionVariants}>
            <div className="pp-sec-head">
              <div className="pp-sec-title">
                <span className="pp-sec-num" style={{ background: 'transparent', border: 'none', color: 'var(--dv2-text-sub)' }}>—</span>
                Quick Settings
              </div>
            </div>
            <div className="pp-settings-card" data-testid="pp-quick-settings">
              {/* Work Schedule */}
              <button
                className="pp-settings-row"
                onClick={() => navigate('/settings')}
                data-testid="pp-settings-schedule"
              >
                <div className="pp-settings-icon pp-si-lime">📅</div>
                <div className="pp-settings-info">
                  <div className="pp-settings-label">Work Schedule</div>
                  <div className="pp-settings-value">{quickSettings.workSchedule}</div>
                </div>
                <span className="pp-settings-caret">›</span>
              </button>

              {/* Break Frequency */}
              <button
                className="pp-settings-row"
                onClick={() => navigate('/settings')}
                data-testid="pp-settings-frequency"
              >
                <div className="pp-settings-icon pp-si-teal">⏱</div>
                <div className="pp-settings-info">
                  <div className="pp-settings-label">Break Frequency</div>
                  <div className="pp-settings-value">{quickSettings.breakFrequency}</div>
                </div>
                <span className="pp-settings-caret">›</span>
              </button>

              {/* Notifications toggle */}
              <div className="pp-settings-row" data-testid="pp-settings-notifications">
                <div className="pp-settings-icon pp-si-blue">🔔</div>
                <div className="pp-settings-info">
                  <div className="pp-settings-label">Notifications</div>
                  <div className="pp-settings-value">Break alerts · Challenges · Badges</div>
                </div>
                <div
                  className={`pp-toggle ${quickSettings.notificationsEnabled ? 'on' : 'off'}`}
                  aria-label="Notifications toggle (read-only, manage in Settings)"
                  aria-readonly="true"
                >
                  <div className="pp-toggle-knob" />
                </div>
              </div>

              {/* Voice Guidance toggle */}
              <div className="pp-settings-row" data-testid="pp-settings-voice">
                <div className="pp-settings-icon pp-si-gold">🔊</div>
                <div className="pp-settings-info">
                  <div className="pp-settings-label">Voice Guidance</div>
                  <div className="pp-settings-value">
                    {quickSettings.voiceGuidanceEnabled ? 'Enabled' : 'Disabled'}
                  </div>
                </div>
                <div
                  className={`pp-toggle ${quickSettings.voiceGuidanceEnabled ? 'on' : 'off'}`}
                  aria-label="Voice guidance toggle (read-only, manage in Settings)"
                  aria-readonly="true"
                >
                  <div className="pp-toggle-knob" />
                </div>
              </div>

              {/* Quiet Hours toggle */}
              <div className="pp-settings-row" data-testid="pp-settings-quiet">
                <div className="pp-settings-icon pp-si-pink">🌙</div>
                <div className="pp-settings-info">
                  <div className="pp-settings-label">Quiet Hours</div>
                  <div className="pp-settings-value">{quickSettings.quietHours}</div>
                </div>
                <div
                  className={`pp-toggle ${quickSettings.quietHoursEnabled ? 'on' : 'off'}`}
                  aria-label="Quiet hours toggle (read-only, manage in Settings)"
                  aria-readonly="true"
                >
                  <div className="pp-toggle-knob" />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Plan Card */}
          <motion.div variants={sectionVariants}>
            <div className="pp-plan-card" data-testid="pp-plan-card">
              <div className="pp-plan-name">
                {planInfo.badge} {planInfo.name} Plan
              </div>
              <div className="pp-plan-sub">Active · Managing your wellness</div>
              <ul className="pp-plan-features">
                {planInfo.features.map((f) => (
                  <li key={f} className="pp-plan-feature">{f}</li>
                ))}
              </ul>
              {(plan === 'free' || plan === 'basic') && (
                <button
                  className="pp-upgrade-btn"
                  onClick={() => navigate('/pricing')}
                  data-testid="pp-upgrade-btn"
                >
                  Upgrade to Pro →
                </button>
              )}
            </div>

            {/* Team upsell */}
            {plan !== 'team' && (
              <div
                style={{
                  background: 'var(--card)',
                  border: '1px solid var(--border)',
                  borderRadius: 20,
                  padding: '18px 20px',
                  marginTop: 16,
                }}
                data-testid="pp-team-upsell"
              >
                <div
                  style={{
                    fontSize: '.78rem',
                    fontWeight: 600,
                    color: 'var(--text)',
                    marginBottom: 4,
                  }}
                >
                  🏢 Upgrade to Team
                </div>
                <div
                  style={{
                    fontSize: '.72rem',
                    color: 'var(--dv2-text-sub)',
                    marginBottom: 14,
                  }}
                >
                  Challenges, admin panel, company leaderboards &amp; HR analytics
                </div>
                <button
                  className="pp-upgrade-btn"
                  onClick={() => navigate('/pricing')}
                  data-testid="pp-team-btn"
                >
                  Explore Team Plan →
                </button>
              </div>
            )}
          </motion.div>

        </div>
        {/* ───────── /RIGHT COLUMN ───────── */}
      </div>
    </motion.div>
  );
}
