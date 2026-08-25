import React, { useState } from 'react';
import { motion } from 'framer-motion';
import recoveryPanelCard from '../../assets/progress/recovery-panel-card.png';

export interface PainImprovement {
  key?: string;
  emoji?: string;
  name: string;
  score_initial?: number;
  score_before?: number;
  score_current: number;
  improvement_pct?: number;
}

interface BodyRecoveryMapProps {
  painData?: PainImprovement[];
}

interface BodyZone {
  key: string;
  name: string;
  emoji: string;
  matchNames: string[];
  nodes: { top: string; left: string }[];
  defaultBefore: number;
  defaultCurrent: number;
  defaultPct: number;
}

// Anatomically Calibrated 7 Body Zones Catalog
const BODY_ZONES: BodyZone[] = [
  {
    key: 'eyes',
    name: 'Eye Strain',
    emoji: '👁️',
    matchNames: ['eye', 'vision', 'sight'],
    nodes: [
      { top: '10.5%', left: '46%' },
      { top: '10.5%', left: '54%' },
    ],
    defaultBefore: 7.0,
    defaultCurrent: 2.0,
    defaultPct: 71,
  },
  {
    key: 'neck',
    name: 'Tech Neck',
    emoji: '🦒',
    matchNames: ['neck', 'cervical', 'tech neck'],
    nodes: [{ top: '16.5%', left: '50%' }],
    defaultBefore: 8.1,
    defaultCurrent: 2.4,
    defaultPct: 70,
  },
  {
    key: 'shoulders',
    name: 'Shoulders',
    emoji: '🏋️',
    matchNames: ['shoulder', 'deltoid', 'trapezius', 'trap'],
    nodes: [
      { top: '22.5%', left: '38%' },
      { top: '22.5%', left: '62%' },
    ],
    defaultBefore: 6.8,
    defaultCurrent: 2.5,
    defaultPct: 63,
  },
  {
    key: 'back',
    name: 'Lower Back',
    emoji: '🔥',
    matchNames: ['back', 'lumbar', 'spine', 'core'],
    nodes: [{ top: '37.5%', left: '50%' }],
    defaultBefore: 6.5,
    defaultCurrent: 3.1,
    defaultPct: 52,
  },
  {
    key: 'hips',
    name: 'Hip Tightness',
    emoji: '🧘',
    matchNames: ['hip', 'pelvis', 'glute', 'groin'],
    nodes: [
      { top: '51.5%', left: '43%' },
      { top: '51.5%', left: '57%' },
    ],
    defaultBefore: 7.5,
    defaultCurrent: 3.0,
    defaultPct: 60,
  },
  {
    key: 'wrists',
    name: 'Wrist / Carpal',
    emoji: '🖱️',
    matchNames: ['wrist', 'carpal', 'hand', 'forearm'],
    nodes: [
      { top: '48%', left: '30%' },
      { top: '48%', left: '70%' },
    ],
    defaultBefore: 5.2,
    defaultCurrent: 3.8,
    defaultPct: 27,
  },
  {
    key: 'legs',
    name: 'Legs',
    emoji: '🦵',
    matchNames: ['leg', 'quad', 'hamstring', 'calf', 'knee', 'circulation'],
    nodes: [
      { top: '71%', left: '42%' },
      { top: '71%', left: '58%' },
    ],
    defaultBefore: 6.0,
    defaultCurrent: 2.1,
    defaultPct: 65,
  },
];

export default function BodyRecoveryMap({ painData = [] }: BodyRecoveryMapProps) {
  const [hoveredZone, setHoveredZone] = useState<string | null>(null);

  // 1. Map catalog against API painData or screenshot defaults
  const mappedZones = BODY_ZONES.map((zone) => {
    const matched = (painData || []).find((item) => {
      if (!item || typeof item.name !== 'string') return false;
      const lowerName = item.name.toLowerCase();
      return zone.matchNames.some((keyword) => lowerName.includes(keyword));
    });

    const emoji = matched?.emoji || zone.emoji;
    const name = matched?.name || zone.name;
    const scoreBefore = matched?.score_before ?? matched?.score_initial ?? zone.defaultBefore;
    const scoreCurrent = matched?.score_current ?? zone.defaultCurrent;

    let improvementPct = matched?.improvement_pct;
    if (improvementPct === undefined) {
      if (scoreBefore > 0) {
        improvementPct = Math.max(0, Math.round(((scoreBefore - scoreCurrent) / scoreBefore) * 100));
      } else {
        improvementPct = zone.defaultPct;
      }
    }

    return {
      ...zone,
      emoji,
      displayName: name,
      scoreBefore,
      scoreCurrent,
      improvementPct,
    };
  });

  // 2. Future Scalability: Dynamically append extra custom conditions in painData not in default catalog
  const extraDynamicZones = (painData || [])
    .filter((item) => {
      if (!item || typeof item.name !== 'string') return false;
      const lowerName = item.name.toLowerCase();
      return !BODY_ZONES.some((zone) =>
        zone.matchNames.some((keyword) => lowerName.includes(keyword))
      );
    })
    .map((item, idx) => {
      const key = item.key || `custom-${idx}-${item.name.toLowerCase().replace(/\s+/g, '-')}`;
      const scoreBefore = item.score_before ?? item.score_initial ?? 8.0;
      const scoreCurrent = item.score_current ?? 3.0;
      const improvementPct =
        item.improvement_pct ??
        Math.max(0, Math.round(((scoreBefore - scoreCurrent) / scoreBefore) * 100));

      return {
        key,
        name: item.name,
        emoji: item.emoji || '⚡',
        matchNames: [item.name.toLowerCase()],
        nodes: [{ top: `${30 + (idx * 10) % 50}%`, left: '50%' }],
        defaultBefore: scoreBefore,
        defaultCurrent: scoreCurrent,
        defaultPct: improvementPct,
        displayName: item.name,
        scoreBefore,
        scoreCurrent,
        improvementPct,
      };
    });

  const allDisplayZones = [...mappedZones, ...extraDynamicZones];

  return (
    <div className="body-recovery-panel">
      {/* Header */}
      <div className="showcase-header">
        <div>
          <h3 className="showcase-title">Body Recovery</h3>
          <p className="showcase-subtitle">Overview of your physical state by zone</p>
        </div>
        <a href="#details" className="view-details-link-lime" onClick={(e) => e.preventDefault()}>
          View Details →
        </a>
      </div>

      {/* Main Layout: Visual Body Silhouette (Left) + Screenshot Progress Cards (Right) */}
      <div className="body-recovery-layout">
        {/* Left Side: Body Silhouette overlayed with HUD scanning nodes */}
        <div className="recovery-visual-side">
          <div className="recovery-image-wrap">
            <img
              src={recoveryPanelCard}
              alt="Body recovery scanning illustration"
              className="recovery-diagram-img"
            />

            {allDisplayZones.map((zone) => {
              const isHovered = hoveredZone === zone.key;
              return zone.nodes.map((node, nodeIdx) => (
                <div
                  key={`${zone.key}-${nodeIdx}`}
                  className={`joint-node-glow ${isHovered ? 'active-hud-glow' : ''}`}
                  style={
                    {
                      top: node.top,
                      left: node.left,
                      color: 'var(--accent)',
                      '--glow-color': 'var(--accent)',
                    } as React.CSSProperties
                  }
                  onMouseEnter={() => setHoveredZone(zone.key)}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  <div className="core-node-dot" style={{ backgroundColor: 'var(--accent)' }} />
                  <div className="pulse-glow-ring" style={{ borderColor: 'var(--accent)' }} />
                </div>
              ));
            })}
          </div>
        </div>

        {/* Right Side: Screenshot-Style Progress Bar Cards (Scrollable for future parameters) */}
        <div className="recovery-data-side">
          <div className="recovery-metrics-list">
            {allDisplayZones.map((zone) => {
              const isHovered = hoveredZone === zone.key;
              return (
                <div
                  key={zone.key}
                  className={`rec-screenshot-row ${isHovered ? 'active-row-highlight' : ''}`}
                  onMouseEnter={() => setHoveredZone(zone.key)}
                  onMouseLeave={() => setHoveredZone(null)}
                >
                  {/* Top Line: Emoji + Name on Left, Pink Strikethrough & Green Score & Pill Badge on Right */}
                  <div className="rec-row-header">
                    <div className="rec-row-left">
                      <span className="rec-emoji">{zone.emoji}</span>
                      <span className="rec-name">{zone.displayName}</span>
                    </div>

                    <div className="rec-row-right">
                      <span className="rec-score-before">
                        {zone.scoreBefore.toFixed(1)}
                      </span>
                      <span className="rec-score-current">
                        {zone.scoreCurrent.toFixed(1)}
                      </span>
                      <span className="rec-pct-badge">
                        ↓{zone.improvementPct}%
                      </span>
                    </div>
                  </div>

                  {/* Bottom Line: Gradient Progress Bar Track & Animated Fill */}
                  <div className="rec-gradient-track">
                    <motion.div
                      className="rec-gradient-fill"
                      initial={{ width: 0 }}
                      whileInView={{ width: `${zone.improvementPct}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Recommendation Footer (Issues 8, 10, 12) */}
      <div
        className="rec-recommendation-box"
        style={{
          marginTop: '20px',
          padding: '16px 20px',
          background: 'linear-gradient(135deg, rgba(200, 241, 53, 0.08) 0%, rgba(53, 241, 200, 0.04) 100%)',
          border: '1px solid rgba(200, 241, 53, 0.25)',
          borderRadius: 'var(--prog-radius-md, 14px)',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          background: 'rgba(200, 241, 53, 0.15)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.2rem',
          flexShrink: 0
        }}>
          💡
        </div>
        <div className="rec-tip-content">
          <h4
            className="rec-tip-title"
            style={{
              fontSize: '0.88rem',
              fontWeight: 700,
              color: 'var(--lime, #C8F135)',
              margin: '0 0 3px',
              textTransform: 'none',
              letterSpacing: '0.01em'
            }}
          >
            AI Recovery Insight
          </h4>
          <p
            className="rec-tip-desc"
            style={{
              fontSize: '0.85rem',
              color: 'var(--text-primary, #EDEFF5)',
              margin: 0,
              lineHeight: 1.4
            }}
          >
            Focus on shoulder and upper back exercises this week to accelerate posture recovery.
          </p>
        </div>
      </div>
    </div>
  );
}
