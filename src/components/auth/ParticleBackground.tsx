// src/components/auth/ParticleBackground.tsx
import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface ParticleBackgroundProps {
  reducedMotion?: boolean;
}

interface Particle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  size: number;
  speedY: number;
  amplitude: number;
  frequency: number;
  angle: number;
  isLime: boolean;
}

export default function ParticleBackground({ reducedMotion = false }: ParticleBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hueShiftRef = useRef({ val: 0 }); // 0 = lime, 1 = teal

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];
    let mouse = { x: -1000, y: -1000 };
    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 30 : 70;

    // Handle resizing
    const resizeCanvas = () => {
      if (!canvas) return;
      canvas.width = canvas.parentElement?.clientWidth || window.innerWidth;
      canvas.height = canvas.parentElement?.clientHeight || window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Mouse movement
    const handleMouseMove = (e: MouseEvent) => {
      if (isMobile) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    };

    const handleMouseLeave = () => {
      mouse.x = -1000;
      mouse.y = -1000;
    };

    const parent = canvas.parentElement;
    if (parent) {
      parent.addEventListener('mousemove', handleMouseMove);
      parent.addEventListener('mouseleave', handleMouseLeave);
    }

    // Initialize particles
    const initParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const size = Math.random() * 2 + 1;
        const speedY = -(Math.random() * 0.5 + 0.3); // y: -0.3 to -0.8 px/frame
        const amplitude = Math.random() * 15 + 5; // amplitude up to 20px
        const frequency = Math.random() * 0.003 + 0.001; // frequency around 0.002
        const isLime = Math.random() < 0.7; // 70% lime, 30% white
        
        particles.push({
          x,
          y,
          baseX: x,
          baseY: y,
          size,
          speedY,
          amplitude,
          frequency,
          angle: Math.random() * Math.PI * 2,
          isLime
        });
      }
    };
    initParticles();

    // Trigger hue shift animation on mount
    const tl = gsap.to(hueShiftRef.current, {
      val: 1,
      duration: 0.6,
      repeat: 1,
      yoyo: true,
      ease: 'power2.inOut',
    });

    let time = 0;

    // Animation loop
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 1;

      // Draw and update particles
      particles.forEach((p) => {
        // Drift slowly upward
        p.y += p.speedY;
        p.angle += p.frequency;
        
        // Sine-wave horizontal drift
        const dx = Math.sin(p.angle) * p.amplitude * 0.05;
        p.x += dx;

        // Wrap around screen edges
        if (p.y < -10) {
          p.y = canvas.height + 10;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -10) p.x = canvas.width + 10;
        if (p.x > canvas.width + 10) p.x = -10;

        // Mouse interaction: repel from cursor (radius 150px, force 0.5)
        if (!isMobile) {
          const distX = p.x - mouse.x;
          const distY = p.y - mouse.y;
          const distance = Math.hypot(distX, distY);
          if (distance < 150) {
            const force = (150 - distance) / 150;
            const angle = Math.atan2(distY, distX);
            const repelX = Math.cos(angle) * force * 1.5;
            const repelY = Math.sin(angle) * force * 1.5;
            p.x += repelX;
            p.y += repelY;
          }
        }

        // Determine particle color based on hueShiftRef value
        // Lime: hsl(73, 100%, 50%) -> RGB(200, 255, 0)
        // Teal: hsl(169, 100%, 50%) -> RGB(0, 255, 210)
        // Lerp Hue between 73 and 169
        const hue = 73 + (169 - 73) * hueShiftRef.current.val;
        let colorStr = 'rgba(255, 255, 255, 0.05)'; // white particle

        if (p.isLime) {
          colorStr = `hsla(${hue}, 100%, 50%, 0.15)`;
        }

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = colorStr;
        ctx.fill();
      });

      // Connect particles with faint lines (within 100px)
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const p1 = particles[i];
          const p2 = particles[j];
          const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);

          if (dist < 100) {
            const hue = 73 + (169 - 73) * hueShiftRef.current.val;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `hsla(${hue}, 100%, 50%, ${0.03 * (1 - dist / 100)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (parent) {
        parent.removeEventListener('mousemove', handleMouseMove);
        parent.removeEventListener('mouseleave', handleMouseLeave);
      }
      cancelAnimationFrame(animationFrameId);
      tl.kill();
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    // Return static gradient background as a fallback
    return (
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'radial-gradient(circle at 50% 50%, #141414 0%, #0a0a0a 100%)',
          zIndex: 0,
          pointerEvents: 'none'
        }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
        pointerEvents: 'none',
      }}
    />
  );
}
