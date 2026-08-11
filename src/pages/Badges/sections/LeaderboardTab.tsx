import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { LeaderboardEntry } from '../../../hooks/useBadges';
import { useAuthStore } from '../../../store/auth.store';

interface Props {
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: boolean;
  myRankData: {
    rank: number;
    user: { display_name: string; avatar_url: string | null };
    points: number;
    badge_count: number;
    percentile: number;
  } | null;
  reduceMotion: boolean;
}

export default function LeaderboardTab({ leaderboard, loading, error, myRankData, reduceMotion }: Props) {
  const currentUser = useAuthStore(state => state.user);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const podiumRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  // Hover states for podium anticipation/lift orchestration
  const [hoveredRank, setHoveredRank] = useState<number | null>(null);
  const [anticipatingRank, setAnticipatingRank] = useState<number | null>(null);
  const hoveredRankRef = useRef<number | null>(null);
  hoveredRankRef.current = hoveredRank;
  const anticipationTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);


  const isAnyPodiumHovered = hoveredRank !== null || anticipatingRank !== null;

  const handleHoverEnter = (rank: number) => {
    if (reduceMotion) return;
    if (anticipationTimerRef.current) {
      clearTimeout(anticipationTimerRef.current);
    }
    setAnticipatingRank(rank);
    // 150ms anticipation phase (scale down) before lift-off
    anticipationTimerRef.current = setTimeout(() => {
      setHoveredRank(rank);
      setAnticipatingRank(null);
    }, 150);
  };

  const handleHoverLeave = () => {
    if (anticipationTimerRef.current) {
      clearTimeout(anticipationTimerRef.current);
      anticipationTimerRef.current = null;
    }
    setHoveredRank(null);
    setAnticipatingRank(null);
  };

  // Helper functions to safely handle flat/nested API fields
  const getDisplayName = (entry: any) => entry?.user?.display_name || entry?.display_name || 'Anonymous';
  const getAvatarUrl = (entry: any) => entry?.user?.avatar_url || entry?.avatar_url || null;
  const getPoints = (entry: any) => entry?.points ?? entry?.total_points ?? 0;
  const getBadgeCount = (entry: any) => entry?.badge_count ?? 0;

  const getInitials = (name: string) => {
    if (!name) return '??';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  // Gold starfield particle background
  useEffect(() => {
    if (reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number;
    const particles = Array.from({ length: 120 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      size: Math.random() * 2 + 1,
      speed: Math.random() * 0.4 + 0.1,
      color: `rgba(${Math.random() < 0.6 ? '251,191,36' : '200,255,0'}, ${Math.random() * 0.2 + 0.1})`,
    }));

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.y -= p.speed;
        if (p.y < 0) {
          p.y = canvas.height;
          p.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 6;
        ctx.shadowColor = p.color;
        ctx.fill();
        ctx.shadowBlur = 0;
      });
      rafId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reduceMotion]);

  // Podium GSAP entrance
  useEffect(() => {
    if (loading || error || reduceMotion) return;

    const ctx = gsap.context(() => {
      // 3D Podium entrance (elastic landing)
      gsap.fromTo('.podium-col',
        { y: 300, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.4, stagger: 0.2, ease: 'elastic.out(1, 0.6)' }
      );

      // Sparkles burst on crown every 3 seconds (bursts more if Rank 1 is hovered)
      const sparkInterval = setInterval(() => {
        const crown = document.querySelector('.podium-crown');
        if (!crown) return;
        const rect = crown.getBoundingClientRect();
        const particleCount = hoveredRankRef.current === 1 ? 8 : 4;
        for (let i = 0; i < particleCount; i++) {
          const spark = document.createElement('div');
          spark.className = 'gold-spark';
          spark.style.left = `${rect.left + rect.width / 2 + (Math.random() * 20 - 10)}px`;
          spark.style.top = `${rect.top + rect.height / 2 + (Math.random() * 20 - 10)}px`;
          document.body.appendChild(spark);
          gsap.to(spark, {
            y: -40 + Math.random() * -20,
            x: Math.random() * 40 - 20,
            opacity: 0,
            scale: 0.1,
            duration: 0.9,
            onComplete: () => spark.remove(),
          });
        }
      }, 3000);

      // ScrollTrigger for Rank 4+ list cascade reveal
      const rows = rowsRef.current?.querySelectorAll('.lb-climb-row');
      if (rows && rows.length > 0) {
        ScrollTrigger.batch(rows, {
          onEnter: batch => {
            gsap.fromTo(batch,
              { opacity: 0, x: 50 },
              { opacity: 1, x: 0, duration: 0.6, stagger: 0.05, ease: 'power2.out', overwrite: 'auto' }
            );
          }
        });
      }

      // ScrollTrigger for sticky bottom rank bar (visible whenever podium is out of viewport)
      ScrollTrigger.create({
        trigger: podiumRef.current,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: self => setShowSticky(!self.isActive),
        onUpdate: self => setShowSticky(!self.isActive),
      });

      return () => {
        clearInterval(sparkInterval);
      };
    }, containerRef);

    return () => ctx.revert();
  }, [loading, error, reduceMotion, leaderboard]);

  if (loading) {
    return (
      <div className="vault-state-box" style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="shimmer-ring" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="vault-state-box">
        <div style={{ fontSize: '2rem', marginBottom: 8 }}>⚠️</div>
        Failed to load arena rankings.
      </div>
    );
  }

  // Top 3 Podium entries
  const top1 = leaderboard.find(l => l.rank === 1);
  const top2 = leaderboard.find(l => l.rank === 2);
  const top3 = leaderboard.find(l => l.rank === 3);

  // Climb entries (ranks 4+)
  const climbList = leaderboard.filter(l => l.rank >= 4);

  const handleTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const ax = (r.height / 2 - y) / 15, ay = (x - r.width / 2) / 15;
    el.style.transform = `perspective(600px) rotateX(${ax}deg) rotateY(${ay}deg) translateY(-3px)`;
    el.style.setProperty('--mouse-x', `${x}px`);
    el.style.setProperty('--mouse-y', `${y}px`);
  };

  const handleTiltLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(600px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  // Mouse move tilt parallax handler (Phase 4)
  const handleParallaxMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const el = e.currentTarget;
    const col = el.closest('.podium-col') as HTMLDivElement;
    if (!col) return;
    const rect = col.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateX = ((rect.height / 2 - y) / rect.height) * 10; // max 5deg tilt
    const rotateY = ((x - rect.width / 2) / rect.width) * 10;
    col.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-16px) scale(1.05)`;
    col.style.setProperty('--mouse-x', `${x}px`);
    col.style.setProperty('--mouse-y', `${y}px`);
  };

  const handleParallaxLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    handleHoverLeave();
    const el = e.currentTarget;
    const col = el.closest('.podium-col') as HTMLDivElement;
    if (col) {
      col.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)';
    }
  };

  const renderSlot = (entry: any, positionClass: string, haloClass: string, baseClass: string, numEtched: string) => {
    if (!entry) return null;
    const isMe = entry.user_id === currentUser?.id;
    const isHovered = hoveredRank === entry.rank;
    const isAnticipating = anticipatingRank === entry.rank;
    const isDimmed = isAnyPodiumHovered && !isHovered && !isAnticipating;

    const slotClass = `podium-col ${positionClass} ${isHovered ? 'podium-active' : ''} ${isAnticipating ? 'podium-anticipate' : ''} ${isDimmed ? 'podium-dimmed' : ''}`;

    return (
      <div 
        className={slotClass}
        style={{ zIndex: isHovered ? 20 : isAnticipating ? 15 : 1 }}
      >
        {positionClass === 'rank-1' && (
          <div className="podium-crown" style={{ transform: isHovered ? 'translateY(-10px) scale(1.1) rotate(5deg)' : '' }}>👑</div>
        )}
        
        <div className={`podium-avatar-wrap ${haloClass}`} style={{ position: 'relative' }}>
          {/* Invisible trigger target to restrict hover events to the user icon only (plus inset padding for tracking) */}
          <div 
            className="podium-hover-trigger"
            onMouseEnter={() => handleHoverEnter(entry.rank)}
            onMouseMove={isHovered ? handleParallaxMove : undefined}
            onMouseLeave={handleParallaxLeave}
            style={{
              position: 'absolute',
              inset: '-12px',
              borderRadius: '50%',
              zIndex: 30,
              cursor: 'pointer',
            }}
          />
          <div className="podium-avatar">
            {getAvatarUrl(entry) ? (
              <img src={getAvatarUrl(entry)!} alt={getDisplayName(entry)} />
            ) : (
              getInitials(getDisplayName(entry))
            )}
          </div>
          <div className="podium-rank-badge">#{entry.rank}</div>

          {/* Sibling Spotlighting Info Panel (Phase 3) */}
          <AnimatePresence>
            {isHovered && (
              <motion.div 
                className="podium-info-panel"
                initial={{ opacity: 0, y: 20, scale: 0.95, x: '-50%' }}
                animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
                exit={{ opacity: 0, y: 15, scale: 0.95, x: '-50%' }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
              >
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="pip-item">🏅 {getBadgeCount(entry)} badges</motion.div>
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="pip-item">🔥 {entry.streak || 12} day streak</motion.div>
                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="pip-item">📅 Member since Jun 2024</motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Drifting particle dots trail (Phase 4) */}
          {isHovered && !reduceMotion && (
            <div className="podium-particles-trail">
              <span className="dot-trail pt-1" />
              <span className="dot-trail pt-2" />
              <span className="dot-trail pt-3" />
            </div>
          )}
        </div>

        <div className="podium-info">
          <div className="podium-name">
            {getDisplayName(entry)}
            {isMe && <span className="podium-you-pill">YOU</span>}
          </div>
          <div className={`podium-xp ${positionClass === 'rank-1' ? 'gold-glow-text' : ''}`}>
            {getPoints(entry).toLocaleString()} XP
          </div>
        </div>

        {/* Podium Base */}
        <div className={`podium-base ${baseClass}`}>
          <div className="podium-reflection" />
          <div className="podium-face">
            <span className="podium-num">{numEtched}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="leaderboard-arena-wrap">
      {/* Gold starfield canvas */}
      <canvas ref={canvasRef} className="gold-particle-canvas" />

      {/* SECTION A: HERO */}
      <div className="arena-hero">
        <h2 className="arena-title">Leaderboard</h2>
        <p className="arena-subtitle">
          <span className="arena-warriors">{leaderboard.length} warriors</span> competing in the hall of achievements
        </p>
        <div className="arena-scroll-indicator">
          <span>Scroll to see all rankings</span>
          <div className="scroll-chevron">▼</div>
        </div>
      </div>

      {/* SECTION B: THE PODIUM */}
      <div ref={podiumRef} className="podium-area">
        {/* Spotlight Vignette Overlay (Phase 4) */}
        <div className={`arena-vignette ${isAnyPodiumHovered ? 'active' : ''}`} />

        <div className="podium-stage">
          <div className="podium-container">
            {/* Rank 2 Slot */}
            {renderSlot(top2, 'rank-2', 'silver-halo', 'podium-base-2', '2')}

            {/* Rank 1 Slot */}
            {renderSlot(top1, 'rank-1', 'gold-halo', 'podium-base-1', '1')}

            {/* Rank 3 Slot */}
            {renderSlot(top3, 'rank-3', 'bronze-halo', 'podium-base-3', '3')}
          </div>
        </div>
      </div>

      {/* SECTION C: THE RANKINGS */}
      <div ref={rowsRef} className="climb-area">
        <h3 className="climb-title">The Climb</h3>
        <div className="climb-list">
          {climbList.map(entry => {
            const isTop10 = entry.rank <= 10;
            const displayName = getDisplayName(entry);
            const initials = getInitials(displayName);
            const avatarUrl = getAvatarUrl(entry);
            const badgeCount = getBadgeCount(entry);
            const points = getPoints(entry);

            const isMe = entry.user_id === currentUser?.id;

            return (
              <div
                key={entry.rank}
                className={`lb-climb-row ${isTop10 ? 'top-10' : ''} ${isMe ? 'is-me' : ''}`}
                onMouseMove={handleTilt}
                onMouseLeave={handleTiltLeave}
                role="button"
                tabIndex={0}
              >
                {/* Glare Sweep */}
                <div className="climb-row-sweep" />

                <div className="climb-rank" style={{ color: isMe || isTop10 ? 'var(--accent, #84CC16)' : 'var(--muted, #64748B)' }}>
                  {isMe ? 'YOU' : `#${entry.rank}`}
                </div>

                <div className={`climb-avatar-wrap ${isMe ? 'top-10-ring' : isTop10 ? 'top-10-ring' : 'gray-ring'}`}>
                  <div className="climb-avatar">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt={displayName} />
                    ) : (
                      initials
                    )}
                  </div>
                </div>

                <div className="climb-name">
                  {displayName} {isMe && <span className="podium-you-pill">YOU</span>}
                </div>
                <div className="climb-badges">
                  <span className="climb-badge-dot" />
                  {badgeCount} {badgeCount === 1 ? 'badge' : 'badges'}
                </div>
                <div className="climb-xp">{points.toLocaleString()} XP</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION D: YOUR RANK STICKY BAR */}
      <AnimatePresence>
        {showSticky && myRankData && (
          <motion.div
            className="sticky-rank-bar"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            <div className="sticky-rank-inner">
              <div className="sticky-rank-left-sec">
                <div className="sticky-rank-avatar-wrap">
                  {myRankData.user.avatar_url ? (
                    <img src={myRankData.user.avatar_url} alt={myRankData.user.display_name} />
                  ) : (
                    getInitials(myRankData.user.display_name)
                  )}
                </div>
                <div className="sticky-rank-user-info">
                  <div className="sticky-rank-meta">
                    <span className="sticky-rank-eyebrow">YOUR RANK</span>
                    <span className="sticky-rank-num">#{myRankData.rank}</span>
                  </div>
                  <div className="sticky-rank-name">{myRankData.user.display_name}</div>
                </div>
              </div>

              <div className="sticky-rank-stats">
                <div className="sticky-stat">
                  <span className="sticky-stat-lbl">Badges</span>
                  <span className="sticky-stat-val">{myRankData.badge_count}</span>
                </div>
                <div className="sticky-stat">
                  <span className="sticky-stat-lbl">XP</span>
                  <span className="sticky-stat-val">{myRankData.points.toLocaleString()}</span>
                </div>
                <div className="sticky-stat">
                  <span className="sticky-stat-lbl">Percentile</span>
                  <span className="sticky-stat-val text-lime">Top {myRankData.percentile}%</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
