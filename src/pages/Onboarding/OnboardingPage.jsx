// src/pages/Onboarding/OnboardingPage.jsx
// Onboarding wizard — 4 steps. On completion saves data to Supabase.

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { updateOnboarding, updateProfile } from '../../services/userService';
import Cursor from '../../components/Cursor';
import OnboardingProgress from './components/OnboardingProgress';
import Step1Profile from './components/Step1Profile';
import Step2PainMap from './components/Step2PainMap';
import Step3Schedule from './components/Step3Schedule';
import Step4Summary from './components/Step4Summary';
import './Onboarding.css';

const INITIAL_DATA = {
  name: '',
  role: 'engineer',
  screenTime: '4–6h',
  selectedZones: ['neck'],
  painLevels: { neck: 6 },
  breakInterval: 45,
  workDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  startTime: '09:00',
  endTime: '18:00',
  notifications: ['exercise', 'posture', 'hydration', 'eye']
};

export default function OnboardingPage() {
  const [step, setStep]           = useState(1);
  const [data, setData]           = useState(() => {
    const saved = localStorage.getItem('onboarding_data');
    if (saved) return JSON.parse(saved);
    return { ...INITIAL_DATA };
  });
  const [isLaunching, setIsLaunching] = useState(false);
  const [saveError, setSaveError]     = useState('');
  const navigate  = useNavigate();
  const { user }  = useAuth();

  // Pre-fill name from auth if available
  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing state from external auth source is intentional
      setData(prev => prev.name ? prev : { ...prev, name: user.user_metadata.full_name });
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('onboarding_data', JSON.stringify(data));
  }, [data]);

  const updateData = (newData) => {
    setData(prev => ({ ...prev, ...newData }));
  };

  const nextStep = () => {
    if (step < 4) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      handleFinalLaunch();
    }
  };

  const handleFinalLaunch = async () => {
    setIsLaunching(true);
    setSaveError('');

    // Save to Supabase if user is authenticated
    if (user?.id) {
      try {
        // Update profile display name if provided
        if (data.name) {
          await updateProfile(user.id, {
            full_name:   data.name,
            job_title:   data.role,
          });
        }

        // Save onboarding data
        await updateOnboarding(user.id, {
          completed:         true,
          completed_at:      new Date().toISOString(),
          fitness_level:     'beginner',
          primary_goal:      data.role === 'engineer' ? 'reduce_pain' : 'improve_posture',
          work_hours_per_day: (() => {
            try {
              const [sh, sm] = data.startTime.split(':').map(Number);
              const [eh, em] = data.endTime.split(':').map(Number);
              return Math.round(((eh * 60 + em) - (sh * 60 + sm)) / 60);
            } catch { return 8; }
          })(),
          break_interval_min:  data.breakInterval,
          intake_data: {
            role:          data.role,
            screenTime:    data.screenTime,
            painLevels:    data.painLevels,
            selectedZones: data.selectedZones,
            workDays:      data.workDays,
            startTime:     data.startTime,
            endTime:       data.endTime,
            notifications: data.notifications,
          },
        });
      } catch (err) {
        console.error('Failed to save onboarding to Supabase:', err);
        setSaveError('Saved locally — data will sync when you reconnect.');
        // Non-blocking — don't stop the user from proceeding
      }
    }

    localStorage.setItem('onboarding_complete', 'true');
    setTimeout(() => navigate('/dashboard'), 2000);
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSkip = () => {
    localStorage.setItem('onboarding_complete', 'true');
    navigate('/dashboard');
  };

  return (
    <div className="onboard-page">
      <Cursor />

      {/* Background Blobs */}
      <div className="bb bb1" />
      <div className="bb bb2" />
      <div className="bb bb3" />

      <header className="onboard-hdr">
        <div className="logo">Micro<span>Move</span></div>
        <button className="skip-btn" onClick={handleSkip}>
          Skip setup →
        </button>
      </header>

      <OnboardingProgress currentStep={step} />

      <main className="onboard-body">
        <div className="step-container">
          {step === 1 && <Step1Profile data={data} onChange={updateData} />}
          {step === 2 && <Step2PainMap data={data} onChange={updateData} />}
          {step === 3 && <Step3Schedule data={data} onChange={updateData} />}
          {step === 4 && <Step4Summary data={data} isLaunching={isLaunching} />}
        </div>

        {saveError && (
          <div style={{
            textAlign: 'center',
            marginTop: '12px',
            fontSize: '0.78rem',
            color: '#F1A935',
            background: 'rgba(241,169,53,0.08)',
            padding: '8px 16px',
            borderRadius: '8px',
            maxWidth: '480px',
            margin: '12px auto 0',
          }}>
            ⚠️ {saveError}
          </div>
        )}
      </main>

      <footer className="step-nav">
        <button
          className="back-btn"
          onClick={prevStep}
          disabled={step === 1}
        >
          ← Back
        </button>

        <div className="step-ctr" style={{ fontSize: '.77rem', color: 'var(--muted)' }}>
          Step <strong style={{ color: 'var(--text)' }}>{step}</strong> of 4
        </div>

        <button
          className={`next-btn ${step === 4 ? 'launch' : ''}`}
          onClick={nextStep}
          disabled={isLaunching}
        >
          {isLaunching ? '🚀 Launching...' : step === 4 ? '🚀 Launch My Plan' : 'Continue →'}
        </button>
      </footer>
    </div>
  );
}
