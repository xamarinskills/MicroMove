import { useEffect, useRef, useState, useCallback } from 'react';
import './MusicWaveSlider.css';

interface Props {
  value: number;
  onChange: (val: number) => void;
  min?: number;
  max?: number;
}

const MAJOR_TICKS = [20, 30, 40, 50, 60, 75, 90];
const NOTE_CHARS = ['♪', '♫', '♬', '♩', '✦'];
const NUM_EQ_BARS = 50;

interface EqBar {
  currentHeight: number;
  targetHeight: number;
  phase: number;
}

interface Note {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  char: string;
  life: number;
  maxLife: number;
}

interface Orbiter {
  angle: number;
  speed: number;
  radius: number;
  size: number;
}

export default function MusicWaveSlider({
  value,
  onChange,
  min = 20,
  max = 90,
}: Props) {
  const sliderAreaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isDragging, setIsDragging] = useState(false);

  // Mutable refs for high-frequency canvas animation loop
  const animRef = useRef<number | null>(null);
  const stateRef = useRef({
    value,
    minVal: min,
    maxVal: max,
    targetFill: (value - min) / (max - min),
    currentFill: (value - min) / (max - min),
    targetX: 0,
    currentX: 0,
    targetScale: 1,
    currentScale: 1,
    velocityX: 0,
    isDragging: false,
    isHovering: false,
    lastX: 0,
    accentRgb: '200, 241, 53',
    accentHex: '#C8F135',
    isLight: false,
    pulseX: 0,
    pulseActive: false,
    pulseTime: 0,
    pulseBounced: false,
  });

  // Sync incoming props to ref
  useEffect(() => {
    stateRef.current.value = value;
    stateRef.current.minVal = min;
    stateRef.current.maxVal = max;
    const pct = (value - min) / (max - min);
    stateRef.current.targetFill = pct;
  }, [value, min, max]);

  // Read active theme & accent colors dynamically from DOM
  const updateColors = useCallback(() => {
    if (typeof window === 'undefined') return;
    const isLight = document.documentElement.classList.contains('light-theme') || document.documentElement.classList.contains('light');
    const cssAccent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    const cssAccentRgb = getComputedStyle(document.documentElement).getPropertyValue('--accent-rgb').trim();

    stateRef.current.isLight = isLight;
    stateRef.current.accentHex = cssAccent || '#C8F135';
    stateRef.current.accentRgb = cssAccentRgb || '200, 241, 53';
  }, []);

  // Equalizer & Orbiters state
  const eqBarsRef = useRef<EqBar[]>([]);
  const notesRef = useRef<Note[]>([]);
  const orbitersRef = useRef<Orbiter[]>([]);

  useEffect(() => {
    eqBarsRef.current = Array(NUM_EQ_BARS)
      .fill(0)
      .map(() => ({
        currentHeight: 0,
        targetHeight: 0,
        phase: Math.random() * Math.PI * 2,
      }));

    orbitersRef.current = Array(8)
      .fill(0)
      .map((_, i) => ({
        angle: (i / 8) * Math.PI * 2,
        speed: 0.01 + Math.random() * 0.02,
        radius: 18 + Math.random() * 6,
        size: 1.5 + Math.random(),
      }));
  }, []);

  // Value change helper
  const handleValueUpdate = useCallback(
    (newVal: number, agitate = false) => {
      const clamped = Math.max(min, Math.min(max, newVal));
      stateRef.current.value = clamped;
      const pct = (clamped - min) / (max - min);
      stateRef.current.targetFill = pct;

      if (canvasRef.current) {
        const CW = canvasRef.current.clientWidth;
        stateRef.current.targetX = pct * CW;
      }

      if (agitate) {
        stateRef.current.targetScale = 1.1;
        if (Math.abs(stateRef.current.velocityX) > 5 && !stateRef.current.pulseActive) {
          stateRef.current.pulseActive = true;
          stateRef.current.pulseX = 0;
          stateRef.current.pulseTime = 1.0;
          stateRef.current.pulseBounced = false;
        }
      }

      onChange(clamped);
    },
    [min, max, onChange]
  );

  // Main Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const sliderArea = sliderAreaRef.current;
    if (!canvas || !sliderArea) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let CW = 0;
    let CH = 0;
    let DPR = 1;

    const resize = () => {
      const rect = sliderArea.getBoundingClientRect();
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * DPR);
      canvas.height = Math.floor(rect.height * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      CW = rect.width;
      CH = rect.height;

      const pct = (stateRef.current.value - stateRef.current.minVal) / (stateRef.current.maxVal - stateRef.current.minVal);
      stateRef.current.targetX = pct * CW;
      stateRef.current.currentX = stateRef.current.targetX;
    };

    resize();
    window.addEventListener('resize', resize);

    let lastTime = 0;
    let idleTimer = 0;

    // Helper draw functions
    const updateEqualizer = (t: number) => {
      const energy = 0.2 + stateRef.current.currentFill * 0.8;
      const bars = eqBarsRef.current;
      for (let i = 0; i < NUM_EQ_BARS; i++) {
        const baseWave = Math.sin(t * 0.003 + bars[i].phase) * 0.5 + 0.5;
        const randomSpike = Math.random() * (stateRef.current.isDragging ? 0.8 : 0.2);
        bars[i].targetHeight = (baseWave * 0.6 + randomSpike * 0.4) * energy;
        if (stateRef.current.isDragging && Math.random() > 0.7) {
          bars[i].targetHeight = Math.random() * energy;
        }
        bars[i].currentHeight += (bars[i].targetHeight - bars[i].currentHeight) * 0.15;
      }
    };

    const drawEqualizer = () => {
      const barWidth = CW / NUM_EQ_BARS;
      const centerY = CH / 2;
      const bars = eqBarsRef.current;

      for (let i = 0; i < NUM_EQ_BARS; i++) {
        const bar = bars[i];
        const x = i * barWidth;
        const maxH = CH * 0.4;
        const h = Math.max(2, bar.currentHeight * maxH);

        const grad = ctx.createLinearGradient(0, centerY - h / 2, 0, centerY + h / 2);
        grad.addColorStop(0, `rgba(${stateRef.current.accentRgb}, 0)`);
        grad.addColorStop(0.5, `rgba(${stateRef.current.accentRgb}, 0.15)`);
        grad.addColorStop(1, `rgba(${stateRef.current.accentRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(x + barWidth * 0.2, centerY - h / 2, barWidth * 0.6, h);
      }
    };

    const drawWaveform = (t: number) => {
      const energy = 0.3 + stateRef.current.currentFill * 0.7;
      const centerY = CH / 2;
      const amp = 15 + 20 * energy;

      ctx.beginPath();
      ctx.moveTo(0, centerY);

      for (let x = 0; x <= CW; x += 4) {
        let y = Math.sin((x + t * 0.05) * 0.02) * amp;
        y += Math.sin((x + t * 0.03) * 0.05) * (amp * 0.5);

        const distToThumb = Math.abs(x - stateRef.current.currentX);
        const dragForce = stateRef.current.isDragging ? 15 : 5;
        const distortion = Math.exp(-distToThumb / 80) * dragForce * stateRef.current.velocityX * 0.5;
        y += distortion;

        if (stateRef.current.pulseActive) {
          const distToPulse = Math.abs(x - stateRef.current.pulseX);
          const pulseEffect = Math.exp(-distToPulse / 40) * 10 * stateRef.current.pulseTime;
          y += pulseEffect;
        }

        ctx.lineTo(x, centerY + y);
      }

      ctx.lineTo(CW, centerY);
      ctx.lineTo(0, centerY);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, 0, CW, 0);
      fillGrad.addColorStop(0, `rgba(${stateRef.current.accentRgb}, 0.1)`);
      fillGrad.addColorStop(Math.min(1, Math.max(0, stateRef.current.currentX / CW)), `rgba(${stateRef.current.accentRgb}, 0.4)`);
      fillGrad.addColorStop(1, `rgba(${stateRef.current.accentRgb}, 0.1)`);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Glowing stroke
      ctx.beginPath();
      for (let x = 0; x <= CW; x += 4) {
        let y = Math.sin((x + t * 0.05) * 0.02) * amp;
        y += Math.sin((x + t * 0.03) * 0.05) * (amp * 0.5);

        const distToThumb = Math.abs(x - stateRef.current.currentX);
        const dragForce = stateRef.current.isDragging ? 15 : 5;
        const distortion = Math.exp(-distToThumb / 80) * dragForce * stateRef.current.velocityX * 0.5;
        y += distortion;

        if (stateRef.current.pulseActive) {
          const distToPulse = Math.abs(x - stateRef.current.pulseX);
          const pulseEffect = Math.exp(-distToPulse / 40) * 10 * stateRef.current.pulseTime;
          y += pulseEffect;
        }

        if (x === 0) ctx.moveTo(x, centerY + y);
        else ctx.lineTo(x, centerY + y);
      }

      ctx.strokeStyle = `rgba(${stateRef.current.accentRgb}, 0.9)`;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = `rgba(${stateRef.current.accentRgb}, 0.8)`;
      ctx.shadowBlur = 15;
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    const updatePulse = () => {
      if (!stateRef.current.pulseActive) return;
      stateRef.current.pulseX += 8;
      stateRef.current.pulseTime -= 0.02;

      if (stateRef.current.pulseTime <= 0 || stateRef.current.pulseX > CW) {
        stateRef.current.pulseActive = false;
        stateRef.current.pulseTime = 0;
      }
    };

    const drawPulse = () => {
      if (!stateRef.current.pulseActive) return;
      const centerY = CH / 2;
      const pulseHeight = CH * 0.6 * stateRef.current.pulseTime;

      const grad = ctx.createLinearGradient(stateRef.current.pulseX - 20, 0, stateRef.current.pulseX + 20, 0);
      grad.addColorStop(0, `rgba(${stateRef.current.accentRgb}, 0)`);
      grad.addColorStop(0.5, `rgba(${stateRef.current.accentRgb}, ${stateRef.current.pulseTime * 0.6})`);
      grad.addColorStop(1, `rgba(${stateRef.current.accentRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(stateRef.current.pulseX - 20, centerY - pulseHeight / 2, 40, pulseHeight);

      if (Math.abs(stateRef.current.pulseX - stateRef.current.currentX) < 10 && !stateRef.current.pulseBounced) {
        stateRef.current.pulseBounced = true;
        stateRef.current.targetScale = 1.15;
        setTimeout(() => {
          stateRef.current.targetScale = stateRef.current.isDragging ? 1.1 : 1;
        }, 100);
      }
    };

    const spawnNote = () => {
      const energy = stateRef.current.currentFill;
      if (Math.random() > energy * 0.3) return;

      notesRef.current.push({
        x: stateRef.current.currentX + (Math.random() - 0.5) * 20,
        y: CH / 2 - 20,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.5 - Math.random() * 0.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.05,
        char: NOTE_CHARS[Math.floor(Math.random() * NOTE_CHARS.length)],
        life: 0,
        maxLife: 60 + Math.random() * 40,
      });
    };

    const updateNotes = () => {
      const notes = notesRef.current;
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i];
        n.life++;
        n.x += n.vx;
        n.y += n.vy;
        n.vy *= 0.99;
        n.rot += n.vrot;
        if (n.life >= n.maxLife) notes.splice(i, 1);
      }
    };

    const drawNotes = () => {
      for (const n of notesRef.current) {
        const alpha = Math.sin((n.life / n.maxLife) * Math.PI) * 0.8;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(n.rot);
        ctx.font = '14px serif';
        ctx.fillStyle = `rgba(${stateRef.current.accentRgb}, ${alpha})`;
        ctx.textAlign = 'center';
        ctx.fillText(n.char, 0, 0);
        ctx.restore();
      }
    };

    const drawThumb = (t: number) => {
      const x = stateRef.current.currentX;
      const y = CH / 2;
      const r = 20 * stateRef.current.currentScale;
      const energy = stateRef.current.currentFill;
      const isLight = stateRef.current.isLight;

      // Outer Glow
      ctx.save();
      const glowGrad = ctx.createRadialGradient(x, y, r, x, y, r * 3);
      glowGrad.addColorStop(0, `rgba(${stateRef.current.accentRgb}, ${0.3 + energy * 0.4})`);
      glowGrad.addColorStop(1, `rgba(${stateRef.current.accentRgb}, 0)`);
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Orbiting Particles
      ctx.save();
      for (const o of orbitersRef.current) {
        o.angle += o.speed * (1 + energy);
        const ox = x + Math.cos(o.angle) * o.radius * stateRef.current.currentScale;
        const oy = y + Math.sin(o.angle) * (o.radius * 0.4) * stateRef.current.currentScale;

        ctx.beginPath();
        ctx.arc(ox, oy, o.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${stateRef.current.accentRgb}, 0.8)`;
        ctx.shadowColor = `rgba(${stateRef.current.accentRgb}, 1)`;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();

      // Glass Sphere Body
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);

      const glassGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      glassGrad.addColorStop(0, isLight ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.2)');
      glassGrad.addColorStop(0.5, isLight ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.05)');
      glassGrad.addColorStop(1, isLight ? 'rgba(200,200,200,0.6)' : 'rgba(0,0,0,0.5)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Inner Neon Ring
      ctx.strokeStyle = `rgba(${stateRef.current.accentRgb}, ${0.8 + energy * 0.2})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = `rgba(${stateRef.current.accentRgb}, 1)`;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Inner Wave Energy
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r * 0.65, 0, Math.PI * 2);
      ctx.clip();

      ctx.beginPath();
      for (let i = -r; i <= r; i += 2) {
        const wy = Math.sin((i + t * 0.1) * 0.2) * (5 * energy);
        if (i === -r) ctx.moveTo(x + i, y + wy);
        else ctx.lineTo(x + i, y + wy);
      }
      ctx.strokeStyle = `rgba(${stateRef.current.accentRgb}, 0.9)`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();

      // Outer Glass Rim
      ctx.strokeStyle = isLight ? 'rgba(15,23,42,0.3)' : 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      // Specular Highlight
      ctx.beginPath();
      ctx.ellipse(x - r * 0.4, y - r * 0.4, r * 0.3, r * 0.15, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fill();

      ctx.restore();
    };

    const render = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      updateColors();

      // Smooth physics
      const s = stateRef.current;
      s.currentFill += (s.targetFill - s.currentFill) * 0.15;
      s.currentX += (s.targetX - s.currentX) * 0.25;
      s.currentScale += (s.targetScale - s.currentScale) * 0.15;
      s.velocityX *= 0.9;

      idleTimer += dt;
      if (idleTimer > 2000 && !s.pulseActive) {
        idleTimer = 0;
        s.pulseActive = true;
        s.pulseX = 0;
        s.pulseTime = 0.5;
        s.pulseBounced = false;
      }

      if (Math.random() > 0.9) spawnNote();

      updateEqualizer(now);
      updatePulse();
      updateNotes();

      ctx.clearRect(0, 0, CW, CH);

      drawEqualizer();
      drawWaveform(now);
      drawPulse();
      drawNotes();
      drawThumb(now);

      animRef.current = requestAnimationFrame(render);
    };

    animRef.current = requestAnimationFrame(render);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      window.removeEventListener('resize', resize);
    };
  }, [updateColors]);

  // Pointer Drag Handlers
  const dragStartRef = useRef<{ clientX: number; val: number }>({ clientX: 0, val: value });

  const onPointerDown = (e: React.PointerEvent) => {
    stateRef.current.isDragging = true;
    setIsDragging(true);
    dragStartRef.current = { clientX: e.clientX, val: stateRef.current.value };
    stateRef.current.lastX = e.clientX;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!stateRef.current.isDragging || !canvasRef.current) return;
    const CW = canvasRef.current.clientWidth;
    const dx = e.clientX - dragStartRef.current.clientX;
    const currentDX = e.clientX - stateRef.current.lastX;
    stateRef.current.velocityX = currentDX;
    stateRef.current.lastX = e.clientX;

    const percentChange = dx / CW;
    const newVal = dragStartRef.current.val + percentChange * (max - min);

    handleValueUpdate(newVal, true);
  };

  const onPointerUp = () => {
    if (stateRef.current.isDragging) {
      stateRef.current.isDragging = false;
      setIsDragging(false);
      stateRef.current.targetScale = 1;
      stateRef.current.velocityX = 0;
    }
  };

  // Keyboard navigation
  const onKeyDown = (e: React.KeyboardEvent) => {
    let delta = 0;
    if (e.key === 'ArrowLeft') delta = e.shiftKey ? -10 : -1;
    else if (e.key === 'ArrowRight') delta = e.shiftKey ? 10 : 1;
    if (delta !== 0) {
      handleValueUpdate(stateRef.current.value + delta, true);
      e.preventDefault();
    }
  };

  return (
    <div className="music-wave-slider-container">
      {/* Value Display */}
      <div className="flex items-baseline justify-end mb-4">
        <div className="music-wave-value-display">
          <span className="display-font text-[var(--accent)]" style={{ fontSize: 32 }}>
            ♫
          </span>
          <span className="display-font music-wave-value-number" style={{ fontSize: 48 }}>
            {Math.round(value)}
          </span>
          <span className="display-font text-[var(--muted)]" style={{ fontSize: 20 }}>
            Minutes
          </span>
        </div>
      </div>

      {/* Interactive Waveform Slider Area */}
      <div
        ref={sliderAreaRef}
        className={`wave-slider-area ${isDragging ? 'dragging' : ''}`}
        tabIndex={0}
        role="slider"
        aria-label="Break interval in minutes"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={Math.round(value)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerEnter={() => {
          stateRef.current.isHovering = true;
          stateRef.current.targetScale = 1.1;
        }}
        onPointerLeave={() => {
          stateRef.current.isHovering = false;
          if (!stateRef.current.isDragging) stateRef.current.targetScale = 1;
        }}
        onKeyDown={onKeyDown}
      >
        <canvas ref={canvasRef} />
      </div>

      {/* Ticks Row */}
      <div className="music-wave-ticks-row">
        {Array.from({ length: max - min + 1 }, (_, idx) => {
          const tickVal = min + idx;
          const isMajor = MAJOR_TICKS.includes(tickVal);
          const pct = ((tickVal - min) / (max - min)) * 100;
          const isActive = tickVal <= value;

          return (
            <div
              key={tickVal}
              className={`music-wave-tick ${isMajor ? 'major' : 'minor'} ${isActive ? 'active' : ''}`}
              style={{ left: `${pct}%` }}
            >
              <div className="music-wave-tick-line" />
              {isMajor && <div className="music-wave-tick-label">{tickVal}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
