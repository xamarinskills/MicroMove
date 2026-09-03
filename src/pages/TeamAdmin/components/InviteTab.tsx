// src/pages/TeamAdmin/components/InviteTab.tsx
import React, { useState, useCallback } from 'react';
import type { TeamInviteLink, TeamInvitation } from '../../../hooks/useTeamSetup';

interface InviteTabProps {
  inviteLink: TeamInviteLink | null;
  invitations: TeamInvitation[];
  isLoadingLink: boolean;
  isLoadingInvitations: boolean;
  isGeneratingLink: boolean;
  isRegeneratingLink: boolean;
  isSendingInvites: boolean;
  onGenerateLink: () => void;
  onRegenerateLink: () => void;
  onSendInvites: (emails: string[]) => void;
  onRevokeInvitation: (id: string) => void;
}

function parseEmailList(raw: string): string[] {
  return raw
    .split(/[,\n\r]+/)
    .map(s => s.trim().toLowerCase())
    .filter(s => s && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s));
}

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

function getInitials(email: string) {
  return email.substring(0, 2).toUpperCase();
}

export default function InviteTab({
  inviteLink,
  invitations,
  isLoadingLink,
  isLoadingInvitations,
  isGeneratingLink,
  isRegeneratingLink,
  isSendingInvites,
  onGenerateLink,
  onRegenerateLink,
  onSendInvites,
  onRevokeInvitation,
}: InviteTabProps) {
  const [emailInput, setEmailInput] = useState('');
  const [copied, setCopied] = useState(false);

  const parsedEmails = parseEmailList(emailInput);

  const copyLink = useCallback(() => {
    if (!inviteLink?.url) return;
    navigator.clipboard.writeText(inviteLink.url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    });
  }, [inviteLink?.url]);

  const pendingInvitations = invitations.filter(i => i.status === 'pending');

  return (
    <div>
      <div className="ts-tab-intro">
        <div
          className="ts-tab-intro-icon"
          style={{ background: 'linear-gradient(135deg, rgba(53,140,241,.15), rgba(140,53,241,.1))' }}
        >
          ✉️
        </div>
        <div>
          <div className="ts-tab-intro-title">Invite by Email</div>
          <div className="ts-tab-intro-desc">
            Send individual invitations or share a team link. Members will receive an invitation
            to join your MicroMove team.
          </div>
        </div>
      </div>

      {/* ── Invite Link ────────────────────────────────────────────────────── */}
      <div className="ts-invite-link-box">
        <div className="ts-invite-link-header">
          <div className="ts-invite-link-title">🔗 Team Invite Link</div>
          <div className="ts-invite-link-actions">
            {inviteLink && (
              <>
                <button
                  className="ts-btn ts-btn-sm"
                  onClick={copyLink}
                  data-testid="copy-invite-link"
                >
                  {copied ? '✓ Copied!' : '📋 Copy'}
                </button>
                <button
                  className="ts-btn ts-btn-sm"
                  onClick={onRegenerateLink}
                  disabled={isRegeneratingLink}
                  data-testid="regenerate-invite-link"
                >
                  {isRegeneratingLink ? '⏳' : '🔄 New'}
                </button>
              </>
            )}
          </div>
        </div>

        {isLoadingLink ? (
          <div className="ts-loading">
            <div className="ts-loading-dots">
              <div className="ts-loading-dot" />
              <div className="ts-loading-dot" />
              <div className="ts-loading-dot" />
            </div>
            <span className="ts-loading-text">Loading link…</span>
          </div>
        ) : inviteLink ? (
          <>
            <div
              className="ts-invite-link-url"
              onClick={copyLink}
              title="Click to copy"
              data-testid="invite-link-url"
            >
              <span>🔗</span>
              <span>{inviteLink.url}</span>
            </div>
            <div className="ts-invite-link-note">
              Anyone with this link can join your team.{' '}
              {inviteLink.domain_restriction && (
                <span>Only <strong style={{ color: 'var(--text)' }}>@{inviteLink.domain_restriction}</strong> emails are allowed.</span>
              )}
              {inviteLink.max_uses && (
                <span style={{ marginLeft: 4 }}>
                  Uses: <strong style={{ color: 'var(--text)' }}>{inviteLink.use_count}/{inviteLink.max_uses}</strong>
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="ts-invite-link-empty">
            <div style={{ marginBottom: 12 }}>No active invite link</div>
            <button
              className="ts-btn ts-btn-primary ts-btn-sm"
              onClick={onGenerateLink}
              disabled={isGeneratingLink}
              data-testid="generate-invite-link"
            >
              {isGeneratingLink ? '⏳ Generating…' : '🔗 Generate Invite Link'}
            </button>
          </div>
        )}
      </div>

      {/* ── Individual Email Invites ───────────────────────────────────────── */}
      <div className="ts-section-label">Or invite individually by email:</div>

      <textarea
        className="ts-invite-textarea"
        value={emailInput}
        onChange={(e) => setEmailInput(e.target.value)}
        placeholder={`Enter email addresses…\nmaya@company.com\njames@company.com\naisha@company.com\n(separate by comma or newline)`}
        data-testid="invite-emails-textarea"
      />

      {parsedEmails.length > 0 && (
        <div className="ts-invite-chips">
          {parsedEmails.map((email) => (
            <span key={email} className="ts-invite-chip">
              {email}
              <button
                className="ts-invite-chip-remove"
                onClick={() => {
                  const remaining = parsedEmails.filter(e => e !== email);
                  setEmailInput(remaining.join('\n'));
                }}
                type="button"
                aria-label={`Remove ${email}`}
              >
                ✕
              </button>
            </span>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: 10, marginTop: 14, flexWrap: 'wrap' }}>
        <button
          className="ts-btn ts-btn-primary"
          onClick={() => { onSendInvites(parsedEmails); setEmailInput(''); }}
          disabled={isSendingInvites || parsedEmails.length === 0}
          data-testid="send-invites-btn"
        >
          {isSendingInvites
            ? '⏳ Sending…'
            : `✉️ Send ${parsedEmails.length > 0 ? `${parsedEmails.length} ` : ''}Invites`}
        </button>
        {emailInput && (
          <button className="ts-btn" onClick={() => setEmailInput('')}>
            Clear
          </button>
        )}
      </div>

      <div className="ts-info-box amber" style={{ marginTop: 14 }}>
        <span className="ts-info-box-icon">💡</span>
        <span>
          <strong>Pro tip:</strong> Paste your entire company directory at once.
          We'll validate emails and skip duplicates automatically.
        </span>
      </div>

      {/* ── Pending Invitations ────────────────────────────────────────────── */}
      {(isLoadingInvitations || pendingInvitations.length > 0) && (
        <div style={{ marginTop: 24 }}>
          <div className="ts-section-label">
            Pending invitations ({pendingInvitations.length})
          </div>

          {isLoadingInvitations ? (
            <div className="ts-loading">
              <div className="ts-loading-dots">
                <div className="ts-loading-dot" />
                <div className="ts-loading-dot" />
                <div className="ts-loading-dot" />
              </div>
              <span className="ts-loading-text">Loading invitations…</span>
            </div>
          ) : (
            <div className="ts-pending-list">
              {pendingInvitations.map((inv) => (
                <div key={inv.id} className="ts-pending-item" data-testid={`pending-invite-${inv.id}`}>
                  <div className="ts-pending-avatar">{getInitials(inv.email)}</div>
                  <div className="ts-pending-info">
                    <div className="ts-pending-email">{inv.email}</div>
                    <div className="ts-pending-meta">
                      Sent {formatRelativeTime(inv.created_at)} · Expires in{' '}
                      {Math.max(0, Math.round((new Date(inv.expires_at).getTime() - Date.now()) / 86400000))}d
                    </div>
                  </div>
                  <span className="ts-source-badge invite">{inv.role}</span>
                  <button
                    className="ts-btn ts-btn-danger ts-btn-sm"
                    onClick={() => onRevokeInvitation(inv.id)}
                    aria-label={`Revoke invitation for ${inv.email}`}
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
