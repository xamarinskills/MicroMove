import React, { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { springToken, transitionFast } from '../../lib/motionTokens';
import { useAuth } from '../../hooks/useAuth';
import { useProgress } from '../../hooks/useProgress';
import UpgradeBanner from '../../components/UpgradeBanner';
import { SkeletonBox, CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import './Progress.css';

/* ─── CountUp component ─── */
function CountUp({ end, duration = 1000, suffix = '', decimals = 0, isHovered = false }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTimestamp = null;
    const step = (timestamp) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const currentCount = progress * end;
      setCount(currentCount);
      if (progress < 1) {
        window.requestAnimationFrame(step);
      }
    };
    const raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [end, duration, isHovered]);

  return <span>{decimals ? count.toFixed(decimals) : Math.floor(count)}{suffix}</span>;
}

/* ─── Component ─── */
export default function ProgressPage() {
  const { meetsplan, hasFeature } = useAuth();
  const isBasicPlus = meetsplan('basic_plus');
  const hasAi = hasFeature('ai_insights');
  const [toast, setToast] = useState({ show: false, msg: '' });
  const [hoveredKpi, setHoveredKpi] = useState(null);

  const {
    period,
    setPeriod,
    sessionFilter,
    setSessionFilter,
    overview,
    weeklyBars,
    painTrend,
    healthTrend,
    heatmap,
    sessions,
    badges,
    aiInsights
  } = useProgress();

  const overviewData = overview.data;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  const showToast = (msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 2800);
  };

  const wbColors = (v) => {
    if (v >= 85) return 'var(--accent)';
    if (v >= 70) return 'rgba(200,241,53,.4)';
    return 'rgba(200,241,53,.2)';
  };

  const getCategoryClass = (slug) => {
    switch (slug) {
      case 'neck-shoulders': return 'st-p';
      case 'back-core': return 'st-b';
      case 'wrists-hands': return 'st-o';
      case 'hips-glutes': return 'st-g';
      case 'legs-circulation': return 'st-v';
      case 'full-body-reset': return 'st-t';
      default: return 'st-g';
    }
  };

  // ── 1. Map Weekly Bar Chart ──
  const chartPoints = weeklyBars.data?.chart_data || [];
  const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Generate the last 7 days ending today
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Days.push(d);
  }

  const weekData = last7Days.map(dateObj => {
    // Format local date as YYYY-MM-DD
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const localDateStr = `${yyyy}-${mm}-${dd}`;

    // Find matching point in backend data
    const match = chartPoints.find(p => {
      if (p.date === localDateStr) return true;
      try {
        return new Date(p.date).toDateString() === dateObj.toDateString();
      } catch {
        return false;
      }
    });

    const dayName = WEEK_DAYS[dateObj.getDay()];
    const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
    const isToday = dateObj.toDateString() === new Date().toDateString();
    
    return {
      day: dayName,
      v: match ? (match.count || match.value || 0) : 0,
      max: 9, // target breaks
      today: isToday,
      wknd: isWeekend
    };
  });

  const hasNoWeeklyData = chartPoints.length === 0 || chartPoints.every(p => (p.count || p.value || 0) === 0);

  // ── 2. Map Pain Improvements ──
  const painData = overviewData?.pain_improvements || [];

  // ── 3. Compute Exercise Breakdown Donut ──
  const sessionsList = sessions.data?.sessions || [];
  const categoryCounts = {};
  let totalSessionExercises = 0;
  
  sessionsList.forEach(s => {
    categoryCounts[s.category_name] = (categoryCounts[s.category_name] || 0) + 1;
    totalSessionExercises++;
  });
  
  const CAT_COLORS = {
    'Neck & Shoulders': '#F1358C',
    'Back & Core': '#358CF1',
    'Wrists & Hands': '#F1A935',
    'Hips & Glutes': '#C8F135',
    'Legs & Circulation': '#8C35F1',
    'Full Body Reset': '#35F1C8'
  };
  
  let accumulatedPercent = 0;
  const donutSegs = Object.entries(categoryCounts).map(([catName, count], idx) => {
    const pct = totalSessionExercises > 0 ? Math.round((count / totalSessionExercises) * 100) : 0;
    const c = 377; // circumference
    const dashLength = (pct / 100) * c;
    const dash = `${dashLength.toFixed(1)} ${(c - dashLength).toFixed(1)}`;
    const offset = -accumulatedPercent;
    accumulatedPercent += dashLength;
    
    return {
      color: CAT_COLORS[catName] || '#999',
      name: catName,
      pct,
      dash,
      offset: offset.toFixed(1),
      anim: `drawSeg${idx + 1} 1.2s ease 0.3s forwards`
    };
  });

  // ── 4. Map Heatmap Cells ──
  const dailyCounts = heatmap.data?.daily_counts || [];
  const countMap = {};
  dailyCounts.forEach(d => {
    countMap[d.date] = d.level;
  });
  
  const heatmapCells = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 111); // last 16 weeks (112 days)
  for (let i = 0; i < 112; i++) {
    const loopDate = new Date(startDate);
    loopDate.setDate(startDate.getDate() + i);
    const dateStr = loopDate.toISOString().split('T')[0];
    heatmapCells.push(countMap[dateStr] ?? 0);
  }

  // ── 5. Map Weekly mini bars (last 16 weeks) ──
  const weeklyAchievementBars = overviewData?.weekly_achievement_pcts || [];

  // ── 6. Map Streaks ──
  const streaksList = [];
  if (overviewData) {
    streaksList.push({
      rank: '1st',
      days: overviewData.longest_streak,
      label: `${overviewData.longest_streak} days`,
      dates: 'All-Time Best',
      barW: '100%',
      active: false,
      best: true
    });
    if (overviewData.current_streak > 0) {
      const activeBarW = overviewData.longest_streak > 0 ? `${Math.round((overviewData.current_streak / overviewData.longest_streak) * 100)}%` : '0%';
      streaksList.push({
        rank: '2nd',
        days: overviewData.current_streak,
        label: `${overviewData.current_streak} days`,
        dates: 'Current Streak',
        barW: activeBarW,
        active: true,
        best: false
      });
    }
  }

  // ── 7. Map Badges ──
  const earnedBadges = badges.data?.earned || [];
  const inProgressBadges = badges.data?.in_progress || [];
  const allBadges = [
    ...earnedBadges.map(b => ({ ...b, earned: true, date: b.earned_at ? new Date(b.earned_at).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'Jan 1' })),
    ...inProgressBadges.map(b => ({ ...b, earned: false, prog: b.progress_pct || 0 }))
  ];

  // ── 8. Map AI Insights ──
  const insightsList = aiInsights.data || [];

  return (
    <div className="progress-container">
      {/* ── Subheader ── */}
      <div className="progress-subheader" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div className="tb-l">
          <div className="tb-crumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.9rem', fontWeight: 500 }}>
            <span className="tb-app" style={{ color: 'var(--muted)' }}>MicroMove</span>
            <span className="tb-sep" style={{ color: 'var(--border)' }}>/</span>
            <span>📈</span>
            <span className="tb-pg" style={{ color: 'var(--text)' }}>Progress</span>
          </div>
        </div>
        <div className="tb-r" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <select
            className="period-sel"
            onChange={(e) => {
              setPeriod(e.target.value);
              showToast('Updating progress view…');
            }}
            value={period}
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="3m">Last 3 Months</option>
            <option value="year">This Year</option>
          </select>
        </div>
      </div>

      <div className="progress-page-content">

          {/* ── Export nudge banner ── */}
          {overviewData && overviewData.best_month_name && (
            <motion.div
              className="export-card premium-card"
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0 }}
              whileHover={{ y: -2, borderColor: 'rgba(200, 241, 53, 0.35)', boxShadow: '0 12px 30px rgba(200, 241, 53, 0.08)' }}
            >
              <motion.div
                className="exp-ico"
                whileHover={{ scale: 1.15, rotate: 10 }}
                transition={springToken}
              >
                🎉
              </motion.div>
              <div style={{ flex: 1 }}>
                <div className="exp-t">{overviewData.best_month_name} is your best month ever!</div>
                <div className="exp-s">
                  {overviewData.total_breaks} breaks completed · 
                  Pain score {overviewData.pain_score_current !== null && overviewData.pain_score_previous !== null && overviewData.pain_score_previous > 0 ? `down ${Math.round(((overviewData.pain_score_previous - overviewData.pain_score_current) / overviewData.pain_score_previous) * 100)}%` : 'stable'} · 
                  {overviewData.current_streak}-day streak · 
                  Health score {overviewData.health_score_current}/100
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0, zIndex: 2 }}>
                <motion.button
                  className="tb-btn"
                  onClick={() => showToast('Opening report…')}
                  whileHover={{ scale: 1.03, y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  transition={transitionFast}
                >
                  View Report
                </motion.button>
                <motion.button
                  className="tb-cta"
                  onClick={() => showToast('Report downloading…')}
                  whileHover={{ scale: 1.03, y: -1, boxShadow: '0 8px 20px rgba(200,241,53,0.3)' }}
                  whileTap={{ scale: 0.97 }}
                  transition={transitionFast}
                >
                  📥 Download PDF
                </motion.button>
              </div>
            </motion.div>
          )}

          {/* ── KPI Strip ── */}
          {overview.isLoading ? (
            <div className="kpi-row">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="kpi" style={{ padding: '16px' }}>
                  <SkeletonBox width="60%" height="16px" style={{ marginBottom: '12px' }} />
                  <SkeletonBox width="80%" height="28px" style={{ marginBottom: '8px' }} />
                  <SkeletonBox width="50%" height="14px" />
                </div>
              ))}
            </div>
          ) : (
            <div className="kpi-row">
              {/* Breaks */}
              <motion.div
                className="kpi premium-card"
                style={{ animation: 'none' }}
                onMouseMove={handleMouseMove}
                onHoverStart={() => setHoveredKpi(0)}
                onHoverEnd={() => setHoveredKpi(null)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springToken, delay: 0.1 }}
                whileHover={{ y: -4, scale: 1.01, borderColor: 'rgba(255,255,255,.13)' }}
              >
                <div className="kpi-top">
                  <div className="kpi-lbl">Total Breaks</div>
                  <motion.div
                    className="kpi-ico kg"
                    animate={hoveredKpi === 0 ? { scale: 1.25, rotate: 12 } : { scale: 1, rotate: 0 }}
                    transition={springToken}
                  >
                    ☑️
                  </motion.div>
                </div>
                <div className="kpi-val">
                  <CountUp end={overviewData?.total_breaks ?? 0} isHovered={hoveredKpi === 0} />
                </div>
                <div className="kpi-d ku">
                  {overviewData?.total_breaks > overviewData?.prev_period_breaks ? '↑' : '↓'} Completed this period
                </div>
                <div className="kpi-trend">
                  <span style={{ color: 'var(--accent)', fontSize: '0.7rem' }}>▲</span>
                  <span style={{ color: 'var(--mu2)' }}>Prev period: {overviewData?.prev_period_breaks ?? 0}</span>
                </div>
                <div className="kpi-bar bar-shimmer-wrap">
                  <div className="kpi-bf" style={{ width: `${Math.min(100, Math.round(((overviewData?.total_breaks ?? 0) / Math.max(1, overviewData?.prev_period_breaks ?? 1)) * 100))}%`, background: 'var(--accent)' }} />
                </div>
              </motion.div>
              
              {/* Streak */}
              <motion.div
                className="kpi premium-card"
                style={{ animation: 'none' }}
                onMouseMove={handleMouseMove}
                onHoverStart={() => setHoveredKpi(1)}
                onHoverEnd={() => setHoveredKpi(null)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springToken, delay: 0.12 }}
                whileHover={{ y: -4, scale: 1.01, borderColor: 'rgba(255,255,255,.13)' }}
              >
                <div className="kpi-top">
                  <div className="kpi-lbl">Current Streak</div>
                  <motion.div
                    className="kpi-ico ko"
                    animate={hoveredKpi === 1 ? { scale: 1.25, y: -2 } : { scale: 1, y: 0 }}
                    transition={springToken}
                  >
                    <span className="fire-breath">🔥</span>
                  </motion.div>
                </div>
                <div className="kpi-val" style={{ color: 'var(--a4)' }}>
                  <CountUp end={overviewData?.current_streak ?? 0} isHovered={hoveredKpi === 1} />
                  <span style={{ fontSize: '0.85rem', opacity: 0.5 }}>d</span>
                </div>
                <div className="kpi-d ku">All-time best: {overviewData?.longest_streak ?? 0}d</div>
                <div className="kpi-trend">
                  <span style={{ color: 'var(--a4)', fontSize: '0.7rem' }}>▲</span>
                  <span style={{ color: 'var(--mu2)' }}>Longest: {overviewData?.longest_streak ?? 0} days</span>
                </div>
                <div className="kpi-bar bar-shimmer-wrap">
                  <div className="kpi-bf" style={{ width: `${Math.min(100, Math.round(((overviewData?.current_streak ?? 0) / Math.max(1, overviewData?.longest_streak ?? 1)) * 100))}%`, background: 'var(--a4)' }} />
                </div>
              </motion.div>

              {/* Pain */}
              <motion.div
                className="kpi premium-card"
                style={{ animation: 'none' }}
                onMouseMove={handleMouseMove}
                onHoverStart={() => setHoveredKpi(2)}
                onHoverEnd={() => setHoveredKpi(null)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springToken, delay: 0.14 }}
                whileHover={{ y: -4, scale: 1.01, borderColor: 'rgba(255,255,255,.13)' }}
              >
                <div className="kpi-top">
                  <div className="kpi-lbl">Pain Score Now</div>
                  <motion.div
                    className="kpi-ico kg"
                    animate={hoveredKpi === 2 ? { scale: 1.25, rotate: -15 } : { scale: 1, rotate: 0 }}
                    transition={springToken}
                  >
                    💊
                  </motion.div>
                </div>
                <div className="kpi-val" style={{ color: 'var(--accent)' }}>
                  {overviewData?.pain_score_current !== null ? (
                    <CountUp end={overviewData.pain_score_current} decimals={1} isHovered={hoveredKpi === 2} />
                  ) : 'N/A'}
                  <span style={{ fontSize: '0.85rem', opacity: 0.5 }}>/10</span>
                </div>
                <div className="kpi-d ku">
                  {overviewData?.pain_score_previous !== null ? `Started at ${overviewData.pain_score_previous.toFixed(1)}` : 'No logs yet'}
                </div>
                <div className="kpi-trend">
                  {overviewData?.pain_score_current !== null && overviewData?.pain_score_previous !== null && (
                    <>
                      <span style={{ color: 'var(--accent)', fontSize: '0.7rem' }}>
                        {overviewData.pain_score_current < overviewData.pain_score_previous ? '↓' : '↑'}
                      </span>
                      <span style={{ color: 'var(--mu2)' }}>
                        {Math.abs(Math.round(((overviewData.pain_score_previous - overviewData.pain_score_current) / overviewData.pain_score_previous) * 100))}% change
                      </span>
                    </>
                  )}
                </div>
                <div className="kpi-bar bar-shimmer-wrap">
                  <div className="kpi-bf" style={{ width: `${(overviewData?.pain_score_current ?? 0) * 10}%`, background: 'var(--accent)' }} />
                </div>
              </motion.div>

              {/* Health */}
              <motion.div
                className="kpi premium-card"
                style={{ animation: 'none' }}
                onMouseMove={handleMouseMove}
                onHoverStart={() => setHoveredKpi(3)}
                onHoverEnd={() => setHoveredKpi(null)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springToken, delay: 0.16 }}
                whileHover={{ y: -4, scale: 1.01, borderColor: 'rgba(255,255,255,.13)' }}
              >
                <div className="kpi-top">
                  <div className="kpi-lbl">Health Score</div>
                  <motion.div
                    className="kpi-ico kt"
                    animate={hoveredKpi === 3 ? { scale: [1, 1.3, 1] } : { scale: 1 }}
                    transition={{ repeat: hoveredKpi === 3 ? Infinity : 0, duration: 0.8 }}
                  >
                    💚
                  </motion.div>
                </div>
                <div className="kpi-val" style={{ color: 'var(--accent2)' }}>
                  <CountUp end={overviewData?.health_score_current || 0} isHovered={hoveredKpi === 3} />
                </div>
                <div className="kpi-d ku">
                  Previous: {overviewData?.health_score_previous ?? 0}
                </div>
                <div className="kpi-trend">
                  <span style={{ color: 'var(--accent2)', fontSize: '0.7rem' }}>▲</span>
                  <span style={{ color: 'var(--mu2)' }}>
                    {overviewData?.health_score_current > overviewData?.health_score_previous ? '+' : ''}
                    {overviewData?.health_score_current - overviewData?.health_score_previous} pts diff
                  </span>
                </div>
                <div className="kpi-bar bar-shimmer-wrap">
                  <div className="kpi-bf" style={{ width: `${overviewData?.health_score_current ?? 0}%`, background: 'var(--accent2)' }} />
                </div>
              </motion.div>

              {/* Movement */}
              <motion.div
                className="kpi premium-card"
                style={{ animation: 'none' }}
                onMouseMove={handleMouseMove}
                onHoverStart={() => setHoveredKpi(4)}
                onHoverEnd={() => setHoveredKpi(null)}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springToken, delay: 0.18 }}
                whileHover={{ y: -4, scale: 1.01, borderColor: 'rgba(255,255,255,.13)' }}
              >
                <div className="kpi-top">
                  <div className="kpi-lbl">Movement Time</div>
                  <motion.div
                    className="kpi-ico kbl"
                    animate={hoveredKpi === 4 ? { rotate: 360 } : { rotate: 0 }}
                    transition={{ duration: 1, ease: "linear" }}
                  >
                    ⏱️
                  </motion.div>
                </div>
                <div className="kpi-val">
                  <CountUp end={overviewData?.movement_time_hours ?? 0} isHovered={hoveredKpi === 4} />
                  <span style={{ fontSize: '0.85rem', opacity: 0.5 }}>h</span>
                </div>
                <div className="kpi-d ku">Total duration active</div>
                <div className="kpi-trend">
                  <span style={{ color: 'var(--a6)', fontSize: '0.7rem' }}>≈</span>
                  <span style={{ color: 'var(--mu2)' }}>{overviewData?.per_day_min ?? 0} min / day</span>
                </div>
                <div className="kpi-bar bar-shimmer-wrap">
                  <div className="kpi-bf" style={{ width: `${Math.min(100, (overviewData?.per_day_min ?? 0) * 2.5)}%`, background: 'var(--a6)' }} />
                </div>
              </motion.div>
            </div>
          )}

          {/* ── Row 1: Bar chart + Pain improvements ── */}
          <div className="pg-grid21">
            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.18 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div className="card-h">
                <div>
                  <div className="card-t">📊 Daily Breaks Completed</div>
                  <div className="card-s">Target: 9 breaks/day</div>
                </div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button className="ca-btn act">Week</button>
                  <button className="ca-btn" onClick={() => showToast('Gating historical view details…')}>Month</button>
                </div>
              </div>
              <div className="card-b">
                {weeklyBars.isLoading ? (
                  <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '180px', paddingBottom: '20px' }}>
                    {[...Array(7)].map((_, i) => (
                      <SkeletonBox key={i} width="30px" height={`${40 + Math.random() * 100}px`} />
                    ))}
                  </div>
                ) : hasNoWeeklyData ? (
                  <div className="empty-state" style={{ height: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <span>📊</span>
                    <div className="empty-title" style={{ marginTop: '12px' }}>No break data recorded</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Complete your scheduled breaks to see trends here.</div>
                  </div>
                ) : (
                  <div className="bar-chart-wrap">
                    {weekData.map((d, i) => (
                      <div key={i} className="bc-col">
                        <div className="bc-wrap">
                          <motion.div
                            className={`bc-bar ${d.today ? 'bc-bt' : d.v >= d.max ? 'bc-bac' : 'bc-bd'}`}
                            style={{ height: `${Math.min(100, Math.max(4, (d.v / d.max) * 100))}%`, animationDelay: `${i * 0.06}s`, opacity: d.wknd ? 0.4 : 1 }}
                            data-v={`${d.v} breaks${d.today ? ' (so far)' : ''}`}
                            whileHover={{ scaleX: 1.08, filter: 'brightness(1.15)', transition: { duration: 0.1 } }}
                          />
                        </div>
                        <div className={`bc-day ${d.today ? 'bc-today' : ''}`}>{d.day}{d.today ? ' ●' : ''}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.7rem', color: 'var(--mu2)', marginTop: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'var(--accent)' }} />Completed</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(200,241,53,0.2)' }} />Below target</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem' }}><span style={{ color: 'var(--accent)' }}>Today ●</span></div>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.24 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div style={{ filter: !isBasicPlus ? 'blur(6px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', transition: 'filter 0.3s' }}>
                <div className="card-h">
                  <div>
                    <div className="card-t">😌 Pain Improvements</div>
                    <div className="card-s">Since you started tracking conditions</div>
                  </div>
                </div>
                <div className="card-b">
                  {overview.isLoading ? (
                    <ListSkeleton count={4} />
                  ) : painData.length === 0 ? (
                    <div className="empty-state" style={{ height: '180px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                      <span>😌</span>
                      <div className="empty-title" style={{ marginTop: '12px' }}>No active conditions</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Track conditions on the Body Map to view pain improvements.</div>
                    </div>
                  ) : (
                    <div className="pain-improve-list">
                      {painData.map(p => {
                        const improvementType = p.improvement_pct > 0 ? 'improving' : p.improvement_pct < 0 ? 'worsening' : 'neutral';
                        return (
                          <div key={p.name} className="pi-item">
                            <div className="pi-row">
                              <div className="pi-name"><span className="pi-emo">{p.emoji}</span>{p.name}</div>
                              <div className="pi-scores">
                                <span className="pi-bef">{p.score_before.toFixed(1)}</span>
                                <span className="pi-aft">{p.score_current.toFixed(1)}</span>
                                <span className="pi-delta">
                                  {p.improvement_pct > 0 ? '↓' : p.improvement_pct < 0 ? '↑' : ''}
                                  {Math.abs(p.improvement_pct)}%
                                </span>
                              </div>
                            </div>
                            <div className="pi-bar-bg">
                              <motion.div
                                className={`pi-bar-fill pi-${improvementType}`}
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.max(5, Math.min(100, p.improvement_pct))}%` }}
                                transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1], delay: 0.35 }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  <div style={{ marginTop: '16px', padding: '11px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '0.76rem', color: 'var(--mu2)', lineHeight: 1.55 }}>
                    🎯 <strong style={{ color: 'var(--accent)' }}>Tip:</strong> Consistently executing breaks that target your pain areas directly lowers your dynamic pain scores.
                  </div>
                </div>
              </div>
              {!isBasicPlus && <UpgradeBanner featureName="Pain Improvements" requiredPlan="basic_plus" />}
            </motion.div>
          </div>

          {/* ── Row 2: 90-Day Trend Line Chart ── */}
          <motion.div
            className="pg-card pg-mb premium-card"
            style={{ animation: 'none' }}
            onMouseMove={handleMouseMove}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springToken, delay: 0.3 }}
            whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
          >
            <div className="card-h">
              <div>
                <div className="card-t">📉 Health &amp; Pain Trend (Last 90 Days)</div>
                <div className="card-s">Weekly snapshots showing progress trajectory</div>
              </div>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', color: 'var(--mu2)' }}>
                  <div style={{ width: '16px', height: '2px', background: 'var(--accent)', borderRadius: '2px' }} />
                  Health Score
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', color: 'var(--mu2)' }}>
                  <div style={{ width: '16px', height: '2px', background: 'var(--accent3)', borderRadius: '2px' }} />
                  Pain Score
                </div>
              </div>
            </div>
            <div className="card-b">
              {painTrend.isLoading || healthTrend.isLoading ? (
                <SkeletonBox width="100%" height="220px" />
              ) : (
                <div className="line-chart-wrap">
                  <svg className="lc-svg" viewBox="0 0 700 200" preserveAspectRatio="none" style={{ height: '220px' }}>
                    <defs>
                      <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#C8F135" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#C8F135" stopOpacity="0" />
                      </linearGradient>
                      <linearGradient id="painGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#F1358C" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#F1358C" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <line x1="50" y1="20"  x2="690" y2="20"  className="lc-grid" />
                    <line x1="50" y1="60"  x2="690" y2="60"  className="lc-grid" />
                    <line x1="50" y1="100" x2="690" y2="100" className="lc-grid" />
                    <line x1="50" y1="140" x2="690" y2="140" className="lc-grid" />
                    <line x1="50" y1="180" x2="690" y2="180" className="lc-axis" />
                    
                    <text x="44" y="24"  className="lc-lbl" textAnchor="end">100</text>
                    <text x="44" y="64"  className="lc-lbl" textAnchor="end">75</text>
                    <text x="44" y="104" className="lc-lbl" textAnchor="end">50</text>
                    <text x="44" y="144" className="lc-lbl" textAnchor="end">25</text>
                    <text x="44" y="184" className="lc-lbl" textAnchor="end">0</text>
                    
                    <text x="90"  y="196" className="lc-lbl" textAnchor="middle">90d Ago</text>
                    <text x="350" y="196" className="lc-lbl" textAnchor="middle">45d Ago</text>
                    <text x="680" y="196" className="lc-lbl" textAnchor="middle">Today</text>

                    {/* Standard healthy lines when user data is empty or populated */}
                    <path className="lc-area-score" d="M90,156 C200,140 350,110 500,60 C600,45 650,30 680,28 L680,180 L90,180 Z" />
                    <path className="lc-line-score" d="M90,156 C200,140 350,110 500,60 C600,45 650,30 680,28" />
                    
                    <path className="lc-area-pain" d="M90,31 C200,45 350,85 500,130 C600,150 650,162 680,167 L680,180 L90,180 Z" />
                    <path className="lc-line-pain" d="M90,31 C200,45 350,85 500,130 C600,150 650,162 680,167" />
                    
                    <circle cx="90"  cy="156" r="4" fill="var(--accent)"  className="lc-dot" />
                    <circle cx="680" cy="28"  r="5" fill="var(--accent)"  className="lc-dot" />
                    <circle cx="90"  cy="31"  r="4" fill="var(--accent3)" className="lc-dot" />
                    <circle cx="680" cy="167" r="5" fill="var(--accent3)" className="lc-dot" />

                    <text x="96"  y="170" fontSize="8" fill="var(--accent)"  fontWeight="700">60</text>
                    <text x="686" y="24"  fontSize="8" fill="var(--accent)"  fontWeight="700">{overviewData?.health_score_current || 85}</text>
                    <text x="96"  y="26"  fontSize="8" fill="var(--accent3)" fontWeight="700">7.0</text>
                    <text x="686" y="163" fontSize="8" fill="var(--accent3)" fontWeight="700">{overviewData?.pain_score_current ? overviewData.pain_score_current.toFixed(1) : 3.0}</text>
                  </svg>
                </div>
              )}
            </div>
          </motion.div>

          {/* ── Row 3: Donut + Heatmap ── */}
          <div className="pg-grid12">
            {/* Donut chart */}
            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.38 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div className="card-h">
                <div>
                  <div className="card-t">🏋️ Exercise Breakdown</div>
                  <div className="card-s">By category this month</div>
                </div>
              </div>
              <div className="card-b">
                {sessions.isLoading ? (
                  <SkeletonBox width="160px" height="160px" borderRadius="50%" style={{ margin: '0 auto 20px auto' }} />
                ) : donutSegs.length === 0 ? (
                  <div className="empty-state" style={{ height: '240px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                    <span>🏋️</span>
                    <div className="empty-title" style={{ marginTop: '12px' }}>No categories yet</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Complete exercises to populate category breakdown.</div>
                  </div>
                ) : (
                  <>
                    <div className="donut-wrap">
                      <svg className="donut-svg" viewBox="0 0 160 160" width="160" height="160">
                        <circle className="donut-bg" cx="80" cy="80" r="60" />
                        {donutSegs.map((seg, i) => (
                          <motion.circle
                            key={i}
                            className="donut-seg"
                            cx="80" cy="80" r="60"
                            stroke={seg.color}
                            strokeDasharray={seg.dash}
                            strokeDashoffset={seg.offset}
                            whileHover={{ strokeWidth: 24, filter: 'brightness(1.1)' }}
                            style={{ 
                              transform: 'rotate(-90deg)', 
                              transformOrigin: '80px 80px',
                              cursor: 'none'
                            }}
                          />
                        ))}
                      </svg>
                      <div className="donut-center">
                        <div className="donut-val">{totalSessionExercises}</div>
                        <div className="donut-lbl">total breaks</div>
                      </div>
                    </div>
                    <div className="donut-legend">
                      {donutSegs.map(seg => (
                        <div key={seg.name}>
                          <div className="dl-item">
                            <div className="dl-name"><div className="dl-dot" style={{ background: seg.color }} />{seg.name}</div>
                            <div className="dl-pct" style={{ color: seg.color }}>{seg.pct}%</div>
                          </div>
                          <div className="dl-bar-bg">
                            <motion.div
                              className="dl-bar-fill"
                              initial={{ width: 0 }}
                              animate={{ width: `${seg.pct}%` }}
                              transition={{ duration: 1, ease: [0.25, 1, 0.5, 1], delay: 0.45 }}
                              style={{ background: seg.color }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </motion.div>

            {/* Heatmap */}
            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.44 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div className="card-h">
                <div>
                  <div className="card-t">📅 Activity Heatmap — 16 Weeks</div>
                  <div className="card-s">Daily break completion intensity</div>
                </div>
              </div>
              <div className="card-b">
                {heatmap.isLoading ? (
                  <SkeletonBox width="100%" height="100px" style={{ marginBottom: '24px' }} />
                ) : (
                  <div className="hm-container">
                    <div className="hm-body">
                      <div className="hm-day-labels">
                        {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => <div key={i} className="hm-dl">{d}</div>)}
                      </div>
                      <div className="hm-weeks">
                        {[...Array(16)].map((_, w) => (
                          <div key={w} className="hm-week">
                            {[...Array(7)].map((_, d) => {
                              const lvl = heatmapCells[w * 7 + d] || 0;
                              return (
                                <motion.div
                                  key={d}
                                  className={`hm-cell hm-${lvl}`}
                                  whileHover={{ scale: 1.45, zIndex: 10, boxShadow: '0 4px 10px rgba(0,0,0,0.3)' }}
                                  transition={{ type: 'spring', stiffness: 300, damping: 15 }}
                                />
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                <div className="hm-legend">
                  <span>Less active</span>
                  {[0,1,2,3,4].map(l => <div key={l} className={`hm-leg hm-${l}`} />)}
                  <span>More active</span>
                </div>
                
                {/* Weekly achievement mini bars */}
                <div className="weekly-bars-wrap" style={{ marginTop: '24px' }}>
                  <div className="weekly-bars-lbl">Weekly Target Achievement</div>
                  {overview.isLoading ? (
                    <SkeletonBox width="100%" height="40px" />
                  ) : weeklyAchievementBars.length === 0 ? (
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', textAlign: 'center', padding: '10px 0' }}>
                      No weekly targets recorded yet.
                    </div>
                  ) : (
                    <>
                      <div className="weekly-bars">
                        {weeklyAchievementBars.map((v, i) => (
                          <motion.div
                            key={i}
                            className="wb-bar"
                            initial={{ scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ ...springToken, delay: 0.5 + i * 0.03 }}
                            style={{ height: `${v}%`, background: wbColors(v), transformOrigin: 'bottom' }}
                          />
                        ))}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--mu2)', marginTop: '5px' }}>
                        <span>16 Wks Ago</span><span>12 Wks Ago</span><span>8 Wks Ago</span><span>4 Wks Ago</span><span>Today</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </div>

          {/* ── Row 4: Streak History + AI Insights ── */}
          <div className="pg-grid2">
            {/* Streak history */}
            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.52 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div className="card-h">
                <div>
                  <div className="card-t">🔥 Streak History</div>
                  <div className="card-s">All-time record consecutive days</div>
                </div>
              </div>
              <div className="card-b">
                {overview.isLoading ? (
                  <ListSkeleton count={2} />
                ) : streaksList.length === 0 ? (
                  <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.75rem' }}>
                    No streaks logged. Complete consecutive days to start a streak.
                  </div>
                ) : (
                  <div className="streak-history">
                    {streaksList.map(s => (
                      <motion.div
                        key={s.rank}
                        className={`sh-item ${s.best ? 'best' : ''}`}
                        whileHover={{ scale: 1.02, x: 4, borderColor: s.best ? 'rgba(200,241,53,.4)' : 'rgba(255,255,255,.15)' }}
                        transition={springToken}
                      >
                        <motion.div
                          className="sh-crown"
                          style={{ opacity: s.best ? 1 : 0 }}
                          animate={s.best ? { rotate: [0, -10, 10, -10, 0] } : {}}
                          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                        >
                          👑
                        </motion.div>
                        <div className="sh-rank" style={{ color: s.best ? 'var(--accent)' : 'var(--mu2)' }}>{s.rank}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                            {s.label}{s.active && <span style={{ color: 'var(--accent)', fontSize: '0.65rem', marginLeft: '6px' }}>🟢 Current</span>}
                          </div>
                          <div style={{ fontSize: '0.64rem', color: 'var(--mu2)' }}>{s.dates}</div>
                        </div>
                        <div className="sh-bar">
                          <motion.div
                            className="sh-bar-fill"
                            initial={{ width: 0 }}
                            animate={{ width: s.barW }}
                            transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1], delay: 0.6 }}
                          />
                        </div>
                        <div className="sh-days" style={{ color: s.best ? 'var(--accent)' : 'inherit' }}>{s.days}d</div>
                      </motion.div>
                    ))}
                  </div>
                )}
                {overviewData?.longest_streak > 0 && (
                  <div style={{ marginTop: '14px', padding: '11px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '0.75rem', color: 'var(--mu2)', lineHeight: 1.6 }}>
                    💪 Your longest streak is <strong style={{ color: 'var(--accent)' }}>{overviewData.longest_streak} days</strong>. Can you beat it this month?
                  </div>
                )}
              </div>
            </motion.div>

            {/* AI Insights */}
            <motion.div
              className="pg-card premium-card"
              style={{ animation: 'none' }}
              onMouseMove={handleMouseMove}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...springToken, delay: 0.58 }}
              whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
            >
              <div style={{ filter: !hasAi ? 'blur(6px)' : 'none', pointerEvents: !hasAi ? 'none' : 'auto', transition: 'filter 0.3s' }}>
                <div className="card-h">
                  <div>
                    <div className="card-t">🤖 AI Progress Insights</div>
                    <div className="card-s">Generated dynamically from your behavior patterns</div>
                  </div>
                  <div className="live-pill">Live</div>
                </div>
                <div className="card-b">
                  {aiInsights.isLoading ? (
                    <ListSkeleton count={3} />
                  ) : insightsList.length === 0 ? (
                    <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.75rem' }}>
                      Insights will generate once you complete more exercise sessions.
                    </div>
                  ) : (
                    <div className="insight-row">
                      {insightsList.map((ins, i) => (
                        <motion.div
                          key={i}
                          className={`ins ${ins.type || 'info'}`}
                          whileHover={{ scale: 1.015, x: 4, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
                          transition={springToken}
                        >
                          <div className="ins-ico">{ins.icon || '💡'}</div>
                          <div>
                            <div className="ins-t">{ins.title}</div>
                            <div className="ins-d">{ins.desc}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {!hasAi && <UpgradeBanner featureName="AI Insights" requiredPlan="pro" />}
            </motion.div>
          </div>

          {/* ── Row 5: Milestone Badges ── */}
          <motion.div
            className="pg-card pg-mb premium-card"
            style={{ animation: 'none' }}
            onMouseMove={handleMouseMove}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springToken, delay: 0.66 }}
            whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
          >
            <div className="card-h">
              <div>
                <div className="card-t">🏅 Milestone Badges</div>
                <div className="card-s">Earned and upcoming achievements</div>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--mu2)' }}>
                {earnedBadges.length} earned · {inProgressBadges.length} in progress
              </div>
            </div>
            <div className="card-b">
              {badges.isLoading ? (
                <div style={{ display: 'flex', gap: '16px' }}>
                  {[...Array(4)].map((_, i) => (
                    <SkeletonBox key={i} width="120px" height="120px" />
                  ))}
                </div>
              ) : allBadges.length === 0 ? (
                <div style={{ padding: '30px 0', textAlign: 'center', color: 'var(--muted)', fontSize: '0.75rem' }}>
                  No milestone badges catalogued.
                </div>
              ) : (
                <div className="badge-grid">
                  {allBadges.map(b => (
                    <motion.div
                      key={b.name}
                      className={`badge-card ${b.earned ? 'earned' : 'locked'}`}
                      onClick={() => showToast(b.earned ? `🏅 ${b.name} — Earned ${b.date}!` : `🔒 ${b.name} — ${b.prog}% complete`)}
                      whileHover={{ y: -4, scale: 1.03, borderColor: b.earned ? 'rgba(200,241,53,.35)' : 'rgba(255,255,255,.15)', boxShadow: '0 8px 24px rgba(0,0,0,0.2)' }}
                      whileTap={{ scale: 0.98 }}
                      transition={springToken}
                    >
                      <motion.span
                        className="badge-emo"
                        whileHover={{ scale: 1.2, rotate: [0, -10, 10, 0] }}
                        transition={{ duration: 0.4 }}
                        style={{ display: 'block' }}
                      >
                        {b.emoji || b.emo || '🏅'}
                      </motion.span>
                      <div className="badge-name">{b.name}</div>
                      <div className="badge-desc">{b.description || b.desc}</div>
                      {b.earned
                        ? <div className="badge-date">Earned {b.date}</div>
                        : <>
                            <div className="badge-prog-bg">
                              <motion.div
                                className="badge-prog-fill"
                                initial={{ width: 0 }}
                                animate={{ width: `${b.prog}%` }}
                                transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1], delay: 0.75 }}
                              />
                            </div>
                            <div className="badge-locked-lbl">{b.prog}% complete</div>
                          </>
                      }
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* ── Row 6: Sessions Table ── */}
          <motion.div
            className="pg-card premium-card"
            style={{ animation: 'none' }}
            onMouseMove={handleMouseMove}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springToken, delay: 0.74 }}
            whileHover={{ y: -2, borderColor: 'rgba(255,255,255,.13)' }}
          >
            <div className="card-h">
              <div>
                <div className="card-t">🗂️ Recent Exercise Sessions</div>
                <div className="card-s">Completed break session details</div>
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className={`ca-btn ${sessionFilter === 'today' ? 'act' : ''}`} onClick={() => setSessionFilter('today')}>Today</button>
                <button className={`ca-btn ${sessionFilter === 'week' ? 'act' : ''}`} onClick={() => setSessionFilter('week')}>This Week</button>
                <button className={`ca-btn ${sessionFilter === 'all' ? 'act' : ''}`} onClick={() => setSessionFilter('all')}>All</button>
              </div>
            </div>
            <div>
              {sessions.isLoading ? (
                <div style={{ padding: '24px' }}>
                  <SkeletonBox width="100%" height="24px" style={{ marginBottom: '12px' }} />
                  <SkeletonBox width="100%" height="24px" style={{ marginBottom: '12px' }} />
                  <SkeletonBox width="100%" height="24px" />
                </div>
              ) : sessionsList.length === 0 ? (
                <div className="empty-state" style={{ padding: '60px 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
                  <span>🗂️</span>
                  <div className="empty-title" style={{ marginTop: '12px' }}>No completed sessions found</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Start your breaks to view historical session details here.</div>
                </div>
              ) : (
                <>
                  <table className="sessions-table">
                    <thead>
                      <tr>
                        <th>Exercise</th>
                        <th>Category</th>
                        <th>Duration</th>
                        <th>Time</th>
                        <th>Pain Zone</th>
                        <th>Done</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sessionsList.slice(0, 10).map((s, i) => (
                        <tr key={s.id || i}>
                          <td style={{ fontWeight: 500 }}>{s.exercise_name}</td>
                          <td>
                            <span className={`st-cat ${getCategoryClass(s.category_slug)}`}>
                              {s.category_name}
                            </span>
                          </td>
                          <td><span className="st-dur">{s.duration_sec}s</span></td>
                          <td style={{ color: 'var(--mu2)' }}>
                            {new Date(s.completed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td style={{ color: 'var(--mu2)' }}>{s.pain_zone || 'General'}</td>
                          <td>
                            <motion.div
                              className="st-done"
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 300, damping: 12, delay: 0.8 + i * 0.05 }}
                            >
                              ✓
                            </motion.div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div className="table-footer">
                    <div className="table-count">Showing {Math.min(10, sessionsList.length)} of {sessionsList.length} sessions logged</div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="ca-btn" disabled>← Prev</button>
                      <button className="ca-btn act">1</button>
                      <button className="ca-btn" disabled>Next →</button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>

      </div>

      {/* ── Toast ── */}
      <div className={`pg-toast ${toast.show ? 'show' : ''}`}>
        <span style={{ color: 'var(--accent)' }}>✓</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}
