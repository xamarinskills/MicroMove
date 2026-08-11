import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import DonutChart from '../components/DonutChart';

interface Props {
  totalEarned: number;
  inProgressCount: number;
  totalCatalogue: number;
  totalPoints: number;
  currentStreak: number;
  longestStreak: number;
  reduceMotion: boolean;
}

export default function LegacySection({
  totalEarned, inProgressCount, totalCatalogue, totalPoints, currentStreak, longestStreak, reduceMotion,
}: Props) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const shareBtnRef = useRef<HTMLButtonElement>(null);
  const exportWrapRef = useRef<HTMLDivElement>(null);
  const shareWrapRef = useRef<HTMLDivElement>(null);
  const [donutTriggered, setDonutTriggered] = useState(false);

  const locked = Math.max(0, totalCatalogue - totalEarned - inProgressCount);

  const rings = [
    { radius: 130, strokeWidth: 14, pct: totalCatalogue > 0 ? totalEarned / totalCatalogue : 0, color: 'var(--accent, #c8ff00)', label: 'Earned', count: totalEarned },
    { radius: 108, strokeWidth: 10, pct: totalCatalogue > 0 ? inProgressCount / totalCatalogue : 0, color: 'var(--accent2, #00f0ff)', label: 'In Progress', count: inProgressCount },
    { radius: 90,  strokeWidth: 8,  pct: totalCatalogue > 0 ? locked / totalCatalogue : 0,         color: 'rgba(148, 163, 184, 0.25)', label: 'Locked', count: locked },
  ];

  // Trigger donut animation on scroll enter
  useEffect(() => {
    if (!sectionRef.current) return;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: sectionRef.current!,
        start: 'top 72%',
        onEnter: () => setDonutTriggered(true),
      });
    }, sectionRef);
    return () => ctx.revert();
  }, []);

  // Magnetic button effect
  useEffect(() => {
    if (reduceMotion) return;

    const pairs = [
      { wrap: exportWrapRef.current, btn: exportBtnRef.current },
      { wrap: shareWrapRef.current, btn: shareBtnRef.current },
    ];

    const cleanups: (() => void)[] = [];

    pairs.forEach(({ wrap, btn }) => {
      if (!wrap || !btn) return;

      const onMove = (e: MouseEvent) => {
        const r = wrap.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        gsap.to(btn, { x: x * 0.35, y: y * 0.35, duration: 0.35, ease: 'power2.out' });
      };
      const onLeave = () => {
        gsap.to(btn, { x: 0, y: 0, duration: 0.45, ease: 'power3.out' });
      };

      wrap.addEventListener('mousemove', onMove);
      wrap.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        wrap.removeEventListener('mousemove', onMove);
        wrap.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach(fn => fn());
  }, [reduceMotion]);

  const handleExport = () => window.print();
  const handleShare = () => {
    navigator.clipboard?.writeText(
      `I've earned ${totalEarned} badges and ${totalPoints} XP on MicroMove! 💪 #MicroMove`
    ).catch(() => {});
  };

  const hudStats = [
    { label: 'Earned', value: totalEarned, color: 'var(--accent, #c8ff00)', suffix: '' },
    { label: 'In Progress', value: inProgressCount, color: 'var(--accent2, #00f0ff)', suffix: '' },
    { label: 'Locked', value: locked, color: 'var(--muted, #64748b)', suffix: '' },
    { label: 'Total XP', value: totalPoints, color: 'var(--accent4, #fbbf24)', suffix: ' XP' },
    { label: 'Current Streak', value: currentStreak, color: '#ff6b35', suffix: 'd' },
    { label: 'Best Streak', value: longestStreak, color: '#ff6b35', suffix: 'd' },
  ];

  return (
    <div ref={sectionRef} className="cin-section legacy-section">
      {/* Aurora background */}
      <div className="legacy-aurora" />

      <div className="legacy-content">
        {/* Left: Donut chart */}
        <div className="legacy-chart-area">
          <DonutChart
            rings={rings}
            centerCount={totalCatalogue}
            centerLabel="Total Badges"
            size={300}
            triggered={donutTriggered}
          />
        </div>

        {/* Right: Stats + actions */}
        <div className="legacy-right">
          <div className="cin-section-eyebrow" style={{ textAlign: 'left', marginBottom: 8 }}>Your Legacy</div>
          <h2 className="cin-section-title" style={{ textAlign: 'left', fontSize: '2rem', marginBottom: 24 }}>
            Achievement Summary
          </h2>

          {/* HUD stats */}
          <div className="legacy-hud-grid">
            {hudStats.map(stat => (
              <div key={stat.label} className="legacy-hud-item">
                <span className="legacy-hud-val" style={{ color: stat.color }}>
                  {stat.value}{stat.suffix}
                </span>
                <span className="legacy-hud-lbl">{stat.label}</span>
              </div>
            ))}
          </div>

          {/* Magnetic action buttons */}
          <div className="legacy-btn-group">
            <div ref={exportWrapRef} className="magnetic-wrap">
              <button ref={exportBtnRef} className="legacy-btn legacy-btn-primary" onClick={handleExport}>
                📥 Export Report
              </button>
            </div>
            <div ref={shareWrapRef} className="magnetic-wrap">
              <button ref={shareBtnRef} className="legacy-btn legacy-btn-secondary" onClick={handleShare}>
                🔗 Share Legacy
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
