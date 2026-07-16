import React, { useRef } from 'react';
import { motion, useInView } from 'framer-motion';

interface BadgeItem {
  name: string;
  desc: string;
  earned: boolean;
  date?: string;
  icon: string;
  accent: 'lime' | 'teal' | 'ember' | 'purple' | 'blue' | 'gray';
  prog?: number;
}

export default function AchievementShowcase() {
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true });

  const badges: BadgeItem[] = [
    { name: "Desk Breaker", desc: "Log your first active desktop desk break", earned: true, date: "1 Jul", icon: "🔨", accent: "lime" },
    { name: "First Step", desc: "Complete 1 micro-break session successfully", earned: true, date: "21 Jun", icon: "🌱", accent: "teal" },
    { name: "7-Day Streak", desc: "Maintain streak for 7 consecutive days", earned: false, icon: "🔥", accent: "ember", prog: 40 },
    { name: "30-Day Streak", desc: "Maintain streak for 30 consecutive days", earned: false, icon: "👑", accent: "purple", prog: 15 },
    { name: "Perfect Day", desc: "Hit all daily target break requirements", earned: false, icon: "⭐", accent: "blue", prog: 85 },
    { name: "Posture Pro", desc: "Maintain perfect posture for 30 consecutive minutes", earned: false, icon: "🧘", accent: "blue", prog: 60 },
    { name: "Stretch Master", desc: "Complete 50 stretching exercises", earned: false, icon: "🤸", accent: "purple", prog: 45 },
    { name: "Hydration Hero", desc: "Log water intake during 10 micro-breaks", earned: false, icon: "💧", accent: "teal", prog: 20 },
    { name: "Early Bird", desc: "Complete an exercise session before 9:00 AM", earned: false, icon: "🌅", accent: "ember", prog: 0 },
    { name: "Night Owl", desc: "Complete an exercise session after 8:00 PM", earned: false, icon: "🌃", accent: "purple", prog: 10 }
  ];

  // Helper to render SVGs for 3D metallic hexagons
  const renderHexagon = (item: BadgeItem) => {
    const { accent, earned, icon } = item;

    // Choose appropriate metallic linear gradients
    let gradientId = `metal-${accent}`;
    if (!earned) {
      gradientId = `metal-gray`;
    }

    return (
      <svg viewBox="0 0 100 100" className="hexagon-badge-svg">
        <defs>
          <linearGradient id="metal-lime" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d2ff33" />
            <stop offset="40%" stopColor="#c8ff00" />
            <stop offset="100%" stopColor="#7a9c00" />
          </linearGradient>
          <linearGradient id="metal-teal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#33ffc5" />
            <stop offset="40%" stopColor="#00ff88" />
            <stop offset="100%" stopColor="#009e52" />
          </linearGradient>
          <linearGradient id="metal-ember" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ff8f66" />
            <stop offset="40%" stopColor="#ff6b35" />
            <stop offset="100%" stopColor="#c73c09" />
          </linearGradient>
          <linearGradient id="metal-purple" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#d8b4fe" />
            <stop offset="40%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#7e22ce" />
          </linearGradient>
          <linearGradient id="metal-blue" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#93c5fd" />
            <stop offset="40%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
          <linearGradient id="metal-gray" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6b7280" />
            <stop offset="40%" stopColor="#4b5563" />
            <stop offset="100%" stopColor="#1f2937" />
          </linearGradient>

          {/* Inner Shadow / 3D Bevel Filter */}
          <filter id="bevel-3d">
            <feOffset dx="0" dy="2" />
            <feGaussianBlur stdDeviation="2" result="offset-blur" />
            <feComposite operator="out" in="SourceGraphic" in2="offset-blur" result="inverse" />
            <feFlood floodColor="black" floodOpacity="0.6" result="color" />
            <feComposite operator="in" in="color" in2="inverse" result="shadow" />
            <feComposite operator="over" in="shadow" in2="SourceGraphic" />
          </filter>
        </defs>

        {/* Hexagon Outline */}
        <polygon
          points="50,5 95,27.5 95,72.5 50,95 5,72.5 5,27.5"
          fill={`url(#${gradientId})`}
          filter="url(#bevel-3d)"
          className="hexagon-polygon"
        />

        {/* Render emoji in center */}
        <text
          x="50"
          y="56"
          fontSize="36"
          textAnchor="middle"
          dominantBaseline="middle"
          className={`hexagon-emoji ${!earned ? 'grayscale-emoji' : ''}`}
        >
          {icon}
        </text>

        {/* Lock Overlay if locked */}
        {!earned && (
          <g transform="translate(36, 62) scale(0.6)">
            <circle cx="23" cy="23" r="21" fill="rgba(0,0,0,0.85)" />
            <text x="23" y="28" fontSize="22" textAnchor="middle" fill="#fff">🔒</text>
          </g>
        )}
      </svg>
    );
  };

  const gridContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05
      }
    }
  };

  const cardVariant = {
    hidden: { scale: 0.9, opacity: 0 },
    visible: {
      scale: 1,
      opacity: 1,
      transition: { type: 'spring' as const, stiffness: 150, damping: 15 }
    }
  };


  return (
    <div className="achievement-showcase-panel premium-card" ref={containerRef} style={{ width: '100%' }}>
      {/* Header */}
      <div className="showcase-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <h3 className="showcase-title" style={{ margin: 0 }}>Milestone Badges</h3>
          <div className="showcase-stats-badge" style={{ display: 'inline-flex', alignItems: 'center', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(255, 255, 255, 0.08)', borderRadius: '100px', padding: '4px 12px', fontSize: '11px' }}>
            <span className="stats-earned-count" style={{ color: '#facc15', fontWeight: 600 }}>2 earned</span>
            <span className="stats-divider" style={{ margin: '0 6px', opacity: 0.4 }}>·</span>
            <span className="stats-progress-count" style={{ color: '#86efac' }}>21 in progress</span>
          </div>
        </div>
      </div>

      {/* Horizontal Flex Row */}
      <motion.div
        className="badge-horizontal-row"
        variants={gridContainer}
        initial="hidden"
        animate={isInView ? "visible" : "hidden"}
        style={{
          display: 'flex',
          alignItems: 'stretch',
          gap: '16px',
          overflowX: 'auto',
          padding: '8px 4px 16px 4px',
          width: '100%',
        }}
      >
        {badges.map((badge, idx) => {
          return (
            <motion.div
              key={badge.name}
              className={`badge-card-box ${badge.earned ? 'badge-earned' : 'badge-locked'}`}
              variants={cardVariant}
              style={{
                animationDelay: badge.earned ? `${idx * 0.4}s` : '0s'
              }}
            >
              {/* Tooltip Hover Overlay */}
              <div className="badge-card-tooltip">
                <div className="tt-header">
                  <span className="tt-icon">{badge.icon}</span>
                  <span className="tt-title">{badge.name}</span>
                </div>
                <p className="tt-desc">{badge.desc}</p>
                {badge.earned ? (
                  <div className="tt-earned-date text-lime">Earned on {badge.date}</div>
                ) : (
                  <div className="tt-progress-bar-wrap">
                    <div className="tt-progress-text">Progress: {badge.prog}%</div>
                    <div className="tt-progress-track">
                      <div className="tt-progress-fill" style={{ width: `${badge.prog}%`, backgroundColor: `var(--accent-${badge.accent})` }} />
                    </div>
                  </div>
                )}
              </div>

              {/* 3D Hexagon Icon Container */}
              <div className="badge-hexagon-container">
                {renderHexagon(badge)}
              </div>

              {/* Info Column */}
              <div className="badge-card-details">
                <h4 className={`badge-card-name ${!badge.earned ? 'strikethrough-text' : ''}`}>
                  {badge.name}
                </h4>
                {badge.earned ? (
                  <span className="badge-earned-label" style={{ color: `var(--accent-${badge.accent})` }}>
                    Earned {badge.date}
                  </span>
                ) : (
                  <div className="badge-lock-info-box">
                    <div className="badge-progress-track">
                      <div className="badge-progress-fill" style={{ width: `${badge.prog}%`, backgroundColor: `var(--accent-${badge.accent})` }} />
                    </div>
                    <span className="badge-locked-label">Locked ({badge.prog}%)</span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}

        {/* View All Badges pill button on far right */}
        <button
          className="view-all-badges-btn"
          style={{
            flexShrink: 0,
            alignSelf: 'center',
            marginLeft: '12px',
            padding: '12px 24px',
            borderRadius: '100px',
            border: '1px solid rgba(74, 222, 128, 0.4)',
            background: 'rgba(74, 222, 128, 0.05)',
            color: '#4ade80',
            fontFamily: 'Inter, sans-serif',
            fontSize: '13px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            transition: 'all 0.25s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'rgba(74, 222, 128, 0.15)';
            e.currentTarget.style.boxShadow = '0 0 15px rgba(74, 222, 128, 0.3)';
            e.currentTarget.style.transform = 'scale(1.05)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'rgba(74, 222, 128, 0.05)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.transform = 'scale(1)';
          }}
        >
          View All Badges <span style={{ transition: 'transform 0.2s' }} className="arrow">→</span>
        </button>
      </motion.div>
    </div>
  );
}
