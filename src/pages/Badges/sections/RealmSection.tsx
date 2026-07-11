import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import StarfieldCanvas from '../components/StarfieldCanvas';
import type { BadgeCatalogueItem } from '../../../hooks/useBadges';

interface CategoryMeta {
  label: string;
  emoji: string;
  accent_color?: string;
}

interface Props {
  categories: CategoryMeta[];
  catalogue: BadgeCatalogueItem[];
  isEarned: (id: string) => boolean;
  getProgress: (id: string) => number;
  reduceMotion: boolean;
}

const REALM_META: Record<string, { color: string; tagline: string }> = {
  Consistency:  { color: '#c8ff00', tagline: 'Dynamic rotating structures' },
  Hydration:    { color: '#00f0ff', tagline: 'Interactive fluid waves' },
  'Eye Care':   { color: '#a78bfa', tagline: 'Focus & clarity patterns' },
  Eyecare:      { color: '#a78bfa', tagline: 'Focus & clarity patterns' },
  Exercises:    { color: '#ff6b35', tagline: 'Pulsing motion energy' },
  Streaks:      { color: '#ff6b35', tagline: 'Thermal sparks & trails' },
  Milestones:   { color: '#fbbf24', tagline: 'Beaming volumetric rays' },
  Milestone:    { color: '#fbbf24', tagline: 'Beaming volumetric rays' },
};

function getRealmMeta(label: string) {
  return REALM_META[label] || { color: '#c8ff00', tagline: 'Unique cosmic environment' };
}

function getFeaturedBadge(label: string, catalogue: BadgeCatalogueItem[], isEarned: (id: string) => boolean, getProgress: (id: string) => number): BadgeCatalogueItem | null {
  const catBadges = catalogue.filter(b => {
    const bl = (b.category_label || b.category || '').toLowerCase();
    return bl === label.toLowerCase();
  });

  // Highest-progress unearned
  const inProg = catBadges
    .filter(b => !isEarned(b.id) && getProgress(b.id) > 0)
    .sort((a, b) => getProgress(b.id) - getProgress(a.id))[0];
  if (inProg) return inProg;

  // First unearned
  const locked = catBadges.find(b => !isEarned(b.id));
  if (locked) return locked;

  return catBadges[0] || null;
}

export default function RealmSection({ categories, catalogue, isEarned, getProgress, reduceMotion }: Props) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (reduceMotion || !sectionRef.current) return;
    const cards = sectionRef.current.querySelectorAll('.realm-flip-card');
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.batch(cards, {
        onEnter: elements => {
          gsap.fromTo(elements, { opacity: 0, scale: 0.88, y: 30 }, {
            opacity: 1, scale: 1, y: 0,
            duration: 0.65, stagger: 0.12, ease: 'power3.out', overwrite: 'auto',
          });
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [categories, reduceMotion]);

  const toggleFlip = (label: string) => {
    setFlippedCards(prev => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  };

  const displayCategories = categories.slice(0, 6);

  return (
    <div ref={sectionRef} className="cin-section realm-section">
      {/* Floating particle canvas background */}
      <StarfieldCanvas particleCount={40} reduceMotion={reduceMotion} className="realm-canvas" />

      <div className="realm-content">
        <div className="cin-section-header">
          <div className="cin-section-eyebrow">The Category Realms</div>
          <h2 className="cin-section-title">Explore Your Domains</h2>
          <p className="cin-section-sub">
            Each category holds a unique cosmic environment. Click a card to reveal unlock criteria.
          </p>
        </div>

        <div className="realm-cards-grid">
          {displayCategories.map(cat => {
            const meta = getRealmMeta(cat.label);
            const featured = getFeaturedBadge(cat.label, catalogue, isEarned, getProgress);
            const isFlipped = flippedCards.has(cat.label);

            return (
              <div
                key={cat.label}
                className={`realm-flip-card ${isFlipped ? 'flipped' : ''}`}
                onClick={() => toggleFlip(cat.label)}
                role="button"
                tabIndex={0}
                onKeyDown={e => e.key === 'Enter' && toggleFlip(cat.label)}
                style={{ '--realm-color': meta.color } as React.CSSProperties}
              >
                <div className="realm-flip-inner">
                  {/* Front */}
                  <div className="realm-flip-front">
                    <div
                      className="realm-card-glow"
                      style={{ background: `radial-gradient(circle at 50% 0, ${meta.color}22 0%, transparent 70%)` }}
                    />
                    <span className="realm-card-icon">{cat.emoji}</span>
                    <div>
                      <h4 className="realm-card-title">{cat.label} Realm</h4>
                      <p className="realm-card-tagline">{meta.tagline}</p>
                    </div>
                    <div className="realm-flip-hint">Click to explore →</div>
                  </div>

                  {/* Back */}
                  <div className="realm-flip-back">
                    <div className="realm-back-label">Unlock Target</div>
                    {featured ? (
                      <>
                        <div className="realm-back-badge-name" style={{ color: meta.color }}>
                          {featured.emoji} {featured.name}
                        </div>
                        <p className="realm-back-desc">{featured.description}</p>
                        {getProgress(featured.id) > 0 && (
                          <div className="realm-back-prog">
                            <div className="realm-back-prog-bar">
                              <div
                                className="realm-back-prog-fill"
                                style={{ width: `${getProgress(featured.id)}%`, background: meta.color }}
                              />
                            </div>
                            <span>{getProgress(featured.id)}% complete</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <p className="realm-back-desc">All badges in this realm earned! 🎉</p>
                    )}
                    <div className="realm-flip-hint">Click to return ↩</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
