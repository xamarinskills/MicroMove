import React, { useEffect, useRef, useState } from 'react';

interface Props {
  value: number; // 0 to 100
  onChange: (val: number) => void;
  min?: number;
  max?: number;
  showTicks?: boolean;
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

function parseRgbValues(colorStr: string): string {
  const match = colorStr.match(/\d+[\s,]+\d+[\s,]+\d+/);
  return match ? match[0].replace(/\s+/g, '') : '200, 241, 53';
}

export default function MusicWaveSlider({
  value,
  onChange,
  min = 0,
  max = 100,
  showTicks = true,
}: Props) {
  const sliderAreaRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [isDraggingState, setIsDraggingState] = useState(false);

  // State refs to keep animation loop smooth without re-renders
  const stateRef = useRef({
    value: value,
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
    isLight: false,
    pulseX: 0,
    pulseActive: false,
    pulseTime: 0,
    pulseBounced: false,
  });

  // Keep stateRef synced with external value changes when not dragging (e.g. Discard or Reset)
  useEffect(() => {
    stateRef.current.minVal = min;
    stateRef.current.maxVal = max;
    if (!stateRef.current.isDragging) {
      stateRef.current.value = Math.max(min, Math.min(max, value));
      const pct = (stateRef.current.value - min) / (max - min);
      stateRef.current.targetFill = pct;
      if (sliderAreaRef.current) {
        const rect = sliderAreaRef.current.getBoundingClientRect();
        stateRef.current.targetX = pct * rect.width;
      }
    }
  }, [value, min, max]);

  // Main Canvas & Interaction Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const sliderArea = sliderAreaRef.current;
    if (!canvas || !sliderArea) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let CW = 0;
    let CH = 0;
    let DPR = 1;

    // Resize canvas
    const resizeCanvas = () => {
      const rect = sliderArea.getBoundingClientRect();
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(rect.width * DPR);
      canvas.height = Math.floor(rect.height * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      CW = rect.width;
      CH = rect.height;

      const percent = (stateRef.current.value - stateRef.current.minVal) / (stateRef.current.maxVal - stateRef.current.minVal);
      stateRef.current.targetX = percent * CW;
      stateRef.current.currentX = stateRef.current.targetX;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Equalizer Background Bars
    const NUM_EQ_BARS = 44;
    const eqBars = Array(NUM_EQ_BARS).fill(0).map(() => ({
      currentHeight: 0,
      targetHeight: 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const updateEqualizer = (t: number) => {
      const st = stateRef.current;
      const energy = 0.2 + st.currentFill * 0.8;
      for (let i = 0; i < NUM_EQ_BARS; i++) {
        const baseWave = Math.sin(t * 0.003 + eqBars[i].phase) * 0.5 + 0.5;
        const randomSpike = Math.random() * (st.isDragging ? 0.8 : 0.2);
        eqBars[i].targetHeight = (baseWave * 0.6 + randomSpike * 0.4) * energy;

        if (st.isDragging && Math.random() > 0.7) {
          eqBars[i].targetHeight = Math.random() * energy;
        }

        eqBars[i].currentHeight += (eqBars[i].targetHeight - eqBars[i].currentHeight) * 0.15;
      }
    };

    const drawEqualizer = () => {
      const st = stateRef.current;
      const barWidth = CW / NUM_EQ_BARS;
      const centerY = CH / 2;

      for (let i = 0; i < NUM_EQ_BARS; i++) {
        const bar = eqBars[i];
        const x = i * barWidth;
        const maxH = CH * 0.4;
        const h = Math.max(2, bar.currentHeight * maxH);

        const grad = ctx.createLinearGradient(0, centerY - h / 2, 0, centerY + h / 2);
        grad.addColorStop(0, `rgba(${st.accentRgb}, 0)`);
        grad.addColorStop(0.5, `rgba(${st.accentRgb}, 0.15)`);
        grad.addColorStop(1, `rgba(${st.accentRgb}, 0)`);
        ctx.fillStyle = grad;

        ctx.fillRect(x + barWidth * 0.2, centerY - h / 2, barWidth * 0.6, h);
      }
    };

    // Main Apple Music Waveform
    const drawWaveform = (t: number) => {
      const st = stateRef.current;
      const energy = 0.3 + st.currentFill * 0.7;
      const centerY = CH / 2;
      const amp = 12 + 18 * energy;

      ctx.beginPath();
      ctx.moveTo(0, centerY);

      for (let x = 0; x <= CW; x += 4) {
        let y = Math.sin((x + t * 0.05) * 0.02) * amp;
        y += Math.sin((x + t * 0.03) * 0.05) * (amp * 0.5);

        const distToThumb = Math.abs(x - st.currentX);
        const dragForce = st.isDragging ? 15 : 5;
        const distortion = Math.exp(-distToThumb / 80) * dragForce * st.velocityX * 0.5;
        y += distortion;

        if (st.pulseActive) {
          const distToPulse = Math.abs(x - st.pulseX);
          const pulseEffect = Math.exp(-distToPulse / 40) * 10 * st.pulseTime;
          y += pulseEffect;
        }

        ctx.lineTo(x, centerY + y);
      }

      ctx.lineTo(CW, centerY);
      ctx.lineTo(0, centerY);
      ctx.closePath();

      const fillGrad = ctx.createLinearGradient(0, 0, CW, 0);
      fillGrad.addColorStop(0, `rgba(${st.accentRgb}, 0.08)`);
      fillGrad.addColorStop(Math.min(1, Math.max(0, st.currentX / CW)), `rgba(${st.accentRgb}, 0.35)`);
      fillGrad.addColorStop(1, `rgba(${st.accentRgb}, 0.08)`);
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Glowing stroke
      ctx.beginPath();
      for (let x = 0; x <= CW; x += 4) {
        let y = Math.sin((x + t * 0.05) * 0.02) * amp;
        y += Math.sin((x + t * 0.03) * 0.05) * (amp * 0.5);

        const distToThumb = Math.abs(x - st.currentX);
        const dragForce = st.isDragging ? 15 : 5;
        const distortion = Math.exp(-distToThumb / 80) * dragForce * st.velocityX * 0.5;
        y += distortion;

        if (st.pulseActive) {
          const distToPulse = Math.abs(x - st.pulseX);
          const pulseEffect = Math.exp(-distToPulse / 40) * 10 * st.pulseTime;
          y += pulseEffect;
        }

        if (x === 0) ctx.moveTo(x, centerY + y);
        else ctx.lineTo(x, centerY + y);
      }

      ctx.strokeStyle = `rgba(${st.accentRgb}, 0.9)`;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = `rgba(${st.accentRgb}, 0.8)`;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    };

    // Audio Traveling Sound Pulse
    const updatePulse = () => {
      const st = stateRef.current;
      if (!st.pulseActive) return;

      st.pulseX += 8;
      st.pulseTime -= 0.02;

      if (st.pulseTime <= 0 || st.pulseX > CW) {
        st.pulseActive = false;
        st.pulseTime = 0;
      }
    };

    const drawPulse = () => {
      const st = stateRef.current;
      if (!st.pulseActive) return;

      const centerY = CH / 2;
      const pulseHeight = CH * 0.6 * st.pulseTime;

      const grad = ctx.createLinearGradient(st.pulseX - 20, 0, st.pulseX + 20, 0);
      grad.addColorStop(0, `rgba(${st.accentRgb}, 0)`);
      grad.addColorStop(0.5, `rgba(${st.accentRgb}, ${st.pulseTime * 0.6})`);
      grad.addColorStop(1, `rgba(${st.accentRgb}, 0)`);
      ctx.fillStyle = grad;

      ctx.fillRect(st.pulseX - 20, centerY - pulseHeight / 2, 40, pulseHeight);

      if (Math.abs(st.pulseX - st.currentX) < 10 && !st.pulseBounced) {
        st.pulseBounced = true;
        st.targetScale = 1.15;
        setTimeout(() => {
          stateRef.current.targetScale = stateRef.current.isDragging ? 1.1 : 1;
        }, 100);
      }
    };

    // Floating Music Notes
    interface FloatingNote {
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

    const notes: FloatingNote[] = [];
    const noteChars = ['♪', '♫', '♬', '♩', '✦'];

    const spawnNote = () => {
      const st = stateRef.current;
      if (Math.random() > st.currentFill * 0.3) return;

      notes.push({
        x: st.currentX + (Math.random() - 0.5) * 20,
        y: CH / 2 - 15,
        vx: (Math.random() - 0.5) * 0.5,
        vy: -0.5 - Math.random() * 0.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.05,
        char: noteChars[Math.floor(Math.random() * noteChars.length)],
        life: 0,
        maxLife: 60 + Math.random() * 40,
      });
    };

    const updateNotes = () => {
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
      const st = stateRef.current;
      for (const n of notes) {
        const alpha = Math.sin((n.life / n.maxLife) * Math.PI) * 0.8;
        ctx.save();
        ctx.translate(n.x, n.y);
        ctx.rotate(n.rot);
        ctx.font = '13px serif';
        ctx.fillStyle = `rgba(${st.accentRgb}, ${alpha})`;
        ctx.textAlign = 'center';
        ctx.fillText(n.char, 0, 0);
        ctx.restore();
      }
    };

    // Orbiting Particles & Floating 3D Music Orb Thumb
    const orbiters = Array(8).fill(0).map((_, i) => ({
      angle: (i / 8) * Math.PI * 2,
      speed: 0.01 + Math.random() * 0.02,
      radius: 18 + Math.random() * 6,
      size: 1.5 + Math.random(),
    }));

    const drawThumb = (t: number) => {
      const st = stateRef.current;
      const x = st.currentX;
      const y = CH / 2;
      const r = 18 * st.currentScale;
      const energy = st.currentFill;
      const isLight = st.isLight;

      // Outer Glow
      ctx.save();
      const glowGrad = ctx.createRadialGradient(x, y, r, x, y, r * 3);
      glowGrad.addColorStop(0, `rgba(${st.accentRgb}, ${0.3 + energy * 0.4})`);
      glowGrad.addColorStop(1, `rgba(${st.accentRgb}, 0)`);
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(x, y, r * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Orbiting Particles
      ctx.save();
      for (const o of orbiters) {
        o.angle += o.speed * (1 + energy);
        const ox = x + Math.cos(o.angle) * o.radius * st.currentScale;
        const oy = y + Math.sin(o.angle) * (o.radius * 0.4) * st.currentScale;

        ctx.beginPath();
        ctx.arc(ox, oy, o.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${st.accentRgb}, 0.85)`;
        ctx.shadowColor = `rgba(${st.accentRgb}, 1)`;
        ctx.shadowBlur = 6;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.restore();

      // Glass Sphere Body
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);

      const glassGrad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
      glassGrad.addColorStop(0, isLight ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.25)');
      glassGrad.addColorStop(0.5, isLight ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.08)');
      glassGrad.addColorStop(1, isLight ? 'rgba(200,200,200,0.7)' : 'rgba(0,0,0,0.55)');
      ctx.fillStyle = glassGrad;
      ctx.fill();

      // Inner Neon Ring
      ctx.strokeStyle = `rgba(${st.accentRgb}, ${0.85 + energy * 0.15})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = `rgba(${st.accentRgb}, 1)`;
      ctx.shadowBlur = 12;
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
        const wy = Math.sin((i + t * 0.1) * 0.2) * (4 * energy);
        if (i === -r) ctx.moveTo(x + i, y + wy);
        else ctx.lineTo(x + i, y + wy);
      }
      ctx.strokeStyle = `rgba(${st.accentRgb}, 0.95)`;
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
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill();

      ctx.restore();
    };

    // Animation Render Loop
    let lastTime = 0;
    let idleTimer = 0;

    const render = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;

      // Dynamically read active accent RGB and theme mode
      const rawAccentColor = resolveCssColor('--accent', '#C8F135');
      stateRef.current.accentRgb = parseRgbValues(rawAccentColor);
      stateRef.current.isLight = document.documentElement.classList.contains('light-theme');

      const st = stateRef.current;
      st.currentFill += (st.targetFill - st.currentFill) * 0.15;
      st.currentX += (st.targetX - st.currentX) * 0.25;
      st.currentScale += (st.targetScale - st.currentScale) * 0.15;
      st.velocityX *= 0.9;

      idleTimer += dt;
      if (idleTimer > 2500 && !st.pulseActive) {
        idleTimer = 0;
        st.pulseActive = true;
        st.pulseX = 0;
        st.pulseTime = 0.5;
        st.pulseBounced = false;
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

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, []);

  // Pointer & Drag Handling
  const updateValueFromX = (clientX: number) => {
    const sliderArea = sliderAreaRef.current;
    if (!sliderArea) return;

    const rect = sliderArea.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const newVal = Math.round(min + pct * (max - min));

    stateRef.current.value = newVal;
    stateRef.current.targetFill = pct;
    stateRef.current.targetX = pct * rect.width;

    onChange(newVal);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    stateRef.current.isDragging = true;
    stateRef.current.lastX = e.clientX;
    setIsDraggingState(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    updateValueFromX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!stateRef.current.isDragging) return;
    const currentDX = e.clientX - stateRef.current.lastX;
    stateRef.current.velocityX = currentDX;
    stateRef.current.lastX = e.clientX;
    updateValueFromX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (stateRef.current.isDragging) {
      stateRef.current.isDragging = false;
      stateRef.current.targetScale = 1;
      stateRef.current.velocityX = 0;
      setIsDraggingState(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    let delta = 0;
    if (e.key === 'ArrowLeft') delta = e.shiftKey ? -10 : -1;
    else if (e.key === 'ArrowRight') delta = e.shiftKey ? 10 : 1;
    if (delta !== 0) {
      const newVal = Math.max(min, Math.min(max, stateRef.current.value + delta));
      onChange(newVal);
      e.preventDefault();
    }
  };

  // Generate ticks
  const majorTicks = [0, 20, 40, 60, 80, 100];

  return (
    <div className="music-wave-slider-container">
      {/* Sound Volume Readout Header */}
      <div className="music-wave-header">
        <span className="music-wave-icon">🎵</span>
        <span className="music-wave-val-num">{Math.round(value)}%</span>
        <span className="music-wave-val-unit">Volume</span>
      </div>

      {/* Canvas Slider Area */}
      <div
        ref={sliderAreaRef}
        className={`music-wave-slider-area ${isDraggingState ? 'dragging' : ''}`}
        tabIndex={0}
        role="slider"
        aria-label="Sound volume slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerEnter={() => {
          stateRef.current.isHovering = true;
          stateRef.current.targetScale = 1.1;
        }}
        onPointerLeave={() => {
          stateRef.current.isHovering = false;
          if (!stateRef.current.isDragging) stateRef.current.targetScale = 1;
        }}
        onKeyDown={handleKeyDown}
      >
        <canvas ref={canvasRef} />
      </div>

      {/* Tick Marks */}
      {showTicks && (
        <div className="music-wave-ticks-row">
          {Array.from({ length: max - min + 1 }).map((_, idx) => {
            const val = min + idx;
            const isMajor = majorTicks.includes(val) || val === min || val === max;
            const pct = ((val - min) / (max - min)) * 100;
            const isActive = val <= value;

            if (!isMajor && idx % 10 !== 0) return null;

            return (
              <div
                key={val}
                className={`mw-tick ${isMajor ? 'major' : 'minor'} ${isActive ? 'active' : ''}`}
                style={{ left: `${pct}%` }}
              >
                <div className="mw-tick-line" />
                {isMajor && <div className="mw-tick-label">{val}%</div>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
