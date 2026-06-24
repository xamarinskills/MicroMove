import React, { useEffect, useState, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const KPIS = [
  {
    targetNum: 50,
    suffix: '+',
    label: 'Micro-Exercises',
    desc: 'Targeted physical corrections'
  },
  {
    targetNum: 90,
    suffix: 's',
    label: 'Per Break',
    desc: 'Desk-safe therapeutic routine'
  },
  {
    targetNum: 50,
    suffix: '%',
    label: 'Less Pain Reported',
    desc: 'Clinical outcome surveys'
  },
  {
    targetNum: 0,
    suffix: '$',
    label: 'To Start',
    desc: 'Free tier for desk warriors'
  }
];

export default function KpiGrid() {
  const gridRef = useRef(null);
  const cardRefs = useRef([]);
  const [counts, setCounts] = useState([0, 0, 0, 0]);

  // Handle count-up animation on scroll entrance
  useEffect(() => {
    if (!gridRef.current) return;

    ScrollTrigger.create({
      trigger: gridRef.current,
      start: "top 80%",
      onEnter: () => {
        // Animate count-up using GSAP
        const obj = { val0: 0, val1: 0, val2: 0, val3: 0 };
        gsap.to(obj, {
          val0: KPIS[0].targetNum,
          val1: KPIS[1].targetNum,
          val2: KPIS[2].targetNum,
          val3: KPIS[3].targetNum,
          duration: 2,
          ease: "power2.out",
          onUpdate: () => {
            setCounts([
              Math.floor(obj.val0),
              Math.floor(obj.val1),
              Math.floor(obj.val2),
              Math.floor(obj.val3)
            ]);
          }
        });

        // Staggered entrance animation for cards
        gsap.fromTo(cardRefs.current, 
          { opacity: 0, y: 40, scale: 0.95 },
          { opacity: 1, y: 0, scale: 1.0, duration: 0.8, stagger: 0.15, ease: "power2.out" }
        );
      }
    });

    return () => {
      ScrollTrigger.getAll().forEach(t => t.kill());
    };
  }, []);

  // Mouse coordinate glow tracking
  const handleMouseMove = (e, index) => {
    const card = cardRefs.current[index];
    if (!card) return;
    
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left; // x coordinate relative to card
    const y = e.clientY - rect.top;  // y coordinate relative to card
    
    card.style.setProperty('--mouse-x', `${x}px`);
    card.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <section className="kpi-section">
      <div className="section-label">
        <div className="section-label-line" />
        <span>System Metrics</span>
      </div>
      <h2 className="kpi-main-title">
        Engineered for<br />
        <span className="accent-lime">measurable recovery.</span>
      </h2>

      <div ref={gridRef} className="kpi-grid-container">
        {KPIS.map((kpi, idx) => (
          <div
            key={idx}
            ref={el => cardRefs.current[idx] = el}
            className={`kpi-glass-card float-card-delay-${idx}`}
            onMouseMove={(e) => handleMouseMove(e, idx)}
            style={{ opacity: 0 }} // Starts hidden for entrance trigger
          >
            {/* Aurora border glow effect mask */}
            <div className="kpi-card-glow-border" />
            
            <div className="kpi-card-content">
              <div className="kpi-num">
                {kpi.suffix === '$' ? `${kpi.suffix}${counts[idx]}` : `${counts[idx]}${kpi.suffix}`}
              </div>
              <div className="kpi-divider" />
              <div className="kpi-label">{kpi.label}</div>
              <div className="kpi-desc">{kpi.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
