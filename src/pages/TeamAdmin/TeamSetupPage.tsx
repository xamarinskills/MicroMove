// src/pages/TeamAdmin/TeamSetupPage.tsx
// Main Team Setup page — 3-step onboarding flow.
// Step 1: Add Members (HRIS / CSV / Invite / Manual)
// Step 2: Configure Breaks (coming soon — stub)
// Step 3: Launch Dashboard

import React, { useState, useCallback, useEffect } from 'react';
import '../TeamAdmin/TeamSetup.css';
import { useTeamSetup } from '../../hooks/useTeamSetup';
import type { RecentEntry } from './components/ManualTab';
import HrisTab from './components/HrisTab';
import CsvTab from './components/CsvTab';
import InviteTab from './components/InviteTab';
import ManualTab from './components/ManualTab';
import type { CsvImportResult } from '../../hooks/useTeamSetup';
import type { AddMemberPayload } from '../../hooks/useTeamSetup';

type TabKey = 'hris' | 'csv' | 'invite' | 'manual';

const TABS: { key: TabKey; label: string; icon: string; badge?: string }[] = [
  { key: 'hris',   label: 'Connect HRIS', icon: '🔗', badge: 'Auto' },
  { key: 'csv',    label: 'Upload CSV',   icon: '📁' },
  { key: 'invite', label: 'Send Invites', icon: '✉️' },
  { key: 'manual', label: 'Add Manually', icon: '➕' },
];

const STEPS = ['Add Members', 'Configure Breaks', 'Launch Dashboard'];

function SetupStepper({ currentStep }: { currentStep: number }) {
  return (
    <div className="ts-stepper" aria-label="Setup progress">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const active = step === currentStep;
        const complete = step < currentStep;
        return (
          <React.Fragment key={step}>
            <div
              className={`ts-step${active ? ' active' : ''}${complete ? ' complete' : ''}`}
              aria-current={active ? 'step' : undefined}
            >
              <div className="ts-step-circle">
                {complete ? '✓' : step}
              </div>
              <div className="ts-step-label">{label}</div>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`ts-step-line${complete ? ' complete' : ''}`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function TeamSetupPage() {
  const setup = useTeamSetup();
  const {
    myTeams,
    members,
    invitations,
    inviteLink,
    persistSetupStep,
    addMember,
    sendInvitations,
    revokeInvitation,
    generateInviteLink,
    regenerateInviteLink,
    importCsv,
  } = setup;

  const teamId = setup.teamId;
  const teamData = (myTeams.data as any)?.teams?.[0] ?? (Array.isArray(myTeams.data) ? myTeams.data[0] : null);
  const teamName = teamData?.name ?? 'Your Team';

  // ── Team details (need max_members & member count) ─────────────────────────
  // useTeam provides members count; for max_members we read from team detail
  // We can use the team data available from myTeams (which doesn't include max_members)
  // For now approximate: default 50 until detail is loaded
  const [maxMembers] = useState(50); // TODO: load from GET /api/teams/:teamId
  const memberCount = members.data?.members.length ?? 0;

  // ── State ──────────────────────────────────────────────────────────────────
  const [currentStep, setCurrentStep] = useState(1);
  const [activeTab, setActiveTab] = useState<TabKey>('hris');
  const [recentlyAdded, setRecentlyAdded] = useState<RecentEntry[]>([]);
  const [lastCsvResult, setLastCsvResult] = useState<CsvImportResult | null>(null);

  // Restore setup step from team metadata
  useEffect(() => {
    const meta = (teamData as any)?.metadata;
    if (meta?.setup_step) {
      setCurrentStep(Number(meta.setup_step));
    }
  }, [teamData]);

  const progressPct = Math.min(100, Math.round((memberCount / maxMembers) * 100));

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleSwitchTab = (tab: TabKey) => setActiveTab(tab);

  const handleManualAdd = useCallback(async (payload: AddMemberPayload, addAnother: boolean) => {
    try {
      const result = await addMember.mutateAsync(payload);
      const type = (result as any)?.type as 'added' | 'invited' ?? 'added';

      const entry: RecentEntry = {
        email: payload.email,
        name: payload.display_name || payload.email.split('@')[0],
        department: payload.department,
        job_title: payload.job_title,
        addedAt: new Date(),
        type,
        avatarColor: ['#C8F135','#35F1C8','#358CF1','#F1358C','#F1A935','#8C35F1'][
          Math.abs(payload.email.charCodeAt(0) * 31) % 6
        ],
      };

      setRecentlyAdded(prev => [entry, ...prev].slice(0, 10));
    } catch {
      // error already toasted by mutation
    }
  }, [addMember]);

  const handleSendInvites = useCallback(async (emails: string[]) => {
    await sendInvitations.mutateAsync({ emails });
  }, [sendInvitations]);

  const handleGenerateLink = useCallback(() => {
    generateInviteLink.mutate();
  }, [generateInviteLink]);

  const handleRegenerateLink = useCallback(() => {
    regenerateInviteLink.mutate();
  }, [regenerateInviteLink]);

  const handleRevokeInvitation = useCallback((id: string) => {
    revokeInvitation.mutate(id);
  }, [revokeInvitation]);

  const handleCsvImport = useCallback(async (csvBase64: string) => {
    const result = await importCsv.mutateAsync({ csv_base64: csvBase64 });
    setLastCsvResult((result as any) || null);
  }, [importCsv]);

  const handleNextStep = () => {
    const next = Math.min(currentStep + 1, 3) as 1 | 2 | 3;
    setCurrentStep(next);
    if (teamId) {
      persistSetupStep.mutate({ step: next });
    }
  };

  const handleSkip = () => {
    handleNextStep();
  };

  const handleSaveExit = () => {
    if (teamId) {
      persistSetupStep.mutate({ step: currentStep, status: 'paused' });
    }
    window.location.href = '/team';
  };

  const handleLaunch = () => {
    if (teamId) {
      persistSetupStep.mutate({ step: 3, status: 'launched' });
    }
    // Reload TeamAdmin to show the full dashboard
    window.location.href = '/team';
  };

  const canProceed = memberCount > 0;

  // ── Loading state ──────────────────────────────────────────────────────────
  if (myTeams.isLoading) {
    return (
      <div className="ts-page">
        <div style={{ padding: '60px 32px', textAlign: 'center' }}>
          <div className="ts-loading" style={{ justifyContent: 'center', maxWidth: 300, margin: '0 auto' }}>
            <div className="ts-loading-dots">
              <div className="ts-loading-dot" />
              <div className="ts-loading-dot" />
              <div className="ts-loading-dot" />
            </div>
            <span className="ts-loading-text">Loading your team…</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="ts-page">
      {/* ── Topbar ─────────────────────────────────────────────────────────── */}
      <header className="ts-topbar">
        <div className="ts-topbar-left">
          <h1>
            🏢 {teamName} — Team Setup
          </h1>
          <p>
            {currentStep === 1 && `Step 1 of 3: Add your team members`}
            {currentStep === 2 && `Step 2 of 3: Configure break schedule`}
            {currentStep === 3 && `Step 3 of 3: Launch your team dashboard`}
          </p>
        </div>
        <div className="ts-topbar-right">
          <button className="ts-btn" onClick={handleSaveExit} data-testid="save-exit-btn">
            💾 <span className="ts-btn-label">Save &amp; Exit</span>
          </button>
          {currentStep < 3 && (
            <button
              className="ts-btn ts-btn-primary"
              onClick={handleNextStep}
              disabled={currentStep === 1 && !canProceed}
              data-testid="next-step-btn"
            >
              Next →
            </button>
          )}
        </div>
      </header>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <main className="ts-content">
        <SetupStepper currentStep={currentStep} />

        {/* ── STEP 1: Add Members ─────────────────────────────────────────── */}
        {currentStep === 1 && (
          <div className="ts-card" style={{ animationDelay: '0.05s' }}>
            <div className="ts-card-head">
              <div>
                <div className="ts-card-title">👥 Bring Your Team Onboard</div>
                <div className="ts-card-sub">Choose how you want to add employees to your team dashboard</div>
              </div>
              <div className="ts-seat-count" data-testid="seat-count">
                <strong>{memberCount}</strong> of {maxMembers} seats used
              </div>
            </div>

            <div className="ts-card-body">
              {/* Tab navigation */}
              <div className="ts-tab-nav" role="tablist">
                {TABS.map((tab) => (
                  <button
                    key={tab.key}
                    role="tab"
                    aria-selected={activeTab === tab.key}
                    className={`ts-tab-btn${activeTab === tab.key ? ' active' : ''}`}
                    onClick={() => handleSwitchTab(tab.key)}
                    data-testid={`tab-${tab.key}`}
                  >
                    <span>{tab.icon}</span>
                    {tab.label}
                    {tab.badge && <span className="ts-tab-badge">{tab.badge}</span>}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div role="tabpanel" data-testid={`tab-panel-${activeTab}`}>
                {activeTab === 'hris' && <HrisTab />}

                {activeTab === 'csv' && (
                  <CsvTab
                    teamId={teamId ?? ''}
                    maxMembers={maxMembers}
                    currentCount={memberCount}
                    onImport={handleCsvImport}
                    isImporting={importCsv.isPending}
                    lastResult={lastCsvResult}
                  />
                )}

                {activeTab === 'invite' && (
                  <InviteTab
                    inviteLink={(inviteLink.data as any)?.link ?? null}
                    invitations={(invitations.data as any)?.invitations ?? []}
                    isLoadingLink={inviteLink.isLoading}
                    isLoadingInvitations={invitations.isLoading}
                    isGeneratingLink={generateInviteLink.isPending}
                    isRegeneratingLink={regenerateInviteLink.isPending}
                    isSendingInvites={sendInvitations.isPending}
                    onGenerateLink={handleGenerateLink}
                    onRegenerateLink={handleRegenerateLink}
                    onSendInvites={handleSendInvites}
                    onRevokeInvitation={handleRevokeInvitation}
                  />
                )}

                {activeTab === 'manual' && (
                  <ManualTab
                    members={members.data?.members ?? []}
                    recentlyAdded={recentlyAdded}
                    isAdding={addMember.isPending}
                    onAdd={handleManualAdd}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 2: Configure Breaks ────────────────────────────────────── */}
        {currentStep === 2 && (
          <div className="ts-card">
            <div className="ts-card-head">
              <div>
                <div className="ts-card-title">⏱ Configure Break Schedule</div>
                <div className="ts-card-sub">Set the frequency and timing for your team's movement breaks</div>
              </div>
            </div>
            <div className="ts-card-body">
              <div className="ts-empty">
                <div className="ts-empty-icon">⚙️</div>
                <div className="ts-empty-title">Break Configuration</div>
                <div className="ts-empty-sub">
                  Break schedule configuration is coming soon.<br />
                  Click Continue to launch your dashboard now — you can configure this later from Settings.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── STEP 3: Launch ──────────────────────────────────────────────── */}
        {currentStep === 3 && (
          <div className="ts-card">
            <div className="ts-card-head">
              <div>
                <div className="ts-card-title">🚀 Ready to Launch!</div>
                <div className="ts-card-sub">Your team is set up. Launch the dashboard to get started.</div>
              </div>
            </div>
            <div className="ts-card-body">
              <div
                style={{
                  textAlign: 'center',
                  padding: '40px 24px',
                  background: 'linear-gradient(135deg, rgba(200,241,53,.04), rgba(53,241,200,.03))',
                  border: '1px solid rgba(200,241,53,.1)',
                  borderRadius: 16,
                  marginBottom: 20,
                }}
              >
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>🎉</div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.3rem', marginBottom: 8, color: 'var(--text)' }}>
                  {teamName} is ready!
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 24, lineHeight: 1.6 }}>
                  {memberCount > 0
                    ? `${memberCount} member${memberCount !== 1 ? 's' : ''} added. The dashboard is ready to go.`
                    : 'Your team setup is complete. You can add members anytime from the Team Admin.'}
                </div>
                <button
                  className="ts-btn ts-btn-primary"
                  onClick={handleLaunch}
                  data-testid="launch-btn"
                  style={{ fontSize: '1rem', padding: '14px 32px', borderRadius: '100px' }}
                >
                  🚀 Launch Team Dashboard
                </button>
              </div>

              <div className="ts-info-box green">
                <span className="ts-info-box-icon">✓</span>
                <span>
                  Once launched, you can continue adding members, configure break schedules,
                  and track team wellness from your Team Admin dashboard.
                </span>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* ── Sticky Progress Bar ─────────────────────────────────────────────── */}
      {currentStep === 1 && (
        <div className="ts-progress-sticky" data-testid="progress-bar">
          <div className="ts-progress-text">
            <strong>{memberCount}</strong> of {maxMembers} members added
          </div>
          <div className="ts-progress-bar-wrap">
            <div
              className="ts-progress-bar-fill"
              style={{ width: `${progressPct}%` }}
              role="progressbar"
              aria-valuenow={memberCount}
              aria-valuemax={maxMembers}
              aria-label="Team setup progress"
            />
          </div>
          <div className="ts-progress-actions">
            <button
              className="ts-btn ts-btn-sm"
              onClick={handleSkip}
              data-testid="skip-btn"
            >
              Skip for now
            </button>
            <button
              className="ts-btn ts-btn-primary ts-btn-sm"
              onClick={handleNextStep}
              disabled={!canProceed}
              data-testid="continue-btn"
            >
              Continue →
            </button>
          </div>
        </div>
      )}

      {currentStep === 2 && (
        <div className="ts-progress-sticky">
          <div className="ts-progress-text">
            Step 2 of 3
          </div>
          <div className="ts-progress-bar-wrap">
            <div className="ts-progress-bar-fill" style={{ width: '66%' }} />
          </div>
          <div className="ts-progress-actions">
            <button className="ts-btn ts-btn-sm" onClick={() => setCurrentStep(1)}>← Back</button>
            <button className="ts-btn ts-btn-primary ts-btn-sm" onClick={handleNextStep} data-testid="continue-step2-btn">
              Continue →
            </button>
          </div>
        </div>
      )}

      {currentStep === 3 && (
        <div className="ts-progress-sticky">
          <div className="ts-progress-text">
            Step 3 of 3 — Final step!
          </div>
          <div className="ts-progress-bar-wrap">
            <div className="ts-progress-bar-fill" style={{ width: '100%' }} />
          </div>
          <div className="ts-progress-actions">
            <button className="ts-btn ts-btn-sm" onClick={() => setCurrentStep(2)}>← Back</button>
            <button className="ts-btn ts-btn-primary ts-btn-sm" onClick={handleLaunch} data-testid="launch-progress-btn">
              🚀 Launch
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
