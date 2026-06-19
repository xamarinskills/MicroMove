// src/components/auth/PasswordStrength.jsx
import React from 'react';

export default function PasswordStrength({ password = '' }) {
  if (!password) return null;

  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  
  // Math.min(4, Math.ceil(score * 4 / 5)) basically scales 0-5 to 0-4
  score = Math.min(4, Math.ceil(score * 4 / 5));

  const levels = [null, 'weak', 'fair', 'good', 'strong'];
  const labels = ['', 'Too weak', 'Could be stronger', 'Good', 'Strong 💪'];

  const label = labels[score] || '';
  const levelClass = levels[score];

  return (
    <div className="pw-strength">
      <div className="pw-bars">
        {[1, 2, 3, 4].map(num => (
          <div key={num} className={`pw-bar ${num <= score ? levelClass : ''}`} />
        ))}
      </div>
      <div className="pw-label">
        <span>Password strength</span>
        <span style={{ color: 
          score === 1 ? 'var(--accent3)' : 
          score === 2 ? '#F1A935' : 
          score === 3 ? 'var(--accent2)' : 
          score === 4 ? 'var(--accent)' : 'inherit'
        }}>
          {label}
        </span>
      </div>
      {/* We could also add conditional checks for hints, but keeping it simpler for now */}
    </div>
  );
}
