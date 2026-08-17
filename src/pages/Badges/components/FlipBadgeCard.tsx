import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { BadgeCatalogueItem } from '../../../hooks/useBadges';

const hexToRgb = (hex: string) => {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(
    hex.replace(/^#?([a-f\d])([a-f\d])([a-f\d])$/i, (_, r, g, b) => r + r + g + g + b + b)
  );
  return m ? `${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)}` : '200,241,53';
};

function getRarity(badge: BadgeCatalogueItem): { label: string; color: string; glow: string } {
  const d = (badge.difficulty || '').toLowerCase();
  if (d === 'legendary') return { label: 'Legendary', color: '#ff8c00', glow: 'rgba(255,140,0,0.45)' };
  if (d === 'epic')      return { label: 'Epic',      color: '#c084fc', glow: 'rgba(192,132,252,0.45)' };
  if (d === 'rare')      return { label: 'Rare',      color: '#38bdf8', glow: 'rgba(56,189,248,0.45)' };
  return                        { label: 'Common',    color: '#94a3b8', glow: 'rgba(148,163,184,0.3)' };
}

function formatRequirementText(badge: BadgeCatalogueItem): string {
  if (!badge.condition_value) return 'Achievement';
  const type = badge.condition_type || '';
  const val  = badge.condition_value;
  if (type.includes('streak'))                            return `Maintain a ${val}-day streak`;
  if (type.includes('break') || type.includes('exercise')) return `Log ${val} healthy breaks`;
  if (type.includes('hydration'))                         return `Log hydration ${val} times`;
  return `Reach ${val} logs`;
}

function getMilestones(conditionValue: number): number[] {
  if (conditionValue <= 5)  return [1, 2, 3, 4, 5].slice(0, conditionValue);
  if (conditionValue <= 10) return [2, 4, 6, 8, 10];
  if (conditionValue <= 30) return [7, 14, 21, 30].filter(v => v <= conditionValue);
  const step = Math.ceil(conditionValue / 4);
  return [step, step * 2, step * 3, conditionValue];
}

interface SegmentedBarProps {
  progress: number;
  accent: string;
  milestones: number[];
  conditionValue: number;
  currentVal: number;
}

function SegmentedProgressBar({ progress, accent, milestones, conditionValue, currentVal }: SegmentedBarProps) {
  const rgb = hexToRgb(accent);
  return (
    <div className="fbc-segmented-wrap">
      <div className="fbc-seg-bar">
        {milestones.map((milestone, i) => {
          const segStart = i === 0 ? 0 : (milestones[i - 1] / conditionValue) * 100;
          const segEnd   = (milestone / conditionValue) * 100;
          const fill     = Math.min(100, Math.max(0, ((progress - segStart) / (segEnd - segStart)) * 100));
          return (
            <div key={milestone} className="fbc-seg-track">
              <motion.div
                className="fbc-seg-fill"
                initial={{ width: '0%' }}
                animate={{ width: `${fill}%` }}
                transition={{ duration: 0.7, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                style={{ background: `rgba(${rgb},0.9)` }}
              />
              <span className="fbc-seg-label">{milestone}</span>
            </div>
          );
        })}
      </div>
      <div className="fbc-seg-meta">
        <span style={{ color: `rgba(${rgb},0.9)` }}>{currentVal}</span>
        <span style={{ opacity: 0.4 }}>/ {conditionValue}</span>
      </div>
    </div>
  );
}

interface Props {
  badge: BadgeCatalogueItem;
  earned: boolean;
  progress: number;
  earnedDate: string | null;
  gridClass: string;
  reduceMotion: boolean;
  onUnlockClick?: (badge: BadgeCatalogueItem) => void;
}

export default function FlipBadgeCard({
  badge, earned, progress, earnedDate, gridClass, reduceMotion, onUnlockClick,
}: Props) {
  const [flipped, setFlipped] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const isSecret    = badge.is_secret && !earned;
  const status      = earned ? 'earned' : progress > 0 ? 'in-progress' : 'locked';
  const accent      = badge.accent_color || '#C8F135';
  const rgb         = hexToRgb(accent);
  const rarity      = getRarity(badge);
  const conditionVal = badge.condition_value || 0;
  const currentVal  = Math.round((progress / 100) * conditionVal);
  const milestones  = getMilestones(conditionVal);
  const reqText     = formatRequirementText(badge);
  const xpLabel     = badge.xp_reward ? `+${badge.xp_reward} XP` : '+XP';

  const borderColor = earned
    ? `rgba(${rgb},0.5)`
    : progress > 0
      ? 'rgba(0,240,255,0.35)'
      : 'rgba(255,255,255,0.06)';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion || flipped) return;
    const el = cardRef.current;
    if (!el) return;
    const r  = el.getBoundingClientRect();
    const x  = e.clientX - r.left;
    const y  = e.clientY - r.top;
    const ax = (r.height / 2 - y) / 16;
    const ay = (x - r.width / 2) / 16;
    el.style.setProperty('--mouse-x', `${x}px`);
    el.style.setProperty('--mouse-y', `${y}px`);
    el.style.transform = `perspective(900px) rotateX(${ax}deg) rotateY(${ay}deg) translateY(-4px)`;
  };

  const handleMouseLeave = () => {
    if (!cardRef.current) return;
    cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0)';
  };

  const handleClick = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
    }
    setFlipped(prev => !prev);
  };

  return (
    <motion.div
      ref={cardRef}
      className={`fbc-outer fbc-status-${status} ${gridClass}`}
      style={{
        '--card-border':     borderColor,
        '--card-accent':     accent,
        '--card-accent-rgb': rgb,
        '--rarity-color':    rarity.color,
        '--rarity-glow':     rarity.glow,
        willChange:          'transform',
      } as React.CSSProperties}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={`${isSecret ? 'Secret badge' : badge.name} — click to flip`}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') handleClick(); }}
    >
      <div className={`fbc-scene ${flipped ? 'fbc-scene--flipped' : ''}`}>

        {/* ══ FRONT FACE ══════════════════════════════════════════════════ */}
        <div className="fbc-face fbc-front">
          <div className="fbc-glare" />
          <div
            className="fbc-top-stripe"
            style={{ background: `linear-gradient(90deg, rgba(${rgb},0.7), transparent)` }}
          />

          <div className="fbc-front-header">
            <span className="fbc-cat-pill" style={{ color: accent, borderColor: `rgba(${rgb},0.22)` }}>
              {isSecret ? 'SECRET' : (badge.category_label || badge.category || '').toUpperCase()}
            </span>
            <span className={`fbc-status-pill fbc-status-${status}`}>
              {status === 'earned' ? 'EARNED' : status === 'in-progress' ? 'IN PROGRESS' : 'LOCKED'}
            </span>
          </div>

          <div className="fbc-emoji-area">
            {status === 'in-progress' && <div className="fbc-pulse-ring" />}
            {earned && (
              <div
                className="fbc-earned-burst"
                style={{ background: `radial-gradient(circle, rgba(${rgb},0.18) 0%, transparent 70%)` }}
              />
            )}
            <span className="fbc-emoji" role="img" aria-label={badge.name}>
              {isSecret ? '🔒' : (badge.emoji || '🏅')}
            </span>
          </div>

          <div className="fbc-front-body">
            <h4 className="fbc-name">{isSecret ? '???' : badge.name}</h4>
            <p className="fbc-desc">
              {isSecret
                ? 'Keep earning to reveal this secret badge.'
                : (badge.description?.split('.')[0] || badge.description)}
            </p>
          </div>

          <div className="fbc-meta-row">
            <span
              className="fbc-rarity"
              style={{ color: rarity.color, boxShadow: `0 0 8px ${rarity.glow}` }}
            >
              {rarity.label}
            </span>
            <span className="fbc-xp-badge" style={{ color: accent }}>{xpLabel}</span>
          </div>

          <div className="fbc-mini-progress">
            <motion.div
              className="fbc-mini-fill"
              initial={{ width: 0 }}
              whileInView={{ width: `${earned ? 100 : progress}%` }}
              viewport={{ once: true }}
              transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
              style={{
                background: earned
                  ? `linear-gradient(90deg, ${accent}, rgba(${rgb},0.5))`
                  : progress > 0 ? '#00f0ff' : 'rgba(255,255,255,0.08)',
              }}
            />
          </div>

          <div className="fbc-front-footer">
            {earned ? (
              <span className="fbc-footer-earned">
                ✓ Earned {earnedDate
                  ? new Date(earnedDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                  : 'recently'}
              </span>
            ) : status === 'in-progress' ? (
              <span className="fbc-footer-progress">{currentVal} / {conditionVal}</span>
            ) : (
              <span className="fbc-footer-locked">🔒 Locked</span>
            )}
            <span className="fbc-flip-hint">Details ↻</span>
          </div>
        </div>

        {/* ══ BACK FACE ═══════════════════════════════════════════════════ */}
        <div className="fbc-face fbc-back">
          <div
            className="fbc-back-glow"
            style={{
              background: `radial-gradient(ellipse at 50% 0%, rgba(${rgb},0.12) 0%, transparent 70%)`,
            }}
          />

          <div className="fbc-back-header">
            <span className="fbc-back-emoji">{isSecret ? '🔒' : (badge.emoji || '🏅')}</span>
            <div className="fbc-back-title-block">
              <span className="fbc-back-name">{isSecret ? '???' : badge.name}</span>
              <span className="fbc-rarity fbc-rarity-sm" style={{ color: rarity.color }}>
                {rarity.label}
              </span>
            </div>
          </div>

          <div className="fbc-back-divider" style={{ background: `rgba(${rgb},0.2)` }} />

          {!isSecret && <p className="fbc-back-desc">{badge.description}</p>}

          {!isSecret && (
            <div className="fbc-checklist">
              <div className="fbc-checklist-label">Requirement</div>
              <div className={`fbc-checklist-item ${earned ? 'fbc-check-done' : ''}`}>
                <span className="fbc-check-icon">{earned ? '✓' : progress > 0 ? '◐' : '○'}</span>
                <span className="fbc-check-text">{reqText}</span>
              </div>
            </div>
          )}

          {!isSecret && conditionVal > 0 && (
            <SegmentedProgressBar
              progress={earned ? 100 : progress}
              accent={accent}
              milestones={milestones}
              conditionValue={conditionVal}
              currentVal={earned ? conditionVal : currentVal}
            />
          )}

          <div
            className="fbc-back-xp"
            style={{
              borderColor: `rgba(${rgb},0.2)`,
              background:  `rgba(${rgb},0.06)`,
            }}
          >
            <span className="fbc-back-xp-label">XP Reward</span>
            <span className="fbc-back-xp-val" style={{ color: accent }}>{xpLabel}</span>
          </div>

          {earned ? (
            <div className="fbc-back-earned-row">
              <span style={{ color: accent }}>🏆</span>
              <span>
                Unlocked{' '}
                {earnedDate
                  ? new Date(earnedDate).toLocaleDateString('en-US', {
                      month: 'long', day: 'numeric', year: 'numeric',
                    })
                  : 'recently'}
              </span>
            </div>
          ) : (
            <button
              className="fbc-back-cta"
              style={{ borderColor: `rgba(${rgb},0.35)`, color: accent }}
              onClick={e => { e.stopPropagation(); onUnlockClick?.(badge); }}
              disabled={isSecret}
            >
              {isSecret ? '🔒 Keep grinding' : status === 'in-progress' ? '🔥 Keep going' : '🎯 Start earning'}
            </button>
          )}

          <span className="fbc-back-close-hint">Tap to flip back ↩</span>
        </div>
      </div>

      <AnimatePresence>
        {flipped && (
          <motion.div
            className="fbc-flip-border"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            style={{ '--card-accent-rgb': rgb } as React.CSSProperties}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
