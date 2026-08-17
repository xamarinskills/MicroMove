import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { BadgeCatalogueItem, LeaderboardEntry } from '../../../hooks/useBadges';
import LeaderboardTab from './LeaderboardTab';

interface CategoryMeta {
  label: string;
  emoji: string;
  accent_color?: string;
}

interface Props {
  filteredBadges: BadgeCatalogueItem[];
  categories: CategoryMeta[];
  activeCat: string;
  setActiveCat: (cat: string) => void;
  sortBy: string;
  setSortBy: (s: string) => void;
  activeTab: 'badges' | 'leaderboard';
  setActiveTab: (t: 'badges' | 'leaderboard') => void;
  totalCatalogue: number;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  leaderboard: LeaderboardEntry[];
  leaderboardLoading: boolean;
  leaderboardError: boolean;
  onLeaderboardRetry: () => void;
  myRankData: {
    rank: number;
    user: { display_name: string; avatar_url: string | null };
    points: number;
    badge_count: number;
    percentile: number;
  } | null;
  isEarned: (id: string) => boolean;
  getProgress: (id: string) => number;
  getEarnedDate: (id: string) => string | null;
  onBadgeClick: (badge: BadgeCatalogueItem) => void;
  reduceMotion: boolean;
}

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex.replace(/^#?([a-f\d])([a-f\d])([a-f\d])$/i, (_, r, g, b) => r + r + g + g + b + b));
  return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : '200,241,53';
};

const formatRequirementText = (badge: BadgeCatalogueItem) => {
  if (!badge.condition_value) return 'Achievement';
  const type = badge.condition_type || '';
  const val = badge.condition_value;
  if (type.includes('streak')) return `Maintain a ${val}-day streak`;
  if (type.includes('break') || type.includes('exercise')) return `Log ${val} healthy breaks`;
  if (type.includes('hydration')) return `Log hydration ${val} times`;
  return `Reach ${val} logs`;
};

export default function VaultSection({
  filteredBadges, categories, activeCat, setActiveCat, sortBy, setSortBy,
  activeTab, setActiveTab, totalCatalogue, isLoading, isError, onRetry,
  leaderboard, leaderboardLoading, leaderboardError, onLeaderboardRetry, myRankData,
  isEarned, getProgress, getEarnedDate, onBadgeClick, reduceMotion,
}: Props) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Animate grid cards on scroll enter using GSAP scroll trigger batching
  useEffect(() => {
    if (reduceMotion || isLoading || isError || activeTab !== 'badges') return;
    const grid = gridRef.current;
    if (!grid) return;

    const ctx = gsap.context(() => {
      const cards = grid.querySelectorAll('.vault-badge-card');
      ScrollTrigger.batch(cards, {
        onEnter: batch => {
          gsap.fromTo(batch,
            { opacity: 0, y: 32, scale: 0.95 },
            { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.03, ease: 'power2.out', overwrite: 'auto' }
          );
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [filteredBadges, activeTab, isLoading, isError, reduceMotion]);

  const handleFilterSwitch = (cat: string) => {
    if (reduceMotion || !gridRef.current) {
      setActiveCat(cat);
      return;
    }
    gsap.to(gridRef.current, {
      opacity: 0, y: 10, duration: 0.2,
      onComplete: () => {
        setActiveCat(cat);
        gsap.to(gridRef.current!, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' });
      },
    });
  };

  const handleTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const ax = (r.height / 2 - y) / 14, ay = (x - r.width / 2) / 14;
    el.style.transform = `perspective(700px) rotateX(${ax}deg) rotateY(${ay}deg) translateY(-6px)`;
    el.style.setProperty('--mouse-x', `${x}px`);
    el.style.setProperty('--mouse-y', `${y}px`);
  };

  const handleTiltLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(700px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  return (
    <div ref={sectionRef} className="cin-section vault-section">
      {/* Header */}
      <div className="cin-section-header">
        <div className="cin-section-eyebrow">The Legacy Vault</div>
        <h2 className="cin-section-title">Your Complete Archive</h2>
        <p className="cin-section-sub">Every badge, every category — explore your full achievement collection</p>
      </div>

      {/* Tabs */}
      <div className="vault-tabs">
        <button
          className={`vault-tab ${activeTab === 'badges' ? 'active' : ''}`}
          onClick={() => setActiveTab('badges')}
        >
          🏅 Badges
        </button>
        <button
          className={`vault-tab ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          🏆 Leaderboard
        </button>
      </div>

      {activeTab === 'badges' && (
        <>
          {/* Filter bar */}
          <div className="vault-filter-bar">
            <div className="vault-filter-tabs">
              <button
                className={`vault-filter-btn ${activeCat === 'all' ? 'active' : ''}`}
                onClick={() => handleFilterSwitch('all')}
              >
                🔥 All <span className="vault-tab-cnt">{totalCatalogue}</span>
              </button>
              {categories.map(cat => {
                const count = totalCatalogue; // keep count references solid
                const accent = cat.accent_color || 'var(--accent, #C8F135)';
                const rgb = hexToRgb(accent);
                return (
                  <button
                    key={cat.label}
                    className={`vault-filter-btn ${activeCat === cat.label ? 'active' : ''}`}
                    style={activeCat === cat.label ? {
                      background: `rgba(${rgb},0.08)`,
                      borderColor: `rgba(${rgb},0.3)`,
                      color: accent,
                    } : {}}
                    onClick={() => handleFilterSwitch(cat.label)}
                  >
                    {cat.emoji} {cat.label}
                  </button>
                );
              })}
            </div>
            <select className="vault-sort" value={sortBy} onChange={e => setSortBy(e.target.value)}>
              <option value="default">Sort: Default</option>
              <option value="unlocked">Unlocked First</option>
              <option value="progress">Most Progress</option>
              <option value="name">A → Z</option>
            </select>
          </div>

          {/* Grid */}
          {isError ? (
            <div className="vault-state-box">
              <div style={{ fontSize: '2rem', marginBottom: 8 }}>⚠️</div>
              <div>Failed to load badges.</div>
              <button className="vault-retry-btn" onClick={onRetry}>Try Again</button>
            </div>
          ) : isLoading ? (
            <div className="vault-badge-grid bento-pinterest-grid" ref={gridRef}>
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i} className="vault-badge-skeleton" />
              ))}
            </div>
          ) : filteredBadges.length === 0 ? (
            <div className="vault-state-box">
              <div style={{ fontSize: '2rem', marginBottom: 8 }}>🔍</div>
              <div>No badges in this category.</div>
            </div>
          ) : (
            <motion.div
              ref={gridRef}
              className="vault-badge-grid bento-pinterest-grid"
              key={`${activeCat}-${sortBy}`}
            >
              <AnimatePresence mode="popLayout">
                {filteredBadges.map((badge, i) => {
                  const earned = isEarned(badge.id);
                  const progress = getProgress(badge.id);
                  const earnedDate = getEarnedDate(badge.id);
                  const isSecret = badge.is_secret && !earned;
                  const status = earned ? 'earned' : progress > 0 ? 'in-progress' : 'locked';

                  const accent = badge.accent_color || 'var(--accent, #C8F135)';
                  const rgb = hexToRgb(accent);
                  const borderColor = earned
                    ? status === 'earned' ? `rgba(${rgb},0.5)` : accent
                    : progress > 0
                      ? 'rgba(0,240,255,0.35)'
                      : 'rgba(255,255,255,0.06)';

                  const requiredVal = badge.condition_value || 0;
                  const currentVal = Math.round((progress / 100) * requiredVal);
                  const reqText = formatRequirementText(badge);

                  // Dynamic bento grid classes for Bento + Pinterest Masonry mix layout
                  const gridClass = i % 12 === 0
                    ? 'bento-large'
                    : i % 7 === 0
                      ? 'bento-tall'
                      : i % 5 === 0
                        ? 'bento-wide'
                        : 'bento-normal';

                  return (
                    <motion.div
                      key={badge.id}
                      className={`vault-badge-card vault-${status} ${gridClass}`}
                      style={{
                        '--card-border': borderColor,
                        '--card-accent': accent,
                        '--card-accent-rgb': rgb,
                        willChange: 'transform',
                      } as React.CSSProperties}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                      onMouseMove={handleTilt}
                      onMouseLeave={handleTiltLeave}
                      onClick={() => { if (earned) onBadgeClick(badge); }}
                      role="button"
                      tabIndex={0}
                    >
                      {/* CSS glare sweep effect */}
                      <div className="vault-card-sweep" />

                      {/* Header / Top bar area */}
                      <div className="vault-card-top-header">
                        <span className="vault-cat-pill" style={{ color: accent, border: `1px solid rgba(${rgb}, 0.2)` }}>
                          {isSecret ? 'SECRET' : (badge.category_label || badge.category || '').toUpperCase()}
                        </span>
                        <span className={`vault-status-pill status-${status}`}>
                          {status === 'earned' ? 'EARNED' : status === 'in-progress' ? 'IN PROGRESS' : 'LOCKED'}
                        </span>
                      </div>

                      {/* Centered Emoji Area */}
                      <div className="vault-card-emoji-wrap">
                        {status === 'in-progress' && (
                          <div className="cyan-pulse-ring" />
                        )}
                        <span className="vault-card-emoji" role="img" aria-label={badge.name}>
                          {isSecret ? '🔒' : (badge.emoji || '🏅')}
                        </span>
                      </div>

                      {/* Title & Description */}
                      <div className="vault-card-content">
                        <h4 className="vault-card-name-text">{isSecret ? '???' : badge.name}</h4>
                        <p className="vault-card-desc-text">
                          {isSecret ? 'Keep earning to reveal this secret badge.' : badge.description}
                        </p>
                      </div>

                      {/* Difficulty Pill */}
                      {!isSecret && badge.difficulty && (
                        <div className="vault-difficulty-wrapper">
                          <span className={`vault-difficulty vd-${badge.difficulty.toLowerCase()}`}>
                            {badge.difficulty}
                          </span>
                        </div>
                      )}

                      {/* Progress Area */}
                      <div className="vault-progress-area">
                        <div className="vault-prog-bar">
                          <motion.div
                            className="vault-prog-fill"
                            initial={{ width: 0 }}
                            whileInView={{ width: `${earned ? 100 : progress}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
                            style={{ background: earned ? accent : progress > 0 ? '#00f0ff' : 'rgba(255,255,255,0.08)' }}
                          />
                        </div>
                        <div className="vault-prog-text-row">
                          <span>
                            {earned ? 'Completed' : `${progress}%`}
                          </span>
                          <span>100%</span>
                        </div>
                      </div>

                      {/* Footer */}
                      <div className="vault-card-footer">
                        {earned ? (
                          <span className="vault-footer-date">
                            Earned {earnedDate ? new Date(earnedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'recently'}
                          </span>
                        ) : status === 'in-progress' ? (
                          <span className="vault-footer-req">
                            {currentVal}/{requiredVal}
                          </span>
                        ) : (
                          <span className="vault-footer-locked">🔒 Locked</span>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}
        </>
      )}

      {activeTab === 'leaderboard' && (
        <LeaderboardTab
          leaderboard={leaderboard}
          loading={leaderboardLoading}
          error={leaderboardError}
          myRankData={myRankData}
          reduceMotion={reduceMotion}
        />
      )}
    </div>
  );
}
