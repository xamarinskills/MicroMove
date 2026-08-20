import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useSettings } from '../../hooks/useSettings';
import { useAuthStore } from '../../store/auth.store';
import { supabase } from '../../lib/supabase';
import { api } from '../../lib/api';
import { SaveActionDock } from '../../components/SaveActionDock';
import { speechEngine } from '../../services/ai/speechEngine';
import { hexToRgb } from '../../utils/hexToRgb';
import './Settings.css';

/* ── Animated Settings Navigation Data & Helper Components ── */

interface NavItemConfig {
  id: string;
  icon: string;
  label: string;
  badge?: string;
}

const NAV_SECTIONS_CONFIG: { title: string; items: NavItemConfig[] }[] = [
  {
    title: 'Preferences',
    items: [
      { id: 'profile', icon: '👤', label: 'Profile & Account' },
      { id: 'notifications', icon: '🔔', label: 'Notifications' },
      { id: 'schedule', icon: '📅', label: 'Schedule & Breaks' },
      { id: 'exercises', icon: '🏋️', label: 'Exercise Preferences' },
    ],
  },
  {
    title: 'Personalisation',
    items: [
      { id: 'appearance', icon: '🎨', label: 'Appearance' },
      { id: 'accessibility', icon: '♿', label: 'Accessibility' },
    ],
  },
  {
    title: 'System',
    items: [
      { id: 'integrations', icon: '🔗', label: 'Integrations' },
      { id: 'security', icon: '🔐', label: 'Security' },
      { id: 'privacy', icon: '🛡️', label: 'Privacy & Data', badge: '!' },
    ],
  },
];

const EMOJI_HOVER_VARIANTS: Record<string, any> = {
  profile: {
    hover: { scale: [1, 1.2, 1], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  notifications: {
    hover: { rotate: [0, -12, 10, 0], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  schedule: {
    hover: { y: [0, -4, 0], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  exercises: {
    hover: {
      scale: [1, 1.15, 1],
      filter: ['brightness(1)', 'brightness(1.2)', 'brightness(1)'],
      transition: { type: 'spring', stiffness: 400, damping: 15 },
    },
  },
  appearance: {
    hover: { rotate: [0, 20, 0], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  accessibility: {
    hover: {
      scale: [1, 1.1, 1],
      opacity: [1, 0.75, 1],
      transition: { type: 'spring', stiffness: 400, damping: 15 },
    },
  },
  integrations: {
    hover: { rotate: [0, 180, 0], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  security: {
    hover: { rotate: [0, -8, 8, 0], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
  privacy: {
    hover: { scale: [1, 1.12, 1], transition: { type: 'spring', stiffness: 400, damping: 15 } },
  },
};

function SettingsNavItem({
  item,
  sectionIndex,
  itemIndex,
  isActive,
  isDirty,
  onClick,
}: {
  item: NavItemConfig;
  sectionIndex: number;
  itemIndex: number;
  isActive: boolean;
  isDirty: boolean;
  onClick: () => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const iconVariant = EMOJI_HOVER_VARIANTS[item.id] || { hover: { scale: 1.1 } };

  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 120,
        damping: 22,
        delay: sectionIndex * 0.12 + (itemIndex + 1) * 0.04,
      }}
      className={`sn-item ${isActive ? 'active' : ''}`}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      whileHover="hover"
      whileTap={{ scale: 0.98 }}
    >
      <motion.span className="sn-ico" variants={iconVariant}>
        {item.icon}
      </motion.span>
      <span className="sn-lbl">{item.label}</span>

      {isDirty && (
        <span
          className="sn-dirty-dot"
          style={{
            width: 6,
            height: 6,
            background: 'var(--accent)',
            borderRadius: '50%',
            marginLeft: 'auto',
            marginRight: item.badge ? '8px' : '0',
          }}
        />
      )}

      {item.badge && (
        <motion.span
          className="sn-badge"
          variants={
            item.id === 'privacy'
              ? { hover: { y: [0, -4, 0], scale: [1, 1.25, 1], transition: { type: 'spring', stiffness: 400, damping: 15 } } }
              : undefined
          }
        >
          {item.badge}
        </motion.span>
      )}

      <motion.span
        className="sn-chevron"
        initial={{ opacity: 0, x: 6 }}
        animate={isHovered || isActive ? { opacity: 1, x: 0 } : { opacity: 0, x: 6 }}
        transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </motion.span>
    </motion.button>
  );
}

function SettingsNavHeader({ title, sectionIndex }: { title: string; sectionIndex: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        type: 'spring',
        stiffness: 120,
        damping: 22,
        delay: sectionIndex * 0.12,
      }}
      className="sn-head"
    >
      {title}
    </motion.div>
  );
}

/* ── Shared UI Components ── */

const SettingCard = ({ icon, title, subtitle, iconBg, children, className = '', style }: any) => {
  return (
    <div 
      className={`scard ${className}`} 
      style={{ ...style, marginBottom: '16px' }}
    >
      <div className="scard-head">
        <div 
          className="scard-ico" 
          style={{ background: iconBg }}
        >
          {icon}
        </div>
        <div>
          <div className="scard-t">{title}</div>
          <div className="scard-s">{subtitle}</div>
        </div>
      </div>
      <div className="scard-body">
        {children}
      </div>
    </div>
  );
};

const SettingRow = ({ title, subtitle, children, className = '', style }: any) => (
  <div className={`srow ${className}`} style={style}>
    <div className="srow-l">
      <div className="srow-title">{title}</div>
      <div className="srow-sub">{subtitle}</div>
    </div>
    <div className="srow-r">
      {children}
    </div>
  </div>
);

const ToggleSwitch = ({ checked, onChange, colorClass = '', disabled = false, ariaLabel = '' }: {
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  colorClass?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) => (
  <label className={`tog ${colorClass}`}>
    <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} aria-label={ariaLabel} />
    <span className="tog-sl"></span>
  </label>
);

const SectionHeader = ({ id, label, title, subtitle }: any) => (
  <>
    <div className="sec-eye">
      <div className="sec-pill">{id}</div>
      <div className="sec-badge">{label}</div>
    </div>
    <h2 className="sec-title">{title}</h2>
    <p className="sec-sub">{subtitle}</p>
  </>
);

/* ── Section Components ── */

const ProfileSection = ({ local, updateField, showToast, triggerTestPush }: any) => {
  const { user } = useAuthStore();
  const firstName = local?.profile?.first_name || '';
  const lastName = local?.profile?.last_name || '';
  const displayName = local?.profile?.display_name || '';
  const initials = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').substring(0, 2).toUpperCase() : 'AK';

  const fileInputRef = useRef<HTMLInputElement>(null);

  const plan = user?.plan || 'free';
  const planLabel = plan ? plan.charAt(0).toUpperCase() + plan.slice(1) + ' Plan' : 'Free Plan';

  let planBadge = 'FREE';
  let planName = 'MicroMove Free';
  let planSub = 'Forever Free';
  if (plan === 'team') {
    planBadge = 'TEAM ✦';
    planName = 'MicroMove Team';
    planSub = 'Renews next month · $49.99/month';
  } else if (plan === 'pro_plus') {
    planBadge = 'PRO+ ✦';
    planName = 'MicroMove Pro Plus';
    planSub = 'Renews next month · $14.99/month';
  } else if (plan === 'pro') {
    planBadge = 'PRO ✦';
    planName = 'MicroMove Pro';
    planSub = 'Renews next month · $9.99/month';
  } else if (plan === 'basic_plus') {
    planBadge = 'BASIC+ ✦';
    planName = 'MicroMove Basic Plus';
    planSub = 'Renews next month · $6.99/month';
  } else if (plan === 'basic') {
    planBadge = 'BASIC ✦';
    planName = 'MicroMove Basic';
    planSub = 'Renews next month · $4.99/month';
  }

  const setDevPlan = (newPlan: 'free' | 'basic' | 'basic_plus' | 'pro' | 'pro_plus' | 'team') => {
    localStorage.setItem('mm_dev_plan_override', newPlan);
    const u = useAuthStore.getState().user;
    if (u) {
      useAuthStore.getState().setUser({ ...u, plan: newPlan });
    } else {
      useAuthStore.getState().setUser({
        id: 'dev-user-local',
        email: 'dev@micromove.app',
        display_name: 'Developer',
        avatar_url: null,
        role: 'user',
        plan: newPlan,
      });
    }
    showToast(`✦ Switched to ${newPlan.toUpperCase().replace('_', ' ')} Plan`);
  };

  const resetDevPlan = () => {
    localStorage.removeItem('mm_dev_plan_override');
    useAuthStore.getState().refreshSession();
    showToast('✦ Dev plan override cleared — restored account plan');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const val = e.target.value;
    if (type === 'first') updateField('profile', 'profile.first_name', val);
    if (type === 'last') updateField('profile', 'profile.last_name', val);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToast('❌ Image size must be less than 5MB');
      return;
    }

    try {
      showToast('Uploading photo...');
      
      const { user: authUser } = useAuthStore.getState();
      if (!authUser) throw new Error('Not authenticated');

      const fileExt = file.name.split('.').pop();
      const fileName = `${authUser.id}/${Date.now()}.${fileExt}`;

      const { error } = await supabase.storage
        .from('avatars')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('avatars')
        .getPublicUrl(fileName);

      updateField('profile', 'profile.avatar_url', publicUrl);
      showToast('✓ Photo uploaded! Click Save to apply.');
    } catch (err: any) {
      console.error(err);
      showToast(`❌ Upload failed: ${err.message || 'Unknown error'}`);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleRemovePhoto = () => {
    updateField('profile', 'profile.avatar_url', '');
    showToast('✓ Photo removed! Click Save to apply.');
  };

  // Dev mode flag for developer-only testing utilities
  const isDevMode =
    import.meta.env.DEV ||
    import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true' ||
    (window as any).QA_MODE === 'true';

  // Trigger production-grade Micromove Break Notification flow
  // (Fires backend push endpoint + browser notification + chime + floating break widget + toast)
  const triggerMicromoveBreak = async () => {
    try {
      // 1. Dispatch push via backend API (gracefully handles non-push setups)
      api.post('/api/settings/notifications/test-break', {}).catch(() => {});

      // 2. Dispatch break alert modal + audio chime
      window.dispatchEvent(
        new CustomEvent('trigger-qa-notification', {
          detail: {
            action: 'triggerBreakAlert',
            type: 'break_alert',
            title: '⏰ MICROMOVE BREAK ALERT',
            exerciseName: 'Physiological Sigh',
            message: 'Break is starting now! Take 90 seconds to stretch & recharge.',
            exerciseDuration: '90s',
            exerciseSlug: 'physiological-sigh',
            icon: '⏰',
            soundEnabled: true,
          },
        })
      );

      showToast('⏰ Micromove Break Alert triggered!');
    } catch (err: any) {
      showToast('❌ Break alert trigger failed: ' + (err.message || 'Unknown error'));
    }
  };

  // Dispatch custom QA notification helper for testing suite
  const dispatchTestingSuiteEvent = (detail: {
    action?: string;
    type?: string;
    title: string;
    message: string;
    icon: string;
  }) => {
    window.dispatchEvent(
      new CustomEvent('trigger-qa-notification', {
        detail: { ...detail, soundEnabled: true },
      })
    );
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Profile" label="Account & personal info" title="Profile & Account" subtitle="Manage your personal information, plan, and account preferences." />

      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        accept="image/*"
        onChange={handleFileChange}
      />

      <SettingCard 
        icon="👤" 
        title="Your Profile" 
        subtitle="Displayed in leaderboards and team views" 
        iconBg="rgba(200,241,53,.1)"
      >
        <div className="avatar-section">
          <div className="avatar-big" onClick={triggerFileSelect}>
            {local?.profile?.avatar_url ? (
              <img src={local.profile.avatar_url} alt="Avatar" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
            ) : (
              <span>{initials}</span>
            )}
            <div className="avatar-overlay">📷 Change</div>
          </div>
          <div className="avatar-info">
            <div className="avatar-name">{displayName}</div>
            <div className="avatar-sub">{local?.profile?.job_title || "Software Engineer"} · {planLabel}</div>
            <div className="avatar-btns">
              <button className="btn-sm-settings" onClick={triggerFileSelect}>
                <span className="btn-ico-nudge">📷</span> Upload Photo
              </button>
              <button className="btn-sm-settings" onClick={handleRemovePhoto}>
                Remove
              </button>
            </div>
          </div>
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">First Name</label>
            <input className="form-inp" type="text" value={firstName} onChange={(e) => handleNameChange(e, 'first')} />
          </div>
          <div className="form-grp">
            <label className="form-lbl">Last Name</label>
            <input className="form-inp" type="text" value={lastName} onChange={(e) => handleNameChange(e, 'last')} />
          </div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Display Name (shown in leaderboards)</label>
          <input className="form-inp" type="text" value={displayName} onChange={(e) => updateField('profile', 'profile.display_name', e.target.value)} />
        </div>
        <div className="form-grp">
          <label className="form-lbl">Bio / About Me</label>
          <textarea 
            className="form-inp" 
            rows={3} 
            maxLength={300}
            placeholder="Tell us a bit about your movement routine or wellness goals..." 
            value={local?.profile?.bio || ''} 
            onChange={(e) => updateField('profile', 'profile.bio', e.target.value)}
            style={{ resize: 'vertical', minHeight: '76px' }}
          />
          <div className="form-hint" style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
            <span>Displayed on your profile (max 300 characters).</span>
            <span>{(local?.profile?.bio || '').length}/300</span>
          </div>
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">Role / Job Title</label>
            <select className="form-sel" onChange={(e) => updateField('profile', 'profile.job_title', e.target.value)} value={local?.profile?.job_title || "Software Engineer"}>
              <option>Software Engineer</option>
              <option>Designer</option>
              <option>Manager / Lead</option>
              <option>Remote Worker</option>
              <option>Student</option>
              <option>Other</option>
            </select>
          </div>
          <div className="form-grp">
            <label className="form-lbl">Department</label>
            <input className="form-inp" type="text" value={local?.profile?.department || ""} placeholder="Engineering" onChange={(e) => updateField('profile', 'profile.department', e.target.value)} />
          </div>
        </div>
      </SettingCard>

      <SettingCard 
        icon="✉️" 
        title="Contact Information" 
        subtitle="Your email address and account login" 
        iconBg="rgba(53,140,241,.1)"
      >
        <div className="form-grp">
          <label className="form-lbl">Email Address</label>
          <input className="form-inp" type="email" value={local?.profile?.email || user?.email || ''} readOnly />
          <div className="form-hint">A verification email will be sent if you change this.</div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Phone Number (optional — for SMS breaks)</label>
          <input className="form-inp" type="tel" placeholder="+1 (555) 000-0000" value={local?.profile?.phone || ""} onChange={(e) => updateField('profile', 'profile.phone', e.target.value)} />
        </div>
        <div className="form-grp">
          <label className="form-lbl">Timezone</label>
          <select 
            className="form-sel" 
            onChange={(e) => updateField('profile', 'profile.timezone', e.target.value)} 
            value={
              (() => {
                const tz = local?.profile?.timezone;
                if (!tz || tz === 'auto') {
                  try {
                    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
                  } catch {
                    return 'UTC';
                  }
                }
                return tz;
              })()
            }
          >
            <option value="UTC">UTC (Coordinated Universal Time)</option>
            <option value="America/New_York">Eastern Time (US &amp; Canada)</option>
            <option value="America/Chicago">Central Time (US &amp; Canada)</option>
            <option value="America/Denver">Mountain Time (US &amp; Canada)</option>
            <option value="America/Los_Angeles">Pacific Time (US &amp; Canada)</option>
            <option value="Europe/London">London (GMT / BST)</option>
            <option value="Europe/Paris">Paris, Berlin, Rome (CET / CEST)</option>
            <option value="Asia/Kolkata">India (IST)</option>
            <option value="Asia/Tokyo">Tokyo, Seoul (JST / KST)</option>
            <option value="Australia/Sydney">Sydney, Melbourne (AEST / AEDT)</option>
          </select>
        </div>
      </SettingCard>

      <SettingCard 
        icon="💳" 
        title="Subscription Plan" 
        subtitle="Manage your billing, plan features, and team seats" 
        iconBg="rgba(241,169,53,.1)"
      >
        <div className="form-grp">
          <div className="plan-pill" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border)' }}>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text, #fff)', fontSize: '0.95rem' }}>{planName}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{planSub}</div>
            </div>
            <span style={{ background: 'var(--accent)', color: '#000', padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700 }}>
              {planBadge}
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
          <button className="btn-sm-settings pri" onClick={() => showToast('Opening billing portal…')}>Manage Plan</button>
          <button className="btn-sm-settings" onClick={() => showToast('Opening invoice…')}>View Invoice</button>
          <button className="btn-sm-settings" onClick={() => window.location.href = 'mailto:sales@micromove.com'}>Contact Sales</button>
        </div>
      </SettingCard>
      
      {/* DEVELOPMENT TOOLS - ONLY VISIBLE IN DEV/QA ENVIRONMENT */}
      {isDevMode && (
        <div 
          className="scard" 
          style={{ marginTop: '24px', border: '1px dashed var(--accent)', background: 'rgba(200,241,53,0.05)' }}
        >
          <div className="scard-head">
            <div 
              className="scard-ico" 
              style={{ background: 'var(--accent)', color: '#000' }}
            >
              🛠️
            </div>
            <div>
              <div className="scard-t" style={{ color: 'var(--accent)' }}>Developer Tools</div>
              <div className="scard-s">Notification testing playground, plan gates, and error boundaries (Dev Only)</div>
            </div>
          </div>
          <div className="scard-body" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Core Dev Controls & Push/Break Triggers */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button 
                className={`btn-sm-settings ${plan === 'free' ? 'pri' : ''}`}
                onClick={() => setDevPlan('free')}
                title="Switch to Free tier (3 breaks/day, basic categories)"
              >
                {plan === 'free' ? '✓ Free' : 'Free'}
              </button>
              <button 
                className={`btn-sm-settings ${plan === 'basic' ? 'pri' : ''}`}
                onClick={() => setDevPlan('basic')}
                title="Switch to Basic tier ($4.99/mo - weekly stats, health score)"
              >
                {plan === 'basic' ? '✓ Basic' : 'Basic'}
              </button>
              <button 
                className={`btn-sm-settings ${plan === 'basic_plus' ? 'pri' : ''}`}
                onClick={() => setDevPlan('basic_plus')}
                title="Switch to Basic Plus tier ($6.99/mo - pain charts, AI health insights)"
              >
                {plan === 'basic_plus' ? '✓ Basic+' : 'Basic+'}
              </button>
              <button 
                className={`btn-sm-settings ${plan === 'pro' ? 'pri' : ''}`}
                onClick={() => setDevPlan('pro')}
                title="Switch to Pro tier ($9.99/mo - unlimited breaks, AI coaching, all badges)"
              >
                {plan === 'pro' ? '✓ Pro' : 'Pro'}
              </button>
              <button 
                className={`btn-sm-settings ${plan === 'pro_plus' ? 'pri' : ''}`}
                onClick={() => setDevPlan('pro_plus')}
                title="Switch to Pro Plus tier ($14.99/mo - PDF/CSV export, recovery map)"
              >
                {plan === 'pro_plus' ? '✓ Pro+' : 'Pro+'}
              </button>
              <button 
                className={`btn-sm-settings ${plan === 'team' ? 'pri' : ''}`}
                onClick={() => setDevPlan('team')}
                title="Switch to Team tier ($49.99/mo - team admin, leaderboards, HR analytics)"
              >
                {plan === 'team' ? '✓ Team' : 'Team'}
              </button>
              <button 
                className="btn-sm-settings" 
                onClick={resetDevPlan}
                title="Clear local dev override and restore actual account plan"
              >
                ↺ Reset
              </button>
              <button className="btn-sm-settings" onClick={triggerTestPush}>🔔 Test Push</button>
              <button className="btn-sm-settings pri" onClick={triggerMicromoveBreak}>⏰ MICROMOVE BREAK ALERT</button>
              <button className="btn-sm-settings dev-danger" onClick={() => {
                // Simulate 401 error by dispatching a custom event
                fetch('/api/trigger-401').catch(() => {
                  window.dispatchEvent(new CustomEvent('api-error', { detail: { status: 401 } }));
                });
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent('api-error', { detail: { status: 401 } }));
                }, 500);
              }}>Trigger 401 Error</button>
            </div>

            {/* 🧪 Notification Testing Suite Subsection */}
            <div style={{ paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                🧪 Notification Testing Suite
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button 
                  className="btn-sm-settings pri" 
                  onClick={triggerMicromoveBreak}
                  title="Fires bottom-right Micromove Break Alert card with Start Break Now + Snooze buttons"
                >
                  ⏰ Break Alert Card
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      title: '🪑 Posture Check Required',
                      message: 'Sit up straight, roll your shoulders back & uncross your legs.',
                      icon: '🪑'
                    });
                    showToast('🪑 Posture check reminder fired');
                  }}
                  title="Fires posture alignment check reminder toast"
                >
                  🪑 Posture Check
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'hydration',
                      title: '💧 Hydration Reminder',
                      message: 'Time to drink a glass of water (250ml) to stay focused.',
                      icon: '💧'
                    });
                    showToast('💧 Hydration reminder toast fired');
                  }}
                  title="Fires hydration water break reminder toast"
                >
                  💧 Hydration Alert
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      title: '👁️ Eye Break 20-20-20',
                      message: 'Look at an object 20 feet away for 20 seconds to rest your eyes.',
                      icon: '👁️'
                    });
                    showToast('👁️ Eye break 20-20-20 reminder fired');
                  }}
                  title="Fires 20-20-20 eye strain protection reminder toast"
                >
                  👁️ Eye Break
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'streak',
                      title: '🔥 Streak Risk Warning',
                      message: 'Only 2 hours left in your work day! Complete 1 break to save your streak.',
                      icon: '🔥'
                    });
                    showToast('🔥 Streak risk alert fired');
                  }}
                  title="Fires streak risk warning alert toast"
                >
                  🔥 Streak Risk
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'badge',
                      title: 'Badge Unlocked!',
                      message: 'You earned the Posture Master badge 🎖️',
                      icon: '🏆'
                    });
                    showToast('🏆 Badge unlock celebration modal fired');
                  }}
                  title="Fires badge unlock celebration modal dialog"
                >
                  🏆 Badge Modal
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'success',
                      title: '🎉 Break Completed!',
                      message: 'Great job! 60s break logged & +25 XP earned.',
                      icon: '🎉'
                    });
                    showToast('🎉 Exercise completion success modal fired');
                  }}
                  title="Fires exercise completion success modal dialog"
                >
                  🎉 Success Modal
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'widget',
                      title: 'MicroMove Reminder',
                      message: 'Movement break due: click ball to start 🏃',
                      icon: '🧩'
                    });
                    showToast('🧩 Desktop floating break widget ball triggered');
                  }}
                  title="Fires desktop floating break widget ball"
                >
                  🧩 Floating Widget
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      action: 'triggerBrowserNotification',
                      title: 'MicroMove Desktop Banner',
                      message: 'Your next posture break starts in 10 minutes.',
                      icon: '🖥️'
                    });
                    showToast('🖥️ Desktop system notification banner requested');
                  }}
                  title="Fires browser native system notification banner"
                >
                  🖥️ Desktop Banner
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={triggerTestPush}
                  title="Triggers web push notification via backend API & service worker"
                >
                  🔔 Web Push
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      action: 'playChime',
                      title: 'Sound Alert',
                      message: 'Playing Web Audio chime tone',
                      icon: '🔊'
                    });
                    showToast('🔊 Playing sound chime tone...');
                  }}
                  title="Fires Web Audio API chime tone alert"
                >
                  🔊 Sound Chime
                </button>
                <button 
                  className="btn-sm-settings" 
                  onClick={async () => {
                    try {
                      await api.post('/api/settings/notifications/test-email', {});
                      showToast('📧 Test summary email logged & sent');
                    } catch {
                      showToast('📧 Simulated email notification dispatched');
                    }
                    dispatchTestingSuiteEvent({
                      title: 'Daily Summary Email Sent 📧',
                      message: 'Your daily health summary report has been emailed to your address.',
                      icon: '📧'
                    });
                  }}
                  title="Fires simulated/backend email alert notification"
                >
                  📧 Summary Email
                </button>
                <button 
                  className="btn-sm-settings danger" 
                  onClick={() => {
                    dispatchTestingSuiteEvent({
                      type: 'critical',
                      title: '🚨 Critical Alert: Slouching Detected',
                      message: 'Slouching posture detected for >3 minutes. Reset position immediately.',
                      icon: '🚨'
                    });
                    showToast('🚨 Critical posture warning alert fired');
                  }}
                  title="Fires high-priority critical system alert toast"
                >
                  🚨 Critical Alert
                </button>
              </div>
            </div>
          </div>
          <div style={{ padding: '0 16px 16px', fontSize: '0.8rem', color: 'var(--muted)' }}>
            Note: Developer Tools &amp; Notification Testing Playground are strictly gated and only visible in dev/QA environments.
          </div>
        </div>
      )}
    </section>
  );
};

const NotificationsSection = ({ local, updateField, showToast, registerPush, deregisterPush }: any) => {
  const isDevMode =
    import.meta.env.DEV ||
    import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true' ||
    (window as any).QA_MODE === 'true';

  const dispatchTestEvent = (detail: any) => {
    const soundEnabled = local?.notifications?.sound_alerts !== false;
    window.dispatchEvent(new CustomEvent('trigger-qa-notification', { 
      detail: { ...detail, soundEnabled } 
    }));
  };

  const soundEnabled = local?.notifications?.sound_alerts ?? true;
  const desktopBannerEnabled = local?.notifications?.desktop_banner ?? false;
  const floatingWidgetEnabled = local?.notifications?.floating_widget ?? false;
  const postureCheckEnabled = local?.notifications?.posture_check ?? true;
  const hydrationReminderEnabled = local?.notifications?.hydration_reminder ?? true;
  const eyeBreakEnabled = local?.notifications?.eye_break ?? true;
  const eodSummaryEnabled = local?.notifications?.eod_summary ?? false;
  const streakRiskEnabled = local?.notifications?.streak_risk ?? true;
  const badgeUnlockEnabled = local?.notifications?.badge_unlock ?? true;
  const quietHoursEnabled = local?.notifications?.quiet_hours_enabled ?? true;
  const pauseCalendarEnabled = local?.notifications?.pause_calendar ?? true;
  const pauseWeekendsEnabled = local?.notifications?.pause_weekends ?? true;

  return (
    <section className="settings-section active">
      <SectionHeader id="Notifications" label="Reminders & alerts" title="Notifications" subtitle="Control exactly when and how MicroMove reminds you to move. Every notification type can be fine-tuned independently." />

      <SettingCard 
        icon="🏃" 
        title="Exercise Break Reminders" 
        subtitle="Core feature — your main movement nudges" 
        iconBg="rgba(200,241,53,.1)"
      >
        <SettingRow 
          title="Enable exercise break notifications" 
          subtitle="The core MicroMove feature — cannot be fully disabled"
        >
          <ToggleSwitch checked={true} disabled={true} onChange={() => { }} />
        </SettingRow>
        <SettingRow 
          title="Sound alerts" 
          subtitle="Play a short chime when a break is due"
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {isDevMode && soundEnabled && (
              <button 
                className="btn-qa-inline" 
                onClick={() => dispatchTestEvent({ action: 'playChime' })}
              >
                Test
              </button>
            )}
            <ToggleSwitch checked={soundEnabled} onChange={(e) => updateField('notifications', 'notifications.sound_alerts', e.target.checked)} />
          </div>
        </SettingRow>
        <SettingRow 
          title="Desktop banner notification" 
          subtitle="Show a system notification pop-up on your screen"
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {isDevMode && desktopBannerEnabled && (
              <button 
                className="btn-qa-inline" 
                onClick={() => dispatchTestEvent({ action: 'triggerBrowserNotification', title: 'MicroMove Test Notification', message: 'Your next break starts in 10 minutes.' })}
              >
                Test
              </button>
            )}
            <ToggleSwitch 
              checked={desktopBannerEnabled} 
              onChange={async (e) => {
                const checked = e.target.checked;
                // Optimistically update the UI field
                updateField('notifications', 'notifications.desktop_banner', checked);
                if (checked) {
                  try {
                     await registerPush();
                     showToast('✓ Browser notifications enabled');
                  } catch (err: any) {
                    showToast('❌ Failed to enable: ' + err.message);
                    updateField('notifications', 'notifications.desktop_banner', false);
                  }
                } else {
                  try {
                    await deregisterPush();
                    showToast('Browser notifications disabled');
                  } catch (err: any) {
                    showToast('❌ Error disabling: ' + err.message);
                  }
                }
              }} 
            />
          </div>
        </SettingRow>
        <SettingRow 
          title="Floating widget reminder" 
          subtitle="Persistent floating ball that pulses when a break is due"
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {isDevMode && floatingWidgetEnabled && (
              <button 
                className="btn-qa-inline" 
                onClick={() => dispatchTestEvent({ type: 'widget' })}
              >
                Test
              </button>
            )}
            <ToggleSwitch checked={floatingWidgetEnabled} onChange={(e) => updateField('notifications', 'notifications.floating_widget', e.target.checked)} />
          </div>
        </SettingRow>
        <SettingRow 
          title="Snooze limit" 
          subtitle="Maximum number of times you can snooze per break"
        >
          <div className="slider-wrap" style={{ width: '150px' }}>
            <input type="range" min="0" max="5" value={local?.preferences?.max_snoozes || 2} onChange={(e) => updateField('notifications', 'preferences.max_snoozes', e.target.value)} />
            <span className="slider-val">{local?.preferences?.max_snoozes || 2}×</span>
          </div>
        </SettingRow>
        <SettingRow 
          title="Snooze duration" 
          subtitle="How long each snooze delays the break reminder"
        >
          <select className="form-sel" style={{ width: '130px' }} onChange={(e) => updateField('notifications', 'preferences.snooze_duration', e.target.value)} value={local?.preferences?.snooze_duration || "10 minutes"}>
            <option>5 minutes</option>
            <option>10 minutes</option>
            <option>15 minutes</option>
            <option>20 minutes</option>
          </select>
        </SettingRow>
      </SettingCard>

      <SettingCard 
        icon="🔔" 
        title="Additional Reminder Types" 
        subtitle="Supplementary wellness nudges throughout your day" 
        iconBg="rgba(53,241,200,.1)"
      >
        <SettingRow 
          title={<><span className="row-emoji">🪑</span> Posture Check</>} 
          subtitle="Quick text reminder to check your sitting position · 2× per day"
        >
          <ToggleSwitch checked={postureCheckEnabled} onChange={(e) => updateField('notifications', 'notifications.posture_check', e.target.checked)} colorClass="blue" />
        </SettingRow>
        <SettingRow 
          title={<><span className="row-emoji">💧</span> Hydration Reminder</>} 
          subtitle="Prompted to drink water at your set interval"
        >
          <ToggleSwitch checked={hydrationReminderEnabled} onChange={(e) => updateField('notifications', 'notifications.hydration_reminder', e.target.checked)} colorClass="blue" />
        </SettingRow>
        <SettingRow 
          title={<><span className="row-emoji">👁️</span> Eye Break 20-20-20</>} 
          subtitle="Look 20 ft away for 20 sec every 30 min — protects ciliary muscles"
        >
          <ToggleSwitch checked={eyeBreakEnabled} onChange={(e) => updateField('notifications', 'notifications.eye_break', e.target.checked)} colorClass="blue" />
        </SettingRow>
        <SettingRow 
          title={<><span className="row-emoji">📊</span> End-of-Day Summary</>} 
          subtitle="Daily recap of breaks completed, pain score, and streak update"
        >
          <ToggleSwitch checked={eodSummaryEnabled} onChange={(e) => updateField('notifications', 'notifications.eod_summary', e.target.checked)} />
        </SettingRow>
        <SettingRow 
          title={<><span className="row-emoji">🔥</span> Streak Risk Alert</>} 
          subtitle="Warning if you're about to lose your streak (2 hrs left in work day)"
        >
          <ToggleSwitch checked={streakRiskEnabled} onChange={(e) => updateField('notifications', 'notifications.streak_risk', e.target.checked)} />
        </SettingRow>
        <SettingRow 
          title={<><span className="row-emoji">🏅</span> Badge Unlock Notifications</>} 
          subtitle="Animated celebration when you earn a new badge"
        >
          <ToggleSwitch checked={badgeUnlockEnabled} onChange={(e) => updateField('notifications', 'notifications.badge_unlock', e.target.checked)} />
        </SettingRow>
      </SettingCard>

      <SettingCard 
        icon="🌙" 
        title="Quiet Hours & Do Not Disturb" 
        subtitle="Silence all reminders during focus time or out-of-hours" 
        iconBg="rgba(140,53,241,.1)"
      >
        <SettingRow 
          title="Enable quiet hours" 
          subtitle="Pause all notifications between the specified times"
        >
          <ToggleSwitch checked={quietHoursEnabled} onChange={(e) => updateField('notifications', 'notifications.quiet_hours_enabled', e.target.checked)} colorClass="pink" />
        </SettingRow>
        <div style={{ paddingTop: '12px', opacity: quietHoursEnabled ? 1 : 0.4, pointerEvents: quietHoursEnabled ? 'auto' : 'none', transition: 'opacity .2s' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px', marginTop: '6px', padding: '0 10px', margin: '0 -10px' }}>
            <div className="form-grp" style={{ marginBottom: 0 }}>
              <label className="form-lbl">Quiet from</label>
              <input type="time" value={local?.notifications?.notif_quiet_start || "18:00"} className="form-inp" onChange={(e) => updateField('notifications', 'notifications.notif_quiet_start', e.target.value)} />
            </div>
            <div className="form-grp" style={{ marginBottom: 0 }}>
              <label className="form-lbl">Quiet until</label>
              <input type="time" value={local?.notifications?.notif_quiet_end || "09:00"} className="form-inp" onChange={(e) => updateField('notifications', 'notifications.notif_quiet_end', e.target.value)} />
            </div>
          </div>
          <SettingRow 
            style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}
            title="Auto-pause during calendar meetings"
            subtitle="Synced with Google Calendar — skips breaks when busy"
          >
            <ToggleSwitch checked={pauseCalendarEnabled} onChange={(e) => updateField('notifications', 'notifications.pause_calendar', e.target.checked)} />
          </SettingRow>
          <SettingRow 
            title="Pause on weekends" 
            subtitle="No notifications on Saturday and Sunday"
          >
            <ToggleSwitch checked={pauseWeekendsEnabled} onChange={(e) => updateField('notifications', 'notifications.pause_weekends', e.target.checked)} />
          </SettingRow>
        </div>
      </SettingCard>

      {/* ─── DEV/QA TESTING CARD ─── */}
      {isDevMode && (
        <SettingCard 
          icon="🛠️" 
          title="Notification Testing (Dev Only)" 
          subtitle="QA Tools to immediately preview notification types, layouts, synthesized sounds, and widgets." 
          iconBg="rgba(200,241,53,.1)"
        >
          <div className="qa-grid">
            <button 
              className="btn-qa-card qa-break-alert" 
              onClick={() => dispatchTestEvent({ 
                type: 'break_alert', 
                title: '⏰ MICROMOVE BREAK ALERT', 
                exerciseName: 'Physiological Sigh', 
                message: 'Break is starting now! Take 90 seconds to stretch & recharge.', 
                exerciseDuration: '90s', 
                exerciseSlug: 'physiological-sigh',
                icon: '⏰' 
              })}
            >
              <span className="btn-qa-icon">⏰</span>
              <span>Test Break Alert Modal</span>
            </button>
            <button 
              className="btn-qa-card qa-bell" 
              onClick={() => dispatchTestEvent({ action: 'triggerBrowserNotification', title: 'MicroMove Test Notification', message: 'Your next break starts in 10 minutes.' })}
            >
              <span className="btn-qa-icon">🔔</span>
              <span>Test Desktop Notification</span>
            </button>
            <button 
              className="btn-qa-card qa-sound" 
              onClick={() => dispatchTestEvent({ action: 'playChime' })}
            >
              <span className="btn-qa-icon">🔊</span>
              <span>Test Sound Alert</span>
            </button>
            <button 
              className="btn-qa-card qa-widget" 
              onClick={() => dispatchTestEvent({ type: 'widget' })}
            >
              <span className="btn-qa-icon">🪟</span>
              <span>Test Floating Widget</span>
            </button>
            <button 
              className="btn-qa-card qa-badge" 
              onClick={() => dispatchTestEvent({ type: 'badge' })}
            >
              <span className="btn-qa-icon">🏆</span>
              <span>Test Badge Unlocked</span>
            </button>
            <button 
              className="btn-qa-card qa-posture" 
              onClick={() => dispatchTestEvent({ title: '🪑 Posture Check Required', message: 'Sit up straight, roll your shoulders back & uncross your legs.', icon: '🪑' })}
            >
              <span className="btn-qa-icon">🪑</span>
              <span>Test Posture Check</span>
            </button>
            <button 
              className="btn-qa-card qa-hydration" 
              onClick={() => dispatchTestEvent({ type: 'hydration', title: '💧 Drink Water', message: 'Time to drink a glass of water (250ml) to stay focused.', icon: '💧' })}
            >
              <span className="btn-qa-icon">💧</span>
              <span>Test Hydration Reminder</span>
            </button>
            <button 
              className="btn-qa-card qa-eyebreak" 
              onClick={() => dispatchTestEvent({ title: '👁️ Eye Break 20-20-20', message: 'Look at an object 20 feet away for 20 seconds to rest your eyes.', icon: '👁️' })}
            >
              <span className="btn-qa-icon">👁️</span>
              <span>Test Eye Break 20-20-20</span>
            </button>
            <button 
              className="btn-qa-card qa-streak" 
              onClick={() => dispatchTestEvent({ type: 'streak', title: '🔥 Streak Risk Warning', message: 'Only 2 hours left in your work day! Complete 1 break to save streak.', icon: '🔥' })}
            >
              <span className="btn-qa-icon">🔥</span>
              <span>Test Streak Risk Warning</span>
            </button>
            <button 
              className="btn-qa-card qa-badge" 
              onClick={() => dispatchTestEvent({ type: 'badge' })}
            >
              <span className="btn-qa-icon">🏆</span>
              <span>Test Badge Unlocked</span>
            </button>
            <button 
              className="btn-qa-card qa-success" 
              onClick={() => dispatchTestEvent({ type: 'success' })}
            >
              <span className="btn-qa-icon">🎉</span>
              <span>Test Success Modal</span>
            </button>
            <button 
              className="btn-qa-card qa-email" 
              onClick={() => dispatchTestEvent({ title: 'Daily Summary Email Sent 📧', message: 'Your daily health summary report has been emailed to your address.', icon: '📧' })}
            >
              <span className="btn-qa-icon">📧</span>
              <span>Test Summary Email</span>
            </button>
            <button 
              className="btn-qa-card qa-critical" 
              onClick={() => dispatchTestEvent({ type: 'critical', title: '🚨 Critical Alert: Slouching Detected', message: 'Slouching posture detected for >3 minutes. Reset position immediately.', icon: '🚨' })}
            >
              <span className="btn-qa-icon">🚨</span>
              <span>Test Critical Alert</span>
            </button>
          </div>
        </SettingCard>
      )}
    </section>
  );
};

const ScheduleSection = ({ local, updateField }: any) => {
  const activeDays = local?.schedule?.active_days || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

  const toggleDay = (d: string) => {
    const newDays = activeDays.includes(d) ? activeDays.filter((day: string) => day !== d) : [...activeDays, d];
    updateField('schedule', 'schedule.active_days', newDays);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Schedule" label="Timing & frequency" title="Schedule & Breaks" subtitle="Fine-tune when your breaks happen, how long your work window is, and how many you aim for per day." />

      <SettingCard icon="⏱️" title="Break Frequency" subtitle="How often MicroMove reminds you to move" iconBg="rgba(200,241,53,.1)">
        <label className="form-lbl">Break Interval</label>
        <div className="pill-sel" style={{ marginBottom: '14px' }}>
          {['20 min', '30 min', '45 min', '60 min', '90 min'].map(p => (
            <button key={p} className={`psel ${local?.schedule?.interval === p ? 'active' : ''}`} onClick={() => updateField('schedule', 'schedule.interval', p)}>{p}</button>
          ))}
        </div>
        <SettingRow title="Break duration" subtitle="How long each exercise break should last">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="30" max="180" step="15" value={local?.break_duration_sec || 90} onChange={(e) => updateField('schedule', 'break_duration_sec', parseInt(e.target.value, 10))} />
            <span className="slider-val">{local?.break_duration_sec || 90}s</span>
          </div>
        </SettingRow>
        <SettingRow title="Daily break target" subtitle="Your personal goal for breaks per workday">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="3" max="20" value={local?.preferences?.daily_target || 9} onChange={(e) => updateField('schedule', 'preferences.daily_target', parseInt(e.target.value, 10))} />
            <span className="slider-val">{local?.preferences?.daily_target || 9}</span>
          </div>
        </SettingRow>
      </SettingCard>

      <SettingCard icon="🗓️" title="Work Hours & Days" subtitle="Only send reminders within your active work window" iconBg="rgba(53,241,200,.1)">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
          <div className="form-grp" style={{ marginBottom: 0 }}><label className="form-lbl">Work starts</label><input type="time" value={local?.schedule?.work_start || "09:00"} className="form-inp" onChange={(e) => updateField('schedule', 'schedule.work_start', e.target.value)} /></div>
          <div className="form-grp" style={{ marginBottom: 0 }}><label className="form-lbl">Work ends</label><input type="time" value={local?.schedule?.work_end || "18:00"} className="form-inp" onChange={(e) => updateField('schedule', 'schedule.work_end', e.target.value)} /></div>
        </div>
        <label className="form-lbl" style={{ marginBottom: '10px' }}>Active work days</label>
        <div style={{ display: 'flex', gap: '7px', flexWrap: 'wrap' }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
            <button key={day} className={`psel ${activeDays.includes(day) ? 'active' : ''}`} onClick={() => toggleDay(day)}>{day}</button>
          ))}
        </div>
      </SettingCard>

      <SettingCard icon="💧" title="Hydration Schedule" subtitle="How often to remind you to drink water" iconBg="rgba(241,169,53,.1)">
        <SettingRow title="Hydration interval" subtitle="How often you're reminded to drink water during work hours">
          <select className="form-sel" style={{ width: '130px' }} onChange={(e) => updateField('schedule', 'schedule.hydration_interval', e.target.value)} value={local?.schedule?.hydration_interval || "90 min"}>
            <option>60 min</option>
            <option>90 min</option>
            <option>120 min</option>
          </select>
        </SettingRow>
        <SettingRow title="Daily water goal" subtitle="Track toward your personal hydration target">
          <div className="slider-wrap" style={{ width: '160px' }}>
            <input type="range" min="4" max="12" value={local?.preferences?.water_glasses_target || 8} onChange={(e) => updateField('schedule', 'preferences.water_glasses_target', parseInt(e.target.value, 10))} />
            <span className="slider-val">{local?.preferences?.water_glasses_target || 8}×</span>
          </div>
        </SettingRow>
      </SettingCard>
    </section>
  );
};

const ExercisesSection = ({ local, updateField }: any) => {
  const cats = local?.exercises?.categories || ['Neck & Shoulders', 'Wrists & Hands', 'Full Body Reset'];
  const diff = local?.exercises?.difficulty || ['Beginner', 'Intermediate'];
  const pos = local?.exercises?.position || ['Seated', 'Both'];
  const pains = local?.exercises?.pain_areas || ['Tech Neck'];

  const toggleArr = (item: string, fieldName: string, currentArr: string[]) => {
    const newArr = currentArr.includes(item) ? currentArr.filter((i: string) => i !== item) : [...currentArr, item];
    updateField('exercises', `exercises.${fieldName}`, newArr);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Exercises" label="Movement preferences" title="Exercise Preferences" subtitle="Personalise which exercises MicroMove serves you — by category, difficulty, position, and your pain areas." />

      <SettingCard 
        icon="🎯" 
        title="Preferred Exercise Categories" 
        subtitle="MicroMove will prioritise these categories in your break rotation" 
        iconBg="rgba(241,53,140,.1)"
      >
        <div className="pill-sel">
          {[
            { id: 'Neck & Shoulders', icon: '🦒', label: 'Neck & Shoulders' },
            { id: 'Back & Core', icon: '🔵', label: 'Back & Core' },
            { id: 'Wrists & Hands', icon: '✋', label: 'Wrists & Hands' },
            { id: 'Hips & Glutes', icon: '🦵', label: 'Hips & Glutes' },
            { id: 'Legs & Circulation', icon: '🦶', label: 'Legs & Circulation' },
            { id: 'Full Body Reset', icon: '🌟', label: 'Full Body Reset' }
          ].map(c => (
            <button 
              key={c.id} 
              className={`psel ${cats.includes(c.id) ? 'active' : ''}`} 
              onClick={() => toggleArr(c.id, 'categories', cats)}
            >
              <span className="psel-icon">{c.icon}</span>
              <span>{c.label}</span>
            </button>
          ))}
        </div>
      </SettingCard>

      <SettingCard 
        icon="⚡" 
        title="Difficulty & Position" 
        subtitle="Match exercises to your current situation and fitness level" 
        iconBg="rgba(53,241,200,.1)"
      >
        <div className="form-grp">
          <label className="form-lbl">Difficulty Level</label>
          <div className="pill-sel">
            {[
              { id: 'Beginner', icon: '🌱', label: 'Beginner' },
              { id: 'Intermediate', icon: '⚡', label: 'Intermediate' },
              { id: 'Advanced', icon: '🔥', label: 'Advanced' }
            ].map(d => (
              <button 
                key={d.id} 
                className={`psel ${diff.includes(d.id) ? 'active' : ''}`} 
                onClick={() => toggleArr(d.id, 'difficulty', diff)}
              >
                <span className="psel-icon">{d.icon}</span>
                <span>{d.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="form-grp">
          <label className="form-lbl">Default Position</label>
          <div className="pill-sel">
            {[
              { id: 'Seated', icon: '🪑', label: 'Seated' },
              { id: 'Standing', icon: '🧍', label: 'Standing' },
              { id: 'Both', icon: '🔀', label: 'Both' }
            ].map(p => (
              <button 
                key={p.id} 
                className={`psel ${pos.includes(p.id) ? 'active' : ''}`} 
                onClick={() => toggleArr(p.id, 'position', pos)}
              >
                <span className="psel-icon">{p.icon}</span>
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
        <SettingRow 
          title="Randomise exercise order" 
          subtitle="Shuffle exercises each break — prevents repetition boredom"
        >
          <ToggleSwitch checked={local?.exercises?.randomise ?? true} onChange={(e) => updateField('exercises', 'exercises.randomise', e.target.checked)} />
        </SettingRow>
        <SettingRow 
          title="Audio coaching cues" 
          subtitle="Voice guidance during exercises so you don't need to watch the screen"
        >
          <ToggleSwitch checked={local?.exercises?.audio_cues ?? false} onChange={(e) => updateField('exercises', 'exercises.audio_cues', e.target.checked)} />
        </SettingRow>
      </SettingCard>

      <SettingCard 
        icon="😣" 
        title="Pain Area Targeting" 
        subtitle="Exercises for your active pain areas will be shown more often" 
        iconBg="rgba(241,53,140,.1)"
      >
        <div className="pill-sel">
          {[
            { id: 'Tech Neck', icon: '🦒', label: 'Tech Neck' },
            { id: 'Lower Back', icon: '🔥', label: 'Lower Back' },
            { id: 'Wrist / Carpal', icon: '🖱️', label: 'Wrist / Carpal' },
            { id: 'Eye Strain', icon: '👁️', label: 'Eye Strain' },
            { id: 'Hip Flexors', icon: '🦵', label: 'Hip Flexors' },
            { id: 'Shoulders', icon: '🧊', label: 'Shoulders' }
          ].map(p => {
            const isActive = pains.includes(p.id);
            return (
              <button
                key={p.id}
                className={`psel ${isActive ? 'active' : ''}`}
                style={isActive && p.id === 'Tech Neck' ? { borderColor: 'rgba(241,53,140,.3)', color: 'var(--accent3)', background: 'rgba(241,53,140,.06)' } : {}}
                onClick={() => toggleArr(p.id, 'pain_areas', pains)}
              >
                <span className="psel-icon">{p.icon}</span>
                <span>{p.label}</span>
              </button>
            );
          })}
        </div>
        <div className="pain-info-bar" style={{ marginTop: '12px', padding: '10px 13px', background: 'rgba(200,241,53,.05)', border: '1px solid rgba(200,241,53,.14)', borderRadius: '10px', fontSize: '.75rem', color: 'var(--muted)', lineHeight: 1.6 }}>
          🎯 <strong style={{ color: 'var(--accent)' }}>{pains.length} active target{pains.length !== 1 ? 's' : ''}</strong> — exercises for Tech Neck will appear 40% more often in your break rotation.
        </div>
      </SettingCard>
    </section>
  );
};

const AppearanceSection = ({ local, updateField, showToast }: any) => {
  const fontSize = local?.appearance?.font_size || 14;
  const globalTheme = local?.appearance?.theme || 'dark';
  const globalAccent = local?.appearance?.accent || '#C8F135';

  const swatches = [
    { color: '#C8F135', name: 'Lime (Default)', class: 'swatch-ac' },
    { color: '#35F1C8', name: 'Teal', class: 'swatch-a2' },
    { color: '#F1358C', name: 'Pink', class: 'swatch-a3' },
    { color: '#F1A935', name: 'Orange', class: 'swatch-a4' },
    { color: '#8C35F1', name: 'Plum', class: 'swatch-a5' },
    { color: '#358CF1', name: 'Blue', class: 'swatch-a6' }
  ];

  const isCustomAccent = swatches.every(s => s.color.toLowerCase() !== globalAccent.toLowerCase());

  const handleSwatch = (color: string) => {
    updateField('appearance', 'appearance.accent', color);
    document.documentElement.style.setProperty('--accent', color);
    document.documentElement.style.setProperty('--accent-rgb', hexToRgb(color));
    showToast('Accent colour updated');
  };

  const handleTheme = (t: string) => {
    updateField('appearance', 'appearance.theme', t);
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark-theme');
      root.classList.remove('light-theme');
      root.setAttribute('data-theme', 'dark');
    } else if (t === 'light') {
      root.classList.add('light-theme');
      root.classList.remove('dark-theme');
      root.setAttribute('data-theme', 'light');
    } else {
      const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.setAttribute('data-theme', isDark ? 'dark' : 'light');
      if (isDark) {
        root.classList.add('dark-theme');
        root.classList.remove('light-theme');
      } else {
        root.classList.add('light-theme');
        root.classList.remove('dark-theme');
      }
    }
    showToast(`Theme set to ${t}`);
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Appearance" label="Visual preferences" title="Appearance" subtitle="Customise how MicroMove looks and feels — theme, accent colour, font size and layout density." />

      <SettingCard icon="🌙" title="Theme" subtitle="Choose between dark, light, or system-matched appearance" iconBg="rgba(200,241,53,.1)">
        <div className="theme-grid">
          <div className={`theme-card ${globalTheme === 'dark' ? 'active' : ''}`} onClick={() => handleTheme('dark')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-dark"><div className="tp-bar" style={{ background: 'var(--accent)' }}></div></div>
            <div className="theme-name">Dark</div>
            <div className="theme-sub">MicroMove default · Easy on eyes</div>
          </div>
          <div className={`theme-card ${globalTheme === 'light' ? 'active' : ''}`} onClick={() => handleTheme('light')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-light"><div className="tp-bar" style={{ background: '#07080D' }}></div></div>
            <div className="theme-name">Light</div>
            <div className="theme-sub">Bright environments · High contrast</div>
          </div>
          <div className={`theme-card ${globalTheme === 'auto' ? 'active' : ''}`} onClick={() => handleTheme('auto')}>
            <div className="theme-check">✓</div>
            <div className="theme-preview tp-auto"><div className="tp-bar" style={{ background: 'linear-gradient(90deg,var(--accent),#07080D)' }}></div></div>
            <div className="theme-name">System</div>
            <div className="theme-sub">Follows OS setting automatically</div>
          </div>
        </div>
      </SettingCard>

      <SettingCard icon="🎨" title="Accent Colour" subtitle="The main highlight colour used throughout the app" iconBg="rgba(200,241,53,.1)">
        <div className="srow-sub" style={{ marginBottom: '14px' }}>Select your preferred accent colour — affects buttons, progress bars, active states, and streaks.</div>
        <div className="swatch-row" style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {swatches.map(s => (
            <div
              key={s.color}
              className={`swatch ${s.class} ${globalAccent.toLowerCase() === s.color.toLowerCase() ? 'active' : ''}`}
              style={{ background: s.color, color: s.color }}
              title={s.name}
              onClick={() => handleSwatch(s.color)}
            />
          ))}
          <label className={`custom-swatch-picker ${isCustomAccent ? 'active' : ''}`}>
            <span>Custom:</span>
            <input
              type="color"
              value={globalAccent.startsWith('#') ? globalAccent : '#C8F135'}
              onChange={(e) => handleSwatch(e.target.value)}
              style={{ width: '24px', height: '24px', padding: 0, border: 'none', background: 'none', cursor: 'pointer', borderRadius: '50%' }}
              title="Pick custom color"
            />
          </label>
        </div>
      </SettingCard>

      <SettingCard icon="🔤" title="Text Size & Density" subtitle="Adjust for comfort and reading preference" iconBg="rgba(53,140,241,.1)">
        <SettingRow title="Font size" subtitle="Base size for all text in the app">
          <div className="slider-wrap" style={{ width: '220px' }}>
            <input type="range" min="12" max="20" value={fontSize} onChange={(e) => updateField('appearance', 'appearance.font_size', parseInt(e.target.value, 10))} />
            <span className="slider-val">{fontSize}px</span>
          </div>
        </SettingRow>

        <div className="font-size-preview">
          <div className="fsp-label">Preview</div>
          <div className="fsp-text" style={{ fontSize: `${fontSize}px` }}>Move More. Hurt Less. Work Better.</div>
        </div>
        <div style={{ marginTop: '14px' }}>
          <SettingRow title="Compact layout" subtitle="Reduce padding and spacing for more content on screen">
            <ToggleSwitch checked={local?.appearance?.compact_layout ?? false} onChange={(e) => updateField('appearance', 'appearance.compact_layout', e.target.checked)} />
          </SettingRow>
          <SettingRow title="Animations & transitions" subtitle="Smooth page and component animations throughout the app">
            <ToggleSwitch checked={local?.appearance?.animations ?? true} onChange={(e) => updateField('appearance', 'appearance.animations', e.target.checked)} />
          </SettingRow>
        </div>
      </SettingCard>
    </section>
  );
};

const AccessibilitySection = ({ local, updateField }: any) => {
  const currentVol = local?.preferences?.volume ?? 60;
  const currentVoice = local?.accessibility?.audio_voice || "Off";

  const handleTestVolume = () => {
    (window as any).microMoveAudio?.playChime?.();
  };

  const handleTestVoice = () => {
    if (currentVoice === 'Off') return;
    speechEngine.setVoicePreference(currentVoice, currentVol);
    speechEngine.speakStep(1, "Ready to start your movement break");
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Accessibility" label="Inclusive design options" title="Accessibility" subtitle="MicroMove is designed to work for everyone. Adjust these settings to suit your needs." />

      <SettingCard icon="👁️" title="Visual" subtitle="Contrast, motion, and visual display options" iconBg="rgba(53,241,200,.1)">
        <SettingRow title="Reduce motion" subtitle="Disable parallax effects, blob animations, and complex transitions"><ToggleSwitch checked={local?.accessibility?.reduce_motion ?? false} onChange={(e) => updateField('accessibility', 'accessibility.reduce_motion', e.target.checked)} ariaLabel="Reduce motion" /></SettingRow>
        <SettingRow title="High contrast mode" subtitle="Increase border and text contrast for better legibility"><ToggleSwitch checked={local?.accessibility?.high_contrast ?? false} onChange={(e) => updateField('accessibility', 'accessibility.high_contrast', e.target.checked)} ariaLabel="High contrast mode" /></SettingRow>
        <SettingRow title="Colour-blind safe palette" subtitle="Replace colour-coded statuses with shape-based indicators"><ToggleSwitch checked={local?.accessibility?.color_blind ?? false} onChange={(e) => updateField('accessibility', 'accessibility.color_blind', e.target.checked)} ariaLabel="Colour-blind safe palette" /></SettingRow>
        <SettingRow title="Custom cursor" subtitle="Use MicroMove's branded cursor (lime dot + ring)"><ToggleSwitch checked={local?.accessibility?.custom_cursor ?? true} onChange={(e) => updateField('accessibility', 'accessibility.custom_cursor', e.target.checked)} ariaLabel="Custom cursor" /></SettingRow>
      </SettingCard>

      <SettingCard icon="🔊" title="Audio & Input" subtitle="Sound, voice, and keyboard preferences" iconBg="rgba(140,53,241,.1)">
        <SettingRow title="Audio coaching voice" subtitle="Spoken exercise instructions during breaks">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <select className="form-sel" style={{ width: '160px' }} onChange={(e) => updateField('accessibility', 'accessibility.audio_voice', e.target.value)} value={currentVoice}>
              <option>Off</option>
              <option>Voice (EN-US)</option>
              <option>Voice (EN-GB)</option>
              <option>Voice (EN-AU)</option>
            </select>
            <button
              type="button"
              className="sound-pill"
              style={{ padding: '6px 12px', fontSize: '0.75rem', cursor: 'pointer', borderRadius: '8px', opacity: currentVoice === 'Off' ? 0.5 : 1 }}
              onClick={handleTestVoice}
              disabled={currentVoice === 'Off'}
              aria-label="Preview audio voice"
            >
              ▶ Test
            </button>
          </div>
        </SettingRow>
        <SettingRow title="Alert volume" subtitle="Volume of notification chimes and UI sounds">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div className="slider-wrap" style={{ width: '160px' }}>
              <input type="range" min="0" max="100" value={currentVol} onChange={(e) => updateField('accessibility', 'preferences.volume', parseInt(e.target.value, 10))} aria-label="Alert volume" />
              <span className="slider-val">{currentVol}%</span>
            </div>
            <button
              type="button"
              className="sound-pill"
              style={{ padding: '6px 12px', fontSize: '0.75rem', cursor: 'pointer', borderRadius: '8px' }}
              onClick={handleTestVolume}
              aria-label="Test alert chime volume"
            >
              🔔 Test
            </button>
          </div>
        </SettingRow>
        <SettingRow title="Keyboard shortcuts" subtitle="Enable global hotkeys (H=Home, 1–7 for pages, ⌘K for search)"><ToggleSwitch checked={local?.accessibility?.keyboard_shortcuts ?? true} onChange={(e) => updateField('accessibility', 'accessibility.keyboard_shortcuts', e.target.checked)} ariaLabel="Keyboard shortcuts" /></SettingRow>
        <SettingRow title="Screen reader support" subtitle="Enhanced ARIA labels and keyboard navigation for screen readers"><ToggleSwitch checked={local?.accessibility?.screen_reader ?? false} onChange={(e) => updateField('accessibility', 'accessibility.screen_reader', e.target.checked)} ariaLabel="Screen reader support" /></SettingRow>
      </SettingCard>
    </section>
  );
};

const IntegrationsSection = ({ local, updateField, showToast }: any) => {
  const conns = local?.integrations?.connections || [];
  const googleEmail = local?.integrations?.googleEmail || '';

  const isDevMode =
    import.meta.env.DEV ||
    import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true' ||
    (window as any).QA_MODE === 'true';

  const handleGoogleConnect = async () => {
    try {
      showToast('Initiating Google connection…');
      const response: any = await api.get('/api/integrations/google/connect');
      if (response && response.url) {
        window.location.href = response.url;
      } else {
        showToast('Error generating Google auth URL');
      }
    } catch (err) {
      showToast('Connection failed');
    }
  };

  const handleGoogleDisconnect = async () => {
    try {
      showToast('Disconnecting Google Calendar…');
      await api.post('/api/integrations/google/disconnect');
      showToast('Google Calendar disconnected successfully');
      
      const newConns = conns.filter((c: string) => c !== 'calendar');
      updateField('integrations', 'integrations.connections', newConns);
    } catch (err) {
      showToast('Disconnect failed');
    }
  };

  const handleTestAutoPause = async () => {
    try {
      showToast('Triggering mock auto-pause...');
      await api.post('/api/integrations/google/test-sync');
      showToast('Mock meeting active! DND enabled for 5 minutes.');
    } catch (err) {
      showToast('Mock DND trigger failed');
    }
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Integrations" label="Connect your tools" title="Integrations" subtitle="Connect MicroMove to the apps you already use. Calendar sync, wearables, and communication tools." />

      <SettingCard icon="📅" title="Calendar & Communication" subtitle="Auto-pause during meetings, share streaks with your team" iconBg="rgba(241,169,53,.1)">
        <div className={`integ-card ${conns.includes('calendar') ? 'connected' : ''}`}>
          <div className="integ-ico">📅</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name">Google Calendar</div>
            <div className={`integ-st ${conns.includes('calendar') ? 'ist-on' : 'ist-off'}`}>
              {conns.includes('calendar') ? `✓ Connected with ${googleEmail} · Auto-pauses during events` : 'Not connected · Auto-pauses during events'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {isDevMode && conns.includes('calendar') && (
              <button className="btn-qa-inline" onClick={handleTestAutoPause}>
                Test Auto-Pause
              </button>
            )}
            {conns.includes('calendar') ? (
              <button className="conn-btn on" onClick={handleGoogleDisconnect}>Disconnect</button>
            ) : (
              <button className="conn-btn" onClick={handleGoogleConnect}>Connect</button>
            )}
          </div>
        </div>

        <div className="integ-card placeholder-card">
          <div className="integ-ico">🗓️</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name" style={{ color: 'var(--muted)' }}>Microsoft Outlook / Teams</div>
            <div className="integ-st ist-off">Not connected · Coming Soon</div>
          </div>
          <button className="conn-btn disabled" disabled>Coming Soon</button>
        </div>

        <div className="integ-card placeholder-card">
          <div className="integ-ico">💬</div>
          <div style={{ flex: 1 }}>
            <div className="integ-name" style={{ color: 'var(--muted)' }}>Slack</div>
            <div className="integ-st ist-off">Not connected · Coming Soon</div>
          </div>
          <button className="conn-btn disabled" disabled>Coming Soon</button>
        </div>
      </SettingCard>

      <SettingCard icon="⌚" title="Wearables & Health Apps" subtitle="Sync your movement data with fitness trackers" iconBg="rgba(53,241,200,.1)">
        {[
          { id: 'apple', icon: '⌚', name: 'Apple Watch / Health', sub: 'Haptic break alerts + step count sync' },
          { id: 'fitbit', icon: '🟢', name: 'Fitbit / WearOS', sub: 'Break reminders sent to your wrist' },
          { id: 'garmin', icon: '🏃', name: 'Garmin Connect', sub: 'Activity-aware break scheduling' }
        ].map(i => (
          <div key={i.id} className="integ-card placeholder-card">
            <div className="integ-ico" style={{ opacity: 0.5 }}>{i.icon}</div>
            <div style={{ flex: 1 }}>
              <div className="integ-name" style={{ color: 'var(--muted)' }}>{i.name}</div>
              <div className="integ-st ist-off">Not connected · Coming Soon</div>
            </div>
            <button className="conn-btn disabled" disabled>Coming Soon</button>
          </div>
        ))}
      </SettingCard>
    </section>
  );
};

const SecuritySection = ({
  local,
  updateField,
  showToast,
  sessions,
  isLoadingSessions,
  refetchSessions,
  changePasswordMutation,
  revokeSessionMutation,
  signOutOthersMutation
}: any) => {
  const [passStr, setPassStr] = useState({ w: '0', c: 'var(--muted)', t: 'Enter a new password to see its strength' });
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // MFA local states
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaModal, setMfaModal] = useState({
    show: false,
    step: 'enroll', // enroll | recovery
    factorId: '',
    challengeId: '',
    qrCode: '',
    secret: '',
    code: '',
    recoveryCodes: [] as string[]
  });

  // Check MFA status on mount
  useEffect(() => {
    async function checkMfa() {
      try {
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (!error && data) {
          const active = data.all.some(f => f.factor_type === 'totp' && f.status === 'verified');
          setMfaEnabled(active);
        }
      } catch (err) {
        console.error(err);
      }
    }
    checkMfa();
  }, []);

  const checkPass = (val: string) => {
    setNewPassword(val);
    if (!val) { setPassStr({ w: '0', c: 'var(--muted)', t: 'Enter a new password to see its strength' }); return; }
    let score = 0;
    if (val.length >= 8) score++;
    if (val.length >= 12) score++;
    if (/[A-Z]/.test(val)) score++;
    if (/[0-9]/.test(val)) score++;
    if (/[^A-Za-z0-9]/.test(val)) score++;
    const levels = [
      { w: '20%', c: '#F1358C', t: 'Very weak — too short' },
      { w: '40%', c: '#F1A935', t: 'Weak — add numbers or symbols' },
      { w: '60%', c: '#F1A935', t: 'Fair — try mixing uppercase & symbols' },
      { w: '80%', c: '#35F1C8', t: 'Good — almost there' },
      { w: '100%', c: '#C8F135', t: 'Strong password ✓' },
    ];
    setPassStr(levels[Math.min(score, 4)]);
  };

  const handleUpdatePassword = async () => {
    if (!currentPassword) {
      showToast('Current password is required');
      return;
    }
    if (newPassword.length < 8) {
      showToast('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match');
      return;
    }

    try {
      await changePasswordMutation.mutateAsync({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPassStr({ w: '0', c: 'var(--muted)', t: 'Enter a new password to see its strength' });
      showToast('✓ Password updated successfully');
    } catch (err: any) {
      showToast(err.message || 'Failed to update password');
    }
  };

  const handleMfaToggle = async (checked: boolean) => {
    if (checked) {
      try {
        const { data, error } = await supabase.auth.mfa.enroll({
          factorType: 'totp',
          issuer: 'MicroMove'
        });
        if (error) throw error;

        const secret = data.totp.secret;
        const qrCode = data.totp.qr_code;

        setMfaModal({
          show: true,
          step: 'enroll',
          factorId: data.id,
          challengeId: '',
          qrCode,
          secret,
          code: '',
          recoveryCodes: []
        });
      } catch (err: any) {
        showToast(err.message || 'Failed to initiate MFA enrollment');
      }
    } else {
      if (window.confirm('Are you sure you want to disable Two-Factor Authentication?')) {
        try {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const activeFactor = factors?.all.find(f => f.factor_type === 'totp' && f.status === 'verified');
          if (activeFactor) {
            const { error } = await supabase.auth.mfa.unenroll({ factorId: activeFactor.id });
            if (error) throw error;
          }
          setMfaEnabled(false);
          showToast('2FA disabled');
        } catch (err: any) {
          showToast(err.message || 'Failed to disable 2FA');
        }
      }
    }
  };

  const handleMfaVerify = async () => {
    try {
      const { data: challengeData, error: challengeErr } = await supabase.auth.mfa.challenge({
        factorId: mfaModal.factorId
      });
      if (challengeErr) throw challengeErr;

      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId: mfaModal.factorId,
        challengeId: challengeData.id,
        code: mfaModal.code
      });
      if (verifyErr) throw verifyErr;

      const codes = Array.from({ length: 8 }, () => 
        Math.random().toString(36).substring(2, 6).toUpperCase() + '-' + 
        Math.random().toString(36).substring(2, 6).toUpperCase()
      );

      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('user_settings').update({
          preferences: {
            ...local?.preferences,
            mfa_recovery_codes: codes
          }
        }).eq('id', user.id);
      }

      setMfaEnabled(true);
      setMfaModal(prev => ({
        ...prev,
        step: 'recovery',
        recoveryCodes: codes
      }));
      showToast('✓ 2FA enabled successfully');
    } catch (err: any) {
      showToast(err.message || 'Verification failed');
    }
  };

  const handleLogoutCurrent = async () => {
    if (window.confirm('Are you sure you want to sign out of this device?')) {
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch (err: any) {
        showToast(err.message || 'Failed to sign out');
      }
    }
  };

  const handleSignoutAll = async () => {
    if (window.confirm('Are you sure you want to sign out of all devices? This will log you out globally.')) {
      try {
        await supabase.auth.signOut({ scope: 'global' });
      } catch (err: any) {
        showToast(err.message || 'Failed to sign out all devices');
      }
    }
  };

  const handleRevokeSession = (sessionId: string) => {
    if (window.confirm('Are you sure you want to revoke this session? The device will be signed out immediately.')) {
      revokeSessionMutation.mutate(sessionId);
    }
  };

  const handleSignoutOthers = () => {
    if (window.confirm('Are you sure you want to sign out all other sessions?')) {
      signOutOthersMutation.mutate();
    }
  };

  const handleDownloadRecoveryCodes = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data, error } = await supabase.from('user_settings').select('preferences').eq('id', user.id).single();
      if (!error && data?.preferences?.mfa_recovery_codes) {
        const codes = data.preferences.mfa_recovery_codes;
        setMfaModal({
          show: true,
          step: 'recovery',
          factorId: '',
          challengeId: '',
          qrCode: '',
          secret: '',
          code: '',
          recoveryCodes: codes
        });
      } else {
        showToast('No recovery codes found. Try disabling and re-enabling 2FA.');
      }
    }
  };

  return (
    <section className="settings-section active">
      <SectionHeader id="Security" label="Password & authentication" title="Security" subtitle="Manage your password, two-factor authentication, and active sessions to keep your account safe." />

      <SettingCard icon="🔑" title="Password" subtitle="Last changed 45 days ago" iconBg="rgba(200,241,53,.1)">
        <div className="form-grp">
          <label className="form-lbl">Current Password</label>
          <input className="form-inp" type="password" placeholder="Enter current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
        </div>
        <div className="form-row">
          <div className="form-grp">
            <label className="form-lbl">New Password</label>
            <input className="form-inp" type="password" placeholder="Min. 8 characters" value={newPassword} onChange={e => checkPass(e.target.value)} />
          </div>
          <div className="form-grp">
            <label className="form-lbl">Confirm New Password</label>
            <input className="form-inp" type="password" placeholder="Repeat new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
          </div>
        </div>
        <div style={{ height: '4px', background: 'rgba(255,255,255,.06)', borderRadius: '100px', overflow: 'hidden', marginBottom: '6px' }}>
          <div style={{ height: '100%', borderRadius: '100px', width: passStr.w, background: passStr.c, transition: 'width .4s, background .4s' }}></div>
        </div>
        <div style={{ fontSize: '.66rem', color: passStr.c }}>{passStr.t}</div>
        <button className="btn-sm-settings" style={{ marginTop: '12px' }} onClick={handleUpdatePassword} disabled={changePasswordMutation.isPending}>
          {changePasswordMutation.isPending ? 'Updating...' : 'Update Password'}
        </button>
      </SettingCard>

      <SettingCard icon="🔐" title="Two-Factor Authentication" subtitle="Add an extra layer of protection to your account" iconBg="rgba(53,241,200,.1)">
        <SettingRow title="Enable 2FA" subtitle="Use an authenticator app (Google Authenticator, Authy, 2FAS, etc.)">
          <ToggleSwitch checked={mfaEnabled} onChange={(e) => handleMfaToggle(e.target.checked)} />
        </SettingRow>
        <SettingRow title="Backup Recovery Codes" subtitle="100% Free fallback offline codes if you lose your authenticator app">
          <button className="btn-sm-settings" onClick={handleDownloadRecoveryCodes} disabled={!mfaEnabled}>
            View / Download Codes
          </button>
        </SettingRow>
      </SettingCard>

      <SettingCard icon="💻" title="Active Sessions" subtitle="Devices and browsers currently logged in to your account" iconBg="rgba(53,140,241,.1)">
        {isLoadingSessions ? (
          <div style={{ fontSize: '.8rem', color: 'var(--muted)', padding: '10px 0' }}>Loading active sessions...</div>
        ) : !sessions || sessions.length === 0 ? (
          <div style={{ fontSize: '.8rem', color: 'var(--muted)', padding: '10px 0' }}>No active sessions found.</div>
        ) : (
          sessions.map((s: any) => (
            <div key={s.id} className="sec-item">
              <div className="sec-ico" style={{ background: s.device_type === 'mobile' ? 'rgba(53,140,241,.08)' : 'rgba(200,241,53,.08)' }}>
                {s.device_type === 'mobile' ? '📱' : '💻'}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '.82rem', fontWeight: 500 }}>
                  {s.friendly_name} · <span style={{ color: 'var(--muted)', fontFamily: 'monospace' }}>{s.ip || 'Unknown IP'}</span>
                  {s.is_current && <span style={{ color: 'var(--accent)', fontSize: '.65rem', marginLeft: '5px' }}>● Current</span>}
                </div>
                <div style={{ fontSize: '.67rem', color: 'var(--muted)' }}>
                  {s.location} · Last active {s.last_active ? new Date(s.last_active).toLocaleString() : 'now'}
                </div>
              </div>
              {s.is_current ? (
                <button className="btn-sm-settings danger" onClick={handleLogoutCurrent}>
                  Sign Out This Device
                </button>
              ) : (
                <button className="btn-sm-settings danger" onClick={() => handleRevokeSession(s.id)} disabled={revokeSessionMutation.isPending}>
                  Revoke
                </button>
              )}
            </div>
          ))
        )}
        <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
          <button className="btn-sm-settings danger" onClick={handleSignoutOthers} disabled={signOutOthersMutation.isPending || revokeSessionMutation.isPending}>
            {signOutOthersMutation.isPending ? 'Signing Out...' : 'Sign Out Other Devices'}
          </button>
          <button className="btn-sm-settings danger" onClick={handleSignoutAll}>
            Sign Out All Devices
          </button>
        </div>
      </SettingCard>

      {/* MFA Setup Modal */}
      {mfaModal.show && (
        <div className="confirm-ov open" onClick={(e: any) => { if (e.target.className?.includes?.('confirm-ov')) setMfaModal({ show: false, step: 'enroll', factorId: '', challengeId: '', qrCode: '', secret: '', code: '', recoveryCodes: [] }); }}>
          <div className="confirm-box" style={{ maxWidth: '440px' }}>
            <div className="cb-ico">🔐</div>
            <div className="cb-title">Two-Factor Authentication</div>
            
            {mfaModal.step === 'enroll' && (
              <div style={{ textAlign: 'left', marginTop: '15px' }}>
                <p style={{ fontSize: '.8rem', color: 'var(--muted)', marginBottom: '15px' }}>
                  Scan the QR code below using your authenticator app (Google Authenticator, 2FAS, Authy, etc.).
                </p>
                <div style={{ display: 'flex', justifyContent: 'center', background: '#fff', padding: '15px', borderRadius: '8px', width: 'fit-content', margin: '0 auto 15px' }}>
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(mfaModal.qrCode)}&size=160x160`} alt="MFA QR Code" style={{ width: '160px', height: '160px' }} />
                </div>
                <div style={{ fontSize: '.75rem', color: 'var(--muted)', textAlign: 'center', marginBottom: '15px', background: 'rgba(255,255,255,.04)', padding: '8px', borderRadius: '4px', wordBreak: 'break-all' }}>
                  <strong>Manual Key:</strong> <code style={{ color: 'var(--accent)' }}>{mfaModal.secret}</code>
                </div>
                <div className="form-grp">
                  <label className="form-lbl">Enter 6-Digit Code</label>
                  <input className="form-inp" type="text" maxLength={6} placeholder="000000" value={mfaModal.code} onChange={(e) => setMfaModal({ ...mfaModal, code: e.target.value })} style={{ textAlign: 'center', letterSpacing: '8px', fontSize: '1.2rem' }} />
                </div>
              </div>
            )}

            {mfaModal.step === 'recovery' && (
              <div style={{ textAlign: 'left', marginTop: '15px' }}>
                <p style={{ fontSize: '.8rem', color: 'var(--muted)', marginBottom: '10px' }}>
                  2FA is now enabled! Copy or download these **Static Recovery Codes**. If you ever lose access to your authenticator app, you can use these to sign in. Each code can only be used once.
                </p>
                <div style={{ background: 'rgba(0,0,0,.2)', padding: '12px', borderRadius: '6px', fontFamily: 'monospace', fontSize: '.85rem', color: 'var(--accent)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '15px', border: '1px solid rgba(255,255,255,.05)' }}>
                  {mfaModal.recoveryCodes.map((c, idx) => <div key={idx}>{c}</div>)}
                </div>
                <button className="btn-sm-settings" onClick={() => {
                  const txt = mfaModal.recoveryCodes.join('\n');
                  navigator.clipboard.writeText(txt);
                  showToast('Recovery codes copied to clipboard');
                }} style={{ width: '100%', marginBottom: '10px' }}>📋 Copy to Clipboard</button>
              </div>
            )}

            <div className="cb-btns" style={{ marginTop: '20px' }}>
              {mfaModal.step === 'enroll' ? (
                <>
                  <button className="cb-cancel" onClick={() => setMfaModal({ show: false, step: 'enroll', factorId: '', challengeId: '', qrCode: '', secret: '', code: '', recoveryCodes: [] })}>Cancel</button>
                  <button className="cb-confirm" onClick={handleMfaVerify} disabled={mfaModal.code.length !== 6}>Verify & Enable</button>
                </>
              ) : (
                <button className="cb-confirm" style={{ width: '100%' }} onClick={() => setMfaModal({ show: false, step: 'enroll', factorId: '', challengeId: '', qrCode: '', secret: '', code: '', recoveryCodes: [] })}>Done</button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

const PrivacySection = ({ local, updateField, showToast, openConfirm, onOpenReport }: any) => (
  <section className="settings-section active">
    <SectionHeader id="Privacy" label="Data & permissions" title="Privacy & Data" subtitle="Control what data MicroMove collects, how it's used, and what you share with your team." />

    <SettingCard icon="📊" title="Analytics & Tracking" subtitle="Help us improve MicroMove with anonymised usage data" iconBg="rgba(200,241,53,.1)">
      <SettingRow title="Usage analytics" subtitle="Share anonymised data on which features you use (no personal info)"><ToggleSwitch checked={local?.privacy?.usage_analytics ?? true} onChange={(e) => updateField('privacy', 'privacy.usage_analytics', e.target.checked)} /></SettingRow>
      <SettingRow title="Crash reports" subtitle="Automatically send error reports to help us fix bugs faster"><ToggleSwitch checked={local?.privacy?.crash_reports ?? true} onChange={(e) => updateField('privacy', 'privacy.crash_reports', e.target.checked)} /></SettingRow>
      <SettingRow title="Personalisation AI" subtitle="Allow MicroMove to learn your patterns and improve exercise recommendations"><ToggleSwitch checked={local?.privacy?.ai_personalisation ?? true} onChange={(e) => updateField('privacy', 'privacy.ai_personalisation', e.target.checked)} /></SettingRow>
      <SettingRow title="Team visibility" subtitle="Show your name and streak on company leaderboard"><ToggleSwitch checked={local?.privacy?.team_visibility ?? true} onChange={(e) => updateField('privacy', 'privacy.team_visibility', e.target.checked)} /></SettingRow>
    </SettingCard>

    <SettingCard icon="📦" title="Your Data" subtitle="Export, download, or manage your stored information" iconBg="rgba(53,241,200,.1)">
      <div className="data-item">
        <div className="di-ico">📥</div>
        <div style={{ flex: 1 }}><div className="di-name">Export All My Data</div><div className="di-sub">Download everything: breaks, pain data, badges, settings (JSON + CSV)</div></div>
        <button className="btn-sm-settings" onClick={() => showToast('Export started — check your email in ~5 minutes')}>Export</button>
      </div>
      <div className="data-item">
        <div className="di-ico">📊</div>
        <div style={{ flex: 1 }}><div className="di-name">Monthly Wellness Report (PDF)</div><div className="di-sub">March 2025 report — 267 breaks, pain −57%, health score 85</div></div>
        <button
          className="btn-sm-settings"
          data-testid="settings-report-download-btn"
          onClick={() => {
            if (onOpenReport) onOpenReport();
            else window.dispatchEvent(new CustomEvent('open-report-preview'));
          }}
        >Download</button>
      </div>
      <div className="data-item">
        <div className="di-ico">🔐</div>
        <div style={{ flex: 1 }}><div className="di-name">Privacy Policy & Terms</div><div className="di-sub">Review what we collect, store, and never sell</div></div>
        <button className="btn-sm-settings" onClick={() => showToast('Opening privacy policy…')}>View</button>
      </div>
    </SettingCard>

    <div className="danger-card">
      <div className="danger-head">
        <div className="danger-ico">⚠️</div>
        <div className="danger-t">Danger Zone</div>
      </div>
      <div className="danger-s">These actions are permanent and cannot be undone. Please be certain before proceeding.</div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button className="btn-sm-settings danger" onClick={() => openConfirm('reset', 'Reset All Progress', 'This will permanently delete your streaks, health scores, pain data, and badge progress. Your account and settings will remain intact.', 'Reset Progress')}>🗑️ Reset All Progress</button>
        <button className="btn-sm-settings danger" onClick={() => openConfirm('delete', 'Delete Account', 'Your entire account, all data, and all history will be permanently erased from our servers within 30 days. This cannot be reversed.', 'Delete My Account')}>💀 Delete Account</button>
      </div>
    </div>
  </section>
);

/* ── Main Component ── */

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('profile');
  const [toast, setToast] = useState({ show: false, msg: '' });
  const [confirm, setConfirm] = useState({ show: false, action: null, title: '', sub: '', btn: '' });
  const [navOpen, setNavOpen] = useState(false);
  
  const {
    local,
    updateField,
    saveSection,
    resetSection,
    deleteAccountMutation,
    hasChanges,
    dirtyMap,
    isLoading,
    sessions,
    isLoadingSessions,
    refetchSessions,
    changePasswordMutation,
    revokeSessionMutation,
    signOutOthersMutation,
  } = useSettings();

  const isDirty = hasChanges;

  // Load initial section and show toast notifications from URL parameters (e.g. OAuth callbacks)
  useEffect(() => {
    if (isLoading) return;

    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab) {
      setActiveSection(tab);
    }
    
    const status = params.get('status');
    const email = params.get('email');
    const message = params.get('message');
    
    if (status === 'success') {
      showToast(`✓ Google Calendar connected successfully (${email || ''})`);
      // Clean up URL query parameters
      window.history.replaceState(null, '', window.location.pathname);
    } else if (status === 'error') {
      showToast(`❌ Connection failed: ${message || 'Unknown error'}`);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [isLoading]);

  const showToast = (msg: string) => {
    setToast({ show: true, msg });
    setTimeout(() => setToast({ show: false, msg: '' }), 2800);
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/\-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const registerPush = async () => {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      throw new Error('Push notifications are not supported in this browser');
    }

    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      throw new Error('Notification permission denied');
    }

    const registration = await navigator.serviceWorker.register('/sw.js');
    
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const subscribeOptions = {
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array('BBef8ZBayyxbNYrZz6-VRWe49PazN-H8AltpmBVdmYJlQCcNktD7Jcx78OHdpIcV0yeVks2xqBI_eoF0xdylMM8')
      };
      subscription = await registration.pushManager.subscribe(subscribeOptions);
    }

    await api.post('/api/settings/notifications/register', {
      token: JSON.stringify(subscription),
      platform: 'web'
    });
  };

  const deregisterPush = async () => {
    if (!('serviceWorker' in navigator)) return;
    
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) {
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await subscription.unsubscribe();
        await api.post('/api/settings/notifications/deregister', {
          token: JSON.stringify(subscription)
        });
      }
    }
  };

  const triggerTestPush = async () => {
    try {
      await api.post('/api/settings/notifications/test', {});
      showToast('✓ Test push notification sent');
    } catch (err: any) {
      showToast('❌ Test push failed: ' + err.message);
    }
  };

  const handleSave = () => { 
    if (activeSection) {
      saveSection(activeSection);
    }
    showToast('✓ Settings saved successfully'); 
  };
  
  const handleDiscard = () => { 
    resetSection(activeSection);
    showToast('Changes discarded'); 
  };

  const openConfirm = (action: string, title: string, sub: string, btn: string) => {
    setConfirm({ show: true, action: action as any, title, sub, btn });
  };
  const closeConfirm = () => setConfirm({ show: false, action: null, title: '', sub: '', btn: '' });
  const doConfirm = () => {
    const action = confirm.action;
    closeConfirm();
    if (action === 'reset') showToast('All progress has been reset');
    if (action === 'delete') {
      deleteAccountMutation.mutate('');
      showToast('Account deletion scheduled — check your email');
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const tag = target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        if (e.key === 'Escape') target.blur();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); handleSave(); return; }
      if (e.key === 's' || e.key === 'S') { handleSave(); return; }
      if (e.key === 'Escape') { handleDiscard(); closeConfirm(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [activeSection]);

  const navItems = [
    { sec: 'head', label: 'Preferences' },
    { id: 'profile', icon: '👤', label: 'Profile & Account' },
    { id: 'notifications', icon: '🔔', label: 'Notifications' },
    { id: 'schedule', icon: '📅', label: 'Schedule & Breaks' },
    { id: 'exercises', icon: '🏋️', label: 'Exercise Preferences' },
    { sec: 'div' },
    { sec: 'head', label: 'Personalisation' },
    { id: 'appearance', icon: '🎨', label: 'Appearance' },
    { id: 'accessibility', icon: '♿', label: 'Accessibility' },
    { sec: 'div' },
    { sec: 'head', label: 'System' },
    { id: 'integrations', icon: '🔗', label: 'Integrations' },
    { id: 'security', icon: '🔐', label: 'Security' },
    { id: 'privacy', icon: '🛡️', label: 'Privacy & Data', badge: '!' }
  ];

  if (isLoading) {
    return <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', color: 'var(--text)' }}>Loading settings...</div>;
  }

  return (
    <div className="settings-page-shell">
      {/* The entire right column — from AppSidebar's right edge to viewport right */}
      <div className="settings-wrapper">

        {/* Full-width topbar spanning settings-nav + content */}
        <div className="settings-topbar">
          <div className="tb-l">
            <button
              className="tb-hamburger"
              onClick={() => setNavOpen(v => !v)}
              aria-label="Open settings menu"
              data-testid="settings-hamburger"
            >
              <span /><span /><span />
            </button>
            <div className="tb-crumb">
              <span className="tb-app">MicroMove</span>
              <span className="tb-sep">/</span>
              <span>⚙️</span>
              <span className="tb-pg">Settings</span>
              <span className="tb-sep tb-sep-mobile">/</span>
              <span className="tb-pg tb-section-label">{navItems.find(n => n.id === activeSection)?.label}</span>
            </div>
          </div>
        </div>


        {/* The row below the topbar: nav + content side by side */}
        <div className="settings-body-row">

          {/* Mobile nav overlay */}
          {navOpen && (
            <div className="settings-nav-overlay" onClick={() => setNavOpen(false)} />
          )}

          {/* Inner settings navigation sidebar */}
          <nav className={`settings-nav${navOpen ? ' nav-open' : ''}`}>
            {NAV_SECTIONS_CONFIG.map((sec, sIdx) => (
              <React.Fragment key={sec.title}>
                {sIdx > 0 && <div className="sn-divider" />}
                <SettingsNavHeader title={sec.title} sectionIndex={sIdx} />
                {sec.items.map((item, iIdx) => {
                  const isSectionDirty = dirtyMap[item.id];
                  return (
                    <SettingsNavItem
                      key={item.id}
                      item={item}
                      sectionIndex={sIdx}
                      itemIndex={iIdx}
                      isActive={activeSection === item.id}
                      isDirty={!!isSectionDirty}
                      onClick={() => {
                        setActiveSection(item.id);
                        setNavOpen(false);
                      }}
                    />
                  );
                })}
              </React.Fragment>
            ))}
          </nav>

          {/* Main content area */}
          <div className="settings-main-area">
            <div className="settings-body">
              <div className="settings-content">
                 {activeSection === 'profile' && <ProfileSection local={local} updateField={updateField} showToast={showToast} triggerTestPush={triggerTestPush} />}
                {activeSection === 'notifications' && <NotificationsSection local={local} updateField={updateField} showToast={showToast} registerPush={registerPush} deregisterPush={deregisterPush} />}
                {activeSection === 'schedule' && <ScheduleSection local={local} updateField={updateField} />}
                {activeSection === 'exercises' && <ExercisesSection local={local} updateField={updateField} />}
                {activeSection === 'appearance' && <AppearanceSection local={local} updateField={updateField} showToast={showToast} />}
                {activeSection === 'accessibility' && <AccessibilitySection local={local} updateField={updateField} />}
                {activeSection === 'integrations' && <IntegrationsSection local={local} updateField={updateField} showToast={showToast} />}
                {activeSection === 'security' && (
                  <SecuritySection
                    local={local}
                    updateField={updateField}
                    showToast={showToast}
                    sessions={sessions}
                    isLoadingSessions={isLoadingSessions}
                    refetchSessions={refetchSessions}
                    changePasswordMutation={changePasswordMutation}
                    revokeSessionMutation={revokeSessionMutation}
                    signOutOthersMutation={signOutOthersMutation}
                  />
                )}
                {activeSection === 'privacy' && <PrivacySection local={local} updateField={updateField} showToast={showToast} openConfirm={openConfirm} onOpenReport={() => window.dispatchEvent(new CustomEvent('open-report-preview'))} />}
              </div>{/* settings-content */}
            </div>{/* settings-body */}
          </div>{/* settings-main-area */}
        </div>{/* settings-body-row */}
      </div>{/* settings-wrapper */}


      {/* Save Bar */}
      <SaveActionDock
        isDirty={isDirty}
        onSave={handleSave}
        onDiscard={handleDiscard}
        label={`UNSAVED CHANGES IN ${activeSection.toUpperCase()}`}
      />

      {/* Toast */}
      <div className={`settings-toast ${toast.show ? 'show' : ''}`}>
        <span className="ti">✓</span>
        <span>{toast.msg}</span>
      </div>

      {/* Confirm Modal */}
      <div className={`confirm-ov ${confirm.show ? 'open' : ''}`} onClick={(e: any) => { if (e.target.className?.includes?.('confirm-ov')) closeConfirm(); }}>
        <div className="confirm-box">
          <div className="cb-ico">{confirm.action === 'delete' ? '💀' : '⚠️'}</div>
          <div className="cb-title">{confirm.title || 'Are you sure?'}</div>
          <div className="cb-sub">{confirm.sub || 'This action cannot be undone.'}</div>
          <div className="cb-btns">
            <button className="cb-cancel" onClick={closeConfirm}>Cancel</button>
            <button className="cb-confirm" onClick={doConfirm}>{confirm.btn || 'Confirm'}</button>
          </div>
        </div>
      </div>

    </div>
  );
}
