import React, { useState, useEffect } from 'react'
import ProgressRing from './ProgressRing'

interface RightSidebarProps {
  stats?: {
    breaks_today?: number
    streak_days?: number
    time_moved_minutes?: number
  } | null
  missions?: any[]
  todaySchedule?: any[]
}

export default function RightSidebar({ stats, missions, todaySchedule = [] }: RightSidebarProps) {
  // ── Countdown Timer State ──
  const [timeLeft, setTimeLeft] = useState({
    days: '04',
    hours: '12',
    minutes: '38'
  })

  useEffect(() => {
    // Set static or dynamic countdown to the end of current week
    const updateCountdown = () => {
      const now = new Date()
      const endOfWeek = new Date()
      endOfWeek.setDate(now.getDate() + ((7 - now.getDay()) % 7 || 7)) // Next Sunday
      endOfWeek.setHours(23, 59, 59, 999)

      const diff = endOfWeek.getTime() - now.getTime()
      if (diff <= 0) {
        setTimeLeft({ days: '00', hours: '00', minutes: '00' })
        return
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      setTimeLeft({
        days: String(days).padStart(2, '0'),
        hours: String(hours).padStart(2, '0'),
        minutes: String(minutes).padStart(2, '0')
      })
    }

    updateCountdown()
    const timer = setInterval(updateCountdown, 60000)
    return () => clearInterval(timer)
  }, [])

  // ── Today's Progress Stats (deriving with fallbacks) ──
  const isRestDay = todaySchedule.length === 0 && (stats?.breaks_today ?? 0) === 0;
  const workoutsDone = stats?.breaks_today ?? 4
  const workoutsGoal = 6
  const progressPct = Math.round((workoutsDone / workoutsGoal) * 100)

  const timeMoved = stats?.time_moved_minutes ?? 32
  const timeGoal = 45

  const calories = Math.round(workoutsDone * 52.5) // ~50 kcal per session
  const calGoal = 300

  // ── Weekly Challenge Stats (pulling from missions or fallback mock) ──
  const weeklyDone = 9
  const weeklyGoal = 15
  const weeklyPct = Math.round((weeklyDone / weeklyGoal) * 100)

  return (
    <div className="el-v2-side-col">
      {/* ─── Today's Progress Card ─── */}
      <div className="el-v2-card">
        <h3>Today's Progress</h3>

        {isRestDay ? (
          // Rest Day state
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '16px 0', textAlign: 'center' }}>
            <span style={{ fontSize: '2.4rem' }}>🌿</span>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#34D399' }}>Rest Day</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted-2, #8A96AC)', lineHeight: 1.5 }}>
              Today isn’t an active workday.
              Your streak is safe — come back tomorrow!
            </div>
          </div>
        ) : (
          <>
            <div className="el-v2-progress-ring-wrap">
              <div className="el-v2-progress-ring">
                <ProgressRing pct={progressPct} radius={52} strokeWidth={9} color="var(--accent, #C8F135)" />
                <div className="pct">
                  <b>{progressPct}%</b>
                  <span>Goal Completed</span>
                </div>
              </div>
            </div>

            <div className="el-v2-progress-stats">
              <div>
                <span className="l">Workouts</span>
                <span className="v">{workoutsDone} / {workoutsGoal}</span>
              </div>
              <div>
                <span className="l">Time Moved</span>
                <span className="v">{timeMoved} / {timeGoal} min</span>
              </div>
              <div>
                <span className="l">Calories</span>
                <span className="v">{calories} / {calGoal} kcal</span>
              </div>
            </div>

            <a href="/progress" className="el-v2-view-link">View Progress</a>
          </>
        )}
      </div>

      {/* ─── Weekly Challenge Card ─── */}
      <div className="el-v2-card">
        <div className="el-v2-challenge-head">
          <span className="trophy">🏆</span>
          <h3 style={{ marginBottom: 0 }}>Weekly Challenge</h3>
        </div>
        <p className="el-v2-challenge-sub">Complete 15 workouts this week</p>
        
        <div className="el-v2-bar">
          <div className="el-v2-bar-fill" style={{ width: `${weeklyPct}%` }}></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: '11.5px', color: 'var(--muted-2)', marginBottom: '14px' }}>
          {weeklyDone} / {weeklyGoal}
        </div>

        <div className="el-v2-countdown">
          <div>
            <b>{timeLeft.days}</b>
            <span>Days</span>
          </div>
          <div>
            <b>{timeLeft.hours}</b>
            <span>Hrs</span>
          </div>
          <div>
            <b>{timeLeft.minutes}</b>
            <span>Mins</span>
          </div>
        </div>
      </div>
    </div>
  )
}
