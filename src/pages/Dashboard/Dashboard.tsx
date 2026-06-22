import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDashboard } from '../../hooks/useDashboard'
import NextBreakCard   from '../../components/dashboard/NextBreakCard'
import KpiCards        from '../../components/dashboard/KpiCards'
import WeeklyChart     from '../../components/dashboard/WeeklyChart'
import HealthScoreRing from '../../components/dashboard/HealthScoreRing'
import PainChart       from '../../components/dashboard/PainChart'
import StreakCalendar  from '../../components/dashboard/StreakCalendar'
import TodaySchedule   from '../../components/dashboard/TodaySchedule'
import RecentActivity  from '../../components/dashboard/RecentActivity'
import PainTracker     from '../../components/dashboard/PainTracker'
import { SkeletonBox } from '../../components/Skeletons'
import './Dashboard.css'

// ─── Skeleton ────────────────────────────────────────────────────────────────
function DashboardSkeleton() {
  return (
    <>
      <div className="live-card" style={{ opacity: 0.4, height: 100 }} />
      <div className="kpi-row" style={{ marginTop: 24 }}>
        {[0,1,2,3].map(i => (
          <SkeletonBox key={i} width="100%" height="110px" />
        ))}
      </div>
      <div className="main-grid" style={{ marginTop: 24 }}>
        <SkeletonBox width="100%" height="300px" />
        <SkeletonBox width="100%" height="300px" />
      </div>
    </>
  )
}

// ─── Error card ───────────────────────────────────────────────────────────────
function ErrorCard({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="onboard-card" style={{ borderColor: 'rgba(239,68,68,0.3)', marginBottom: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 15 }}>
        <div className="onboard-icon">⚠️</div>
        <div style={{ flex: 1 }}>
          <div className="onboard-title">Failed to load dashboard</div>
          <div className="onboard-sub">There was a problem fetching your data. Please try again.</div>
        </div>
        <button className="onboard-btn" onClick={onRetry}>Retry</button>
      </div>
    </div>
  )
}

function OnboardingChecklist() {
  const [complete] = useState(
    () => localStorage.getItem('onboarding_complete') === 'true'
  );
  const [data] = useState(
    () => {
      const saved = localStorage.getItem('onboarding_data');
      return saved ? JSON.parse(saved) : null;
    }
  );

  if (complete) return null;

  const step = data ? 2 : 1;

  return (
    <div className="onboard-card" style={{ marginBottom: 24 }}>
      <div className="onboard-card-glow"></div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
        <div className="onboard-icon">🚀</div>
        <div style={{ flex: 1 }}>
          <div className="onboard-title">Complete Your Setup</div>
          <div className="onboard-sub">
            {data ? `Welcome back, ${data.name}! Finish Step 2 to personalize your pain relief.` : 'Tell us where it hurts to unlock targeted exercise breaks.'}
          </div>
        </div>
        <Link to="/onboarding" className="onboard-btn">
          {data ? 'Resume Step 2 →' : 'Start Setup →'}
        </Link>
      </div>
      <div className="onboard-prog-bg">
        <div className="onboard-prog-fill" style={{ width: `${(step / 4) * 100}%` }}></div>
      </div>
    </div>
  );
}

import UpgradeBanner from '../../components/UpgradeBanner'

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const {
    data, isLoading, isError, refetch,
    isPremium, isBasicPlus,
    hasWeeklyData, hasHealthScore, hasPainData,
    currentMonth, completedDates, streakData,
  } = useDashboard()

  if (isLoading) return <DashboardSkeleton />

  return (
    <>
      {isError && <ErrorCard onRetry={refetch} />}

      {/* Live Break Countdown */}
      <NextBreakCard
        session={data?.next_session ?? null}
        breaksToday={data?.stats?.breaks_today}
        breaksTarget={data?.stats?.breaks_target}
      />

      {/* Onboarding Checklist */}
      <OnboardingChecklist />

      {/* KPI Stats Row */}
      <KpiCards stats={data?.stats} isLoading={isLoading} />

      {/* Main 2-Column Grid */}
      <div className="main-grid">
        <div className="main-grid-left">
          <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden' }}>
            <div style={{ filter: !isPremium ? 'blur(6px)' : 'none', pointerEvents: !isPremium ? 'none' : 'auto', transition: 'filter 0.3s' }}>
              <WeeklyChart
                weeklyData={data?.weekly_progress ?? []}
                monthlyData={(data as any)?.monthly_progress ?? []}
                threeMonthData={(data as any)?.three_month_progress ?? []}
                isPremium={isPremium}
              />
            </div>
            {!isPremium && <UpgradeBanner featureName="Weekly Chart" requiredPlan="basic" />}
          </div>
          
          <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden' }}>
            <div style={{ filter: !isBasicPlus ? 'blur(6px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', transition: 'filter 0.3s' }}>
              <PainChart trend={data?.pain_trend ?? []} isBasicPlus={isBasicPlus} />
            </div>
            {!isBasicPlus && <UpgradeBanner featureName="Pain Charts" requiredPlan="basic_plus" />}
          </div>
        </div>

        <div className="main-grid-right">
          <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden' }}>
            <div style={{ filter: data?.health_score === null ? 'blur(6px)' : 'none', pointerEvents: data?.health_score === null ? 'none' : 'auto', transition: 'filter 0.3s' }}>
              <HealthScoreRing score={data?.health_score ?? null} />
            </div>
            {data?.health_score === null && <UpgradeBanner featureName="Health Score" requiredPlan="basic" />}
          </div>
          
          <StreakCalendar
            currentMonth={currentMonth}
            completedDates={completedDates}
            streakData={streakData}
          />
          <TodaySchedule sessions={data?.today_schedule ?? []} />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="activity-row">
        <RecentActivity activities={data?.recent_activity ?? []} />
        
        <div style={{ position: 'relative', borderRadius: '24px', overflow: 'hidden', flex: 1 }}>
          <div style={{ filter: !isBasicPlus ? 'blur(6px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', transition: 'filter 0.3s' }}>
            <PainTracker entries={data?.pain_tracker ?? []} isBasicPlus={isBasicPlus} />
          </div>
          {!isBasicPlus && <UpgradeBanner featureName="Pain Tracking" requiredPlan="basic_plus" />}
        </div>
      </div>
    </>
  )
}
