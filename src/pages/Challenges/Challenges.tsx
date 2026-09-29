import React, { useState, useEffect, useRef, useCallback } from 'react';
import './Challenges.css';
import { useChallenges, ChallengeTemplate, ChallengeAssignment, ChallengeScope } from '../../hooks/useChallenges';
import { useAuthStore } from '../../store/auth.store';

// ── Constants ─────────────────────────────────────────────────────────────────
const LEVELS = [
  { n: 1, label: 'Beginner', icon: '🌱', min: 0,     max: 499   },
  { n: 2, label: 'Mover',    icon: '⚡', min: 500,   max: 1499  },
  { n: 3, label: 'Grinder',  icon: '🔥', min: 1500,  max: 3999  },
  { n: 4, label: 'Elite',    icon: '💎', min: 4000,  max: 9999  },
  { n: 5, label: 'Champion', icon: '🏆', min: 10000, max: 999999 },
];
const SCOPE_LABELS: Record<string, string> = {
  solo: '👤 Solo', duel: '⚔️ 1v1 Duel', team: '🏢 Team', community: '🌍 Community',
};
const METRIC_OPTIONS = ['🏃 Breaks','🔥 Streak','💧 Hydration','👁️ Eye Care','🎯 Category','💚 Health Score'];
const EMOJIS = ['🎯','🏃','💪','🔥','⚡','💯','🧘','💧','👁️','🛡️'];

function levelFor(xp: number) {
  return LEVELS.find(l => xp >= l.min && xp <= l.max) || LEVELS[LEVELS.length - 1];
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function initials(name?: string) {
  return (name || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
}

function durationLabel(weeks?: number) {
  if (!weeks) return '—';
  if (weeks <= 0) return '1 day';
  if (weeks === 1) return '7 days';
  if (weeks === 4) return '30 days';
  return `${weeks} weeks`;
}

// ── Confetti ─────────────────────────────────────────────────────────────────
function spawnConfetti() {
  const colors = ['#C8F135', '#F5C542', '#ff8a8a', '#8ab4ff'];
  for (let i = 0; i < 48; i++) {
    const el = document.createElement('div');
    el.className = 'ch-confetti';
    el.style.left = Math.random() * 100 + 'vw';
    el.style.background = colors[Math.floor(Math.random() * colors.length)];
    el.style.animationDuration = (1.2 + Math.random() * 1.3) + 's';
    el.style.animationName = 'chConfettiFall';
    el.style.animationFillMode = 'forwards';
    el.style.animationDelay = (Math.random() * 0.4) + 's';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3000);
  }
}

// ── XP count-up ───────────────────────────────────────────────────────────────
function CountUp({ value, duration = 800 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  useEffect(() => {
    const start = prev.current;
    const end = value;
    const t0 = performance.now();
    function tick(now: number) {
      const p = Math.min(1, (now - t0) / duration);
      setDisplay(Math.round(start + (end - start) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    prev.current = end;
  }, [value, duration]);
  return <>{display.toLocaleString()}</>;
}

// ── Wizard data ───────────────────────────────────────────────────────────────
interface WizardData {
  name: string; desc: string; emoji: string; scope: ChallengeScope;
  metric: string; target: string; difficulty: string; start: string; end: string; stake: string;
}
const DEFAULT_WIZ: WizardData = {
  name: '', desc: '', emoji: '🎯', scope: 'duel',
  metric: '🏃 Breaks', target: '', difficulty: 'Beginner', start: '', end: '', stake: '',
};

// ═════════════════════════════════════════════════════════════════════════════
export default function Challenges() {
  const { user } = useAuthStore();
  const ch = useChallenges();

  // Tab
  const [tab, setTab] = useState<'my' | 'browse' | 'leaderboard' | 'history'>('my');

  // Drawer
  const [drawerChallenge, setDrawerChallenge] = useState<ChallengeTemplate | null>(null);

  // Wizard
  const [wizOpen, setWizOpen] = useState(false);
  const [wizStep, setWizStep] = useState(1);
  const [wizData, setWizData] = useState<WizardData>({ ...DEFAULT_WIZ });

  // Celebration
  const [celebData, setCelebData] = useState<{ title: string; xp: number } | null>(null);

  // XP / Level from user streaks (from dashboard query or auth store)
  const xp: number = (user as any)?.xp ?? 0;
  const lvl = levelFor(xp);
  const nextLvl = LEVELS.find(l => l.n === lvl.n + 1);
  const xpPct = nextLvl ? Math.round((xp - lvl.min) / (nextLvl.min - lvl.min) * 100) : 100;

  // Level-gate helper
  function canCreate(scope: string): { ok: boolean; reason?: string } {
    if (scope === 'solo' && xp < 1500) return { ok: false, reason: '🔒 Level 3 required (1,500 XP)' };
    if (scope === 'duel' && xp < 500)  return { ok: false, reason: '🔒 Level 2 required (500 XP)' };
    if (scope === 'team') return { ok: false, reason: '🔒 Team challenges — contact your manager' };
    if (scope === 'community') return { ok: false, reason: '🔒 System-published only' };
    return { ok: true };
  }

  // Keyboard ESC handler
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (celebData) { setCelebData(null); return; }
      if (wizOpen) { setWizOpen(false); return; }
      if (drawerChallenge) { setDrawerChallenge(null); return; }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [celebData, wizOpen, drawerChallenge]);

  // Animate XP bar
  const xpFillRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      if (xpFillRef.current) xpFillRef.current.style.width = xpPct + '%';
    }, 350);
    return () => clearTimeout(t);
  }, [xpPct]);

  // ── Log Progress ────────────────────────────────────────────────────────────
  function logProgress(assignment: ChallengeAssignment) {
    const newPct = Math.min(100, Math.round(assignment.progress_pct + 15));
    ch.patchProgress.mutate({ assignmentId: assignment.id, progress_pct: newPct });
    if (newPct >= 100) {
      setTimeout(() => {
        setCelebData({ title: assignment.template?.name || 'Challenge', xp: assignment.template?.reward_xp || 200 });
        spawnConfetti();
      }, 500);
    }
  }

  // ── Wizard ──────────────────────────────────────────────────────────────────
  function openWizard() {
    const firstAvailable = (['duel','solo','team'] as ChallengeScope[]).find(s => canCreate(s).ok) || 'duel';
    setWizData({ ...DEFAULT_WIZ, scope: firstAvailable });
    setWizStep(1);
    setWizOpen(true);
  }
  function wizardNext() {
    if (wizStep === 5) { publishChallenge(); return; }
    setWizStep(s => s + 1);
  }
  function publishChallenge() {
    ch.createChallenge.mutate({
      name: wizData.name || 'My Challenge',
      description: wizData.desc,
      scope: wizData.scope,
      emoji: wizData.emoji,
      metric: wizData.metric.replace(/^[^\s]+\s/, ''),
      target_label: wizData.target,
      difficulty: wizData.difficulty.toLowerCase() as any,
      duration_weeks: 1,
      is_public: false,
      reward_xp: 200,
    });
    setWizOpen(false);
    setTab('my');
  }

  // ── Render helpers ──────────────────────────────────────────────────────────
  const pendingInvites = ch.invites.data?.invites ?? [];
  const myAssignments = ch.mine.data?.assignments ?? [];
  const browseList    = ch.browse.data?.challenges ?? [];
  const historyList   = ch.history.data?.history ?? [];
  const lbList        = ch.leaderboard.data?.leaderboard ?? [];

  // ══════════════════════════════════════════════════════════════════════════
  return (
    <div className="ch-page" data-testid="challenges-page">

      {/* ── Page Header ──────────────────────────────────────────────────── */}
      <div className="ch-head">
        <div>
          <h1>🏆 Challenges</h1>
          <p className="ch-head-sub">Compete, team up, and turn movement into a game.</p>
        </div>
        <div className="ch-head-actions">
          <button className="ch-btn primary" onClick={openWizard} data-testid="btn-create-challenge">
            ⚡ Create Challenge
          </button>
          <div className="ch-bell" data-testid="bell-icon">
            🔔
            {pendingInvites.length > 0 && (
              <span className="ch-bell-dot" data-testid="bell-count">{pendingInvites.length}</span>
            )}
          </div>
        </div>
      </div>

      {/* ── XP Hero Strip ────────────────────────────────────────────────── */}
      <div className="ch-xp-strip" data-testid="xp-hero-strip">
        <div className="ch-lvl-badge">{lvl.icon}</div>
        <div className="ch-xp-mid">
          <div className="ch-xp-row">
            <b>Level {lvl.n} — {lvl.label}</b>
            <small>
              <CountUp value={xp} /> / {nextLvl?.min.toLocaleString() ?? '∞'} XP → {nextLvl?.icon} {nextLvl?.label}
            </small>
          </div>
          <div className="ch-xp-track">
            <div className="ch-xp-fill" ref={xpFillRef} data-testid="xp-fill-bar" />
          </div>
        </div>
        <div className="ch-xp-stats">
          <div className="ch-xp-stat">
            <b data-testid="stat-active"><CountUp value={myAssignments.length} /></b>
            <small>Active</small>
          </div>
          <div className="ch-xp-stat">
            <b data-testid="stat-won">
              <CountUp value={historyList.filter(h => h.result === 'won').length} />
            </b>
            <small>Won 🏆</small>
          </div>
          <div className="ch-xp-stat">
            <b data-testid="stat-completed">
              <CountUp value={historyList.filter(h => h.result !== 'abandoned').length} />
            </b>
            <small>Completed</small>
          </div>
          <div className="ch-xp-stat">
            <b data-testid="stat-xp"><CountUp value={xp} /></b>
            <small>Total XP</small>
          </div>
        </div>
      </div>

      {/* ── Pending Invites ───────────────────────────────────────────────── */}
      {pendingInvites.length > 0 && (
        <div className="ch-invites" data-testid="pending-invites">
          <div className="ch-invites-head">
            <h3>📬 Pending Invites</h3>
            <span>{pendingInvites.length} challenge{pendingInvites.length > 1 ? 's' : ''} waiting for you</span>
          </div>
          <div className="ch-invite-grid" data-testid="invite-grid">
            {pendingInvites.map(inv => (
              <InviteCard
                key={inv.id}
                invite={inv as any}
                onAccept={() => ch.respondToInvite.mutate({ inviteId: inv.id, status: 'accepted' })}
                onDecline={() => ch.respondToInvite.mutate({ inviteId: inv.id, status: 'declined' })}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Tab Bar ──────────────────────────────────────────────────────── */}
      <div className="ch-tabbar" data-testid="tabbar">
        {([
          { key: 'my',          label: '🎯 My Challenges', count: myAssignments.length },
          { key: 'browse',      label: '🔍 Browse',        count: ch.browse.data?.total },
          { key: 'leaderboard', label: '📊 Leaderboards',  count: null },
          { key: 'history',     label: '📋 History',       count: historyList.length },
        ] as const).map(t => (
          <button
            key={t.key}
            className={`ch-tabbtn${tab === t.key ? ' active' : ''}`}
            data-testid={`tab-${t.key}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {t.count != null && t.count > 0 && (
              <span className="ch-tabbtn-ct">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ── MY CHALLENGES ────────────────────────────────────────────────── */}
      <div className={`ch-tabpane${tab === 'my' ? ' active' : ''}`} data-testid="pane-my">
        {ch.mine.isLoading ? (
          <SkeletonGrid />
        ) : myAssignments.length === 0 ? (
          <div className="ch-empty" data-testid="my-challenges-empty">
            <div className="ch-empty-ic">🎯</div>
            <p>No active challenges yet.</p>
            <button className="ch-btn primary" style={{ marginTop: 14 }} onClick={() => setTab('browse')}>
              Browse Challenges →
            </button>
          </div>
        ) : (
          <div className="ch-mych-grid" data-testid="my-challenges-grid">
            {myAssignments.map(a => (
              <MyChallengeCard
                key={a.id}
                assignment={a}
                onOpen={() => setDrawerChallenge(a.template)}
                onLog={() => logProgress(a)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── BROWSE ───────────────────────────────────────────────────────── */}
      <div className={`ch-tabpane${tab === 'browse' ? ' active' : ''}`} data-testid="pane-browse">
        <input
          className="ch-browse-search"
          placeholder="🔍 Search challenges…"
          value={ch.filters.search}
          onChange={e => ch.updateFilter('search', e.target.value)}
          data-testid="browse-search"
        />
        {/* Scope chips */}
        <div className="ch-chiprow">
          {[['all','🔥 All'],['solo','👤 Solo'],['duel','⚔️ 1v1'],['team','🏢 Team'],['community','🌍 Community']].map(([val,label]) => (
            <button
              key={val}
              className={`ch-chip${ch.filters.challengeScope === val ? ' active' : ''}`}
              data-testid={`chip-${val}`}
              onClick={() => ch.updateFilter('challengeScope', val)}
            >{label}</button>
          ))}
        </div>
        {/* Duration chips */}
        <div className="ch-chiprow">
          {[['any','Any Duration'],['7d','7-Day'],['30d','Monthly']].map(([val,label]) => (
            <button
              key={val}
              className={`ch-chip${ch.filters.duration === val ? ' active' : ''}`}
              onClick={() => ch.updateFilter('duration', val)}
            >{label}</button>
          ))}
        </div>
        <div className="ch-featured-strip">⭐ Featured — ending soon · most popular</div>
        {ch.browse.isLoading ? (
          <SkeletonGrid />
        ) : browseList.length === 0 ? (
          <div className="ch-empty"><div className="ch-empty-ic">🔍</div><p>No challenges match those filters.</p></div>
        ) : (
          <div className="ch-avail-grid" data-testid="avail-grid">
            {browseList.map(c => (
              <AvailCard
                key={c.id}
                challenge={c}
                joined={ch.isJoined(c.id)}
                onJoin={() => ch.join.mutate(c.id)}
                onOpen={() => setDrawerChallenge(c)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── LEADERBOARD ──────────────────────────────────────────────────── */}
      <div className={`ch-tabpane${tab === 'leaderboard' ? ' active' : ''}`} data-testid="pane-leaderboard">
        {myAssignments.length === 0 ? (
          <div className="ch-empty">
            <div className="ch-empty-ic">📊</div>
            <p>Join a challenge to see your leaderboard standing.</p>
          </div>
        ) : (
          <>
            <div className="ch-lb-select">
              <select
                data-testid="lb-select"
                value={ch.leaderboardTemplateId ?? ''}
                onChange={e => ch.setLeaderboardTemplateId(e.target.value || null)}
              >
                <option value="">— Select a challenge —</option>
                {myAssignments.map(a => (
                  <option key={a.template_id} value={a.template_id}>
                    {a.template?.emoji} {a.template?.name}
                  </option>
                ))}
              </select>
            </div>
            {ch.leaderboard.isLoading ? (
              <div className="ch-lb-card"><div className="ch-lb-empty">Loading…</div></div>
            ) : lbList.length === 0 ? (
              <div className="ch-lb-card"><div className="ch-lb-empty">No leaderboard data yet.</div></div>
            ) : (
              <div className="ch-lb-card" data-testid="leaderboard-card">
                {lbList.map((entry, i) => {
                  const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
                  const isMe = entry.user?.display_name === user?.email?.split('@')[0];
                  const ini = initials(entry.user?.display_name);
                  return (
                    <div key={i} className={`ch-lb-row${isMe ? ' me' : ''}`} data-testid="lb-row">
                      <div className={`ch-lb-rank ${rankClass}`}>{i + 1}</div>
                      <div className="ch-lb-av">{ini}</div>
                      <div className="ch-lb-name">
                        <b>{entry.user?.display_name || 'Anonymous'}{isMe ? ' (you)' : ''}</b>
                        <small>progress</small>
                      </div>
                      <div className="ch-lb-score">{entry.progress_pct}%</div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* ── HISTORY ──────────────────────────────────────────────────────── */}
      <div className={`ch-tabpane${tab === 'history' ? ' active' : ''}`} data-testid="pane-history">
        <div className="ch-hist-stats">
          {[
            { label: 'Completed', val: historyList.filter(h => h.result !== 'abandoned').length },
            { label: 'Won 🏆',    val: historyList.filter(h => h.result === 'won').length },
            { label: 'Abandoned', val: historyList.filter(h => h.result === 'abandoned').length },
            { label: 'XP Earned', val: historyList.reduce((s, h) => s + (h.xp_earned ?? 0), 0) },
          ].map(s => (
            <div key={s.label} className="ch-hist-stat">
              <b><CountUp value={s.val} /></b>
              <small>{s.label}</small>
            </div>
          ))}
        </div>
        {historyList.length === 0 ? (
          <div className="ch-empty"><div className="ch-empty-ic">📋</div><p>No completed challenges yet.</p></div>
        ) : (
          <div className="ch-hist-list" data-testid="history-list">
            {historyList.map(h => {
              const resultIcon = h.result === 'won' ? '🥇' : h.result === 'completed' ? '✅' : '❌';
              const resultLabel = h.result === 'won' ? 'Won' : h.result === 'completed' ? 'Completed' : 'Abandoned';
              return (
                <div key={h.id} className="ch-hist-row" data-testid="history-row">
                  <div className="ch-hist-ic">{h.template?.emoji || resultIcon}</div>
                  <div className="ch-hist-name">{h.template?.name || '—'}</div>
                  <span className={`ch-hist-result ${h.result}`}>{resultLabel}</span>
                  <div className="ch-hist-xp">{h.xp_earned > 0 ? `+${h.xp_earned} XP` : '—'}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Detail Drawer ────────────────────────────────────────────────── */}
      <div className={`ch-drawer-overlay${drawerChallenge ? ' show' : ''}`} onClick={() => setDrawerChallenge(null)} />
      <div className={`ch-drawer${drawerChallenge ? ' show' : ''}`} data-testid="detail-drawer">
        {drawerChallenge && (
          <DrawerContent
            challenge={drawerChallenge}
            joined={ch.isJoined(drawerChallenge.id)}
            assignment={ch.getAssignment(drawerChallenge.id)}
            onJoin={() => { ch.join.mutate(drawerChallenge.id); setDrawerChallenge(null); }}
            onLog={() => {
              const a = ch.getAssignment(drawerChallenge.id);
              if (a) { logProgress(a); setDrawerChallenge(null); }
            }}
            onClose={() => setDrawerChallenge(null)}
          />
        )}
      </div>

      {/* ── Create Wizard ────────────────────────────────────────────────── */}
      <div className={`ch-overlay${wizOpen ? ' show' : ''}`} data-testid="wizard-overlay">
        <div className="ch-modal" data-testid="wizard-modal">
          <div className="ch-modal-head">
            <h3>Create a Challenge · Step <span data-testid="wizard-step-num">{wizStep}</span> of 5</h3>
            <button className="ch-modal-close" onClick={() => setWizOpen(false)} aria-label="Close wizard">✕</button>
          </div>
          <div className="ch-modal-body">
            {/* Step dots */}
            <div className="ch-steps-row">
              {[1,2,3,4,5].map(n => (
                <div key={n} className={`ch-step-dot${n < wizStep ? ' done' : n === wizStep ? ' current' : ''}`} />
              ))}
            </div>
            <WizardStep step={wizStep} data={wizData} setData={setWizData} canCreate={canCreate} />
          </div>
          <div className="ch-wizard-foot">
            <button className="ch-btn" onClick={() => setWizStep(s => Math.max(1, s - 1))}
              style={{ visibility: wizStep === 1 ? 'hidden' : 'visible' }}>
              ← Back
            </button>
            <button
              className="ch-btn primary"
              data-testid="wizard-continue"
              onClick={wizardNext}
              disabled={ch.createChallenge.isPending}
            >
              {wizStep === 5 ? '✓ Publish Challenge' : 'Continue →'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Celebration ──────────────────────────────────────────────────── */}
      <div className={`ch-celeb-overlay${celebData ? ' show' : ''}`} data-testid="celebration-overlay">
        {celebData && (
          <div className="ch-celeb-box">
            <div className="ch-celeb-emoji">🏆</div>
            <h2>Challenge Complete!</h2>
            <p>You crushed "{celebData.title}". Reward unlocked.</p>
            <div className="ch-celeb-xp">+{celebData.xp} XP</div>
            <button className="ch-btn primary" data-testid="claim-reward-btn" onClick={() => setCelebData(null)}>
              Claim Reward →
            </button>
          </div>
        )}
      </div>

      {/* ── Toast ────────────────────────────────────────────────────────── */}
      {ch.toast && (
        <div className="ch-toast" data-testid="toast">{ch.toast}</div>
      )}
    </div>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// Sub-components
// ═════════════════════════════════════════════════════════════════════════════

function InviteCard({ invite, onAccept, onDecline }: { invite: any; onAccept(): void; onDecline(): void }) {
  const [leaving, setLeaving] = useState(false);
  const template = invite.template;
  const meta = `${template?.scope} · ${template?.metric} · ${durationLabel(template?.duration_weeks)} · +${template?.reward_xp ?? 0} XP`;

  function handle(fn: () => void) {
    setLeaving(true);
    setTimeout(fn, 380);
  }

  return (
    <div className={`ch-invite-card${leaving ? ' leaving' : ''}`} data-testid="invite-card">
      <div className="ch-invite-from">
        <span className="ch-invite-av">{invite.inviter?.initials || '?'}</span>
        {invite.inviter?.display_name || 'Someone'} invited you
      </div>
      <div className="ch-invite-title">{template?.emoji} {template?.name}</div>
      <div className="ch-invite-meta">{meta}</div>
      <div className="ch-invite-actions">
        <button className="ch-acc-btn" data-testid="invite-accept-btn" onClick={() => handle(onAccept)}>Accept</button>
        <button className="ch-dec-btn" data-testid="invite-decline-btn" onClick={() => handle(onDecline)}>Decline</button>
      </div>
    </div>
  );
}

function MyChallengeCard({ assignment, onOpen, onLog }: { assignment: ChallengeAssignment; onOpen(): void; onLog(): void }) {
  const { template, progress_pct, days_left } = assignment;
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const t = setTimeout(() => { if (barRef.current) barRef.current.style.width = Math.min(100, progress_pct) + '%'; }, 150);
    return () => clearTimeout(t);
  }, [progress_pct]);

  return (
    <div className="ch-mych-card" data-testid="challenge-card">
      <div className="ch-mych-top" onClick={onOpen} data-testid="challenge-card-header">
        <div className="ch-mych-top-l">
          <span className="ch-mych-emoji">{template?.emoji || '🎯'}</span>
          <h4>{template?.name}</h4>
        </div>
        <span className={`ch-typebadge ${template?.scope || 'solo'}`}>{template?.scope}</span>
      </div>
      <div className="ch-mych-meta">{template?.metric} · {days_left != null ? `${days_left}d left` : '—'}</div>
      <div className="ch-bar-track">
        <div className="ch-bar-fill" ref={barRef} data-testid="progress-bar" />
      </div>
      <div className="ch-mych-foot">
        <span>{progress_pct}% complete</span>
        <button className="ch-log-btn" data-testid="log-progress-btn" onClick={onLog}>+ Log break</button>
      </div>
    </div>
  );
}

function AvailCard({ challenge, joined, onJoin, onOpen }: {
  challenge: ChallengeTemplate; joined: boolean; onJoin(): void; onOpen(): void;
}) {
  return (
    <div className="ch-avail-card" data-testid="avail-card" onClick={onOpen}>
      <div className="ch-avail-top">
        <span className="ch-avail-emoji">{challenge.emoji}</span>
        {challenge.featured && <span className="ch-reward-label">⭐ Featured</span>}
      </div>
      <span className={`ch-diff ${challenge.difficulty}`}>{challenge.difficulty}</span>
      <h4>{challenge.name}</h4>
      <p>{challenge.metric} · {challenge.target_label}</p>
      <div className="ch-avail-metarow">
        <span>⏱ {durationLabel(challenge.duration_weeks)}</span>
        {challenge.participant_count != null && <span>👥 {challenge.participant_count} joined</span>}
      </div>
      <div className="ch-avail-foot">
        <div className="ch-reward-label">🏅 +{challenge.reward_xp} XP</div>
        <button
          className={`ch-join-btn${joined ? ' joined' : ''}`}
          data-testid="join-btn"
          onClick={e => { e.stopPropagation(); if (!joined) onJoin(); }}
        >
          {joined ? '✓ Joined' : 'Join'}
        </button>
      </div>
    </div>
  );
}

function DrawerContent({ challenge, joined, assignment, onJoin, onLog, onClose }: {
  challenge: ChallengeTemplate; joined: boolean; assignment?: ChallengeAssignment;
  onJoin(): void; onLog(): void; onClose(): void;
}) {
  const pct = Math.min(100, assignment?.progress_pct ?? 0);
  const r = 46;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <>
      <div className="ch-drawer-head">
        <h3>{challenge.emoji} {challenge.name}</h3>
        <button className="ch-modal-close" onClick={onClose} aria-label="Close drawer">✕</button>
      </div>
      <div className="ch-drawer-body">
        <div className="ch-ring-wrap">
          <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
            <circle className="ch-ring-bg" cx="50" cy="50" r={r} />
            <circle
              className="ch-ring-fg"
              cx="50" cy="50" r={r}
              strokeDasharray={circ}
              strokeDashoffset={offset}
            />
          </svg>
          <div className="ch-ring-text">
            <b>{pct}%</b>
            <small>complete</small>
          </div>
        </div>
        <p style={{ textAlign:'center', fontSize:12.5, color:'var(--ch-sub)', marginBottom:16 }}>
          {challenge.metric} · <span className={`ch-typebadge ${challenge.scope}`}>{challenge.scope}</span>
        </p>
        <div className="ch-field">
          <label>Description</label>
          <p style={{ fontSize:13, color:'var(--ch-sub)' }}>{challenge.description || 'Track your progress on each qualifying break. All notifications respect your quiet hours.'}</p>
        </div>
        <div className="ch-field">
          <label>Reward</label>
          <p style={{ fontSize:13, color:'var(--ch-gold)' }}>🎖 +{challenge.reward_xp} XP on completion</p>
        </div>
        {assignment && (
          <div className="ch-field">
            <label>Days Remaining</label>
            <p style={{ fontSize:13 }}>{assignment.days_left != null ? `${assignment.days_left} days` : '—'}</p>
          </div>
        )}
        <button
          className="ch-btn primary"
          style={{ width:'100%', justifyContent:'center' }}
          data-testid="drawer-action-btn"
          onClick={joined ? onLog : onJoin}
        >
          {joined ? '+ Log Progress' : 'Join Challenge →'}
        </button>
      </div>
    </>
  );
}

function WizardStep({ step, data, setData, canCreate }: {
  step: number; data: WizardData; setData: React.Dispatch<React.SetStateAction<WizardData>>;
  canCreate(scope: string): { ok: boolean; reason?: string };
}) {
  function set(key: keyof WizardData, value: string) {
    setData(d => ({ ...d, [key]: value }));
  }

  if (step === 1) return (
    <>
      <div className="ch-field">
        <label>Challenge Name</label>
        <input type="text" data-testid="wizard-name-input" value={data.name}
          onChange={e => set('name', e.target.value)} placeholder="e.g. Neck Ninja Sprint" />
      </div>
      <div className="ch-field">
        <label>Description (max 120 chars)</label>
        <textarea value={data.desc} onChange={e => set('desc', e.target.value)} maxLength={120}
          placeholder="What are participants working toward?" />
      </div>
      <div className="ch-field">
        <label>Choose an Emoji</label>
        <div className="ch-emoji-row">
          {EMOJIS.map(em => (
            <div key={em} className={`ch-emoji-opt${data.emoji === em ? ' selected' : ''}`}
              onClick={() => set('emoji', em)}>{em}</div>
          ))}
        </div>
      </div>
    </>
  );

  if (step === 2) return (
    <>
      <div className="ch-field">
        <label>Challenge Scope</label>
        <div className="ch-optrow">
          {(['solo','duel','team','community'] as ChallengeScope[]).map(s => {
            const gate = canCreate(s);
            return (
              <div key={s} className={`ch-opt${data.scope === s ? ' selected' : ''}${gate.ok ? '' : ' locked'}`}
                onClick={() => gate.ok && set('scope', s)} title={gate.reason}>
                {SCOPE_LABELS[s]}
                {!gate.ok && <span className="ch-lock-reason">{gate.reason}</span>}
              </div>
            );
          })}
        </div>
      </div>
      <div className="ch-field">
        <label>What are we measuring?</label>
        <div className="ch-optrow">
          {METRIC_OPTIONS.map(m => (
            <div key={m} className={`ch-opt${data.metric === m ? ' selected' : ''}`}
              onClick={() => set('metric', m)}>{m}</div>
          ))}
        </div>
      </div>
    </>
  );

  if (step === 3) return (
    <>
      <div className="ch-field">
        <label>Target Value</label>
        <input type="text" value={data.target} onChange={e => set('target', e.target.value)} placeholder="e.g. 100 breaks" />
      </div>
      <div className="ch-field">
        <label>Difficulty</label>
        <div className="ch-optrow">
          {['Beginner','Intermediate','Advanced'].map(d => (
            <div key={d} className={`ch-opt${data.difficulty === d ? ' selected' : ''}`}
              onClick={() => set('difficulty', d)}>{d}</div>
          ))}
        </div>
      </div>
      <div className="ch-field">
        <label>Start Date</label>
        <input type="date" value={data.start} onChange={e => set('start', e.target.value)} />
      </div>
      <div className="ch-field">
        <label>End Date</label>
        <input type="date" value={data.end} onChange={e => set('end', e.target.value)} />
      </div>
      {data.scope === 'solo' && (
        <div className="ch-stake-box">
          <div className="ch-stake-head">💰 Commitment Stake (optional)</div>
          <p>Stake against your own goal. Complete it and get it back in full.</p>
          <input type="number" min={0} step={50} placeholder="e.g. 500"
            value={data.stake} onChange={e => set('stake', e.target.value)} />
        </div>
      )}
      {data.scope === 'duel' && (
        <div className="ch-legal-box">
          <div className="ch-legal-head">⚠️ Cash staking on 1v1 Duels</div>
          <p>Peer-to-peer money staking isn't available yet — it needs legal review. This duel will run for XP and badges only.</p>
        </div>
      )}
    </>
  );

  if (step === 4) return (
    <>
      <div className="ch-field">
        <label>Invite Participants (email or department)</label>
        <input type="text" placeholder="team@company.com or Engineering" />
      </div>
      <div className="ch-field">
        <label>Prize / Reward (optional)</label>
        <input type="text" placeholder="e.g. £50 voucher for the winner" />
      </div>
      <p style={{ fontSize:12, color:'var(--ch-sub)' }}>
        Participants receive an in-app invite. Progress tracking starts when the challenge begins.
      </p>
    </>
  );

  if (step === 5) return (
    <>
      <label style={{ fontSize:11.5, color:'var(--ch-sub)', textTransform:'uppercase', letterSpacing:'.04em', display:'block', marginBottom:12 }}>
        Your Challenge Preview
      </label>
      <div className="ch-preview-card">
        <div className="pt">{data.emoji} {data.name || 'My Challenge'}</div>
        <div className="pd">{data.scope} · {data.difficulty} · {data.metric.replace(/^[^\s]+\s/,'')}</div>
        <p style={{ fontSize:12.5, color:'var(--ch-sub)', marginBottom:10 }}>{data.desc || 'Add a description in step 1.'}</p>
        {data.stake && <div style={{ fontSize:12, color:'var(--ch-gold)', marginBottom:6 }}>💰 ₹{data.stake} commitment stake — refunded on completion</div>}
        <div style={{ fontSize:12, color:'var(--ch-gold)' }}>🎖 +200 XP on completion</div>
      </div>
      <p style={{ fontSize:11.5, color:'var(--ch-sub)', marginTop:14 }}>
        ✓ Your challenge will be published and visible to eligible participants in the Browse tab.
      </p>
    </>
  );

  return null;
}

function SkeletonGrid() {
  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:14 }}>
      {[1,2,3].map(i => (
        <div key={i} className="ch-mych-card">
          <div className="ch-skeleton" style={{ height:16, width:'60%', marginBottom:10 }} />
          <div className="ch-skeleton" style={{ height:12, width:'40%', marginBottom:14 }} />
          <div className="ch-skeleton" style={{ height:8, marginBottom:8 }} />
          <div className="ch-skeleton" style={{ height:12, width:'30%' }} />
        </div>
      ))}
    </div>
  );
}
