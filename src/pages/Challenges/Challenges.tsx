import React, { useState, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import * as THREE from 'three';
import './Challenges.css';

// Import local assets
import decoDividerGold from '../../assets/challenges/deco_divider_gold.png';
import iconCardProgress from '../../assets/challenges/icon_card_progress.png';
import iconCardTeam from '../../assets/challenges/icon_card_team.png';
import iconCardTrophy from '../../assets/challenges/icon_card_trophy.png';
import mainTrophy from '../../assets/challenges/main_trophy.png';
import iconHexCheck from '../../assets/challenges/icon_hex_check.png';
import iconHexFlame from '../../assets/challenges/icon_hex_flame.png';
import iconHexStar from '../../assets/challenges/icon_hex_star.png';
import iconHexTarget from '../../assets/challenges/icon_hex_target.png';
import iconLock from '../../assets/challenges/icon_lock.png';
import iconRocket from '../../assets/challenges/icon_rocket.png';

// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

export default function Challenges() {
  const [preloaderActive, setPreloaderActive] = useState(true);
  const [typedText, setTypedText] = useState('');
  const [startTypewriter, setStartTypewriter] = useState(false);
  
  const pageRef = useRef<HTMLDivElement | null>(null);
  const preloaderRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksCanvasRef = useRef<HTMLCanvasElement | null>(null);
  
  const farRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLDivElement | null>(null);
  const trophyRef = useRef<HTMLDivElement | null>(null);
  const bannerHeadingRef = useRef<HTMLHeadingElement | null>(null);
  
  const shaderMouseRef = useRef({ x: 0, y: 0 });
  const bannerText = "We're building something epic!";

  // Preloader typewriter text
  const badgeText = "COMING SOON";
  const badgeChars = badgeText.split('');

  // Hero title text splitting
  const titleText = "Challenges";
  const titleChars = titleText.split('');

  // 1. Lenis Smooth Scroll & GSAP ScrollTrigger setup
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setPreloaderActive(false);
      return;
    }

    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    const raf = (time: number) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);

    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);

    // Timeline for Preloader Entrance
    const preloaderTl = gsap.timeline({
      onComplete: () => {
        setPreloaderActive(false);
      }
    });

    // Badge typewriter stagger fade-in
    preloaderTl.fromTo('.coming-soon-badge span',
      { opacity: 0, filter: 'blur(5px)', y: 5 },
      { opacity: 1, filter: 'blur(0px)', y: 0, stagger: 0.08, duration: 0.8, ease: 'power2.out' }
    );

    // Golden light burst scale up
    preloaderTl.fromTo('.preloader-burst',
      { scale: 0.4, opacity: 0 },
      { scale: 1.4, opacity: 1, duration: 1.4, ease: 'power3.out' },
      '-=0.6'
    );

    // Screen splits open diagonally
    preloaderTl.to(preloaderRef.current, {
      clipPath: 'polygon(0% 0%, 100% 0%, 100% 0%, 0% 100%)',
      duration: 1.2,
      ease: 'power3.inOut'
    });

    preloaderTl.to(preloaderRef.current, {
      opacity: 0,
      duration: 0.3
    }, '-=0.3');

    // Stagger reveal hero letters as preloader splits open
    preloaderTl.fromTo('.char-span',
      { y: 80, opacity: 0, rotateX: 90 },
      { y: 0, opacity: 1, rotateX: 0, stagger: 0.05, duration: 1.0, ease: 'power4.out' },
      '-=1.0'
    );

    preloaderTl.fromTo('.cinematic-subtitle',
      { opacity: 0, filter: 'blur(10px)', y: 20 },
      { opacity: 1, filter: 'blur(0px)', y: 0, duration: 1.0, ease: 'power2.out' },
      '-=0.4'
    );

    // 2. Parallax Mountain layers ScrollTrigger
    gsap.to(farRef.current, {
      yPercent: 30,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    gsap.to(midRef.current, {
      yPercent: 15,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    // 3. Floating Hexagon Icons Explode Outward on Scroll
    gsap.to('.hex-icon', {
      x: (index) => {
        const angles = [45, 135, 225, 315];
        const angle = (angles[index] * Math.PI) / 180;
        return Math.cos(angle) * 360;
      },
      y: (index) => {
        const angles = [45, 135, 225, 315];
        const angle = (angles[index] * Math.PI) / 180;
        return Math.sin(angle) * 360;
      },
      opacity: 0,
      scale: 0.1,
      ease: 'power2.in',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: '45% top',
        scrub: true
      }
    });

    // Title text shift color on scroll
    gsap.to('.cinematic-title', {
      backgroundPosition: '100% 50%',
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero-section',
        start: 'top top',
        end: 'bottom top',
        scrub: true
      }
    });

    // 4. Feature Cards 3D Perspective Reveal
    gsap.fromTo('.feature-card',
      { rotateY: -15, rotateX: 5, opacity: 0, y: 80 },
      {
        rotateY: 0,
        rotateX: 0,
        opacity: 1,
        y: 0,
        stagger: 0.15,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.cards-section',
          start: 'top 75%',
          toggleActions: 'play none none reverse'
        }
      }
    );

    // 5. Scroll Progress Bar mapping
    gsap.to('.scroll-progress', {
      scaleX: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: pageRef.current,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true
      }
    });

    return () => {
      lenis.destroy();
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, []);

  // 2. Three.js Simplex WebGL Background Shader
  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    
    let width = canvas.clientWidth;
    let height = canvas.clientHeight;
    
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Custom Simplex FBM shader material
    const uniforms = {
      uTime: { value: 0.0 },
      uMouse: { value: new THREE.Vector2(0, 0) },
      uResolution: { value: new THREE.Vector2(width, height) }
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform vec2 uMouse;
        uniform vec2 uResolution;

        // Custom noise implementation
        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
                     mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          vec2 shift = vec2(100.0);
          mat2 rot = mat2(cos(0.5), sin(0.5), -sin(0.5), cos(0.5));
          for (int i = 0; i < 4; ++i) {
            v += a * noise(p);
            p = rot * p * 2.0 + shift;
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec2 uv = vUv;
          vec2 m = uMouse * 0.15;
          
          vec2 p1 = uv * 3.0 + vec2(uTime * 0.03) - m;
          vec2 p2 = uv * 5.0 - vec2(uTime * 0.06) + m;
          
          float smoke1 = fbm(p1);
          float smoke2 = fbm(p2);
          
          // Deep dark background
          vec3 baseColor = vec3(0.039, 0.039, 0.059); 
          
          // Gold accent colors
          vec3 goldColor = vec3(0.83, 0.68, 0.22); 
          
          // Lime green accent colors
          vec3 limeColor = vec3(0.64, 0.90, 0.21); 
          
          float dist = distance(uv, vec2(0.5));
          float glow = exp(-dist * 1.8);
          
          vec3 color = baseColor;
          color = mix(color, goldColor, smoke1 * 0.40 * glow);
          color = mix(color, limeColor, smoke2 * 0.20 * glow);
          
          // Center trophy light burst blend
          color += goldColor * (0.12 * exp(-dist * 3.5));
          
          gl_FragColor = vec4(color, 1.0);
        }
      `,
      uniforms,
      transparent: true
    });

    const geometry = new THREE.PlaneGeometry(2, 2);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let animId: number;
    const startTime = performance.now();

    const animate = () => {
      const elapsed = (performance.now() - startTime) / 1000;
      uniforms.uTime.value = elapsed;
      
      // Interpolate mouse coordinates smoothly
      uniforms.uMouse.value.lerp(new THREE.Vector2(shaderMouseRef.current.x, shaderMouseRef.current.y), 0.05);
      
      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };
    
    animate();

    const handleResize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setSize(width, height, false);
      uniforms.uResolution.value.set(width, height);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
    };
  }, []);

  // 3. Canvas 2D Gold Particle Sparks Overlay
  useEffect(() => {
    if (!sparksCanvasRef.current) return;
    const canvas = sparksCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let particles: Array<{ x: number; y: number; vx: number; vy: number; alpha: number; size: number; color: string }> = [];

    const handleResize = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);

    const spawnSpark = () => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2 + 50; 
      particles.push({
        x: centerX + (Math.random() - 0.5) * 80,
        y: centerY + (Math.random() - 0.5) * 30,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -Math.random() * 2.2 - 0.6,
        alpha: 1.0,
        size: Math.random() * 2.5 + 1.2,
        color: Math.random() > 0.35 ? 'rgba(212, 175, 55, ' : 'rgba(163, 230, 53, '
      });
    };

    const drawParticles = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      if (particles.length < 50 && Math.random() < 0.25) {
        spawnSpark();
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.008;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.alpha + ')';
        ctx.shadowBlur = 6;
        ctx.shadowColor = p.color.includes('212') ? '#d4af37' : '#a3e635';
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      animId = requestAnimationFrame(drawParticles);
    };

    drawParticles();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // 4. SVG Self-drawing border dynamic calculation
  useEffect(() => {
    const handleBorders = () => {
      document.querySelectorAll('.card-border-svg').forEach((svg) => {
        const rect = svg.querySelector('rect');
        if (!rect) return;
        const width = svg.clientWidth;
        const height = svg.clientHeight;
        
        rect.setAttribute('width', `${width}`);
        rect.setAttribute('height', `${height}`);
        
        const perimeter = 2 * (width + height);
        rect.style.strokeDasharray = `${perimeter}`;
        rect.style.strokeDashoffset = `${perimeter}`;
        
        gsap.to(rect, {
          strokeDashoffset: 0,
          duration: 2.0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: svg,
            start: 'top 85%',
            toggleActions: 'play none none reverse'
          }
        });
      });
    };

    // Delay slightly to ensure layout rendering complete
    const timeout = setTimeout(handleBorders, 200);
    window.addEventListener('resize', handleBorders);
    
    return () => {
      clearTimeout(timeout);
      window.removeEventListener('resize', handleBorders);
    };
  }, []);

  // 5. Typewriter Scroll Trigger observer
  useEffect(() => {
    if (!bannerHeadingRef.current) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStartTypewriter(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    
    observer.observe(bannerHeadingRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!startTypewriter) return;
    let index = 0;
    
    const interval = setInterval(() => {
      setTypedText(bannerText.slice(0, index + 1));
      index++;
      if (index >= bannerText.length) {
        clearInterval(interval);
      }
    }, 75);
    
    return () => clearInterval(interval);
  }, [startTypewriter]);

  // 6. Direct DOM mousemove listener for 3D rotate
  const handleTrophyMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!trophyRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    const rotateX = -(y / (rect.height / 2)) * 5;
    const rotateY = (x / (rect.width / 2)) * 5;

    trophyRef.current.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

    // Pass coordinates to WebGL background shader
    shaderMouseRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
    shaderMouseRef.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
  };

  const handleTrophyMouseLeave = () => {
    if (!trophyRef.current) return;
    trophyRef.current.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  return (
    <div className="challenges-coming-soon-wrapper" ref={pageRef}>
      {/* Top Scroll Progress indicator */}
      <div className="scroll-progress" />

      {/* 1. PRELOADER */}
      {preloaderActive && (
        <div className="cinematic-preloader" ref={preloaderRef}>
          <div className="preloader-burst" />
          <div className="coming-soon-badge">
            {badgeChars.map((char, i) => (
              <span key={i} style={{ display: 'inline-block' }}>{char === ' ' ? '\u00A0' : char}</span>
            ))}
          </div>
          <div className="preloader-line" />
        </div>
      )}

      {/* 2. HERO SECTION */}
      <section className="hero-section" onMouseMove={handleTrophyMouseMove} onMouseLeave={handleTrophyMouseLeave}>
        {/* WebGL background */}
        <div className="background-canvas-wrapper">
          <canvas ref={canvasRef} />
        </div>

        {/* Parallax layers */}
        <div className="parallax-container">
          <div className="parallax-layer mist-overlay" />
          <div className="parallax-layer rune-stone" ref={farRef} />
          <div className="parallax-layer foreground-summit" ref={midRef} />
        </div>

        {/* Center Spotlight & 3D Trophy Stage */}
        <div className="trophy-stage">
          <div className="light-cone" />
          <div className="trophy-transform-wrapper" ref={trophyRef}>
            <img src={mainTrophy} className="trophy-image" alt="Golden Trophy" />
            <canvas className="sparks-canvas" ref={sparksCanvasRef} />
          </div>
        </div>

        {/* Orbiting Hexagon Icons */}
        <img src={iconHexTarget} className="hex-icon flame" style={{ top: '35%', left: '32%' }} alt="Hex Target" />
        <img src={iconHexFlame} className="hex-icon target" style={{ top: '35%', right: '32%' }} alt="Hex Flame" />
        <img src={iconHexCheck} className="hex-icon check" style={{ bottom: '40%', left: '35%' }} alt="Hex Check" />
        <img src={iconHexStar} className="hex-icon star" style={{ bottom: '40%', right: '35%' }} alt="Hex Star" />

        {/* Hero typography content */}
        <div className="hero-content">
          <h1 className="cinematic-title">
            {titleChars.map((char, i) => (
              <span key={i} className="char-span">{char}</span>
            ))}
          </h1>
          <p className="cinematic-subtitle">
            Level up. Compete. Get stronger together.
          </p>
        </div>

        {/* Scroll down mouse indicator */}
        <div className="scroll-indicator">
          <span>Scroll</span>
          <div className="indicator-mouse">
            <div className="indicator-wheel" />
          </div>
        </div>
      </section>

      {/* 3. FEATURE CARDS SECTION */}
      <section className="cards-section">
        <img src={decoDividerGold} className="section-divider" alt="Gold Divider Decors" />
        
        <div className="cards-container">
          {/* Card 1 */}
          <div className="feature-card">
            <svg className="card-border-svg">
              <rect className="card-border-rect" rx="16" />
            </svg>
            <div className="card-content">
              <div className="card-icon-wrapper">
                <img src={iconCardTrophy} className="card-icon-img" alt="Exciting Challenges" />
              </div>
              <h3 className="card-title">Exciting Challenges</h3>
              <p className="card-desc">
                Join time-based challenges designed to build healthy habits.
              </p>
            </div>
          </div>

          {/* Card 2 */}
          <div className="feature-card">
            <svg className="card-border-svg">
              <rect className="card-border-rect" rx="16" />
            </svg>
            <div className="card-content">
              <div className="card-icon-wrapper">
                <img src={iconCardProgress} className="card-icon-img" alt="Track Progress" />
              </div>
              <h3 className="card-title">Track Progress</h3>
              <p className="card-desc">
                Monitor your performance, earn points and unlock exclusive rewards.
              </p>
            </div>
          </div>

          {/* Card 3 */}
          <div className="feature-card">
            <svg className="card-border-svg">
              <rect className="card-border-rect" rx="16" />
            </svg>
            <div className="card-content">
              <div className="card-icon-wrapper">
                <img src={iconCardTeam} className="card-icon-img" alt="Compete & Win" />
              </div>
              <h3 className="card-title">Compete & Win</h3>
              <p className="card-desc">
                Compete with friends and climb the leaderboard to win amazing badges.
              </p>
            </div>
          </div>

          {/* Card 4 */}
          <div className="feature-card">
            <svg className="card-border-svg">
              <rect className="card-border-rect" rx="16" />
            </svg>
            <div className="card-content">
              <div className="card-icon-wrapper">
                <img src={iconCardTeam} className="card-icon-img" alt="Stay Connected" />
              </div>
              <h3 className="card-title">Stay Connected</h3>
              <p className="card-desc">
                Motivate each other, share progress and celebrate victories.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BOTTOM BANNER — horizontal layout: rocket | text | lock */}
      <section className="bottom-banner-section">
        <div className="banner-container banner-horizontal">
          <div className="banner-decor" />

          {/* Left: Rocket */}
          <div className="banner-icon-box rocket">
            <img src={iconRocket} className="banner-icon" alt="Rocket Icon" />
          </div>

          {/* Center: Text */}
          <div className="banner-text-center">
            <h2 className="banner-heading" ref={bannerHeadingRef}>
              <span className="typewriter-text">{typedText}</span>
            </h2>
            <p className="banner-sub">
              Challenges will be here soon to push your limits.
            </p>
          </div>

          {/* Right: Lock */}
          <div className="banner-icon-box lock">
            <img src={iconLock} className="banner-icon" alt="Lock Icon" />
          </div>
        </div>
      </section>
    </div>
  );
}