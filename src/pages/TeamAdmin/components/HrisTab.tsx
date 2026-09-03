// src/pages/TeamAdmin/components/HrisTab.tsx
import React from 'react';

const PROVIDERS = [
  { id: 'bamboo', emoji: '🎋', name: 'BambooHR', desc: 'Mid-market favorite' },
  { id: 'workday', emoji: '☁️', name: 'Workday', desc: 'Enterprise standard' },
  { id: 'rippling', emoji: '🌊', name: 'Rippling', desc: 'All-in-one platform' },
  { id: 'adp', emoji: '💼', name: 'ADP', desc: 'Global payroll' },
];

const FEATURES = [
  'Real-time sync via SCIM 2.0',
  'Auto-provision new hires',
  'Auto-deactivate offboarded employees',
  'Department and manager hierarchy imported',
  'No sensitive data (no salary, SSN, or PII)',
];

export default function HrisTab() {
  return (
    <div>
      <div className="ts-tab-intro">
        <div
          className="ts-tab-intro-icon"
          style={{ background: 'linear-gradient(135deg, rgba(200,241,53,.15), rgba(53,241,200,.1))' }}
        >
          ⚡
        </div>
        <div>
          <div className="ts-tab-intro-title">Automatic Employee Sync</div>
          <div className="ts-tab-intro-desc">
            Connect your HRIS to automatically sync employee data. We'll import names, emails,
            departments, and keep everything up-to-date.{' '}
            <span style={{ color: 'var(--accent)' }}>Recommended for 20+ employees.</span>
          </div>
        </div>
      </div>

      <div className="ts-hris-grid">
        {PROVIDERS.map((p) => (
          <div key={p.id} className="ts-hris-card">
            <div className="ts-hris-logo">{p.emoji}</div>
            <div className="ts-hris-name">{p.name}</div>
            <div className="ts-hris-desc">{p.desc}</div>
            <span className="ts-hris-badge">Coming Soon</span>
          </div>
        ))}
      </div>

      <div style={{ textAlign: 'center', margin: '10px 0 18px' }}>
        <span style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
          🔍 50+ HRIS integrations coming — join the waitlist to be first
        </span>
      </div>

      <div className="ts-feature-list">
        {FEATURES.map((f) => (
          <div className="ts-feature-item" key={f}>
            <span className="ts-feature-check">✓</span>
            {f}
          </div>
        ))}
      </div>

      <div className="ts-info-box blue" style={{ marginTop: 16 }}>
        <span className="ts-info-box-icon">🔒</span>
        <span>
          We only read: name, email, department, title, start date.
          No sensitive data like salary or SSN is ever accessed or stored.
        </span>
      </div>
    </div>
  );
}
