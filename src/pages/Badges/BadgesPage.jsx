import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import { useBadges } from '../../hooks/useBadges';
import './Badges.css';

/* ─────────────────────────────────────────
   CAT CONFIG (display metadata only)
───────────────────────────────────────── */


const CAT_CONFIG = {
  consistency: { label:'Consistency', color:'var(--ac)', rgb:'200,241,53' },
  hydration:   { label:'Hydration',   color:'var(--a6)', rgb:'53,140,241' },
  eyecare:     { label:'Eye Care',    color:'var(--a2)', rgb:'53,241,200' },
  exercises:   { label:'Exercises',   color:'var(--a3)', rgb:'241,53,140' },
  streaks:     { label:'Streaks',     color:'var(--a4)', rgb:'241,169,53' },
  milestones:  { label:'Milestones',  color:'var(--a5)', rgb:'140,53,241' },
};
const DEFAULT_CAT = { label: 'General', color: 'var(--ac)', rgb: '200,241,53' };
const relDate = (iso) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString('en-US', { month:'short', day:'numeric' });
};

/* ─────────────────────────────────────────
   BADGE COMPONENT
───────────────────────────────────────── */
export default function BadgesPage() {
  const navigate = useNavigate();
  // ── API hook ──────────────────────────────
  const {
    catalogue, userBadges,
    showCelebration, setShowCelebration,
    notifyBadge, isEarned, getProgress, getEarnedDate, totalPoints, totalEarned,
  } = useBadges();

  const catalogueData = catalogue.data ?? [];
  const userBadgesData = userBadges.data;
  const inProgressCount = userBadgesData?.in_progress?.length ?? 0;
  const totalCatalogue = catalogueData.length;
  const overallPct = totalCatalogue > 0 ? Math.round((totalEarned / totalCatalogue) * 100) : 0;

  // Derive categories from catalogue
  const categories = useMemo(() => [...new Set(catalogueData.map(b => b.category))], [catalogueData]);

  // Recent earned (last 5)
  const recentEarned = useMemo(() => {
    if (!userBadgesData?.earned) return [];
    return [...userBadgesData.earned]
      .sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime())
      .slice(0, 5);
  }, [userBadgesData]);

  const [activeTab, setActiveTab] = useState('all');
  const [sortVal, setSortVal] = useState('default');
  const [toastMsg, setToastMsg] = useState('');
  const [toastShow, setToastShow] = useState(false);
  const toastTimeoutRef = useRef(null);

  // Modal State — also handles unnotified celebration
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState({ emoji: '', name: '', desc: '' });

  // Confetti container
  const [confetti, setConfetti] = useState([]);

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

  // Open celebration for unnotified badge from hook
  useEffect(() => {
    if (showCelebration) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- showing celebration modal on external badge notification is intentional
      setModalData({ emoji: showCelebration.emoji || '🏅', name: showCelebration.name, desc: showCelebration.description || '' });
      setModalOpen(true);
      spawnConfetti();
    }
  }, [showCelebration]);

  // Convert catalogue to shape expected by existing UI
  const BADGES_API = useMemo(() => catalogueData.map(b => {
    const earned = isEarned(b.id);
    const progress = getProgress(b.id);
    const earnedDate = getEarnedDate(b.id);
    const cat = b.category;
    const catConf = CAT_CONFIG[cat] || DEFAULT_CAT;
    const isSecret = b.is_secret && !earned;
    return {
      id: b.id,
      cat,
      emoji: isSecret ? '🔒' : (b.emoji || b.icon_url || '🏅'),
      name: isSecret ? '???' : b.name,
      desc: isSecret ? 'Keep earning to reveal.' : b.description,
      difficulty: b.difficulty || 'beginner',
      status: earned ? 'unlocked' : progress > 0 ? 'in-progress' : 'locked',
      progress: earned ? 100 : progress,
      requirement: b.requirement ?? 1,
      current: b.current ?? 0,
      earnedDate: earnedDate ? new Date(earnedDate).toLocaleDateString('en-US',{month:'short',day:'numeric'}) : '',
      reqLabel: b.requirement_label || `${b.requirement} required`,
      color: catConf.color,
      colorRgb: catConf.rgb,
      tip: b.tip || b.description || '',
      points: b.points,
    };
  }), [catalogueData, userBadgesData, isEarned, getProgress, getEarnedDate]);

  // Filter & Sort Logic
  let filtered = activeTab === 'all' ? [...BADGES_API] : BADGES_API.filter(b => b.cat === activeTab);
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
    if (showCelebration) {
      notifyBadge.mutate(showCelebration.id);
      setShowCelebration(null);
    }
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
      <Cursor />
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
                <h1 className="bg-sh-title">{totalEarned} Badges<br/><span>Earned.</span></h1>
                <p className="bg-sh-sub">You've unlocked {totalEarned} of {totalCatalogue} badges. Keep hitting your breaks to earn more.</p>
                <div className="bg-overall-prog-wrap">
                  <div className="bg-opl-row">
                    <span className="bg-opl-lbl">Overall Progress</span>
                    <span className="bg-opl-val">{totalEarned} / {totalCatalogue} unlocked</span>
                  </div>
                  <div className="bg-overall-bar">
                    <div 
                        className="bg-overall-bar-fill" 
                        style={{ width: overallAnimated ? `${overallPct}%` : '0%', transition: 'width 2s cubic-bezier(0.4, 0, 0.2, 1)' }}
                    ></div>
                  </div>
                  <div className="bg-overall-bar-subtext">{overallPct}% complete · {totalCatalogue - totalEarned} badges remaining</div>
                </div>
              </div>

              {/* Center */}
              <div className="bg-sh-stats">
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: 'var(--ac)'}}>{totalPoints} <span style={{fontSize: '1rem', opacity: .5}}>XP</span></div>
                  <div className="bg-sh-stat-l">Total points earned</div>
                </div>
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: '#F1A935'}}>{inProgressCount} <span style={{fontSize: '1rem', opacity: .5}}>in-prog</span></div>
                  <div className="bg-sh-stat-l">Badges actively in progress</div>
                </div>
                <div className="bg-sh-stat">
                  <div className="bg-sh-stat-v" style={{color: 'var(--accent2)'}}>{totalEarned} <span style={{fontSize: '1rem', opacity: .5}}>earned</span></div>
                  <div className="bg-sh-stat-l">Badges unlocked so far</div>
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
                    <div className="bg-sring-n">{totalEarned}</div>
                  <div className="bg-sring-l">badges</div>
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
              {recentEarned.map((earned, i) => {
                const b = BADGES_API.find(x => x.id === earned.badge_id || x.id === earned.id);
                if (!b) return null;
                const cat = CAT_CONFIG[b.cat] || DEFAULT_CAT;
                return (
                  <div key={earned.id} className="bg-recent-badge" onClick={() => handleBadgeClick(b)} style={{animationDelay:`${i*.05}s`}}>
                    <div className="bg-rb-emo-wrap">
                      <span className="bg-rb-emo">{b.emoji}</span>
                      <div className="bg-rb-shine">✓</div>
                    </div>
                    <div className="bg-rb-body">
                      <div className="bg-rb-cat-tag" style={{ background:`rgba(${cat.rgb},.1)`, border:`1px solid rgba(${cat.rgb},.2)`, color:cat.color }}>
                        {cat.label}
                      </div>
                      <div className="bg-rb-name">{b.name}</div>
                      <div className="bg-rb-desc">{b.desc?.substring(0,60)}…</div>
                      <div className="bg-rb-when">🕐 {relDate(earned.earned_at)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* FILTER BAR */}
          <div className="bg-filter-bar">
            <div className="bg-cat-tabs">
              <button className={`bg-cat-tab ct-all ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>🔥 All <span className="tab-cnt">{totalCatalogue}</span></button>
              {categories.map(cat => {
                const conf = CAT_CONFIG[cat] || DEFAULT_CAT;
                const catEmojis = { consistency:'📈', hydration:'💧', eyecare:'👁️', exercises:'🏋️', streaks:'🔥', milestones:'🏆' };
                const count = BADGES_API.filter(b => b.cat === cat).length;
                return (
                  <button key={cat} className={`bg-cat-tab ct-${cat} ${activeTab === cat ? 'active' : ''}`} onClick={() => setActiveTab(cat)}>
                    {catEmojis[cat] || '🎯'} {conf.label} <span className="tab-cnt">{count}</span>
                  </button>
                );
              })}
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
