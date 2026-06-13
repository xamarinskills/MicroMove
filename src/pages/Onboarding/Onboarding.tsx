import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import './Onboarding.css';

export default function Onboarding() {
  const navigate = useNavigate();

  // State
  const [curStep, setCurStep] = useState(1);
  const [fitnessLevel, setFitnessLevel] = useState('beginner');
  const [primaryGoals, setPrimaryGoals] = useState<string[]>([]);
  const [workSetup, setWorkSetup] = useState('desk');
  const [hoursAtDesk, setHoursAtDesk] = useState(6);
  const [breaksPerDay, setBreaksPerDay] = useState(10);
  const [notifTime, setNotifTime] = useState('09:00');

  // Query Onboarding State
  const { data: obData, isLoading } = useQuery({
    queryKey: ['onboarding'],
    queryFn: () => api.get<any>('/api/progress/onboarding'),
  });

  useEffect(() => {
    if (obData) {
      if (obData.status === 'completed') {
        navigate('/dashboard');
        return;
      }
      if (obData.step_reached > 1 && obData.step_reached <= 4) {
        setCurStep(obData.step_reached);
      }
      if (obData.fitness_level) setFitnessLevel(obData.fitness_level);
      if (obData.primary_goals) setPrimaryGoals(obData.primary_goals);
      if (obData.work_setup) setWorkSetup(obData.work_setup);
      if (obData.hours_at_desk) setHoursAtDesk(obData.hours_at_desk);
      if (obData.breaks_per_day) setBreaksPerDay(obData.breaks_per_day);
      if (obData.answers?.preferred_notification_time) setNotifTime(obData.answers.preferred_notification_time);
    }
  }, [obData, navigate]);

  // Mutation
  const { mutate: updateOnboarding, isPending } = useMutation({
    mutationFn: (payload: any) => api.patch('/api/progress/onboarding', payload),
    onSuccess: (data: any) => {
      if (data.status === 'completed') {
        navigate('/dashboard');
      }
    }
  });

  const goNext = () => {
    if (curStep < 4) {
      const nextStep = curStep + 1;
      setCurStep(nextStep);
      
      const payload: any = { step_reached: nextStep };
      if (curStep === 1) payload.fitness_level = fitnessLevel;
      if (curStep === 2) payload.primary_goals = primaryGoals;
      if (curStep === 3) {
        payload.work_setup = workSetup;
        payload.hours_at_desk = hoursAtDesk;
      }
      updateOnboarding(payload);
    } else {
      updateOnboarding({
        status: 'completed',
        fitness_level: fitnessLevel,
        primary_goals: primaryGoals,
        work_setup: workSetup,
        hours_at_desk: hoursAtDesk,
        breaks_per_day: breaksPerDay,
        answers: { preferred_notification_time: notifTime }
      });
    }
  };

  const goPrev = () => {
    if (curStep > 1) {
      setCurStep(curStep - 1);
    }
  };

  const toggleGoal = (goal: string) => {
    setPrimaryGoals(prev => 
      prev.includes(goal) ? prev.filter(g => g !== goal) : [...prev, goal]
    );
  };

  if (isLoading) {
    return <div className="onboard-page"><div className="onboard-body" style={{ alignItems: 'center', color: 'var(--mu2)' }}>Loading your setup...</div></div>;
  }

  // Calculate Progress line widths
  const getLineStyle = (step: number) => {
    if (curStep > step) return { width: '100%' };
    return { width: '0%' };
  };

  const getDotClass = (step: number) => {
    if (curStep > step) return 'prog-dot done';
    if (curStep === step) return 'prog-dot active';
    return 'prog-dot';
  };

  return (
    <div className="onboard-page">
      <div className="bb bb1"></div>
      <div className="bb bb2"></div>
      <div className="bb bb3"></div>

      {/* Header */}
      <header className="onboard-hdr">
        <div className="logo">Micro<span>Move</span></div>
        <button className="back-btn" onClick={() => updateOnboarding({ status: 'completed' })}>
          Skip setup →
        </button>
      </header>

      {/* Progress Bar */}
      <div className="prog-bar-wrap">
        <div className={`prog-step ${curStep >= 1 ? 'cur' : ''}`}>
          <div className={getDotClass(1)}>{curStep > 1 ? '✓' : '1'}</div>
          <div className="prog-lbl">Welcome</div>
        </div>
        <div className="prog-line"><div className="prog-line-fill" style={getLineStyle(1)}></div></div>

        <div className={`prog-step ${curStep >= 2 ? 'cur' : ''}`}>
          <div className={getDotClass(2)}>{curStep > 2 ? '✓' : '2'}</div>
          <div className="prog-lbl">Goals</div>
        </div>
        <div className="prog-line"><div className="prog-line-fill" style={getLineStyle(2)}></div></div>

        <div className={`prog-step ${curStep >= 3 ? 'cur' : ''}`}>
          <div className={getDotClass(3)}>{curStep > 3 ? '✓' : '3'}</div>
          <div className="prog-lbl">Work Setup</div>
        </div>
        <div className="prog-line"><div className="prog-line-fill" style={getLineStyle(3)}></div></div>

        <div className={`prog-step ${curStep >= 4 ? 'cur' : ''}`}>
          <div className={getDotClass(4)}>{curStep > 4 ? '✓' : '4'}</div>
          <div className="prog-lbl">Preferences</div>
        </div>
      </div>

      {/* Body */}
      <div className="onboard-body">
        <div className="step-container">

          {/* STEP 1 */}
          {curStep === 1 && (
            <div className="step-panel">
              <div className="step-eye"><div className="step-pill">Step 1 of 4</div><div className="step-tag">Takes 60 seconds</div></div>
              <h1 className="step-title">Let's personalise<br/>your experience.</h1>
              <p className="step-sub">Tell us your current fitness level so MicroMove can build the perfect break schedule — perfectly balanced for your capability.</p>
              
              <div className="form-grp">
                <label className="form-lbl">Your Fitness Level</label>
                <div className="role-grid">
                  <div className={`role-card ${fitnessLevel === 'beginner' ? 'sel' : ''}`} onClick={() => setFitnessLevel('beginner')}>
                    <span className="re">🌱</span>
                    <div>
                      <div className="rl">Beginner</div>
                      <div className="rs">Just starting out</div>
                    </div>
                    {fitnessLevel === 'beginner' && <div className="pc-check" style={{ marginLeft: 'auto', background: 'var(--accent)', color: '#000' }}>✓</div>}
                  </div>
                  <div className={`role-card ${fitnessLevel === 'intermediate' ? 'sel' : ''}`} onClick={() => setFitnessLevel('intermediate')}>
                    <span className="re">⚡️</span>
                    <div>
                      <div className="rl">Intermediate</div>
                      <div className="rs">I exercise somewhat regularly</div>
                    </div>
                    {fitnessLevel === 'intermediate' && <div className="pc-check" style={{ marginLeft: 'auto', background: 'var(--accent)', color: '#000' }}>✓</div>}
                  </div>
                  <div className={`role-card ${fitnessLevel === 'advanced' ? 'sel' : ''}`} onClick={() => setFitnessLevel('advanced')}>
                    <span className="re">🔥</span>
                    <div>
                      <div className="rl">Advanced</div>
                      <div className="rs">Very active lifestyle</div>
                    </div>
                    {fitnessLevel === 'advanced' && <div className="pc-check" style={{ marginLeft: 'auto', background: 'var(--accent)', color: '#000' }}>✓</div>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2 */}
          {curStep === 2 && (
            <div className="step-panel">
              <div className="step-eye"><div className="step-pill">Step 2 of 4</div><div className="step-tag">Select all that apply</div></div>
              <h1 className="step-title">What are your goals?</h1>
              <p className="step-sub">MicroMove will prioritise exercises that <span>fix exactly what you need</span> — whether it's pain relief or energy.</p>
              
              <div className="pain-cards-grid">
                {[
                  { id: 'pain_relief', icon: '🩺', title: 'Pain Relief', desc: 'Reduce neck, back, or wrist pain' },
                  { id: 'better_posture', icon: '🦒', title: 'Better Posture', desc: 'Fix slouching and tech neck' },
                  { id: 'energy', icon: '🔋', title: 'More Energy', desc: 'Beat the afternoon slump' },
                  { id: 'flexibility', icon: '🧘', title: 'Flexibility', desc: 'Feel less stiff at the end of the day' }
                ].map(goal => {
                  const isActive = primaryGoals.includes(goal.id);
                  return (
                    <div key={goal.id} className={`pain-card ${isActive ? 'active' : ''}`} onClick={() => toggleGoal(goal.id)}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span className="re">{goal.icon}</span>
                        <div className="pc-check">{isActive && '✓'}</div>
                      </div>
                      <div className="rl">{goal.title}</div>
                      <div className="rs" style={{ marginTop: '6px' }}>{goal.desc}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3 */}
          {curStep === 3 && (
            <div className="step-panel">
              <div className="step-eye"><div className="step-pill">Step 3 of 4</div><div className="step-tag">We adapt to your desk</div></div>
              <h1 className="step-title">Your Work Setup</h1>
              <p className="step-sub">We need to know how you work so we can suggest appropriate breaks.</p>
              
              <div className="s3-layout">
                <div>
                  <div className="form-grp">
                    <label className="form-lbl">Where do you work?</label>
                    <div className="role-grid">
                      {[
                        { id: 'desk', icon: '🪑', title: 'Traditional Desk' },
                        { id: 'standing-desk', icon: '🧍', title: 'Standing Desk' },
                        { id: 'couch', icon: '🛋️', title: 'Couch / Bed' },
                        { id: 'mix', icon: '🔄', title: 'A Mix of Everything' }
                      ].map(setup => (
                        <div key={setup.id} className={`role-card ${workSetup === setup.id ? 'sel' : ''}`} onClick={() => setWorkSetup(setup.id)}>
                          <span className="re">{setup.icon}</span>
                          <div className="rl">{setup.title}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="form-grp" style={{ marginTop: '40px' }}>
                    <label className="form-lbl">Hours at Desk Per Day</label>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                      <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent)' }}>{hoursAtDesk} <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 500 }}>hours</span></span>
                    </div>
                    <input 
                      type="range" 
                      min="1" max="16" 
                      value={hoursAtDesk} 
                      onChange={(e) => setHoursAtDesk(Number(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--accent)', height: '6px', borderRadius: '100px', appearance: 'none', background: 'rgba(255,255,255,0.1)', cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4 */}
          {curStep === 4 && (
            <div className="step-panel" style={{ textAlign: 'center' }}>
              <div className="step-eye" style={{ justifyContent: 'center' }}><div className="step-pill">Step 4 of 4</div><div className="step-tag">Final touches</div></div>
              <h1 className="step-title">Break Preferences</h1>
              <p className="step-sub" style={{ margin: '0 auto 36px' }}>Set your daily targets. We auto-pause during meetings.</p>
              
              <div style={{ maxWidth: '400px', margin: '0 auto', textAlign: 'left' }}>
                <div className="form-grp">
                  <label className="form-lbl">Daily Break Target</label>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--accent)' }}>{breaksPerDay} <span style={{ fontSize: '0.8rem', color: 'var(--muted)', fontWeight: 500 }}>breaks</span></span>
                  </div>
                  <input 
                    type="range" 
                    min="1" max="20" 
                    value={breaksPerDay} 
                    onChange={(e) => setBreaksPerDay(Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent)', height: '6px', borderRadius: '100px', appearance: 'none', background: 'rgba(255,255,255,0.1)', cursor: 'pointer' }}
                  />
                </div>

                <div className="form-grp" style={{ marginTop: '40px' }}>
                  <label className="form-lbl">Preferred First Notification Time</label>
                  <input 
                    type="time" 
                    className="form-inp" 
                    value={notifTime}
                    onChange={(e) => setNotifTime(e.target.value)}
                    style={{ fontSize: '1.2rem', padding: '14px 16px' }}
                  />
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Navigation */}
      <div className="step-nav">
        <button className="back-btn" onClick={goPrev} disabled={curStep === 1 || isPending}>
          ← Back
        </button>
        <div className="ob-step-counter" style={{ fontSize: '0.77rem', color: 'var(--muted)' }}>
          Step <b style={{ color: 'var(--text)' }}>{curStep}</b> of 4
        </div>
        <button 
          className={`next-btn ${curStep === 4 ? 'launch' : ''}`} 
          onClick={goNext} 
          disabled={isPending || (curStep === 2 && primaryGoals.length === 0)}
        >
          {isPending ? 'Saving...' : curStep === 4 ? '🚀 Launch My Plan' : 'Continue →'}
        </button>
      </div>
    </div>
  );
}
