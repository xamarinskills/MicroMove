import React, { useState } from 'react';
import { motion } from 'framer-motion';
import recoveryPanelCard from '../../assets/progress/recovery-panel-card.png';

interface PainImprovement {
  name: string;
  score_initial?: number;
  score_before?: number;
  score_current: number;
}

interface BodyRecoveryMapProps {
  painData?: PainImprovement[];
}

interface RecoveryPart {
  key: string;
  name: string;
  defaultVal: number;
  color: string;
  matchNames: string[];
  nodes: { top: string; left: string }[];
}

export default function BodyRecoveryMap({ painData = [] }: BodyRecoveryMapProps) {
  const [hoveredPart, setHoveredPart] = useState<string | null>(null);

  // 5 target body parts with default values requested in prompt
  const parts: RecoveryPart[] = [
    {
      key: 'neck',
      name: 'Neck',
      defaultVal: 78,
      color: '#a855f7',
      matchNames: ['neck'],
      nodes: [{ top: '16%', left: '50%' }]
    },
    {
      key: 'shoulders',
      name: 'Shoulders',
      defaultVal: 65,
      color: '#c8ff00',
      matchNames: ['shoulder'],
      nodes: [
        { top: '22%', left: '42%' },
        { top: '22%', left: '58%' }
      ]
    },
    {
      key: 'back',
      name: 'Back',
      defaultVal: 82,
      color: '#00ff88',
      matchNames: ['back', 'core'],
      nodes: [{ top: '38%', left: '50%' }]
    },
    {
      key: 'wrists',
      name: 'Wrists',
      defaultVal: 70,
      color: '#00ff88',
      matchNames: ['wrist', 'hand'],
      nodes: [
        { top: '48%', left: '33%' },
        { top: '48%', left: '67%' }
      ]
    },
    {
      key: 'legs',
      name: 'Legs',
      defaultVal: 75,
      color: '#00ff88',
      matchNames: ['leg', 'circulation'],
      nodes: [
        { top: '70%', left: '44%' },
        { top: '70%', left: '56%' }
      ]
    }
  ];

    // Resolve final percentage values from dynamic painData or 100% healthy baseline
    const mappedParts = parts.map(part => {
      // Look for matching item in API's painData
      const matched = (painData || []).find(item => {
        if (!item || typeof item.name !== 'string') return false;
        const lowerName = item.name.toLowerCase();
        return part.matchNames.some(keyword => lowerName.includes(keyword));
      });

      // Translate 0-10 pain score to recovery percentage: (10 - current_score) * 10, default 100%
      const pct = matched
        ? Math.round((10 - matched.score_current) * 10)
        : 100;

    // Resolve status level: >= 70% Good (teal), >= 40% Fair (yellow/ember), < 40% Needs Attention
    let statusText: 'Good' | 'Fair' | 'Needs Attention' = 'Good';
    let statusClass = 'status-good';

    if (pct < 40) {
      statusText = 'Needs Attention';
      statusClass = 'status-attention';
    } else if (pct < 70) {
      statusText = 'Fair';
      statusClass = 'status-fair';
    }

    return {
      ...part,
      percentage: pct,
      statusText,
      statusClass
    };
  });

  return (
    <div className="body-recovery-panel">
      {/* Header */}
      <div className="showcase-header">
        <div>
          <h3 className="showcase-title">Body Recovery</h3>
          <p className="showcase-subtitle">Overview of your physical state by zone</p>
        </div>
        <a href="#details" className="view-details-link-lime" onClick={(e) => e.preventDefault()}>
          View Details
        </a>
      </div>

      {/* Body & Data Columns Layout */}
      <div className="body-recovery-layout">
        
        {/* Left Side: Body Silhouette overlayed with joint nodes */}
        <div className="recovery-visual-side">
          <div className="recovery-image-wrap">
            <img 
              src={recoveryPanelCard} 
              alt="Body recovery scanning illustration" 
              className="recovery-diagram-img" 
            />
            
            {/* Render HUD Nodes */}
            {mappedParts.map(part => {
              const isHovered = hoveredPart === part.key;
              return part.nodes.map((node, nodeIdx) => (
                <div
                  key={`${part.key}-${nodeIdx}`}
                  className={`joint-node-glow ${isHovered ? 'active-hud-glow' : ''}`}
                  style={{
                    top: node.top,
                    left: node.left,
                    color: part.color,
                    '--glow-color': part.color
                  } as React.CSSProperties}
                  onMouseEnter={() => setHoveredPart(part.key)}
                  onMouseLeave={() => setHoveredPart(null)}
                >
                  <div className="core-node-dot" style={{ backgroundColor: part.color }} />
                  <div className="pulse-glow-ring" style={{ borderColor: part.color }} />
                </div>
              ));
            })}
          </div>
        </div>

        {/* Right Side: Progress Row Listing */}
        <div className="recovery-data-side">
          <div className="recovery-metrics-list">
            {mappedParts.map(part => {
              const isHovered = hoveredPart === part.key;
              return (
                <div
                  key={part.key}
                  className={`recovery-bar-row ${isHovered ? 'active-row-highlight' : ''}`}
                  onMouseEnter={() => setHoveredPart(part.key)}
                  onMouseLeave={() => setHoveredPart(null)}
                >
                  {/* Label */}
                  <div className="rec-row-label">
                    <span 
                      className="rec-dot-accent" 
                      style={{ backgroundColor: part.color, boxShadow: `0 0 10px ${part.color}` }} 
                    />
                    <span className="rec-part-name">{part.name}</span>
                  </div>

                  {/* Progress Bar Track & Fill */}
                  <div className="rec-bar-track">
                    <motion.div
                      className="rec-bar-fill"
                      style={{ backgroundColor: part.color }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${part.percentage}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, ease: 'easeOut' }}
                    />
                  </div>

                  {/* Numeric Val */}
                  <span className="rec-pct-text">{part.percentage}%</span>

                  {/* Status Badge */}
                  <span className={`rec-status-pill ${part.statusClass}`}>
                    {part.statusText}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* AI Recommendation Box */}
      <div className="rec-recommendation-box">
        <span className="rec-lightbulb-icon">💡</span>
        <div className="rec-tip-content">
          <h5 className="rec-tip-title">AI Recommendation</h5>
          <p className="rec-tip-desc">Focus on shoulder and upper back exercises this week.</p>
        </div>
      </div>
    </div>
  );
}
