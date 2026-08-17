// src/components/PrintableReport.tsx
import React from 'react'
import './PrintableReport.css'

interface PrintableReportProps {
  dashboardData: any
}

export default function PrintableReport({ dashboardData }: PrintableReportProps) {
  // Extract and fallback values to match the clean design language of the PDF
  const user = dashboardData?.user
  const displayName = user?.display_name || 'Alex Kim'
  const initials = user?.initials || 'AK'
  const planLabel = user?.plan ? `${user.plan.toUpperCase()} Plan` : 'Pro Plan'

  const stats = dashboardData?.stats
  const healthScore = dashboardData?.health_score?.score || 85
  const streakDays = stats?.streak_days || 14

  const completionRate = dashboardData?.health_score?.consistency_pct || 71
  const completedBreaks = stats?.breaks_today || 45
  const targetBreaks = stats?.breaks_target || 63

  const currentPain = stats?.pain_score || 3.2
  const prevPain = stats?.pain_from || 7.4
  const painReductionPct = prevPain > 0 ? Math.round(((prevPain - currentPain) / prevPain) * 100) : 57

  const focusScore = 91
  const timeMoved = stats?.time_moved_minutes || 68
  const hydrationPct = 78
  const xpEarned = 1240

  const weeklyProgress = dashboardData?.weekly_progress || [
    { day: 'Mon', breaks: 5 },
    { day: 'Tue', breaks: 7 },
    { day: 'Wed', breaks: 8 },
    { day: 'Thu', breaks: 6 },
    { day: 'Fri', breaks: 9 },
    { day: 'Sat', breaks: 4 },
    { day: 'Sun', breaks: 6 }
  ]

  const painRegions = dashboardData?.pain_tracker || [
    { name: 'Neck', score_now: 5 },
    { name: 'Lower back', score_now: 3 },
    { name: 'Wrist', score_now: 4 },
    { name: 'Hip', score_now: 2 }
  ]

  // Formatting date range to match March 23-29, 2025
  const today = new Date()
  const generatedDateStr = today.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })

  // MicroMove cinematic accent palette
  const LIME   = '#C8F135'
  const CYAN   = '#35F1C8'
  const PINK   = '#FF3D81'
  const ORANGE = '#FF9F43'
  const PURPLE = '#8B3DFF'

  // Static helper to generate circular rings with premium ticks
  const renderTicksRing = (value: number, color = LIME, size = 80) => {
    const totalTicks = 60
    const activeTicks = Math.round((value / 100) * totalTicks)
    const ticks = []
    const radius = 34
    const center = 40
    
    for (let i = 0; i < totalTicks; i++) {
      const angle = (i * 360) / totalTicks - 90
      const angleRad = (angle * Math.PI) / 180
      const x1 = center + radius * Math.cos(angleRad)
      const y1 = center + radius * Math.sin(angleRad)
      const x2 = center + (radius - 5) * Math.cos(angleRad)
      const y2 = center + (radius - 5) * Math.sin(angleRad)
      const isActive = i < activeTicks
      
      ticks.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={isActive ? color : 'rgba(255,255,255,0.08)'}
          strokeWidth={isActive ? 2 : 1}
        />
      )
    }

    return (
      <svg width={size} height={size} viewBox="0 0 80 80">
        {ticks}
      </svg>
    )
  }

  // Draw simple premium mini SVG lines for KPI trend graphics
  const renderMiniTrendLine = (type: 'up' | 'down') => {
    const path = type === 'up' 
      ? 'M 2 18 Q 12 12, 22 14 T 42 2' 
      : 'M 2 2 Q 12 8, 22 6 T 42 18'
    const color = type === 'up' ? LIME : PINK
    return (
      <svg className="metric-card-chart" viewBox="0 0 44 20" fill="none">
        <path d={path} stroke={color} strokeWidth="2" strokeLinecap="round" />
        <circle cx={42} cy={type === 'up' ? 2 : 18} r="2.5" fill={color} />
      </svg>
    )
  }

  return (
    <div className="printable-report-wrapper" data-testid="printable-report">
      {/* ────────────────── PAGE 1: COVER ────────────────── */}
      <div className="report-page">
        <div className="cover-logo" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img src="/favicon-32x32.png" alt="MicroMove" style={{ width: '28px', height: '28px', borderRadius: '7px', objectFit: 'cover' }} />
          <span>MicroMove</span>
        </div>
        
        <div className="report-body">
          <h2 className="cover-title">Weekly AI Wellness<br />Report</h2>
          <p className="cover-subtitle">
            AI-generated posture, movement, pain, and habit intelligence for a healthier desk week.
          </p>
          
          <div className="cover-grid">
            <div className="user-card">
              <div className="user-avatar">{initials}</div>
              <div>
                <div className="user-name">{displayName}</div>
                <div className="user-plan">Desk-bound professional - {planLabel}</div>
              </div>
            </div>
            
            <div className="cover-ring-container">
              {renderTicksRing(healthScore, LIME, 85)}
              <div className="cover-ring-value">{healthScore}</div>
              <div className="cover-ring-label">Health Score</div>
            </div>
            
            <div className="cover-ring-container">
              {renderTicksRing(80, ORANGE, 85)}
              <div className="cover-ring-value">{streakDays}d</div>
              <div className="cover-ring-label">Streak</div>
            </div>
          </div>
          
          <div className="cover-bottom-row">
            <div className="info-box">
              <span className="lbl">Date range</span>
              <span className="val">Mar 23-29, 2025</span>
            </div>
            
            <div className="info-box">
              <span className="lbl">Generated</span>
              <span className="val">{generatedDateStr}</span>
            </div>

            <div className="qr-box">
              {/* Mock premium QR code graphic */}
              <svg width="60" height="60" viewBox="0 0 29 29" fill="none">
                <path d="M0 0h7v7H0zm2 2v3h3V2zm7-2h1v1H9zm1 1h1v1h-1zm-1 1h1v1H9zm3-2h2v1h-2zm3 0h1v2h-1zm2 0h2v1h-2zm-3 2h2v1h-2zm4 0h1v1h-1zm1 1h2v1h-2zM0 9h7v7H0zm2 2v3h3V2zm7-2h1v1H9zm1 1h1v1h-1zm-1 1h1v1H9zm3-2h2v1h-2zm3 0h1v2h-1zm2 0h2v1h-2zm-3 2h2v1h-2zm4 0h1v1h-1zm1 1h2v1h-2z" fill="#000" />
                <rect x="18" y="18" width="7" height="7" stroke="#000" strokeWidth="2" />
                <rect x="21" y="21" width="1" height="1" fill="#000" />
                <rect x="0" y="22" width="7" height="7" stroke="#000" strokeWidth="2" />
                <rect x="2" y="24" width="3" height="3" fill="#000" />
              </svg>
            </div>
          </div>

          <div className="cover-tagline">Small moves. Measurable recovery.</div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Cover</span>
          <span>01</span>
        </div>
      </div>

      {/* ────────────────── PAGE 2: EXECUTIVE SUMMARY ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Week at a glance</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Executive Summary</h2>
          
          <div className="metrics-grid">
            {/* 1. Health Score */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">+</span>
                <span className="metric-card-label">Health Score</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {healthScore}/100
                </div>
                <div className="metric-card-change" style={{ color: LIME }}>
                  +13 vs start
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Previous 72</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 2. Break Completion */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">%</span>
                <span className="metric-card-label">Break Completion</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {completionRate}%
                </div>
                <div className="metric-card-change">
                  {completedBreaks} of {targetBreaks} breaks
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#10b981', fontWeight: 700 }}>+45% vs baseline</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 3. Pain Reduction */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">-</span>
                <span className="metric-card-label">Pain Reduction</span>
              </div>
              <div>
                <div className="metric-card-val" style={{ color: PINK }}>
                  -{painReductionPct}%
                </div>
                <div className="metric-card-change">
                  {prevPain} → {currentPain}
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Neck/back/wrist</div>
              {renderMiniTrendLine('down')}
            </div>

            {/* 4. Focus Score */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">F</span>
                <span className="metric-card-label">Focus Score</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {focusScore}
                </div>
                <div className="metric-card-change" style={{ color: CYAN }}>
                  +8 from last week
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Best Friday</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 5. Streak */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">S</span>
                <span className="metric-card-label">Current Streak</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {streakDays}d
                </div>
                <div className="metric-card-change">
                  Personal best
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>Next: 17-day badge</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 6. Time Moved */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">T</span>
                <span className="metric-card-label">Time Moved</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {timeMoved}m
                </div>
                <div className="metric-card-change" style={{ color: LIME }}>
                  +21m vs prior week
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>60-90 sec sessions</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 7. Hydration */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">H</span>
                <span className="metric-card-label">Hydration</span>
              </div>
              <div>
                <div className="metric-card-val">
                  {hydrationPct}%
                </div>
                <div className="metric-card-change" style={{ color: CYAN }}>
                  +12% consistency
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>5 check-ins/day</div>
              {renderMiniTrendLine('up')}
            </div>

            {/* 8. XP Earned */}
            <div className="metric-card">
              <div className="metric-card-top">
                <span className="metric-card-icon">XP</span>
                <span className="metric-card-label">XP Earned</span>
              </div>
              <div>
                <div className="metric-card-val">
                  +{xpEarned}
                </div>
                <div className="metric-card-change">
                  Level 3 active
                </div>
              </div>
              <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 600 }}>March Madness 73%</div>
              {renderMiniTrendLine('up')}
            </div>
          </div>

          <div className="readout-card">
            <h3 className="readout-title">Executive readout</h3>
            <p className="readout-text">
              {displayName} exceeded the product success target of five breaks per day and sustained a {streakDays}-day streak. The
              strongest improvement is pain reduction, dropping from {prevPain} to {currentPain} while activity completion reached {completionRate}%.
              The next opportunity is weekend consistency and wrist-care coverage on high-typing days.
            </p>
            <div className="readout-progress-container">
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: `${completionRate}%` }} />
              </div>
              <span className="progress-bar-label">{completionRate}% weekly break completion</span>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Week at a glance</span>
          <span>02</span>
        </div>
      </div>

      {/* ────────────────── PAGE 3: MOVEMENT ANALYTICS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Break rhythm and calendar consistency</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Movement Analytics</h2>

          <div className="chart-card">
            <h3 className="chart-title">Weekly Activity Chart</h3>
            <div className="bar-chart-container">
              {weeklyProgress.map((w: any, idx: number) => {
                // Map actual values to heights
                const val = w.breaks || 0
                const heightPct = Math.min(100, Math.max(15, (val / 10) * 100))
                return (
                  <div key={idx} className="bar-chart-col">
                    <div 
                      className="bar-chart-fill" 
                      style={{ 
                        height: `${heightPct}%`,
                        background: val === 9 ? LIME : `rgba(200,241,53,${0.25 + (val / 10) * 0.55})`
                      }}
                    >
                      {val}
                    </div>
                    <span className="bar-chart-label">{w.day}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="analytics-mid-row">
            <div className="timeline-card">
              <h3 className="chart-title" style={{ marginBottom: '8px' }}>Break Timeline</h3>
              <div className="timeline-list">
                <div className="timeline-item">
                  <span className="timeline-dot" />
                  <span>09:30 Neck</span>
                </div>
                <div className="timeline-item">
                  <span className="timeline-dot" />
                  <span>11:00 Wrist</span>
                </div>
                <div className="timeline-item">
                  <span className="timeline-dot" />
                  <span>13:15 Back</span>
                </div>
                <div className="timeline-item">
                  <span className="timeline-dot" />
                  <span>15:00 Eye</span>
                </div>
                <div className="timeline-item">
                  <span className="timeline-dot" />
                  <span>16:45 Full body</span>
                </div>
              </div>
            </div>

            <div className="timeline-card">
              <h3 className="chart-title" style={{ marginBottom: '8px' }}>Calendar Heatmap</h3>
              <div className="heatmap-grid">
                {/* 40 cells representation of calendar */}
                {Array.from({ length: 40 }).map((_: any, idx: number) => {
                  const levels = ['level-0', 'level-1', 'level-2', 'level-3', 'level-4']
                  // Seeded patterns
                  const level = levels[(idx * 7) % 5]
                  return <div key={idx} className={`heatmap-cell ${level}`} />
                })}
              </div>
            </div>
          </div>

          <div className="chart-card" style={{ marginTop: 'auto' }}>
            <h3 className="chart-title">Daily Activity Summary</h3>
            <div className="summary-dials">
              {weeklyProgress.map((w: any, idx: number) => {
                const breaks = w.breaks || 0
                const pct = Math.round((breaks / 10) * 100)
                return (
                  <div key={idx} className="summary-dial-item">
                    {renderTicksRing(pct, LIME, 44)}
                    <span className="summary-dial-val">{breaks}</span>
                    <span className="summary-dial-day">{w.day}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Break rhythm and calendar consistency</span>
          <span>03</span>
        </div>
      </div>

      {/* ────────────────── PAGE 4: HEALTH INSIGHTS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Score, pain, hydration, focus, consistency</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Health Insights</h2>

          <div className="insights-grid">
            {/* Health Score Trend */}
            <div className="insight-chart-card">
              <span className="insight-chart-title">Health Score Trend</span>
              <svg className="insight-chart-svg" viewBox="0 0 160 50">
                <path d="M 10 40 L 40 35 L 70 28 L 100 18 L 130 12 L 150 8" fill="none" stroke={LIME} strokeWidth="2.5" />
                <circle cx="150" cy="8" r="4.5" fill={LIME} />
              </svg>
              <div className="insight-chart-footer">
                <span className="insight-chart-val">{healthScore}</span>
                <span className="insight-chart-lbl">current</span>
              </div>
            </div>

            {/* Pain Reduction Trend */}
            <div className="insight-chart-card">
              <span className="insight-chart-title">Pain Reduction Trend</span>
              <svg className="insight-chart-svg" viewBox="0 0 160 50">
                <path d="M 10 8 L 40 18 L 70 28 L 100 35 L 130 40 L 150 44" fill="none" stroke={PINK} strokeWidth="2.5" />
                <circle cx="150" cy="44" r="4.5" fill={PINK} />
              </svg>
              <div className="insight-chart-footer">
                <span className="insight-chart-val" style={{ color: PINK }}>{currentPain}</span>
                <span className="insight-chart-lbl">current</span>
              </div>
            </div>

            {/* Hydration Trend */}
            <div className="insight-chart-card">
              <span className="insight-chart-title">Hydration Trend</span>
              <svg className="insight-chart-svg" viewBox="0 0 160 50">
                <path d="M 10 44 L 40 38 L 70 34 L 100 24 L 130 16 L 150 10" fill="none" stroke={CYAN} strokeWidth="2.5" />
                <circle cx="150" cy="10" r="4.5" fill={CYAN} />
              </svg>
              <div className="insight-chart-footer">
                <span className="insight-chart-val">{hydrationPct}</span>
                <span className="insight-chart-lbl">current</span>
              </div>
            </div>

            {/* Focus Trend */}
            <div className="insight-chart-card">
              <span className="insight-chart-title">Focus Trend</span>
              <svg className="insight-chart-svg" viewBox="0 0 160 50">
                <path d="M 10 42 L 40 36 L 70 28 L 100 20 L 130 14 L 150 6" fill="none" stroke={PURPLE} strokeWidth="2.5" />
                <circle cx="150" cy="6" r="4.5" fill={PURPLE} />
              </svg>
              <div className="insight-chart-footer">
                <span className="insight-chart-val">{focusScore}</span>
                <span className="insight-chart-lbl">current</span>
              </div>
            </div>
          </div>

          <div className="readout-card" style={{ marginTop: 'auto' }}>
            <h3 className="readout-title">Consistency Trend</h3>
            <div className="readout-progress-container">
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: '82%' }} />
              </div>
              <span className="progress-bar-label">82% consistency across movement, hydration, and eye-care events.</span>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Score, pain, hydration, focus, consistency</span>
          <span>04</span>
        </div>
      </div>

      {/* ────────────────── PAGE 5: PAIN ANALYSIS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Body map and severity tracking</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Pain Analysis</h2>

          <div className="pain-layout">
            <div className="pain-body-card">
              <h3 className="chart-title" style={{ alignSelf: 'flex-start' }}>Affected areas</h3>
              {/* Premium minimalist vector body map illustration */}
              <svg className="pain-body-svg" viewBox="0 0 150 400">
                {/* Head */}
                <circle cx="75" cy="50" r="16" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                {/* Neck Dot */}
                <circle cx="75" cy="68" r="8" fill={PINK} opacity="0.9" />
                <text x="90" y="70" fontSize="10" fontWeight="700" fill="rgba(255,255,255,0.7)">Neck</text>
                
                {/* Torso/Body outline */}
                <rect x="63" y="68" width="24" height="180" rx="12" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                
                {/* Left arm */}
                <line x1="63" y1="80" x2="40" y2="220" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                {/* Left Wrist dot */}
                <circle cx="40" cy="220" r="8" fill={PINK} opacity="0.9" />
                <text x="54" y="222" fontSize="10" fontWeight="700" fill="rgba(255,255,255,0.7)">Wrist</text>

                {/* Right arm */}
                <line x1="87" y1="80" x2="110" y2="220" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />

                {/* Lower back area dot */}
                <circle cx="78" cy="225" r="7" fill={ORANGE} opacity="0.9" />
                <text x="82" y="228" fontSize="8" fontWeight="700" fill="rgba(255,255,255,0.7)">Lower back</text>
                
                {/* Hip dot */}
                <circle cx="88" cy="236" r="7" fill={ORANGE} opacity="0.9" />
                <text x="98" y="238" fontSize="10" fontWeight="700" fill="rgba(255,255,255,0.7)">Hip</text>

                {/* Legs */}
                <line x1="68" y1="248" x2="52" y2="330" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
                <line x1="82" y1="248" x2="98" y2="330" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
              </svg>
            </div>

            <div className="pain-details-col">
              <div className="current-pain-box">
                <div className="current-pain-title">Current Pain</div>
                <div className="current-pain-val">{currentPain}/10</div>
                <div className="current-pain-change" style={{ color: '#ef4444' }}>
                  -{painReductionPct}% improvement from {prevPain} last month
                </div>
              </div>

              <div className="pain-regions-list">
                {painRegions.map((p: any, idx: number) => {
                  const score = p.score_now || 3
                  const severity = score >= 5 ? 'Moderate' : 'Mild'
                  return (
                    <div key={idx} className="pain-region-row">
                      <div className="pain-region-header">
                        <span>{p.name}</span>
                        <span className="pain-region-level">{severity}</span>
                      </div>
                      <div className="pain-region-bar-track">
                        <div className="pain-region-bar-fill" style={{ width: `${score * 10}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="recommendation-card">
                <h4 className="recommendation-title">Recommendation</h4>
                <p className="recommendation-text">
                  Prioritize wrist and neck micro-breaks during high-keyboard blocks. Keep back/core mobility in the rotation because it is trending down successfully.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Body map and severity tracking</span>
          <span>05</span>
        </div>
      </div>

      {/* ────────────────── PAGE 6: EXERCISE ANALYTICS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Category distribution and movement quality</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Exercise Analytics</h2>

          <div className="exercise-analytics-layout">
            <div className="completion-ring-card">
              <div className="completion-ring-svg-container">
                {renderTicksRing(82, LIME, 120)}
                <div className="completion-ring-val">45</div>
                <div className="completion-ring-lbl">Completion</div>
              </div>
              <p className="completion-ring-text">
                45 exercises completed - 68 minutes moved - approx. 145 active calories.
              </p>
            </div>

            <div className="distribution-card">
              <h3 className="chart-title">Exercise Distribution</h3>
              <div className="distribution-list">
                <div className="distribution-row">
                  <div className="distribution-header">
                    <span>Neck and shoulders</span>
                    <span className="distribution-count">14</span>
                  </div>
                  <div className="pain-region-bar-track">
                    <div className="pain-region-bar-fill" style={{ width: '90%' }} />
                  </div>
                </div>

                <div className="distribution-row">
                  <div className="distribution-header">
                    <span>Back and core</span>
                    <span className="distribution-count">11</span>
                  </div>
                  <div className="pain-region-bar-track">
                    <div className="pain-region-bar-fill" style={{ width: '70%' }} />
                  </div>
                </div>

                <div className="distribution-row">
                  <div className="distribution-header">
                    <span>Wrists and hands</span>
                    <span className="distribution-count">8</span>
                  </div>
                  <div className="pain-region-bar-track">
                    <div className="pain-region-bar-fill" style={{ width: '50%' }} />
                  </div>
                </div>

                <div className="distribution-row">
                  <div className="distribution-header">
                    <span>Hips and legs</span>
                    <span className="distribution-count">7</span>
                  </div>
                  <div className="pain-region-bar-track">
                    <div className="pain-region-bar-fill" style={{ width: '45%' }} />
                  </div>
                </div>

                <div className="distribution-row">
                  <div className="distribution-header">
                    <span>Full body reset</span>
                    <span className="distribution-count">5</span>
                  </div>
                  <div className="pain-region-bar-track">
                    <div className="pain-region-bar-fill" style={{ width: '30%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="most-performed-section">
            <h3 className="most-performed-title">Most Performed</h3>
            <div className="most-performed-grid">
              <div className="most-performed-card">
                <span className="most-performed-tag">Neck</span>
                <div>
                  <div className="most-performed-name">Chin Tucks</div>
                  <div className="most-performed-count">14 reps</div>
                </div>
              </div>

              <div className="most-performed-card">
                <span className="most-performed-tag">Back</span>
                <div>
                  <div className="most-performed-name">Seated Cat-Cow</div>
                  <div className="most-performed-count">11 reps</div>
                </div>
              </div>

              <div className="most-performed-card">
                <span className="most-performed-tag">Wrist</span>
                <div>
                  <div className="most-performed-name">Fist-to-Fan</div>
                  <div className="most-performed-count">8 reps</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Category distribution and movement quality</span>
          <span>06</span>
        </div>
      </div>

      {/* ────────────────── PAGE 7: ACHIEVEMENTS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Badges, challenges, XP, leaderboard</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Achievements</h2>
          
          <h3 className="badges-section-title">Recent Badges</h3>
          <div className="badges-grid">
            <div className="badge-card">
              <div className="badge-icon">★</div>
              <div className="badge-details">
                <span className="badge-name">Fortnight Force</span>
                <span className="badge-desc">14-day streak</span>
              </div>
            </div>

            <div className="badge-card">
              <div className="badge-icon">★</div>
              <div className="badge-details">
                <span className="badge-name">Week Warrior</span>
                <span className="badge-desc">7-day streak</span>
              </div>
            </div>

            <div className="badge-card">
              <div className="badge-icon">★</div>
              <div className="badge-details">
                <span className="badge-name">Stretch Master</span>
                <span className="badge-desc">10 exercises</span>
              </div>
            </div>

            <div className="badge-card">
              <div className="badge-icon">★</div>
              <div className="badge-details">
                <span className="badge-name">On Track</span>
                <span className="badge-desc">5 breaks/day</span>
              </div>
            </div>
          </div>

          <div className="achievements-bottom-row">
            <div className="challenge-card">
              <h3 className="chart-title" style={{ margin: 0 }}>Challenge Progress</h3>
              <div>
                <div className="challenge-name" style={{ fontSize: '13px', fontWeight: 800 }}>March Madness</div>
                <div className="progress-bar-track" style={{ marginTop: '8px', marginBottom: '8px' }}>
                  <div className="progress-bar-fill" style={{ width: '73%' }} />
                </div>
                <div style={{ fontSize: '9px', color: '#64748b', fontWeight: 700 }}>
                  73% complete - rank #3 - +500 XP target
                </div>
              </div>
            </div>

            <div className="leaderboard-card">
              <h3 className="chart-title" style={{ margin: 0 }}>Leaderboard</h3>
              <div className="leaderboard-list">
                <div className="leaderboard-row">
                  <span>#1 Maya Chen</span>
                  <span>89</span>
                </div>
                <div className="leaderboard-row">
                  <span>#2 James R.</span>
                  <span>82</span>
                </div>
                <div className="leaderboard-row user-highlight">
                  <span>#3 {displayName}</span>
                  <span>73</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Badges, challenges, XP, leaderboard</span>
          <span>07</span>
        </div>
      </div>

      {/* ────────────────── PAGE 8: AI WELLNESS ANALYSIS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Personalized intelligence and recommendations</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">AI Wellness Analysis</h2>

          <div className="analysis-grid">
            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">⚡</span>
                <span className="analysis-card-title">Biggest Improvement</span>
              </div>
              <p className="analysis-card-text">
                Pain score decreased 57%, led by more consistent neck and back micro-breaks.
              </p>
            </div>

            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">⚠️</span>
                <span className="analysis-card-title">Area Needing Attention</span>
              </div>
              <p className="analysis-card-text">
                Wrist strain remains the most volatile signal on typing-heavy days.
              </p>
            </div>

            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">🕒</span>
                <span className="analysis-card-title">Best Time To Exercise</span>
              </div>
              <p className="analysis-card-text">
                11:00 AM and 3:00 PM produced the highest completion probability.
              </p>
            </div>

            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">🎯</span>
                <span className="analysis-card-title">Most Productive Day</span>
              </div>
              <p className="analysis-card-text">
                Friday: 9/9 breaks completed and strongest focus score.
              </p>
            </div>

            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">💧</span>
                <span className="analysis-card-title">Hydration Summary</span>
              </div>
              <p className="analysis-card-text">
                Hydration reached 78%; add one midday check-in to cross 85%.
              </p>
            </div>

            <div className="analysis-card">
              <div className="analysis-card-header">
                <span className="analysis-card-icon">📈</span>
                <span className="analysis-card-title">Consistency Summary</span>
              </div>
              <p className="analysis-card-text">
                Weekday adherence is strong; weekend reminders should be gentler.
              </p>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Personalized intelligence and recommendations</span>
          <span>08</span>
        </div>
      </div>

      {/* ────────────────── PAGE 9: PERSONALIZED RECOMMENDATIONS ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Next best micro-breaks</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Personalized Recommendations</h2>

          <div className="recommendations-grid">
            <div className="rec-item-card">
              <span className="rec-item-tag">Neck reset</span>
              <div>
                <div className="rec-item-name">Chin tucks + shoulder rolls</div>
                <div className="rec-item-meta">90 sec - Easy - Priority: High</div>
              </div>
              <p className="rec-item-desc">
                Forward-head tension improved, but neck work is still the highest ROI.
              </p>
            </div>

            <div className="rec-item-card">
              <span className="rec-item-tag">Back mobility</span>
              <div>
                <div className="rec-item-name">Seated cat-cow</div>
                <div className="rec-item-meta">75 sec - Easy - Priority: Medium</div>
              </div>
              <p className="rec-item-desc">
                Back/core completion is strong; keep spinal mobility distributed across the day.
              </p>
            </div>

            <div className="rec-item-card">
              <span className="rec-item-tag">Wrist care</span>
              <div>
                <div className="rec-item-name">Fist-to-fan stretch</div>
                <div className="rec-item-meta">60 sec - Easy - Priority: High</div>
              </div>
              <p className="rec-item-desc">
                Typing-heavy days still correlate with wrist discomfort.
              </p>
            </div>

            <div className="rec-item-card">
              <span className="rec-item-tag">Eye break</span>
              <div>
                <div className="rec-item-name">20-20-20 reset</div>
                <div className="rec-item-meta">20 sec - Easy - Priority: Medium</div>
              </div>
              <p className="rec-item-desc">
                Hydration and focus are rising; eye care keeps screen fatigue down.
              </p>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Next best micro-breaks</span>
          <span>09</span>
        </div>
      </div>

      {/* ────────────────── PAGE 10: MONTHLY COMPARISON ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Current vs previous performance</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Monthly Comparison</h2>

          <div className="comparison-cards-grid">
            <div className="comparison-card">
              <span className="comparison-card-lbl">Health</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{healthScore}</span>
                <span className="comparison-card-prev">prev 72</span>
              </div>
            </div>

            <div className="comparison-card">
              <span className="comparison-card-lbl">Pain</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{currentPain}</span>
                <span className="comparison-card-prev">prev 7.4</span>
              </div>
            </div>

            <div className="comparison-card">
              <span className="comparison-card-lbl">Breaks</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{completedBreaks}</span>
                <span className="comparison-card-prev">prev 31</span>
              </div>
            </div>

            <div className="comparison-card">
              <span className="comparison-card-lbl">Focus</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{focusScore}</span>
                <span className="comparison-card-prev">prev 83</span>
              </div>
            </div>

            <div className="comparison-card">
              <span className="comparison-card-lbl">Hydration</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{hydrationPct}</span>
                <span className="comparison-card-prev">prev 66</span>
              </div>
            </div>

            <div className="comparison-card">
              <span className="comparison-card-lbl">Streak</span>
              <div className="comparison-card-row">
                <span className="comparison-card-curr">{streakDays}</span>
                <span className="comparison-card-prev">prev 8</span>
              </div>
            </div>
          </div>

          <div className="comparison-trends-container">
            <h3 className="comparison-trends-title">Comparison Trend</h3>
            <div className="comparison-trends-row">
              <div className="comparison-trend-col">
                <span className="comparison-trend-lbl">Health</span>
                <svg className="comparison-trend-svg" viewBox="0 0 160 50">
                  <path d="M 10 40 L 40 35 L 70 28 L 100 18 L 130 12 L 150 8" fill="none" stroke={LIME} strokeWidth="2.5" />
                  <circle cx="150" cy="8" r="4.5" fill={LIME} />
                </svg>
              </div>

              <div className="comparison-trend-col">
                <span className="comparison-trend-lbl">Pain</span>
                <svg className="comparison-trend-svg" viewBox="0 0 160 50">
                  <path d="M 10 8 L 40 18 L 70 28 L 100 35 L 130 40 L 150 44" fill="none" stroke={PINK} strokeWidth="2.5" />
                  <circle cx="150" cy="44" r="4.5" fill={PINK} />
                </svg>
              </div>
            </div>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Current vs previous performance</span>
          <span>10</span>
        </div>
      </div>

      {/* ────────────────── PAGE 11: SUMMARY ────────────────── */}
      <div className="report-page">
        <div className="report-header">
          <span className="logo" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}><img src="/favicon-16x16.png" alt="MicroMove" style={{ width: '14px', height: '14px', borderRadius: '3px', objectFit: 'cover' }} />MicroMove</span>
          <span className="section-tag">Closing report</span>
        </div>

        <div className="report-body">
          <h2 className="summary-title">Summary</h2>

          <div className="closing-card">
            <div className="closing-ring-container">
              {renderTicksRing(87, LIME, 160)}
              <div className="closing-ring-val">87</div>
              <div className="closing-ring-lbl">Overall Wellness Score</div>
            </div>

            <h3 className="closing-heading">You completed a strong movement week.</h3>
            <p className="closing-body">
              Small, repeated movement sessions are becoming a reliable habit. Keep protecting the 11 AM and 3 PM windows, add wrist care during typing-heavy blocks, and use hydration nudges to lift next week's score.
            </p>

            <div className="closing-qr-row">
              <div className="qr-box" style={{ width: '80px', height: '80px' }}>
                <svg width="50" height="50" viewBox="0 0 29 29" fill="none">
                  <path d="M0 0h7v7H0zm2 2v3h3V2zm7-2h1v1H9zm1 1h1v1h-1zm-1 1h1v1H9zm3-2h2v1h-2zm3 0h1v2h-1zm2 0h2v1h-2zm-3 2h2v1h-2zm4 0h1v1h-1zm1 1h2v1h-2zM0 9h7v7H0zm2 2v3h3V2zm7-2h1v1H9zm1 1h1v1h-1zm-1 1h1v1H9zm3-2h2v1h-2zm3 0h1v2h-1zm2 0h2v1h-2zm-3 2h2v1h-2zm4 0h1v1h-1zm1 1h2v1h-2z" fill="#000" />
                  <rect x="18" y="18" width="7" height="7" stroke="#000" strokeWidth="2" />
                  <rect x="21" y="21" width="1" height="1" fill="#000" />
                  <rect x="0" y="22" width="7" height="7" stroke="#000" strokeWidth="2" />
                  <rect x="2" y="24" width="3" height="3" fill="#000" />
                </svg>
              </div>
              <div className="closing-support">
                <span className="closing-support-title">Scan to return to Dashboard</span>
                <span className="closing-support-email">Support: support@micromove.app</span>
              </div>
            </div>

            <p className="medical-disclaimer">
              Medical disclaimer: This report summarizes self-tracked wellness activity and is not a medical diagnosis. Consult a clinician for sharp pain, numbness, swelling, vision changes, or worsening symptoms.
            </p>
          </div>
        </div>

        <div className="report-footer">
          <span>MicroMove - AI wellness export</span>
          <span>Closing report</span>
          <span>11</span>
        </div>
      </div>
    </div>
  )
}
