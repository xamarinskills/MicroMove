// src/pages/TeamAdmin/components/ManualTab.tsx
import React, { useState } from 'react';
import type { TeamMember } from '../../../hooks/useTeam';
import type { AddMemberPayload } from '../../../hooks/useTeamSetup';

const DEPARTMENTS = [
  'Engineering', 'Product', 'Design', 'Marketing',
  'Sales', 'Finance', 'HR', 'Operations', 'Legal', 'Support', 'Other',
];

interface ManualTabProps {
  members: TeamMember[];
  recentlyAdded: RecentEntry[];
  isAdding: boolean;
  onAdd: (payload: AddMemberPayload, addAnother: boolean) => void;
}

export interface RecentEntry {
  email: string;
  name: string;
  department?: string;
  job_title?: string;
  addedAt: Date;
  type: 'added' | 'invited';
  avatarColor: string;
}

const AVATAR_COLORS = [
  '#C8F135', '#35F1C8', '#358CF1', '#F1358C', '#F1A935', '#8C35F1',
];

function getAvatarColor(email: string) {
  let hash = 0;
  for (let i = 0; i < email.length; i++) hash = (hash * 31 + email.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[Math.abs(hash)];
}

function getInitials(name: string) {
  return name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase() || '?';
}

function formatRelativeTime(d: Date) {
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

interface FormState {
  email: string;
  display_name: string;
  department: string;
  job_title: string;
  role: 'member' | 'coach';
  manager_id: string;
}

interface FormErrors {
  email?: string;
  display_name?: string;
}

const EMPTY: FormState = {
  email: '', display_name: '', department: '', job_title: '', role: 'member', manager_id: '',
};

export default function ManualTab({ members, recentlyAdded, isAdding, onAdd }: ManualTabProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [errors, setErrors] = useState<FormErrors>({});

  const validate = (): boolean => {
    const errs: FormErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!form.email.trim() || !emailRegex.test(form.email.trim())) {
      errs.email = 'Enter a valid email address';
    }
    if (!form.display_name.trim()) {
      errs.display_name = 'Full name is required';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (addAnother = false) => {
    if (!validate()) return;
    onAdd(
      {
        email: form.email.trim().toLowerCase(),
        display_name: form.display_name.trim(),
        department: form.department || undefined,
        job_title: form.job_title || undefined,
        role: form.role,
      },
      addAnother
    );
    if (addAnother) {
      setForm({ ...EMPTY });
      setErrors({});
    }
  };

  const set = (key: keyof FormState, val: string) => {
    setForm(f => ({ ...f, [key]: val }));
    if (errors[key as keyof FormErrors]) setErrors(e => ({ ...e, [key]: undefined }));
  };

  const coaches = members.filter(m => m.role === 'coach' || m.role === 'owner');

  return (
    <div>
      <div className="ts-tab-intro">
        <div
          className="ts-tab-intro-icon"
          style={{ background: 'linear-gradient(135deg, rgba(241,53,140,.15), rgba(140,53,241,.1))' }}
        >
          ➕
        </div>
        <div>
          <div className="ts-tab-intro-title">Add Individual Member</div>
          <div className="ts-tab-intro-desc">
            Perfect for contractors, interns, or one-off additions.
            Fill in the details below to add a team member instantly.
          </div>
        </div>
      </div>

      <div className="ts-form-grid">
        {/* Full Name */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-name">Full Name *</label>
          <input
            id="manual-name"
            type="text"
            className={`ts-form-input${errors.display_name ? ' error' : ''}`}
            value={form.display_name}
            onChange={e => set('display_name', e.target.value)}
            placeholder="e.g. Maya Chen"
            autoComplete="name"
            data-testid="manual-name"
          />
          {errors.display_name && (
            <span className="ts-form-error">⚠ {errors.display_name}</span>
          )}
        </div>

        {/* Email */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-email">Email *</label>
          <input
            id="manual-email"
            type="email"
            className={`ts-form-input${errors.email ? ' error' : ''}`}
            value={form.email}
            onChange={e => set('email', e.target.value)}
            placeholder="e.g. maya@company.com"
            autoComplete="email"
            data-testid="manual-email"
          />
          {errors.email && (
            <span className="ts-form-error">⚠ {errors.email}</span>
          )}
        </div>

        {/* Department */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-dept">Department</label>
          <select
            id="manual-dept"
            className="ts-form-select"
            value={form.department}
            onChange={e => set('department', e.target.value)}
            data-testid="manual-dept"
          >
            <option value="">Select department…</option>
            {DEPARTMENTS.map(d => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        {/* Job Title */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-title">Job Title</label>
          <input
            id="manual-title"
            type="text"
            className="ts-form-input"
            value={form.job_title}
            onChange={e => set('job_title', e.target.value)}
            placeholder="e.g. Senior Engineer"
            data-testid="manual-title"
          />
        </div>

        {/* Role */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-role">Role</label>
          <select
            id="manual-role"
            className="ts-form-select"
            value={form.role}
            onChange={e => set('role', e.target.value as 'member' | 'coach')}
            data-testid="manual-role"
          >
            <option value="member">Member</option>
            <option value="coach">Coach / Admin</option>
          </select>
          <span className="ts-form-hint">Coach can manage members and view team stats</span>
        </div>

        {/* Manager */}
        <div className="ts-form-group">
          <label className="ts-form-label" htmlFor="manual-manager">Manager (Optional)</label>
          <select
            id="manual-manager"
            className="ts-form-select"
            value={form.manager_id}
            onChange={e => set('manager_id', e.target.value)}
            data-testid="manual-manager"
          >
            <option value="">Select manager…</option>
            {coaches.map(m => (
              <option key={m.user_id} value={m.user_id}>
                {m.display_name || m.email}
              </option>
            ))}
          </select>
          <span className="ts-form-hint">Used for team reporting and challenges</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
        <button
          className="ts-btn ts-btn-primary"
          onClick={() => handleSubmit(false)}
          disabled={isAdding}
          data-testid="add-member-btn"
        >
          {isAdding ? '⏳ Adding…' : '➕ Add Member'}
        </button>
        <button
          className="ts-btn"
          onClick={() => handleSubmit(true)}
          disabled={isAdding}
          data-testid="add-member-another-btn"
        >
          ➕ Add and Create Another
        </button>
      </div>

      {/* ── Recently Added ──────────────────────────────────────────────── */}
      {recentlyAdded.length > 0 && (
        <div className="ts-recent-section" data-testid="recently-added">
          <div className="ts-recent-title">
            Recently added
            <span className="ts-source-badge manual" style={{ marginLeft: 4 }}>
              {recentlyAdded.length}
            </span>
          </div>
          <div className="ts-recent-list">
            {recentlyAdded.map((entry, i) => (
              <div key={i} className="ts-recent-item">
                <div
                  className="ts-recent-avatar"
                  style={{ background: entry.avatarColor }}
                >
                  {getInitials(entry.name)}
                </div>
                <div className="ts-recent-info">
                  <div className="ts-recent-name">{entry.name}</div>
                  <div className="ts-recent-dept">
                    {entry.email}
                    {entry.department && ` · ${entry.department}`}
                  </div>
                </div>
                <span className={`ts-source-badge ${entry.type === 'added' ? 'manual' : 'invite'}`}>
                  {entry.type === 'added' ? 'Added' : 'Invited'}
                </span>
                <span className="ts-recent-time">{formatRelativeTime(entry.addedAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
