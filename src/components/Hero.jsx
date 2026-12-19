// src/components/Hero.jsx
import { useNavigate } from 'react-router-dom';

export default function Hero() {
  const navigate = useNavigate();

  return (
    <section className="hero">
      <div className="blob blob-1" />
      <div className="blob blob-2" />
      <div className="blob blob-3" />

      <div className="hero-eyebrow">
        <div className="hero-dot" />
        <div className="hero-pill">For Desk Warriors</div>
      </div>

      <h1 className="hero-headline">
        <span className="line">Move More.</span>
        <span className="line"><span className="accent">Hurt Less.</span></span>
        <span className="line" style={{ color: 'var(--muted)', fontSize: '0.55em', letterSpacing: '-0.02em' }}>
          Work Better.
        </span>
      </h1>

      <p className="hero-sub">
        Tiny 90-second breaks that fight back against tech neck, wrist pain, and dead-butt
        syndrome — delivered right to your screen, every 45 minutes.
      </p>

      <div className="hero-actions">
        <button className="btn-primary" onClick={() => navigate('/signup')}>
          Start for Free
          <span className="btn-arrow">↗</span>
        </button>
        <button
          className="btn-secondary"
          onClick={() => document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth' })}
        >
          Watch Demo
          <span className="btn-arrow">▶</span>
        </button>
      </div>

      <div className="hero-stats">
        <div className="stat-item">
          <div className="stat-num">50<span className="stat-accent">+</span></div>
          <div className="stat-label">Micro-Exercises</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <div className="stat-num">90<span className="stat-accent">s</span></div>
          <div className="stat-label">Per Break</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <div className="stat-num"><span className="stat-accent">50</span>%</div>
          <div className="stat-label">Less Pain Reported</div>
        </div>
        <div className="stat-divider" />
        <div className="stat-item">
          <div className="stat-num">0<span className="stat-accent">$</span></div>
          <div className="stat-label">To Start</div>
        </div>
      </div>

      {/* Floating exercise card */}
      <div className="hero-float-card">
        <div className="float-card-header">
          <div className="float-card-icon">🧘</div>
          <div className="float-badge">Live Now</div>
        </div>
        <div className="float-card-title">Seated Cat-Cow</div>
        <div className="float-card-sub">Back &amp; Core · Desk-safe</div>
        <div className="float-timer">0:45</div>
        <div className="float-progress-bar">
          <div className="float-progress-fill" />
        </div>
        <div className="float-tags">
          <span className="float-tag">Lower Back</span>
          <span className="float-tag">Spine</span>
          <span className="float-tag">Core</span>
        </div>
      </div>

      {/* Floating notifications */}
      <div className="notif-float n2">
        <div className="notif-icon">🔥</div>
        <div className="notif-text">
          <strong>7-Day Streak!</strong>
          <span>You&apos;re on fire. Keep going.</span>
        </div>
      </div>
      <div className="notif-float n1">
        <div className="notif-icon">⏰</div>
        <div className="notif-text">
          <strong>Time to Move!</strong>
          <span>Wrist Reset · 60 sec</span>
        </div>
      </div>
    </section>
  );
}
