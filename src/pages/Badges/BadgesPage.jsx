import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../../components/shared/AppSidebar';
import './Badges.css';

/* ─────────────────────────────────────────
   BADGE DATA
───────────────────────────────────────── */
const BADGES = [
  /* ── CONSISTENCY ── */
  {
    id:'first_step', cat:'consistency', emoji:'🌱', name:'First Step',
    desc:'Complete your very first break. Every journey starts with one small move.',
    difficulty:'beginner', status:'unlocked', progress:100, requirement:1, current:1,
    earnedDate:'Jan 1', reqLabel:'1 break completed',
    color:'var(--ac)', colorRgb:'200,241,53',
    tip:'Awarded the moment you finish your first 90-second break session.'
  },
  {
    id:'early_bird', cat:'consistency', emoji:'🌅', name:'Early Bird',
    desc:'Complete your first break before 9:00 AM. Start the day moving, not stiff.',
    difficulty:'beginner', status:'unlocked', progress:100, requirement:1, current:1,
    earnedDate:'Jan 2', reqLabel:'1 pre-9AM break',
    color:'var(--ac)', colorRgb:'200,241,53',
    tip:'Log a break any day before 9:00 AM during your scheduled work window.'
  },
  {
    id:'on_track', cat:'consistency', emoji:'🎯', name:'On Track',
    desc:'Complete 5 breaks in a single day. Hit the sweet spot for all-day pain relief.',
    difficulty:'intermediate', status:'unlocked', progress:100, requirement:5, current:5,
    earnedDate:'Jan 8', reqLabel:'5 breaks in one day',
    color:'var(--ac)', colorRgb:'200,241,53',
    tip:'All 5 breaks must be completed on the same calendar day.'
  },
  {
    id:'perfect_day', cat:'consistency', emoji:'💯', name:'Perfect Day',
    desc:"Zero skipped reminders in a full workday. Every single break taken — no excuses.",
    difficulty:'intermediate', status:'in-progress', progress:78, requirement:9, current:7,
    reqLabel:'9/9 breaks in one day',
    color:'var(--a4)', colorRgb:'241,169,53',
    tip:'Complete every scheduled break from your first to your last of the day without snoozing or skipping.'
  },
  {
    id:'double_digits', cat:'consistency', emoji:'🔟', name:'Double Digits',
    desc:'Hit 10 breaks in a single day. Achieved by adjusting to 20-min intervals or starting early.',
    difficulty:'advanced', status:'in-progress', progress:60, requirement:10, current:6,
    reqLabel:'10 breaks in one day',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:'Requires 10+ completed breaks on the same calendar day — try a 20-min interval setting.'
  },
  {
    id:'iron_consistency', cat:'consistency', emoji:'🔩', name:'Iron Consistency',
    desc:'Maintain a 17-day unbroken streak without missing a single scheduled break day.',
    difficulty:'advanced', status:'in-progress', progress:82, requirement:17, current:14,
    reqLabel:'17-day streak',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:"You're at 14 days. Three more days of completing at least 1 break and this badge is yours."
  },

  /* ── HYDRATION ── */
  {
    id:'hydrated', cat:'hydration', emoji:'💧', name:'Hydrated',
    desc:'Log your first glass of water using a hydration reminder. Small habit, huge difference.',
    difficulty:'beginner', status:'unlocked', progress:100, requirement:1, current:1,
    earnedDate:'Jan 1', reqLabel:'1 hydration logged',
    color:'var(--a6)', colorRgb:'53,140,241',
    tip:'Tap the hydration reminder notification and confirm you drank water.'
  },
  {
    id:'hydration_pro', cat:'hydration', emoji:'🚰', name:'Hydration Pro',
    desc:'Drink water 5 times in a single workday, prompted by MicroMove reminders.',
    difficulty:'intermediate', status:'unlocked', progress:100, requirement:5, current:5,
    earnedDate:'Jan 15', reqLabel:'5 hydrations in one day',
    color:'var(--a6)', colorRgb:'53,140,241',
    tip:'Five confirmed hydration check-ins on the same calendar day unlocks this badge.'
  },
  {
    id:'hydration_hero', cat:'hydration', emoji:'🌊', name:'Hydration Hero',
    desc:'Log water intake every day for 10 consecutive days. Consistency is the real superpower.',
    difficulty:'intermediate', status:'in-progress', progress:60, requirement:10, current:6,
    reqLabel:'10-day hydration streak',
    color:'var(--a6)', colorRgb:'53,140,241',
    tip:'At least one confirmed hydration per day keeps the streak alive.'
  },
  {
    id:'water_master', cat:'hydration', emoji:'🏆', name:'Water Master',
    desc:'Complete 50 total hydration check-ins across your entire MicroMove journey.',
    difficulty:'advanced', status:'in-progress', progress:72, requirement:50, current:36,
    reqLabel:'50 hydrations total',
    color:'var(--a6)', colorRgb:'53,140,241',
    tip:'Cumulative across all days — every confirmed water reminder counts.'
  },

  /* ── EYE CARE ── */
  {
    id:'eyes_relaxed', cat:'eyecare', emoji:'👁️', name:'Eyes Relaxed',
    desc:'Perform the 20-20-20 rule once. Look 20 feet away for 20 seconds — your retinas thank you.',
    difficulty:'beginner', status:'unlocked', progress:100, requirement:1, current:1,
    earnedDate:'Jan 2', reqLabel:'1 eye break completed',
    color:'var(--a2)', colorRgb:'53,241,200',
    tip:'Complete any single Eye Break 20-20-20 notification.'
  },
  {
    id:'blink_master', cat:'eyecare', emoji:'✨', name:'Blink Master',
    desc:'Complete 20 eye breaks total. Reduced blinking from screens is the silent daily damage — this reverses it.',
    difficulty:'intermediate', status:'unlocked', progress:100, requirement:20, current:20,
    earnedDate:'Feb 10', reqLabel:'20 eye breaks total',
    color:'var(--a2)', colorRgb:'53,241,200',
    tip:'All 20-20-20 breaks count cumulatively regardless of which day they were taken.'
  },
  {
    id:'eye_guardian', cat:'eyecare', emoji:'🔬', name:'Eye Guardian',
    desc:'Complete 50 eye breaks across your journey. Your ciliary muscles are officially in recovery mode.',
    difficulty:'advanced', status:'in-progress', progress:74, requirement:50, current:37,
    reqLabel:'50 eye breaks total',
    color:'var(--a2)', colorRgb:'53,241,200',
    tip:"You're 13 eye breaks away. That's about 4 more days at your current pace."
  },
  {
    id:'zen_breather', cat:'eyecare', emoji:'🧘', name:'Zen Breather',
    desc:'Complete 20 deep breathing exercises. The 4-7-8 method rewires your stress response over time.',
    difficulty:'advanced', status:'locked', progress:40, requirement:20, current:8,
    reqLabel:'20 breathing exercises',
    color:'var(--a2)', colorRgb:'53,241,200',
    tip:'Only Full Body Reset breathing exercises count toward this badge.'
  },

  /* ── EXERCISES ── */
  {
    id:'stretch_master', cat:'exercises', emoji:'🤸', name:'Stretch Master',
    desc:'Complete 10 stretch exercises across any session. Your body is officially being listened to.',
    difficulty:'intermediate', status:'unlocked', progress:100, requirement:10, current:10,
    earnedDate:'Jan 20', reqLabel:'10 exercises completed',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:'Any exercise from any category counts. Cumulative across all your sessions.'
  },
  {
    id:'neck_ninja', cat:'exercises', emoji:'🦒', name:'Neck Ninja',
    desc:'Complete 30 neck and shoulder exercises. Tech neck is officially your nemesis — and you\'re winning.',
    difficulty:'intermediate', status:'in-progress', progress:83, requirement:30, current:25,
    reqLabel:'30 neck exercises',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:'Only exercises in the Neck & Shoulders category count toward this badge.'
  },
  {
    id:'back_defender', cat:'exercises', emoji:'🔵', name:'Back Defender',
    desc:'Complete 25 back and core exercises. Lumbar discs rehydrate during movement — every rep counts.',
    difficulty:'intermediate', status:'in-progress', progress:56, requirement:25, current:14,
    reqLabel:'25 back exercises',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:'Only Back & Core category exercises count. Cat-Cow, seated twists, pelvic tilts all qualify.'
  },
  {
    id:'centurion', cat:'exercises', emoji:'💪', name:'Centurion',
    desc:'Complete 100 total exercise sessions across your entire MicroMove journey. A true movement habit.',
    difficulty:'advanced', status:'unlocked', progress:100, requirement:100, current:267,
    earnedDate:'Mar 1', reqLabel:'100 exercises completed',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:"You smashed it — 267 exercises logged. This one was unlocked way back on Mar 1."
  },
  {
    id:'wrist_warrior', cat:'exercises', emoji:'🖱️', name:'Wrist Warrior',
    desc:'Complete 20 wrist and hand exercises. Repetitive strain has met its match.',
    difficulty:'beginner', status:'locked', progress:35, requirement:20, current:7,
    reqLabel:'20 wrist exercises',
    color:'var(--a3)', colorRgb:'241,53,140',
    tip:'Only Wrists & Hands category exercises count — wrist circles, extensor stretches, finger fans.'
  },

  /* ── STREAKS ── */
  {
    id:'week_warrior', cat:'streaks', emoji:'⚡', name:'Week Warrior',
    desc:'Maintain a 7-day streak — completing at least one break every day for a full week.',
    difficulty:'beginner', status:'unlocked', progress:100, requirement:7, current:14,
    earnedDate:'Jan 8', reqLabel:'7-day streak',
    color:'var(--a4)', colorRgb:'241,169,53',
    tip:'Complete at least one exercise break per day for 7 consecutive days.'
  },
  {
    id:'fortnight', cat:'streaks', emoji:'🗓️', name:'Fortnight Force',
    desc:'Maintain a 14-day unbroken streak. Two full weeks of daily movement — you\'re reshaping habits.',
    difficulty:'intermediate', status:'unlocked', progress:100, requirement:14, current:14,
    earnedDate:'Mar 27', reqLabel:'14-day streak',
    color:'var(--a4)', colorRgb:'241,169,53',
    tip:"You just unlocked this! Your current 14-day streak hit the target today."
  },
  {
    id:'unstoppable', cat:'streaks', emoji:'🚀', name:'Unstoppable',
    desc:'Achieve a 30-day streak. A full month of daily breaks — this is no longer a habit, it\'s who you are.',
    difficulty:'advanced', status:'in-progress', progress:47, requirement:30, current:14,
    reqLabel:'30-day streak',
    color:'var(--a4)', colorRgb:'241,169,53',
    tip:"You're at day 14. Keep going every day for 16 more and this legendary badge is yours."
  },

  /* ── MILESTONES ── */
  {
    id:'pain_crusher', cat:'milestones', emoji:'💊', name:'Pain Crusher',
    desc:'Achieve a pain score of 2.0 or below. You started at 7.4 — this proves movement is medicine.',
    difficulty:'advanced', status:'in-progress', progress:60, requirement:2.0, current:3.2,
    reqLabel:'Pain score ≤ 2.0',
    color:'var(--a5)', colorRgb:'140,53,241',
    tip:"You're at 3.2 — keep your neck and eye breaks consistent and you'll crack 2.0 within weeks."
  },
  {
    id:'health_champion', cat:'milestones', emoji:'🏆', name:'Health Champion',
    desc:'Reach a health score of 90 or above. The top tier — fewer than 5% of MicroMove users get here.',
    difficulty:'advanced', status:'locked', progress:94, requirement:90, current:85,
    reqLabel:'Health score ≥ 90',
    color:'var(--a5)', colorRgb:'140,53,241',
    tip:"You're at 85. Just 5 more points — roughly 2–3 more weeks at your current consistency rate."
  }
];

const RECENT = [
  { id:'fortnight', when:'Today · just now' },
  { id:'centurion', when:'Mar 1 · 14 days ago' },
  { id:'blink_master', when:'Feb 10 · 35 days ago' },
  { id:'stretch_master', when:'Jan 20 · 55 days ago' },
  { id:'hydration_pro', when:'Jan 15 · 60 days ago' },
];

const CAT_CONFIG = {
  consistency: { label:'Consistency', color:'var(--ac)', rgb:'200,241,53' },
  hydration:   { label:'Hydration',   color:'var(--a6)', rgb:'53,140,241' },
  eyecare:     { label:'Eye Care',    color:'var(--a2)', rgb:'53,241,200' },
  exercises:   { label:'Exercises',   color:'var(--a3)', rgb:'241,53,140' },
  streaks:     { label:'Streaks',     color:'var(--a4)', rgb:'241,169,53' },
  milestones:  { label:'Milestones',  color:'var(--a5)', rgb:'140,53,241' },
};

/* ─────────────────────────────────────────
   BADGE COMPONENT
───────────────────────────────────────── */
export default function BadgesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [sortVal, setSortVal] = useState('default');
  const [toastMsg, setToastMsg] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const toastTimeoutRef = useRef(null);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState({ emoji: '', name: '', desc: '' });
  
  // Confetti container
  const [confetti, setConfetti] = useState([]);

  // Filter & Sort Logic
  let filtered = activeTab === 'all' ? [...BADGES] : BADGES.filter(b => b.cat === activeTab);
  
  if (sortVal === 'unlocked') {
    filtered.sort((a,b) => (b.status === 'unlocked' ? 1 : 0) - (a.status === 'unlocked' ? 1 : 0));
  } else if (sortVal === 'progress') {
    filtered.sort((a,b) => b.progress - a.progress);
  } else if (sortVal === 'name') {
    filtered.sort((a,b) => a.name.localeCompare(b.name));
  } else {
    const order = { unlocked:0, 'in-progress':1, locked:2 };
    filtered.sort((a,b) => order[a.status] - order[b.status]);
  }

  // Toast System
  const triggerToast = (msg) => {
    setToastMsg(msg);
    setToastShow(true);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastShow(false), 3000);
  };

  // Modal & Confetti Logic
  const openUnlockModal = (emo, name, desc) => {
    setModalData({ emoji: emo, name, desc });
    setModalOpen(true);
    spawnConfetti();
  };

  const closeUnlock = () => {
    setModalOpen(false);
  };

  const spawnConfetti = () => {
    const colors = ['#C8F135','#35F1C8','#F1358C','#F1A935','#8C35F1','#358CF1','#fff'];
    const pieces = [];
    for (let i = 0; i < 80; i++) {
        const sz = 6 + Math.random() * 9;
        const isCircle = Math.random() > .5;
        pieces.push({
            id: i,
            sz,
            isCircle,
            color: colors[Math.floor(Math.random()*colors.length)],
            left: 20 + Math.random() * 60,
            top: 20 + Math.random() * 30,
            duration: 2 + Math.random() * 2,
            delay: Math.random() * 0.6,
            tx: (Math.random() - .5) * 300,
            r: Math.random() * 720
        });
    }
    setConfetti(pieces);
    setTimeout(() => {
        setConfetti([]);
    }, 3500);
  };

  const handleDemoUnlock = () => {
    openUnlockModal(
      '🚀', 
      'Unstoppable', 
      "A 30-day streak — a full month of daily movement. You've crossed the threshold where this is no longer a habit. It's who you are."
    );
  };

  const handleBadgeClick = (b) => {
    if (b.status === 'unlocked') {
        openUnlockModal(b.emoji, b.name, b.desc);
    } else if (b.status === 'in-progress') {
        triggerToast(`${b.emoji} ${b.name} — ${b.progress}% complete (${b.current}/${b.requirement})`);
    } else {
        triggerToast(`🔒 ${b.name} — Locked. ${b.reqLabel}`);
    }
  };

  // Progress Bar Animation Ref
  const [barsAnimated, setBarsAnimated] = useState(false);
  useEffect(() => {
    setBarsAnimated(false);
    const t = setTimeout(() => setBarsAnimated(true), 100);
    return () => clearTimeout(t);
  }, [activeTab, sortVal]);

  // Overall Bar Animation
  const [overallAnimated, setOverallAnimated] = useState(false);
  useEffect(() => {
    setTimeout(() => setOverallAnimated(true), 200);
  }, []);

  return (
    <div className="badges-page">
      <AppSidebar />
      <div className="main">
        {/* TOPBAR */}
        <div className="topbar">
          <div className="tb-l">
            <div className="tb-crumb">
              <span className="tb-app">MicroMove</span>
              <span className="tb-sep">/</span>
              <span>🏅</span>
              <span className="tb-pg">Badges</span>
            </div>
          </div>
          <div className="tb-r">
            <button className="tb-btn" onClick={() => triggerToast('Opening share sheet…')}>📤 Share Badges</button>
            <button className="tb-btn" onClick={handleDemoUnlock}>✨ Demo Unlock</button>
            <button className="tb-cta" onClick={() => navigate('/exercises')}>▶ Earn More</button>
          </div>
        </div>

        {/* CONTENT */}
        <div className="content">
          
          {/* SUMMARY HERO */}
          <div className="bg-summary-hero">
            <div className="bg-sh-inner">
              {/* Left */}
              <div className="bg-sh-left">
                <div className="bg-sh-greeting"><div className="bg-gdot"></div>Your Achievement Hub</div>
                <h1 className="bg-sh-title">8 Badges<br/><span>Earned.</span></h1>
                <p className="bg-sh-sub">You've unlocked 8 of 24 badges. Keep hitting your breaks to earn more — you're 3 days from your next unlock.</p>
                <div className="bg-overall-prog-wrap">
                  <div className="bg-opl-row">
                    <span className="bg-opl-lbl">Overall Progress</span>
                    <span className="bg-opl-val">8 / 24 unlocked</span>
                  </div>
                  <div className="bg-overall-bar">
                    <div 
                        className="bg-overall-bar-fill" 
                        style={{ width: overallAnimated ? '33%' : '0%', transition: 'width 2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                    ></div>
                  </div>
                  <div className="bg-overall-bar-subtext">33% complete · 16 badges remaining · Next: Iron Consistency (3 days away)</div>
                </div>
              </div>

              {/* Center */}
              <div className="bg-sh-stats">
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: 'var(--ac)'}}>6/6 <span style={{fontSize: '1rem', opacity: .5}}>cat</span></div>
                  <div className="bg-sh-stat-l">Categories with progress</div>
                </div>
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: '#F1A935'}}>7 <span style={{fontSize: '1rem', opacity: .5}}>in-prog</span></div>
                  <div className="bg-sh-stat-l">Badges actively in progress</div>
                </div>
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: 'var(--accent2)'}}>267 <span style={{fontSize: '1rem', opacity: .5}}>actions</span></div>
                  <div className="bg-sh-stat-l">Total qualifying actions logged</div>
                </div>
              </div>

              {/* Right */}
              <div className="bg-sh-right">
                <div className="bg-sring-wrap">
                  <svg className="bg-sring-svg" viewBox="0 0 160 160" width="160" height="160">
                    <defs>
                      <linearGradient id="bg-ringGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="var(--ac)" />
                        <stop offset="100%" stopColor="var(--accent2)" />
                      </linearGradient>
                    </defs>
                    <circle className="bg-sring-bg" cx="80" cy="80" r="70" />
                    <circle className="bg-sring-fill" cx="80" cy="80" r="70" />
                  </svg>
                  <div className="bg-sring-center">
                    <div className="bg-sring-n">14</div>
                    <div className="bg-sring-l">day streak</div>
                  </div>
                </div>
                <div className="bg-sring-sub">Personal best 🔥<br/><strong>3 days</strong> to Iron Consistency</div>
              </div>
            </div>
          </div>

          {/* RECENTLY UNLOCKED */}
          <div className="bg-recent-section">
            <div className="bg-section-hdr">
              <div className="bg-section-title"><div className="bg-dot"></div>Recently Unlocked</div>
              <div className="bg-section-sub">Your latest achievements — keep the momentum going</div>
            </div>
            <div className="bg-recent-row">
              {RECENT.map(r => {
                const b = BADGES.find(x => x.id === r.id);
                if(!b) return null;
                const cat = CAT_CONFIG[b.cat];
                return (
                  <div key={b.id} className="bg-recent-badge" onClick={() => handleBadgeClick(b)}>
                    <div className="bg-rb-emo-wrap">
                      <span className="bg-rb-emo">{b.emoji}</span>
                      <div className="bg-rb-shine">✓</div>
                    </div>
                    <div className="bg-rb-body">
                      <div className="bg-rb-cat-tag" style={{ background: `rgba(${cat.rgb},.1)`, border: `1px solid rgba(${cat.rgb},.2)`, color: cat.color }}>
                        {cat.label}
                      </div>
                      <div className="bg-rb-name">{b.name}</div>
                      <div className="bg-rb-desc">{b.desc.substring(0,60)}…</div>
                      <div className="bg-rb-when">🕐 {r.when}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FILTER BAR */}
          <div className="bg-filter-bar">
            <div className="bg-cat-tabs">
              <button className={`bg-cat-tab ct-all ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>🔥 All <span className="tab-cnt">24</span></button>
              <button className={`bg-cat-tab ct-consistency ${activeTab === 'consistency' ? 'active' : ''}`} onClick={() => setActiveTab('consistency')}>📈 Consistency <span className="tab-cnt">6</span></button>
              <button className={`bg-cat-tab ct-hydration ${activeTab === 'hydration' ? 'active' : ''}`} onClick={() => setActiveTab('hydration')}>💧 Hydration <span className="tab-cnt">4</span></button>
              <button className={`bg-cat-tab ct-eyecare ${activeTab === 'eyecare' ? 'active' : ''}`} onClick={() => setActiveTab('eyecare')}>👁️ Eye Care <span className="tab-cnt">4</span></button>
              <button className={`bg-cat-tab ct-exercises ${activeTab === 'exercises' ? 'active' : ''}`} onClick={() => setActiveTab('exercises')}>🏋️ Exercises <span className="tab-cnt">5</span></button>
              <button className={`bg-cat-tab ct-streaks ${activeTab === 'streaks' ? 'active' : ''}`} onClick={() => setActiveTab('streaks')}>🔥 Streaks <span className="tab-cnt">3</span></button>
              <button className={`bg-cat-tab ct-milestones ${activeTab === 'milestones' ? 'active' : ''}`} onClick={() => setActiveTab('milestones')}>🏆 Milestones <span className="tab-cnt">2</span></button>
            </div>
            <div className="bg-filter-right">
              <select className="bg-sort-sel" value={sortVal} onChange={e => setSortVal(e.target.value)}>
                <option value="default">Sort: Default</option>
                <option value="unlocked">Unlocked First</option>
                <option value="progress">Most Progress</option>
                <option value="name">A → Z</option>
              </select>
            </div>
          </div>

          {/* BADGE GRID */}
          <div className="bg-badge-grid">
            {filtered.length === 0 ? (
                <div className="bg-badge-grid-empty">
                    <div className="empty-ico">🔍</div>
                    No badges found in this category.
                </div>
            ) : filtered.map((b, i) => {
                const cat = CAT_CONFIG[b.cat];
                const delay = (i % 12) * 0.045;
                
                return (
                    <div 
                        key={b.id} 
                        className={`bg-badge-card ${b.status}`} 
                        style={{animationDelay: `${delay}s`}}
                        onClick={() => handleBadgeClick(b)}
                    >
                        {b.status === 'unlocked' && (
                            <div className="bg-bc-top-bar" style={{ background: `linear-gradient(90deg,${cat.color},rgba(${cat.rgb},.3))`}}></div>
                        )}
                        <div className="bg-tooltip">{b.tip}</div>
                        <div className="bg-bc-header">
                            <div className="bg-badge-emo-wrap">
                                <span className="bg-badge-emo">{b.emoji}</span>
                                {b.status === 'unlocked' && <div className="bg-unlock-sparkle">✓</div>}
                            </div>
                            <div className="bg-bc-status">
                                {b.status === 'unlocked' && <div className="bg-status-pill bg-sp-unlocked"><div className="bg-sp-dot" style={{background: 'var(--ac)', animation: 'bg-sparkPulse 2s infinite'}}></div>Earned</div>}
                                {b.status === 'in-progress' && <div className="bg-status-pill bg-sp-progress"><div className="bg-sp-dot" style={{background: 'var(--a4)'}}></div>In Progress</div>}
                                {b.status === 'locked' && <div className="bg-status-pill bg-sp-locked"><div className="bg-sp-dot" style={{background: 'var(--mu)'}}></div>Locked</div>}
                            </div>
                        </div>
                        <div className="bg-badge-cat-lbl" style={{color: cat.color}}>{cat.label}</div>
                        <div className="bg-badge-name">{b.name}</div>
                        <div className="bg-badge-desc">{b.desc}</div>
                        
                        {/* Difficulty */}
                        {b.difficulty === 'beginner' && <span className="bg-badge-difficulty bg-bd-beginner">⬡ Beginner</span>}
                        {b.difficulty === 'intermediate' && <span className="bg-badge-difficulty bg-bd-intermediate">⬡ Intermediate</span>}
                        {b.difficulty === 'advanced' && <span className="bg-badge-difficulty bg-bd-advanced">⬡ Advanced</span>}
                        
                        {/* Progress Section */}
                        {b.status === 'unlocked' ? (
                            <div className="bg-badge-prog-section">
                                <div className="bg-bp-row">
                                    <span className="bg-bp-lbl">Completed</span>
                                    <span className="bg-bp-val" style={{color: cat.color}}>100%</span>
                                </div>
                                <div className="bg-badge-prog-bg">
                                    <div className="bg-badge-prog-fill" style={{ width: barsAnimated ? '100%' : '0%', background: cat.color }}></div>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-badge-prog-section">
                                <div className="bg-bp-row">
                                    <span className="bg-bp-lbl">{b.current} / {b.requirement}</span>
                                    <span className="bg-bp-val" style={{color: cat.color}}>{b.progress}%</span>
                                </div>
                                <div className="bg-badge-prog-bg">
                                    <div className="bg-badge-prog-fill" style={{ width: barsAnimated ? `${b.progress}%` : '0%', background: b.status === 'locked' ? 'rgba(255,255,255,.1)' : cat.color }}></div>
                                </div>
                            </div>
                        )}

                        {/* Footer */}
                        {b.status === 'unlocked' ? (
                            <div className="bg-badge-footer">
                                <div className="bg-bf-earned" style={{color: cat.color}}>✓ Earned {b.earnedDate}</div>
                                <div className="bg-bf-req">{b.reqLabel}</div>
                            </div>
                        ) : (
                            <div className="bg-badge-footer">
                                <div className="bg-bf-req" style={{fontSize: '.64rem', color: 'var(--mu2)'}}>📋 {b.reqLabel}</div>
                            </div>
                        )}
                    </div>
                );
            })}
          </div>

        </div>{/* /content */}
      </div>{/* /main */}

      {/* UNLOCK MODAL */}
      <div className={`bg-unlock-overlay ${modalOpen ? 'show' : ''}`} onClick={(e) => {
        if(e.target === e.currentTarget) closeUnlock();
      }}>
        <div className="bg-unlock-modal">
          <div className="bg-um-badge-shine">{modalData.emoji || '🏅'}</div>
          <div className="bg-um-label">🎉 Badge Unlocked!</div>
          <div className="bg-um-name">{modalData.name || 'Badge Name'}</div>
          <div className="bg-um-desc">{modalData.desc || 'Badge description goes here.'}</div>
          <button className="bg-um-dismiss" onClick={closeUnlock}>Awesome! Keep Going →</button>
        </div>
      </div>

      {/* CONFETTI */}
      {confetti.map(c => (
        <div 
          key={c.id} 
          className="bg-conf-piece"
          style={{
            width: `${c.sz}px`, 
            height: `${c.sz}px`,
            background: c.color,
            borderRadius: c.isCircle ? '50%' : '2px',
            left: `${c.left}vw`,
            top: `${c.top}vh`,
            '--d': `${c.duration}s`,
            '--dl': `${c.delay}s`,
            '--tx': `${c.tx}px`,
            '--r': `${c.r}deg`
          }}
        ></div>
      ))}

      {/* TOAST */}
      <div className={`bg-toast ${toastShow ? 'show' : ''}`}>
        <span className="bg-toast-ico">✓</span>
        <span>{toastMsg}</span>
      </div>

    </div>
  );
}
