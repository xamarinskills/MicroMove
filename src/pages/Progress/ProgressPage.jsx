import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import { useAuth } from '../../hooks/useAuth';
import UpgradeBanner from '../../components/UpgradeBanner';
import './Progress.css';

/* ─── Data ─── */
const WEEK_DATA = [
  { day: 'Mon', v: 7, max: 9 },
  { day: 'Tue', v: 9, max: 9 },
  { day: 'Wed', v: 8, max: 9 },
  { day: 'Thu', v: 9, max: 9 },
  { day: 'Fri', v: 6, max: 9, today: true },
  { day: 'Sat', v: 2, max: 9, wknd: true },
  { day: 'Sun', v: 0, max: 9, wknd: true },
];

const PAIN_DATA = [
  { emo: '🦒', name: 'Tech Neck',    bef: 8.1, aft: 2.4, pct: 70, type: 'improving' },
  { emo: '🔥', name: 'Lower Back',   bef: 6.5, aft: 3.1, pct: 52, type: 'improving' },
  { emo: '🖱️', name: 'Wrist/Carpal', bef: 5.2, aft: 3.8, pct: 27, type: 'improving' },
  { emo: '👁️', name: 'Eye Strain',   bef: 7.0, aft: 2.0, pct: 71, type: 'improving' },
  { emo: '🦵', name: 'Hip Tightness',bef: 4.8, aft: 4.1, pct: 15, type: 'neutral' },
];

const DONUT_SEGS = [
  { color: '#F1358C', name: 'Neck & Shoulders',   pct: 28, dash: '105.6 271.4', offset: '0',      anim: 'drawSeg1 1.2s ease 0.3s forwards' },
  { color: '#358CF1', name: 'Back & Core',         pct: 22, dash: '83 294',      offset: '-105.6', anim: 'drawSeg2 1.2s ease 0.5s forwards' },
  { color: '#F1A935', name: 'Wrists & Hands',      pct: 18, dash: '68 309',      offset: '-188.6', anim: 'drawSeg3 1.2s ease 0.7s forwards' },
  { color: '#C8F135', name: 'Hips & Glutes',       pct: 14, dash: '53 324',      offset: '-256.6', anim: 'drawSeg4 1.2s ease 0.9s forwards' },
  { color: '#8C35F1', name: 'Legs & Circulation',  pct: 10, dash: '38 339',      offset: '-309.6', anim: 'drawSeg5 1.2s ease 1.1s forwards' },
  { color: '#35F1C8', name: 'Full Body Reset',     pct:  8, dash: '29.8 347',    offset: '-347.6', anim: 'drawSeg6 1.2s ease 1.3s forwards' },
];

const HM_WEIGHTS = [0,0,0,1,1,2,2,3,2,3,3,4,3,3,4,4,3,4,4,3,2,3,4,4,3,4,4,3,4,3,4,4,3,4,3,2,3,4,4,4,3,4,4,3,3,4,4,3,4,4,3,4,4,3,4,4,4,3,4,4,4,4,3,4,4,3,4,4,4,3,4,4,3,4,4,4,3,4,4,4,3,4,4,3,4,4,3,4,4,4,3,4,3,4,4,4,3,4,4,4,4,4,3,4,4,3,2,4,4,3,4,4];

const WEEKLY_BAR_DATA = [40,55,62,70,68,72,75,80,78,82,85,88,90,92,88,95];

const STREAKS = [
  { rank: '1st', days: 14, label: '14 days', dates: 'Mar 14 – Today',   barW: '100%', active: true,  best: true  },
  { rank: '2nd', days: 11, label: '11 days', dates: 'Feb 3 – Feb 13',   barW: '79%',  active: false, best: false },
  { rank: '3rd', days:  9, label: '9 days',  dates: 'Jan 20 – Jan 28',  barW: '64%',  active: false, best: false },
  { rank: '4th', days:  7, label: '7 days',  dates: 'Jan 8 – Jan 14',   barW: '50%',  active: false, best: false },
  { rank: '5th', days:  5, label: '5 days',  dates: 'Dec 18 – Dec 22',  barW: '36%',  active: false, best: false },
];

const INSIGHTS = [
  { type: 'win',  icon: '🎉', title: 'Your neck pain dropped 70% — fastest improvement possible',       desc: 'Chin Tucks + Shoulder Rolls are doing the heavy lifting. You\'ve completed them 78 times this month. Keep the consistency.' },
  { type: 'tip',  icon: '💡', title: 'Tuesday is your power day — 89% completion rate',                  desc: 'You complete 23% more breaks on Tuesdays than any other day. Consider scheduling your most important work then.' },
  { type: 'tip',  icon: '🎯', title: 'You\'re 3 days from unlocking your Iron Consistency badge',        desc: 'A 17-day streak unlocks it. You\'ve never gotten this close. The badge could be yours by Friday.' },
  { type: 'info', icon: '📊', title: 'Hip tightness is lagging — needs more attention',                  desc: 'Only 15% improvement vs 52–70% for other areas. We recommend adding the Hip Flexor Lunge and Pigeon Pose to your morning breaks.' },
];

const BADGES = [
  { emo: '🌱', name: 'First Step',         desc: 'Complete your first break',       earned: true,  date: 'Jan 1' },
  { emo: '🔥', name: 'Week Warrior',        desc: '7-day streak',                   earned: true,  date: 'Jan 8' },
  { emo: '💪', name: 'Pain Fighter',        desc: 'Pain score below 5',             earned: true,  date: 'Jan 22' },
  { emo: '⚡', name: 'Speed Runner',        desc: '5 breaks in one day',            earned: true,  date: 'Feb 3' },
  { emo: '🧘', name: 'Zen Master',          desc: 'Complete 50 eye breaks',         earned: true,  date: 'Feb 18' },
  { emo: '🏆', name: 'Iron Consistency',    desc: '17-day streak',                  earned: false, prog: 82  },
  { emo: '💎', name: 'Pain Crusher',        desc: 'Pain score below 2',             earned: false, prog: 60  },
  { emo: '🚀', name: 'Century Club',        desc: '100 total breaks',               earned: false, prog: 100 },
];

const SESSIONS = [
  { ex: 'Chin Tucks + Shoulder Rolls', cat: 'Neck & Shoulders',   catC: 'st-p', dur: '62s', time: '9:02 AM',  zone: '🦒 Neck' },
  { ex: 'Wrist Extensor Stretch',      cat: 'Wrists & Hands',     catC: 'st-o', dur: '45s', time: '9:03 AM',  zone: '🖱️ Wrist' },
  { ex: 'Seated Cat-Cow',              cat: 'Back & Core',         catC: 'st-b', dur: '60s', time: '10:31 AM', zone: '🔥 Back' },
  { ex: 'Hip Flexor Lunge Stretch',    cat: 'Hips & Glutes',       catC: 'st-g', dur: '60s', time: '10:32 AM', zone: '🦵 Hips' },
  { ex: '4-7-8 Deep Breathing',        cat: 'Full Body Reset',     catC: 'st-t', dur: '90s', time: '11:45 AM', zone: '🌬️ Full' },
  { ex: 'Ankle Pumps',                 cat: 'Legs & Circulation',  catC: 'st-v', dur: '45s', time: '12:30 PM', zone: '🦶 Legs' },
  { ex: 'Wall Angels',                 cat: 'Neck & Shoulders',    catC: 'st-p', dur: '60s', time: '1:15 PM',  zone: '🦒 Neck' },
  { ex: 'Glute Squeezes',              cat: 'Hips & Glutes',       catC: 'st-g', dur: '60s', time: '2:00 PM',  zone: '🦵 Hips' },
  { ex: 'Neck Side Stretch',           cat: 'Neck & Shoulders',    catC: 'st-p', dur: '30s', time: '2:45 PM',  zone: '🦒 Neck' },
  { ex: 'Calf Raises',                 cat: 'Legs & Circulation',  catC: 'st-v', dur: '60s', time: '3:30 PM',  zone: '🦶 Legs' },
];

/* ─── Health counter hook ─── */
function useCounter(target, duration = 1800) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setVal(Math.floor(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    const raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

/* ─── Component ─── */
export default function ProgressPage() {
  const navigate = useNavigate();
  const { meetsplan, hasFeature } = useAuth();
  const isBasicPlus = meetsplan('basic_plus');
  const hasAi = hasFeature('ai_insights');
  const [toast, setToast] = useState({ show: false, msg: '' });
  const [sessionFilter, setSessionFilter] = useState('today');
  const healthNum = useCounter(85);

  const showToast = (msg) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 2800);
  };

  const wbColors = (v) => {
    if (v >= 85) return 'var(--accent)';
    if (v >= 70) return 'rgba(200,241,53,.4)';
    return 'rgba(200,241,53,.2)';
  };

  return (
    <div className="dashboard-layout">
      <Cursor />
      <AppSidebar />

      <main className="dash-main progress-page">

        {/* ── Topbar ── */}
        <header className="topbar">
          <div className="tb-l">
            <div className="tb-crumb">
              <span className="tb-app">MicroMove</span>
              <span className="tb-sep">/</span>
              <span>📈</span>
              <span className="tb-pg">Progress</span>
            </div>
          </div>
          <div className="tb-r">
            <select
              className="period-sel"
              onChange={(e) => showToast('Updating to ' + e.target.options[e.target.selectedIndex].text + '…')}
              defaultValue="month"
            >
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="3m">Last 3 Months</option>
              <option value="year">This Year</option>
            </select>
            <button className="tb-btn" onClick={() => showToast('Generating report…')}>
              📤 Export Report
            </button>
            <button className="tb-cta" onClick={() => navigate('/exercises')}>
              ▶ Start Break
            </button>
          </div>
        </header>

        <div className="dash-content">

          {/* ── Export nudge banner ── */}
          <div className="export-card">
            <div className="exp-ico">🎉</div>
            <div style={{ flex: 1 }}>
              <div className="exp-t">March is your best month ever!</div>
              <div className="exp-s">267 breaks completed · Pain score down 57% · 14-day streak · Health score 85/100</div>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
              <button className="tb-btn" onClick={() => showToast('Opening report…')}>View Report</button>
              <button className="tb-cta" onClick={() => showToast('Report downloading…')}>📥 Download PDF</button>
            </div>
          </div>

          {/* ── KPI Strip ── */}
          <div className="kpi-row">
            {/* Breaks */}
            <div className="kpi" style={{ animationDelay: '0.04s' }}>
              <div className="kpi-top"><div className="kpi-lbl">Total Breaks (March)</div><div className="kpi-ico kg">☑️</div></div>
              <div className="kpi-val">267</div>
              <div className="kpi-d ku">↑ +34% vs February</div>
              <div className="kpi-trend"><span style={{ color: 'var(--accent)', fontSize: '0.7rem' }}>▲</span><span style={{ color: 'var(--mu2)' }}>68 breaks</span></div>
              <div className="kpi-bar"><div className="kpi-bf" style={{ width: '88%', background: 'var(--accent)' }} /></div>
            </div>
            {/* Streak */}
            <div className="kpi" style={{ animationDelay: '0.08s' }}>
              <div className="kpi-top"><div className="kpi-lbl">Current Streak</div><div className="kpi-ico ko">🔥</div></div>
              <div className="kpi-val" style={{ color: 'var(--a4)' }}>14<span style={{ fontSize: '0.85rem', opacity: 0.5 }}>d</span></div>
              <div className="kpi-d ku">↑ Personal best ever!</div>
              <div className="kpi-trend"><span style={{ color: 'var(--a4)', fontSize: '0.7rem' }}>▲</span><span style={{ color: 'var(--mu2)' }}>Previous: 11 days</span></div>
              <div className="kpi-bar"><div className="kpi-bf" style={{ width: '92%', background: 'var(--a4)' }} /></div>
            </div>
            {/* Pain */}
            <div className="kpi" style={{ animationDelay: '0.12s' }}>
              <div className="kpi-top"><div className="kpi-lbl">Pain Score Now</div><div className="kpi-ico kg">💊</div></div>
              <div className="kpi-val" style={{ color: 'var(--accent)' }}>3.2<span style={{ fontSize: '0.85rem', opacity: 0.5 }}>/10</span></div>
              <div className="kpi-d ku">↓ From 7.4 in January</div>
              <div className="kpi-trend"><span style={{ color: 'var(--accent)', fontSize: '0.7rem' }}>↓57%</span><span style={{ color: 'var(--mu2)' }}> improvement</span></div>
              <div className="kpi-bar"><div className="kpi-bf" style={{ width: '32%', background: 'var(--accent)' }} /></div>
            </div>
            {/* Health */}
            <div className="kpi" style={{ animationDelay: '0.16s' }}>
              <div className="kpi-top"><div className="kpi-lbl">Health Score</div><div className="kpi-ico kt">💚</div></div>
              <div className="kpi-val" style={{ color: 'var(--accent2)' }}>{healthNum}</div>
              <div className="kpi-d ku">↑ From 61 last month</div>
              <div className="kpi-trend"><span style={{ color: 'var(--accent2)', fontSize: '0.7rem' }}>▲24 pts</span><span style={{ color: 'var(--mu2)' }}> this month</span></div>
              <div className="kpi-bar"><div className="kpi-bf" style={{ width: '85%', background: 'var(--accent2)' }} /></div>
            </div>
            {/* Movement */}
            <div className="kpi" style={{ animationDelay: '0.20s' }}>
              <div className="kpi-top"><div className="kpi-lbl">Movement Time</div><div className="kpi-ico kbl">⏱️</div></div>
              <div className="kpi-val">6.7<span style={{ fontSize: '0.85rem', opacity: 0.5 }}>h</span></div>
              <div className="kpi-d ku">↑ This month total</div>
              <div className="kpi-trend"><span style={{ color: 'var(--a6)', fontSize: '0.7rem' }}>≈13min</span><span style={{ color: 'var(--mu2)' }}> per workday</span></div>
              <div className="kpi-bar"><div className="kpi-bf" style={{ width: '74%', background: 'var(--a6)' }} /></div>
            </div>
          </div>

          {/* ── Row 1: Bar chart + Pain improvements ── */}
          <div className="pg-grid21">
            <div className="pg-card" style={{ animationDelay: '0.1s' }}>
              <div className="card-h">
                <div><div className="card-t">📊 Daily Breaks Completed</div><div className="card-s">Target: 9 breaks/day · March 2025</div></div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button className="ca-btn act">Week</button>
                  <button className="ca-btn" onClick={(e) => { e.currentTarget.parentElement.querySelectorAll('.ca-btn').forEach(b => b.classList.remove('act')); e.currentTarget.classList.add('act'); }}>Month</button>
                </div>
              </div>
              <div className="card-b">
                <div className="bar-chart-wrap">
                  {WEEK_DATA.map((d, i) => (
                    <div key={i} className="bc-col">
                      <div className="bc-wrap">
                        <div
                          className={`bc-bar ${d.today ? 'bc-bt' : d.v >= d.max ? 'bc-bac' : 'bc-bd'}`}
                          style={{ height: `${Math.max(4, (d.v / d.max) * 100)}%`, animationDelay: `${i * 0.06}s`, opacity: d.wknd ? 0.4 : 1 }}
                          data-v={`${d.v} breaks${d.today ? ' (so far)' : ''}`}
                        />
                      </div>
                      <div className={`bc-day ${d.today ? 'bc-today' : ''}`}>{d.day}{d.today ? ' ●' : ''}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '16px', fontSize: '0.7rem', color: 'var(--mu2)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'var(--accent)' }} />Completed</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}><div style={{ width: '10px', height: '10px', borderRadius: '2px', background: 'rgba(200,241,53,0.2)' }} />Below target</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem' }}><span style={{ color: 'var(--accent)' }}>Today ●</span></div>
                </div>
              </div>
            </div>

            <div className="pg-card" style={{ animationDelay: '0.14s', position: 'relative', overflow: 'hidden' }}>
              <div style={{ filter: !isBasicPlus ? 'blur(6px)' : 'none', pointerEvents: !isBasicPlus ? 'none' : 'auto', transition: 'filter 0.3s' }}>
                <div className="card-h"><div><div className="card-t">😌 Pain Improvements</div><div className="card-s">Since you started · Jan → Mar</div></div></div>
                <div className="card-b">
                  <div className="pain-improve-list">
                    {PAIN_DATA.map(p => (
                      <div key={p.name} className="pi-item">
                        <div className="pi-row">
                          <div className="pi-name"><span className="pi-emo">{p.emo}</span>{p.name}</div>
                          <div className="pi-scores">
                            <span className="pi-bef">{p.bef}</span>
                            <span className="pi-aft">{p.aft}</span>
                            <span className="pi-delta">↓{p.pct}%</span>
                          </div>
                        </div>
                        <div className="pi-bar-bg"><div className={`pi-bar-fill pi-${p.type}`} style={{ width: `${p.pct}%` }} /></div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: '16px', padding: '11px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '0.76rem', color: 'var(--mu2)', lineHeight: 1.55 }}>
                    🎯 <strong style={{ color: 'var(--accent)' }}>Tip:</strong> Hip tightness needs more lunge stretches. We've added 2 extra hip breaks to your afternoon schedule.
                  </div>
                </div>
              </div>
              {!isBasicPlus && <UpgradeBanner featureName="Pain Improvements" requiredPlan="basic_plus" />}
            </div>
          </div>

          {/* ── Row 2: 90-Day Trend Line Chart ── */}
          <div className="pg-card pg-mb" style={{ animationDelay: '0.15s' }}>
            <div className="card-h">
              <div><div className="card-t">📉 Health Score &amp; Pain Score — 90-Day Trend</div><div className="card-s">Both tracked weekly — January through March 2025</div></div>
              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', color: 'var(--mu2)' }}><div style={{ width: '16px', height: '2px', background: 'var(--accent)', borderRadius: '2px' }} />Health Score</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.7rem', color: 'var(--mu2)' }}><div style={{ width: '16px', height: '2px', background: 'var(--accent3)', borderRadius: '2px' }} />Pain Score</div>
              </div>
            </div>
            <div className="card-b">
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
                  {/* Grid lines */}
                  <line x1="50" y1="20"  x2="690" y2="20"  className="lc-grid" />
                  <line x1="50" y1="60"  x2="690" y2="60"  className="lc-grid" />
                  <line x1="50" y1="100" x2="690" y2="100" className="lc-grid" />
                  <line x1="50" y1="140" x2="690" y2="140" className="lc-grid" />
                  <line x1="50" y1="180" x2="690" y2="180" className="lc-axis" />
                  {/* Y labels */}
                  <text x="44" y="24"  className="lc-lbl" textAnchor="end">100</text>
                  <text x="44" y="64"  className="lc-lbl" textAnchor="end">75</text>
                  <text x="44" y="104" className="lc-lbl" textAnchor="end">50</text>
                  <text x="44" y="144" className="lc-lbl" textAnchor="end">25</text>
                  <text x="44" y="184" className="lc-lbl" textAnchor="end">0</text>
                  {/* X labels */}
                  <text x="90"  y="196" className="lc-lbl" textAnchor="middle">Jan 1</text>
                  <text x="200" y="196" className="lc-lbl" textAnchor="middle">Jan 21</text>
                  <text x="320" y="196" className="lc-lbl" textAnchor="middle">Feb 10</text>
                  <text x="450" y="196" className="lc-lbl" textAnchor="middle">Mar 1</text>
                  <text x="580" y="196" className="lc-lbl" textAnchor="middle">Mar 20</text>
                  <text x="680" y="196" className="lc-lbl" textAnchor="middle">Today</text>
                  {/* Health score area + line (going UP: 61→85) */}
                  <path className="lc-area-score" d="M90,156 C130,148 170,135 210,122 C250,109 290,98 340,85 C390,72 440,58 490,48 C540,38 600,30 680,28 L680,180 L90,180 Z" />
                  <path className="lc-line-score" d="M90,156 C130,148 170,135 210,122 C250,109 290,98 340,85 C390,72 440,58 490,48 C540,38 600,30 680,28" />
                  {/* Pain score area + line (going DOWN: 7.4→3.2) */}
                  <path className="lc-area-pain" d="M90,31 C130,38 170,50 220,68 C270,86 310,100 360,112 C400,122 440,132 490,142 C540,152 600,160 680,167 L680,180 L90,180 Z" />
                  <path className="lc-line-pain" d="M90,31 C130,38 170,50 220,68 C270,86 310,100 360,112 C400,122 440,132 490,142 C540,152 600,160 680,167" />
                  {/* Dots */}
                  <circle cx="90"  cy="156" r="4" fill="var(--accent)"  className="lc-dot" style={{ animationDelay: '0.4s' }} />
                  <circle cx="680" cy="28"  r="5" fill="var(--accent)"  className="lc-dot" style={{ animationDelay: '2s' }} />
                  <circle cx="90"  cy="31"  r="4" fill="var(--accent3)" className="lc-dot" style={{ animationDelay: '0.6s' }} />
                  <circle cx="680" cy="167" r="5" fill="var(--accent3)" className="lc-dot" style={{ animationDelay: '2.2s' }} />
                  {/* Annotations */}
                  <text x="96"  y="170" fontSize="8" fill="var(--accent)"  fontFamily="Syne" fontWeight="700">61</text>
                  <text x="686" y="24"  fontSize="8" fill="var(--accent)"  fontFamily="Syne" fontWeight="700">85</text>
                  <text x="96"  y="26"  fontSize="8" fill="var(--accent3)" fontFamily="Syne" fontWeight="700">7.4</text>
                  <text x="686" y="163" fontSize="8" fill="var(--accent3)" fontFamily="Syne" fontWeight="700">3.2</text>
                </svg>
              </div>
              <div style={{ padding: '11px 13px', background: 'rgba(200,241,53,.04)', border: '1px solid rgba(200,241,53,.12)', borderRadius: '10px', fontSize: '0.77rem', color: 'var(--mu2)', lineHeight: 1.6, marginTop: '4px' }}>
                🎉 In 90 days: Health score <strong style={{ color: 'var(--accent)' }}>+24 points</strong> · Pain score <strong style={{ color: 'var(--accent)' }}>−57%</strong> · This puts you in the <strong style={{ color: 'var(--accent)' }}>top 8%</strong> of MicroMove users.
              </div>
            </div>
          </div>

          {/* ── Row 3: Donut + Heatmap ── */}
          <div className="pg-grid12">
            {/* Donut chart */}
            <div className="pg-card" style={{ animationDelay: '0.18s' }}>
              <div className="card-h"><div><div className="card-t">🏋️ Exercise Breakdown</div><div className="card-s">By category this month</div></div></div>
              <div className="card-b">
                <div className="donut-wrap">
                  <svg className="donut-svg" viewBox="0 0 160 160" width="160" height="160">
                    <style>{`
                      @keyframes drawSeg1{from{stroke-dashoffset:377;}to{stroke-dashoffset:271.4;}}
                      @keyframes drawSeg2{from{stroke-dashoffset:377;}to{stroke-dashoffset:294;}}
                      @keyframes drawSeg3{from{stroke-dashoffset:377;}to{stroke-dashoffset:309;}}
                      @keyframes drawSeg4{from{stroke-dashoffset:377;}to{stroke-dashoffset:324;}}
                      @keyframes drawSeg5{from{stroke-dashoffset:377;}to{stroke-dashoffset:339;}}
                      @keyframes drawSeg6{from{stroke-dashoffset:377;}to{stroke-dashoffset:347;}}
                    `}</style>
                    <circle className="donut-bg" cx="80" cy="80" r="60" />
                    {DONUT_SEGS.map((seg, i) => (
                      <circle
                        key={i}
                        className="donut-seg"
                        cx="80" cy="80" r="60"
                        stroke={seg.color}
                        strokeDasharray={seg.dash}
                        strokeDashoffset={seg.offset}
                        style={{ animation: seg.anim }}
                      />
                    ))}
                  </svg>
                  <div className="donut-center">
                    <div className="donut-val">267</div>
                    <div className="donut-lbl">total breaks</div>
                  </div>
                </div>
                <div className="donut-legend">
                  {DONUT_SEGS.map(seg => (
                    <div key={seg.name}>
                      <div className="dl-item">
                        <div className="dl-name"><div className="dl-dot" style={{ background: seg.color }} />{seg.name}</div>
                        <div className="dl-pct" style={{ color: seg.color }}>{seg.pct}%</div>
                      </div>
                      <div className="dl-bar-bg"><div className="dl-bar-fill" style={{ width: `${seg.pct}%`, background: seg.color }} /></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Heatmap */}
            <div className="pg-card" style={{ animationDelay: '0.20s' }}>
              <div className="card-h">
                <div><div className="card-t">📅 Activity Heatmap — 16 Weeks</div><div className="card-s">Daily break completion intensity · darker = more breaks</div></div>
                <div style={{ fontSize: '0.7rem', color: 'var(--mu2)' }}>Consistency: <strong style={{ color: 'var(--accent)' }}>94%</strong></div>
              </div>
              <div className="card-b">
                <div className="hm-container">
                  <div className="hm-body">
                    <div className="hm-day-labels">
                      {['', 'Mon', '', 'Wed', '', 'Fri', ''].map((d, i) => <div key={i} className="hm-dl">{d}</div>)}
                    </div>
                    <div className="hm-weeks">
                      {[...Array(16)].map((_, w) => (
                        <div key={w} className="hm-week">
                          {[...Array(7)].map((_, d) => {
                            const lvl = HM_WEIGHTS[(w * 7 + d) % HM_WEIGHTS.length];
                            return <div key={d} className={`hm-cell hm-${lvl}`} />;
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="hm-legend">
                  <span>Less active</span>
                  {[0,1,2,3,4].map(l => <div key={l} className={`hm-leg hm-${l}`} />)}
                  <span>More active</span>
                </div>
                {/* Weekly mini bars */}
                <div className="weekly-bars-wrap">
                  <div className="weekly-bars-lbl">Weekly Target Achievement</div>
                  <div className="weekly-bars">
                    {WEEKLY_BAR_DATA.map((v, i) => (
                      <div key={i} className="wb-bar" style={{ height: `${v}%`, background: wbColors(v), animationDelay: `${i * 0.04}s` }} />
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6rem', color: 'var(--mu2)', marginTop: '5px' }}>
                    <span>Dec</span><span>Jan</span><span>Feb</span><span>Mar</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Row 4: Streak History + AI Insights ── */}
          <div className="pg-grid2">
            {/* Streak history */}
            <div className="pg-card" style={{ animationDelay: '0.22s' }}>
              <div className="card-h"><div><div className="card-t">🔥 Streak History</div><div className="card-s">All-time consecutive break days</div></div></div>
              <div className="card-b">
                <div className="streak-history">
                  {STREAKS.map(s => (
                    <div key={s.rank} className={`sh-item ${s.best ? 'best' : ''}`}>
                      <div className="sh-crown" style={{ opacity: s.best ? 1 : 0 }}>👑</div>
                      <div className="sh-rank" style={{ color: s.best ? 'var(--accent)' : 'var(--mu2)' }}>{s.rank}</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 500 }}>
                          {s.label}{s.active && <span style={{ color: 'var(--accent)', fontSize: '0.65rem', marginLeft: '6px' }}>🟢 Current</span>}
                        </div>
                        <div style={{ fontSize: '0.64rem', color: 'var(--mu2)' }}>{s.dates}</div>
                      </div>
                      <div className="sh-bar"><div className="sh-bar-fill" style={{ width: s.barW }} /></div>
                      <div className="sh-days" style={{ color: s.best ? 'var(--accent)' : 'inherit' }}>{s.days}d</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: '14px', padding: '11px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '0.75rem', color: 'var(--mu2)', lineHeight: 1.6 }}>
                  💪 <strong style={{ color: 'var(--accent)' }}>You're on your longest streak ever!</strong> Complete 3 more days to unlock the <strong>Iron Consistency</strong> badge.
                </div>
              </div>
            </div>

            {/* AI Insights */}
            <div className="pg-card" style={{ animationDelay: '0.26s', position: 'relative', overflow: 'hidden' }}>
              <div style={{ filter: !hasAi ? 'blur(6px)' : 'none', pointerEvents: !hasAi ? 'none' : 'auto', transition: 'filter 0.3s' }}>
                <div className="card-h">
                  <div><div className="card-t">🤖 AI Progress Insights</div><div className="card-s">Generated from your 90-day data</div></div>
                  <div className="live-pill">Live</div>
                </div>
                <div className="card-b">
                  <div className="insight-row">
                    {INSIGHTS.map((ins, i) => (
                      <div key={i} className={`ins ${ins.type}`}>
                        <div className="ins-ico">{ins.icon}</div>
                        <div>
                          <div className="ins-t">{ins.title}</div>
                          <div className="ins-d">{ins.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              {!hasAi && <UpgradeBanner featureName="AI Insights" requiredPlan="pro" />}
            </div>
          </div>

          {/* ── Row 5: Milestone Badges ── */}
          <div className="pg-card pg-mb" style={{ animationDelay: '0.28s' }}>
            <div className="card-h">
              <div><div className="card-t">🏅 Milestone Badges</div><div className="card-s">Earned and upcoming achievements</div></div>
              <div style={{ fontSize: '0.75rem', color: 'var(--mu2)' }}>5 earned · 7 remaining</div>
            </div>
            <div className="card-b">
              <div className="badge-grid">
                {BADGES.map(b => (
                  <div key={b.name} className={`badge-card ${b.earned ? 'earned' : 'locked'}`} onClick={() => showToast(b.earned ? `🏅 ${b.name} — Earned ${b.date}!` : `🔒 ${b.name} — ${b.prog}% complete`)}>
                    <span className="badge-emo">{b.emo}</span>
                    <div className="badge-name">{b.name}</div>
                    <div className="badge-desc">{b.desc}</div>
                    {b.earned
                      ? <div className="badge-date">Earned {b.date}</div>
                      : <>
                          <div className="badge-prog-bg"><div className="badge-prog-fill" style={{ width: `${b.prog}%` }} /></div>
                          <div className="badge-locked-lbl">{b.prog}% complete</div>
                        </>
                    }
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── Row 6: Sessions Table ── */}
          <div className="pg-card" style={{ animationDelay: '0.32s' }}>
            <div className="card-h">
              <div><div className="card-t">🗂️ Recent Exercise Sessions</div><div className="card-s">Last 20 breaks completed</div></div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button className={`ca-btn ${sessionFilter === 'today' ? 'act' : ''}`} onClick={() => setSessionFilter('today')}>Today</button>
                <button className={`ca-btn ${sessionFilter === 'week' ? 'act' : ''}`} onClick={() => setSessionFilter('week')}>This Week</button>
                <button className={`ca-btn ${sessionFilter === 'all' ? 'act' : ''}`} onClick={() => setSessionFilter('all')}>All</button>
              </div>
            </div>
            <div>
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
                  {SESSIONS.map((s, i) => (
                    <tr key={i}>
                      <td style={{ fontWeight: 500 }}>{s.ex}</td>
                      <td><span className={`st-cat ${s.catC}`}>{s.cat}</span></td>
                      <td><span className="st-dur">{s.dur}</span></td>
                      <td style={{ color: 'var(--mu2)' }}>{s.time}</td>
                      <td style={{ color: 'var(--mu2)' }}>{s.zone}</td>
                      <td><div className="st-done">✓</div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="table-footer">
                <div className="table-count">Showing 10 of 267 sessions this month</div>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <button className="ca-btn">← Prev</button>
                  <button className="ca-btn act">1</button>
                  <button className="ca-btn">2</button>
                  <button className="ca-btn">3</button>
                  <button className="ca-btn">Next →</button>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* ── Toast ── */}
      <div className={`pg-toast ${toast.show ? 'show' : ''}`}>
        <span style={{ color: 'var(--accent)' }}>✓</span>
        <span>{toast.msg}</span>
      </div>
    </div>
  );
}
