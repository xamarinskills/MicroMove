import { useEffect, useRef } from 'react';

interface Props {
  pct: number; // 0 to 100
  isDragging?: boolean;
}

function resolveCssColor(cssVarName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback;
  try {
    const temp = document.createElement('div');
    temp.style.color = `var(${cssVarName}, ${fallback})`;
    document.body.appendChild(temp);
    const color = getComputedStyle(temp).color;
    document.body.removeChild(temp);
    return color || fallback;
  } catch {
    return fallback;
  }
}

export default function TeacupThumb({ pct, isDragging }: Props) {
  const liquidCanvasRef = useRef<HTMLCanvasElement>(null);
  const steamCanvasRef = useRef<HTMLCanvasElement>(null);

  // Animated liquid surface & fill
  useEffect(() => {
    const canvas = liquidCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let waveOffset = 0;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      waveOffset += 0.06;

      // Cup geometry coordinates matching SVG (scaled 136x144 viewBox)
      const minY = 42;
      const maxY = 112;
      const fillY = maxY - ((maxY - minY) * Math.min(Math.max(pct, 0), 100)) / 100;

      ctx.save();
      // Clip liquid inside cup body path (matching SVG path)
      ctx.beginPath();
      ctx.moveTo(18, 36);
      ctx.quadraticCurveTo(20, 102, 34, 112);
      ctx.quadraticCurveTo(40, 118, 60, 118);
      ctx.quadraticCurveTo(80, 118, 86, 112);
      ctx.quadraticCurveTo(100, 102, 102, 36);
      ctx.closePath();
      ctx.clip();

      // Liquid gradient with Green Tea accent fallback
      const accentColor = resolveCssColor('--accent', '#C8F135');

      const grad = ctx.createLinearGradient(0, fillY, 0, 118);
      grad.addColorStop(0, accentColor);
      grad.addColorStop(0.5, '#84CC16');
      grad.addColorStop(1, '#3F6212');

      // Draw liquid body with wave on top
      ctx.beginPath();
      ctx.moveTo(10, 120);
      ctx.lineTo(10, fillY);

      const amplitude = 2.5;
      const frequency = 0.08;
      for (let x = 10; x <= 126; x += 2) {
        const y = fillY + Math.sin(x * frequency + waveOffset) * amplitude;
        ctx.lineTo(x, y);
      }

      ctx.lineTo(126, 120);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.85;
      ctx.fill();

      // Liquid surface shimmer line
      const isLight = document.documentElement.classList.contains('light-theme');
      ctx.beginPath();
      for (let x = 10; x <= 126; x += 2) {
        const y = fillY + Math.sin(x * frequency + waveOffset) * amplitude;
        if (x === 10) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = isLight ? 'rgba(15, 23, 42, 0.4)' : '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.9;
      ctx.stroke();

      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [pct]);

  // Rising steam animation
  useEffect(() => {
    const canvas = steamCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    interface SteamParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      alpha: number;
      maxAlpha: number;
      life: number;
      maxLife: number;
    }

    const particles: SteamParticle[] = [];

    const createParticle = (): SteamParticle => ({
      x: 60 + (Math.random() * 30 - 15),
      y: 34,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(Math.random() * 0.6 + 0.5),
      radius: Math.random() * 4 + 3,
      alpha: 0,
      maxAlpha: Math.random() * 0.35 + 0.15,
      life: 0,
      maxLife: Math.random() * 60 + 50,
    });

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const isLight = document.documentElement.classList.contains('light-theme');

      if (Math.random() < 0.25 && particles.length < 15) {
        particles.push(createParticle());
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        p.y += p.vy;
        p.x += Math.sin(p.life * 0.08) * 0.5 + p.vx;

        const progress = p.life / p.maxLife;
        if (progress < 0.3) {
          p.alpha = (progress / 0.3) * p.maxAlpha;
        } else {
          p.alpha = (1 - (progress - 0.3) / 0.7) * p.maxAlpha;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (1 + progress * 0.6), 0, Math.PI * 2);
        ctx.fillStyle = isLight
          ? `rgba(100, 116, 139, ${Math.max(0, p.alpha * 1.2)})`
          : `rgba(255, 255, 255, ${Math.max(0, p.alpha)})`;
        ctx.shadowColor = isLight ? 'rgba(100, 116, 139, 0.3)' : 'rgba(255, 255, 255, 0.4)';
        ctx.shadowBlur = 4;
        ctx.fill();

        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, []);

  const currentValue = Math.round(20 + (Math.max(0, Math.min(100, pct)) / 100) * 70);

  return (
    <div
      className={`teacup-thumb ${isDragging ? 'dragging' : ''}`}
      style={{ left: `${pct}%` }}
      id="teacupThumb"
      role="slider"
      tabIndex={0}
      aria-label="Break interval slider"
      aria-valuenow={currentValue}
      aria-valuemin={20}
      aria-valuemax={90}
      aria-valuetext={`${currentValue} minutes`}
    >
      {/* Draggable grip indicator affordance (Issue 9) */}
      <div
        className="thumb-grip-handle"
        style={{
          position: 'absolute',
          bottom: '-6px',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '48px',
          height: '14px',
          borderRadius: '100px',
          background: 'rgba(200, 241, 53, 0.18)',
          border: '1.5px solid var(--accent, #C8F135)',
          boxShadow: isDragging ? '0 0 10px rgba(200, 241, 53, 0.5)' : '0 2px 6px rgba(0,0,0,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '3px',
          zIndex: 4,
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      >
        <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--accent, #C8F135)' }} />
        <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--accent, #C8F135)' }} />
        <span style={{ width: '3px', height: '3px', borderRadius: '50%', background: 'var(--accent, #C8F135)' }} />
      </div>

      {/* Canvas Layers inside Thumb */}
      <canvas ref={liquidCanvasRef} className="liquid-canvas" width={136} height={144} />
      <canvas ref={steamCanvasRef} className="steam-canvas" width={136} height={144} />

      {/* SVG Glass Shell (Iconic ☕ Teacup Silhouette) */}
      <svg className="svg-cup-layer" viewBox="0 0 136 144" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
            <stop offset="20%" stopColor="#FFFFFF" stopOpacity="0.08" />
            <stop offset="80%" stopColor="#FFFFFF" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.35" />
          </linearGradient>

          <linearGradient id="rimGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#C8F135" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.9" />
          </linearGradient>

          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Saucer Plate Base */}
        <ellipse cx="60" cy="126" rx="42" ry="6" fill="rgba(255, 255, 255, 0.08)" stroke="rgba(255, 255, 255, 0.25)" strokeWidth="1.5" />
        <ellipse cx="60" cy="126" rx="26" ry="3" fill="rgba(0, 0, 0, 0.4)" />

        {/* Glass Outer Teacup Body (Iconic flared ☕ cup geometry) */}
        <path
          d="M 18 36 Q 20 102, 34 112 Q 40 118, 60 118 Q 80 118, 86 112 Q 100 102, 102 36 Z"
          fill="url(#glassGrad)"
          stroke="rgba(255, 255, 255, 0.3)"
          strokeWidth="2"
        />

        {/* Teacup Curved Handle */}
        <path
          d="M 100 48 C 128 48, 128 98, 92 102"
          fill="none"
          stroke="rgba(255, 255, 255, 0.35)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M 100 51 C 122 51, 122 95, 92 99"
          fill="none"
          stroke="rgba(11, 14, 20, 0.9)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Flared Top Rim Oval */}
        <ellipse cx="60" cy="36" rx="42" ry="8" fill="rgba(255,255,255,0.06)" stroke="url(#rimGrad)" strokeWidth="1.8" filter="url(#glow)" />
        <ellipse cx="60" cy="36" rx="36" ry="5" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1" />

        {/* High-Gloss Refraction Highlights */}
        <path d="M 23 46 Q 24 85, 36 108" fill="none" stroke="rgba(255, 255, 255, 0.5)" strokeWidth="2" strokeLinecap="round" />
        <path d="M 97 46 Q 96 85, 84 108" fill="none" stroke="rgba(255, 255, 255, 0.18)" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </div>
  );
}
