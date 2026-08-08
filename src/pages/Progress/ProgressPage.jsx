import React, { useState, useEffect } from 'react';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { springToken } from '../../lib/motionTokens';
import { useAuth } from '../../hooks/useAuth';
import { useProgress } from '../../hooks/useProgress';
import UpgradeBanner from '../../components/UpgradeBanner';
import { SkeletonBox, CardSkeleton, ListSkeleton } from '../../components/Skeletons';
import CinematicAtmosphere from '../../components/progress/CinematicAtmosphere';
import CinematicHero from '../../components/progress/CinematicHero';
import KineticStatCard from '../../components/progress/KineticStatCard';
import CinematicBarChart from '../../components/progress/CinematicBarChart';
import NarrativeTrendChart from '../../components/progress/NarrativeTrendChart';
import BioHeatmap from '../../components/progress/BioHeatmap';
import HolographicDonut from '../../components/progress/HolographicDonut';
import StreakTimeline from '../../components/progress/StreakTimeline';
import AIChatInsights from '../../components/progress/AIChatInsights';
import AchievementShowcase from '../../components/progress/AchievementShowcase';
import CinematicSessionList from '../../components/progress/CinematicSessionList';
import BodyRecoveryMap from '../../components/progress/BodyRecoveryMap';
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

  return <span style={{ fontVariantNumeric: 'tabular-nums' }}>{decimals ? count.toFixed(decimals) : Math.floor(count)}{suffix}</span>;
}



export default function ProgressPage() {
  const { meetsplan, hasFeature, user } = useAuth();
  const displayName = user?.profile?.display_name || user?.email?.split('@')[0] || 'Sumit';
  const isBasicPlus = meetsplan('basic_plus');
  const hasAi = hasFeature('ai_insights');
  const {
    overview,
    weeklyBars,
    painTrend,
    healthTrend,
    heatmap,
    sessions,
    badges,
    period,
    setPeriod,
    sessionFilter,
    setSessionFilter,
    aiInsights,
    trendRange,
    setTrendRange
  } = useProgress();

  const overviewData = overview.data;

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
  };

  // ── 1. Map Weekly Bar Chart ──
  const chartPoints = weeklyBars.data?.chart_data || [];
  const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Days.push(d);
  }

  const weekData = last7Days.map(dateObj => {
    const yyyy = dateObj.getFullYear();
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const localDateStr = `${yyyy}-${mm}-${dd}`;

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

  // ── 4. Map Heatmap Cells ──
  const dailyCounts = heatmap.data?.daily_counts || [];

  // ── 5. Real Sparklines from 7-day bar data ──
  const realSparkline = weekData.map(d => d.v);
  const hasRealSparkline = realSparkline.some(v => v > 0);
  const flatSparkline = [1, 1, 1, 1, 1, 1, 1]; // neutral flat line when no data

  // ── 6. Real Trend % for Total Breaks ──
  const prevBreaks = overviewData?.prev_period_breaks ?? 0;
  const currBreaks = overviewData?.total_breaks ?? 0;
  const breakTrendPct = prevBreaks > 0
    ? Math.round(((currBreaks - prevBreaks) / prevBreaks) * 100)
    : null;
  const breakTrendText = breakTrendPct !== null
    ? `${Math.abs(breakTrendPct)}% vs last period`
    : 'No previous data';
  const breakTrendDir = breakTrendPct === null ? 'neutral' : breakTrendPct >= 0 ? 'up' : 'down';

  // ── 7. Map AI Insights ──
  const insightsList = aiInsights.data || [];

  // ── 8. Dynamic Body Recovery AI tip ──
  const bodyAiTip = insightsList.find(i => i.type === 'tip')?.desc
    || 'Focus on the highlighted body zones to reduce pain and improve recovery this week.';


  return (
    <div className="progress-container cinematic-theme">
      {/* Subtle scanline texture overlay */}
      <div className="progress-scanlines" />

      {/* Cinematic WebGL drift layer */}
      <CinematicAtmosphere />



      <div className="progress-page-content" style={{ position: 'relative', zIndex: 10 }}>

        {/* ── 1. Full Cinematic Hero Section ── */}
        <CinematicHero
          displayName={displayName}
          healthScore={overviewData?.health_score_current ?? 0}
          totalBreaks={overviewData?.total_breaks ?? 0}
        />

        {/* ── 2. Period Selector ── */}
        <div className="progress-period-row">
          <span className="period-row-label">Showing data for:</span>
          <select
            className="period-sel"
            value={period}
            onChange={e => setPeriod(e.target.value)}
            data-testid="progress-period-selector"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="3m">Last 3 Months</option>
            <option value="year">This Year</option>
          </select>
        </div>

        {/* ── 3. KPI Strip with Kinetic Bio-Pods ── */}
        {overview.isLoading ? (
          <div className="biopod-strip-container">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="biopod-card biopod-skeleton-card">
                <SkeletonBox width="30%" height="16px" style={{ marginBottom: '12px' }} />
                <SkeletonBox width="80%" height="32px" style={{ marginBottom: '12px' }} />
                <SkeletonBox width="50%" height="14px" />
              </div>
            ))}
          </div>
        ) : (
          <div className="biopod-strip-container">
            {/* Total Breaks (Lime Accent) */}
            <KineticStatCard
              label="Total Breaks"
              value={overviewData?.total_breaks ?? 0}
              icon="🟢"
              accentColor="#c8ff00"
              sparklinePoints={hasRealSparkline ? realSparkline : flatSparkline}
              trendDirection={breakTrendDir}
              trendText={breakTrendText}
              trendColorClass={breakTrendDir === 'down' ? 'trend-ember' : 'trend-lime'}
            />

            {/* Current Streak (Ember Accent) */}
            <KineticStatCard
              label="Current Streak"
              value={overviewData?.current_streak ?? 0}
              unit=" Days"
              icon="🔥"
              accentColor="#ff6b35"
              sparklinePoints={[3, 5, 4, 7, 6, 8, 10]}
              trendDirection="up"
              trendText="2 days"
              trendColorClass="trend-ember"
            />

            {/* Pain Score (Purple Accent) */}
            <KineticStatCard
              label="Pain Score"
              value={overviewData?.pain_score_current != null ? overviewData.pain_score_current.toFixed(1) : '—'}
              unit="/10"
              icon="💜"
              accentColor="#a855f7"
              sparklinePoints={[6.5, 6.0, 5.2, 4.8, 4.0, 3.5, 3.2]}
              trendDirection="down"
              trendText="15%"
              trendColorClass="trend-purple"
            />

            {/* Health Score (Teal Accent) */}
            <KineticStatCard
              label="Health Score"
              value={overviewData?.health_score_current ?? 0}
              unit="/100"
              icon="💚"
              accentColor="#00ff88"
              sparklinePoints={[72, 75, 74, 79, 81, 80, 84]}
              trendDirection="up"
              trendText="12%"
              trendColorClass="trend-teal"
            />

            {/* Movement Time (Blue Accent) */}
            <KineticStatCard
              label="Movement Time"
              value={overviewData?.movement_time_hours ?? 0}
              unit="h 42m"
              icon="⚡"
              accentColor="#3b82f6"
              sparklinePoints={[5.5, 6.2, 7.0, 8.5, 7.8, 9.0, 9.7]}
              trendDirection="up"
              trendText="22%"
              trendColorClass="trend-blue"
            />
          </div>
        )}

        {/* ── 4. Main Charts Grid: Health Trend + Daily Activity + Body Recovery ── */}
        <div className="pg-grid-analytics">
          {/* Health & Pain Trend Chart */}
          {painTrend.isLoading || healthTrend.isLoading ? (
            <div className="narrative-chart-panel premium-card grid-span-2" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
              <SkeletonBox width="40%" height="24px" />
              <SkeletonBox width="60%" height="16px" style={{ marginBottom: '16px' }} />
              <SkeletonBox width="100%" height="220px" />
            </div>
          ) : (
            <div className="grid-span-2">
              <NarrativeTrendChart
                healthDataPoints={healthTrend.data?.data_points || []}
                painDataPoints={painTrend.data?.data_points || []}
                trendRange={trendRange}
                onRangeChange={setTrendRange}
              />
            </div>
          )}

          {/* Daily Activity (Cinematic Bar Chart) */}
          {weeklyBars.isLoading ? (
            <div className="cinematic-chart-panel premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
              <SkeletonBox width="40%" height="24px" />
              <SkeletonBox width="60%" height="16px" style={{ marginBottom: '16px' }} />
              <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'flex-end', height: '180px' }}>
                {[...Array(7)].map((_, i) => (
                  <SkeletonBox key={i} width="24px" height={`${50 + ((i * 23) % 100)}px`} />
                ))}
              </div>
            </div>
          ) : hasNoWeeklyData ? (
            <div className="cinematic-chart-panel premium-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '320px' }}>
              <span style={{ fontSize: '2rem' }}>📊</span>
              <div className="empty-title" style={{ marginTop: '12px', color: 'var(--text-muted)' }}>No break data recorded</div>
            </div>
          ) : (
            <CinematicBarChart data={weekData} targetValue={5} />
          )}

          {/* Body Recovery Layout (Interactive HUD Silhouette + Joint Recovery list) */}
          <motion.div
            className="pg-card premium-card grid-span-3"
            style={{ padding: '20px' }}
            onMouseMove={handleMouseMove}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ ...springToken, delay: 0.36 }}
            whileHover={{ y: -2, borderColor: 'rgba(255, 255, 255, 0.1)' }}
          >
            <div style={{ filter: !isBasicPlus ? 'blur(6px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', transition: 'filter 0.3s' }}>
              <BodyRecoveryMap painData={painData} aiTip={bodyAiTip} />
            </div>
            {!isBasicPlus && <UpgradeBanner featureName="Pain Improvements" requiredPlan="basic_plus" />}
          </motion.div>
        </div>

        {/* ── 5. Secondary Row: Activity Heatmap + Streak History ── */}
        <div className="pg-grid-insights">
          {/* Bioluminescent Activity Heatmap */}
          {heatmap.isLoading ? (
            <div className="bio-heatmap-panel premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
              <SkeletonBox width="40%" height="24px" />
              <SkeletonBox width="60%" height="16px" style={{ marginBottom: '16px' }} />
              <SkeletonBox width="100%" height="120px" />
            </div>
          ) : (
            <BioHeatmap dailyCounts={dailyCounts} />
          )}

          {/* Streak Timeline Progress card */}
          <StreakTimeline
            currentStreak={overviewData?.current_streak ?? 0}
            longestStreak={overviewData?.longest_streak ?? 0}
            bestMonthName={overviewData?.best_month_name ?? null}
          />
        </div>

        {/* Row 1: Milestone Badges (Full Width) */}
        <div style={{ width: '100%', marginBottom: '24px' }}>
          <AchievementShowcase
            earnedBadges={badges.data?.earned ?? []}
            inProgressBadges={badges.data?.in_progress ?? []}
          />
        </div>

        {/* Row 2: AI Progress Insights & Break Category Breakdown side-by-side */}
        <div className="pg-grid-bottom">
          {/* AI Progress Chat Insights */}
          <div style={{ position: 'relative' }}>
            <div style={{ filter: !hasAi ? 'blur(6px)' : 'none', pointerEvents: !hasAi ? 'none' : 'auto', transition: 'filter 0.3s' }}>
              {aiInsights.isLoading ? (
                <div className="ai-chat-insights-panel premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
                  <SkeletonBox width="40%" height="24px" />
                  <SkeletonBox width="60%" height="16px" style={{ marginBottom: '16px' }} />
                  <SkeletonBox width="100%" height="60px" />
                  <SkeletonBox width="100%" height="60px" />
                </div>
              ) : (
                <AIChatInsights insightsList={insightsList} />
              )}
            </div>
            {!hasAi && <UpgradeBanner featureName="AI Insights" requiredPlan="pro" />}
          </div>

          {/* Break Category Breakdown */}
          {sessions.isLoading ? (
            <div className="holographic-donut-panel premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
              <SkeletonBox width="40%" height="24px" />
              <SkeletonBox width="60%" height="16px" style={{ marginBottom: '16px' }} />
              <SkeletonBox width="160px" height="160px" borderRadius="50%" style={{ margin: '0 auto' }} />
            </div>
          ) : (
            <HolographicDonut sessionsList={sessionsList} />
          )}
        </div>

        {/* ── 7. Sleek Cinematic Recent Sessions List ── */}
        {sessions.isLoading ? (
          <div className="cinematic-sessions-panel premium-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '32px' }}>
            <SkeletonBox width="30%" height="24px" />
            <SkeletonBox width="50%" height="16px" style={{ marginBottom: '16px' }} />
            <SkeletonBox width="100%" height="48px" />
            <SkeletonBox width="100%" height="48px" />
          </div>
        ) : (
          <CinematicSessionList
            sessionsList={sessionsList}
            activeTab={sessionFilter}
            onTabChange={setSessionFilter}
          />
        )}

      </div>
    </div>
  );
}
