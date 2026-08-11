import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BadgeHexCard from '../components/BadgeHexCard';
import type { BadgeCatalogueItem, UserBadgeEarned, UserBadgeInProgress } from '../../../hooks/useBadges';

interface SpotlightBadge {
  badge: BadgeCatalogueItem;
  status: 'earned' | 'in-progress' | 'locked';
  pct: number;
  earnedAt?: string;
  progressLabel: string;
}

interface Props {
  spotlightBadges: SpotlightBadge[];
  reduceMotion: boolean;
  onBadgeClick: (badge: BadgeCatalogueItem) => void;
}

function getProgressLabel(badge: BadgeCatalogueItem, pct: number, status: string): string {
  if (status === 'earned') return 'Completed';
  const val = badge.condition_value || 0;
  const current = Math.round((pct / 100) * val);
  if (val > 0) return `${current} / ${val}`;
  return `${pct}%`;
}

export function buildSpotlightBadges(
  catalogue: BadgeCatalogueItem[],
  earned: UserBadgeEarned[],
  inProgress: UserBadgeInProgress[],
  isEarned: (id: string) => boolean,
  getProgress: (id: string) => number,
  getEarnedDate: (id: string) => string | null,
): SpotlightBadge[] {
  const result: SpotlightBadge[] = [];

  // Last 3 earned (most recent first)
  const sortedEarned = [...earned]
    .sort((a, b) => new Date(b.earned_at).getTime() - new Date(a.earned_at).getTime())
    .slice(0, 3);

  for (const e of sortedEarned) {
    const badge = catalogue.find(b => b.id === e.badge_id || b.id === e.id);
    if (badge) {
      result.push({ badge, status: 'earned', pct: 100, earnedAt: e.earned_at, progressLabel: 'Completed' });
    }
  }

  // Top 2 in-progress by pct
  const sortedInProg = [...inProgress]
    .sort((a, b) => b.progress_pct - a.progress_pct)
    .slice(0, 2);

  for (const p of sortedInProg) {
    const badge = catalogue.find(b => b.id === p.badge_id || b.id === p.id);
    if (badge && !isEarned(badge.id)) {
      const pct = p.progress_pct;
      result.push({
        badge,
        status: 'in-progress',
        pct,
        progressLabel: getProgressLabel(badge, pct, 'in-progress'),
      });
    }
  }

  // Fill up to 5 from catalogue if needed
  if (result.length < 4) {
    for (const badge of catalogue) {
      if (result.length >= 5) break;
      if (!result.find(r => r.badge.id === badge.id)) {
        const status = isEarned(badge.id) ? 'earned' : getProgress(badge.id) > 0 ? 'in-progress' : 'locked';
        const pct = status === 'earned' ? 100 : getProgress(badge.id);
        const earnedAt = getEarnedDate(badge.id) ?? undefined;
        result.push({
          badge, status, pct, earnedAt,
          progressLabel: getProgressLabel(badge, pct, status),
        });
      }
    }
  }

  return result.slice(0, 5);
}

export default function SpotlightSection({ spotlightBadges, reduceMotion, onBadgeClick }: Props) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduceMotion || !sectionRef.current) return;

    const cards = rowRef.current?.querySelectorAll('.spotlight-card');
    if (!cards?.length) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.batch(cards, {
        onEnter: elements => {
          gsap.fromTo(elements, { opacity: 0, y: 60, scale: 0.92 }, {
            opacity: 1, y: 0, scale: 1,
            duration: 0.8, stagger: 0.14, ease: 'power3.out', overwrite: 'auto',
          });

          elements.forEach(el => {
            const fill = el.querySelector('.spl-prog-fill') as HTMLElement | null;
            if (fill) {
              const target = fill.dataset.target || '0';
              fill.style.width = '0%';
              gsap.to(fill, { width: `${target}%`, duration: 1.5, ease: 'power3.out', delay: 0.3 });
            }
          });
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [spotlightBadges, reduceMotion]);

  const handleTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const angleX = (rect.height / 2 - y) / 12;
    const angleY = (x - rect.width / 2) / 12;
    card.style.transform = `perspective(800px) rotateX(${angleX}deg) rotateY(${angleY}deg) scale(1.02)`;
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  const handleTiltLeave = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.transform = 'perspective(800px) rotateX(0deg) rotateY(0deg) scale(1)';
  };

  const accentForStatus = (status: string) => {
    if (status === 'earned') return 'var(--accent, #84cc16)';
    if (status === 'in-progress') return 'var(--accent2, #00f0ff)';
    return 'rgba(148, 163, 184, 0.2)';
  };

  const pillStyle = (status: string): React.CSSProperties => {
    if (status === 'earned') return { background: 'rgba(var(--accent-rgb, 132, 204, 22), 0.12)', color: 'var(--accent, #84cc16)' };
    if (status === 'in-progress') return { background: 'rgba(14, 165, 233, 0.12)', color: 'var(--accent2, #0ea5e9)' };
    return { background: 'rgba(100, 116, 139, 0.12)', color: 'var(--muted, #64748b)' };
  };

  const pillLabel = (status: string) => {
    if (status === 'earned') return 'Earned';
    if (status === 'in-progress') return 'In Progress';
    return 'Locked';
  };

  return (
    <div ref={sectionRef} className="cin-section spotlight-section">
      <div className="cin-section-header">
        <div className="cin-section-eyebrow">Featured Spotlight</div>
        <h2 className="cin-section-title">Your Active Achievements</h2>
        <p className="cin-section-sub">Highlights of your most recent and in-progress badges</p>
      </div>

      <div ref={rowRef} className="spotlight-scroll-row">
        {spotlightBadges.map(({ badge, status, pct, earnedAt, progressLabel }) => {
          const accent = accentForStatus(status);
          const catLabel = (badge.category_label || badge.category || 'Badge').toUpperCase();

          return (
            <div
              key={badge.id}
              className={`spotlight-card cin-glass-card ${status}`}
              style={{ '--card-accent': accent, willChange: 'transform' } as React.CSSProperties}
              onMouseMove={handleTiltMove}
              onMouseLeave={handleTiltLeave}
              onClick={() => onBadgeClick(badge)}
              role="button"
              tabIndex={0}
            >
              {/* Hex icon */}
              <div className="spotlight-hex-area">
                <BadgeHexCard
                  icon={status === 'locked' ? '🔒' : (badge.emoji || '🏅')}
                  size={72}
                  glowColor={accent}
                  opacity={status === 'locked' ? 0.35 : 1}
                />
              </div>

              {/* Info */}
              <div className="spotlight-info">
                <div className="spotlight-meta">
                  <span className="spotlight-cat">{catLabel}</span>
                  <span className="spotlight-pill" style={pillStyle(status)}>
                    {pillLabel(status)}
                  </span>
                </div>
                <h3 className="spotlight-badge-name">{badge.name}</h3>
                <p className="spotlight-badge-desc">{badge.description}</p>

                {/* Progress bar */}
                <div className="spotlight-prog-wrap">
                  <div className="spotlight-prog-bar">
                    <div
                      className="spl-prog-fill"
                      data-target={pct}
                      style={{
                        width: '0%',
                        background: accent,
                      }}
                    />
                  </div>
                  <div className="spotlight-prog-labels">
                    <span>{earnedAt && status === 'earned'
                      ? `Earned ${new Date(earnedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                      : progressLabel}</span>
                    <span>{pct}%</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
