import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import neckStretch from '../assets/neck-stretch-pose.png';
import shoulderRoll from '../assets/shoulder-roll-pose.png';
import torsoTwist from '../assets/torso-twist-pose.png';
import catCow from '../assets/cat-cow-pose.png';
import wristStretch from '../assets/wrist-stretch-pose.png';

export default function Hero() {
  const navigate = useNavigate();
  const [progress, setProgress] = useState(0);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [activePoseIdx, setActivePoseIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const poses = [neckStretch, shoulderRoll, torsoTwist, catCow, wristStretch];
  const poseNames = ['Neck Stretch', 'Shoulder Roll', 'Standing Twist', 'Cat-Cow', 'Wrist Stretch'];

  // Count up animation for HUD progress
  useEffect(() => {
    let current = 0;
    const duration = 2000; // 2 seconds
    const intervalTime = 20;
    const increment = 78 / (duration / intervalTime);

    const timer = setInterval(() => {
      current += increment;
      if (current >= 78) {
        setProgress(78);
        clearInterval(timer);
      } else {
        setProgress(Math.floor(current));
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, []);

  // Cursor parallax tracking
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const { clientX, clientY } = e;
      const { innerWidth, innerHeight } = window;
      
      // Calculate normalized position (-0.5 to 0.5)
      const x = (clientX / innerWidth) - 0.5;
      const y = (clientY / innerHeight) - 0.5;
      
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // Cycle poses slowly in hero preview if user stays on screen
  useEffect(() => {
    const interval = setInterval(() => {
      setActivePoseIdx((prev) => (prev + 1) % poses.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // SVG circular properties
  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <section ref={containerRef} className="hero-redesign">
      <div className="hero-grid">
        
        {/* LEFT COLUMN: Cinematic copy & actions */}
        <div className="hero-left-col">
          <div className="hero-eyebrow">
            <span className="hero-dot-pulse" />
            <span className="hero-pill">For Desk Warriors</span>
          </div>

          <h1 className="hero-headline-redesign">
            Move More.<br />
            <span className="accent-lime">Hurt Less.</span><br />
            <span className="text-muted-display">Work Better.</span>
          </h1>

          <p className="hero-sub-redesign">
            Tiny 60-second breaks that fight back against neck, wrist pain, and mental fatigue — because the way you move, every day, matters.
          </p>

          <div className="hero-actions-redesign">
            <button className="btn-primary-redesign" onClick={() => navigate('/signup')}>
              Start for Free <span className="arrow">↗</span>
            </button>
            <button className="btn-secondary-redesign">
              Watch Demo <span className="arrow">▶</span>
            </button>
          </div>
        </div>

        {/* CENTER COLUMN: Character Sequence Frame & Parallax */}
        <div className="hero-center-col">
          <div 
            className="character-anchor"
            style={{
              transform: `translate3d(${mousePos.x * -30}px, ${mousePos.y * -30}px, 0)`,
              transition: 'transform 0.2s cubic-bezier(0.25, 1, 0.5, 1)'
            }}
          >
            {/* Breathing Animation container */}
            <div className="character-breathing">
              <div className="character-glow-back" />
              {poses.map((pose, idx) => (
                <img 
                  key={idx}
                  src={pose} 
                  alt={poseNames[idx]}
                  className={`character-image ${idx === activePoseIdx ? 'active' : ''}`}
                />
              ))}
              <div className="character-label-badge">
                Active: {poseNames[activePoseIdx]}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Recovery Progress HUD */}
        <div className="hero-right-col">
          <div className="hud-glass-panel">
            <div className="hud-ring-container">
              {/* Rotating outer compass ring */}
              <div className="hud-outer-ring" />
              
              {/* SVG circular progress ring */}
              <svg className="hud-svg" width="160" height="160" viewBox="0 0 160 160">
                <defs>
                  <linearGradient id="hud-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#C8F135" />
                    <stop offset="100%" stopColor="#8C35F1" />
                  </linearGradient>
                  <filter id="hud-glow">
                    <feGaussianBlur stdDeviation="5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* Background path */}
                <circle 
                  cx="80" 
                  cy="80" 
                  r={radius} 
                  fill="transparent" 
                  stroke="rgba(255, 255, 255, 0.05)" 
                  strokeWidth="6" 
                />
                {/* Foreground progress trail */}
                <circle 
                  cx="80" 
                  cy="80" 
                  r={radius} 
                  fill="transparent" 
                  stroke="url(#hud-gradient)" 
                  strokeWidth="8" 
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  filter="url(#hud-glow)"
                  style={{ transition: 'stroke-dashoffset 0.5s ease-out' }}
                />
              </svg>
              {/* Central counter */}
              <div className="hud-counter">
                <span className="count-num">{progress}%</span>
                <span className="count-label">RECOVERED</span>
              </div>
            </div>

            <div className="hud-meta">
              <h3>Daily Goal Streak</h3>
              <p>Let's hit your daily goal</p>
              <div className="hud-mini-bar">
                <div className="hud-mini-fill" style={{ width: `${progress}%` }} />
              </div>
              <span className="hud-mini-caption">Almost there!</span>
            </div>
          </div>

          {/* Floaters */}
          <div className="hud-notif n1">
            <span className="icon">🔥</span>
            <div>
              <h4>5 Day Streak</h4>
              <p>You're on fire! Keep going!</p>
            </div>
          </div>
          <div className="hud-notif n2">
            <span className="icon">⏰</span>
            <div>
              <h4>Time to Move!</h4>
              <p>Your body will thank you.</p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
}
