// src/components/dashboard/NotificationPanel.tsx
// Slide-in notification panel — fetches unnotified badges on open.
// "Mark all read" → fires notify mutation for each badge in sequence.
// PRESERVED CLASS NAMES: .notif-panel .np-header .np-list .np-item

import { useEffect, useRef } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ROUTES } from '../../lib/api'
import { inv } from '../../lib/queryClient'
import { useFocusTrap } from '../../hooks/useFocusTrap'

// ── Types ──────────────────────────────────────────────────────────────────────
interface UnnotifiedBadge {
  id:           string
  badge_id:     string
  name:         string
  description:  string
  icon:         string
  category:     string
  earned_at:    string
  notified:     boolean
}

// ── Relative time helper ───────────────────────────────────────────────────────
function relTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins   = Math.floor(diffMs / 60_000)
  if (mins < 2)   return 'just now'
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return days === 1 ? 'Yesterday' : `${days}d ago`
}

// ── Props ──────────────────────────────────────────────────────────────────────
interface Props {
  isOpen:   boolean
  onClose:  () => void
}

// ── Component ──────────────────────────────────────────────────────────────────
export default function NotificationPanel({ isOpen, onClose }: Props) {
  const qc = useQueryClient()
  const panelRef = useRef<HTMLElement>(null)
  useFocusTrap(panelRef, isOpen, onClose)

  // Fetch only when the panel is opened (enabled: isOpen)
  const {
    data: badges,
    isLoading,
    isError,
    refetch,
  } = useQuery<UnnotifiedBadge[]>({
    queryKey: ['unnotified-badges'],
    queryFn:  () => api.get<UnnotifiedBadge[]>(ROUTES.BADGE.unnotified),
    enabled:  isOpen,
    staleTime: 0,   // Always fresh on open
  })

  // Re-fetch every time the panel opens
  useEffect(() => {
    if (isOpen) { refetch() }
  }, [isOpen, refetch])

  // Notify single badge
  const { mutate: notifyOne } = useMutation({
    mutationFn: (badgeId: string) =>
      api.post(ROUTES.BADGE.notify(badgeId), {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['unnotified-badges'] })
      inv.badges()
    },
  })

  // Mark all read
  const { mutate: markAllRead, isPending: markingAll } = useMutation({
    mutationFn: async () => {
      if (!badges?.length) return
      // Fire all notify requests in parallel
      await Promise.all(badges.map(b => api.post(ROUTES.BADGE.notify(b.id), {})))
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['unnotified-badges'] })
      inv.badges()
    },
  })

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  const unreadCount = badges?.length ?? 0

  return (
    <>
      {/* Backdrop — click outside to close */}
      {isOpen && (
        <div
          onClick={onClose}
          style={{
            position: 'fixed', inset: 0, zIndex: 199,
            background: 'rgba(0,0,0,.45)',
            animation: 'fadeIn .2s ease',
          }}
          aria-hidden="true"
        />
      )}

      {/* Panel */}
      <aside
        ref={panelRef}
        className="notif-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        style={{
          position:   'fixed',
          top:        0,
          right:      0,
          bottom:     0,
          width:      'min(380px, 92vw)',
          zIndex:     200,
          background: 'var(--card, #13151f)',
          borderLeft: '1px solid var(--border, rgba(255,255,255,.08))',
          display:    'flex',
          flexDirection: 'column',
          transform:  isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform .32s cubic-bezier(.4,0,.2,1)',
          willChange: 'transform',
        }}
      >
        {/* Header */}
        <div className="np-header">
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 700 }}>
              Notifications
            </h2>
            {unreadCount > 0 && (
              <span style={{
                display: 'inline-block', marginTop: 2,
                background: 'var(--accent,#00d4aa)', color: '#000',
                fontSize: '.7rem', fontWeight: 700,
                padding: '1px 8px', borderRadius: 100,
              }}>
                {unreadCount} unread
              </span>
            )}
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {unreadCount > 0 && (
              <button
                className="tab-btn"
                onClick={() => markAllRead()}
                disabled={markingAll}
                style={{ fontSize: '.8rem' }}
              >
                {markingAll ? 'Marking…' : 'Mark all read'}
              </button>
            )}
            <button
              onClick={onClose}
              aria-label="Close notifications"
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--muted)', fontSize: '1.2rem', lineHeight: 1,
                padding: '4px 6px', borderRadius: 8,
                transition: 'color .15s',
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* List */}
        <div className="np-list" style={{ flex: 1, overflowY: 'auto', padding: '8px 0' }}>

          {/* Loading */}
          {isLoading && (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--muted)', fontSize: '.85rem' }}>
              Loading notifications…
            </div>
          )}

          {/* Error */}
          {isError && (
            <div style={{ padding: 32, textAlign: 'center', color: '#ef4444', fontSize: '.85rem' }}>
              Failed to load notifications.{' '}
              <button
                onClick={() => refetch()}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Retry
              </button>
            </div>
          )}

          {/* Empty */}
          {!isLoading && !isError && unreadCount === 0 && (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--muted)', fontSize: '.9rem' }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🔔</div>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>All caught up!</div>
              <div style={{ fontSize: '.8rem' }}>No new notifications.</div>
            </div>
          )}

          {/* Badge notification items */}
          {badges?.map((badge) => (
            <div className="np-item" key={badge.id}
              style={{
                display: 'flex', alignItems: 'flex-start', gap: 14,
                padding: '14px 20px',
                borderBottom: '1px solid var(--border, rgba(255,255,255,.06))',
                cursor: 'pointer',
                transition: 'background .15s',
              }}
              onClick={() => notifyOne(badge.id)}
              title="Mark as read"
            >
              {/* Badge icon */}
              <div style={{
                flexShrink: 0,
                width: 42, height: 42,
                background: 'var(--surface, #1a1d2e)',
                borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '1.4rem',
                border: '1px solid var(--accent, #00d4aa)',
              }}>
                {badge.icon}
              </div>

              {/* Content */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ fontWeight: 700, fontSize: '.88rem', color: 'var(--text)' }}>
                    🏅 New Badge: {badge.name}
                  </div>
                  {/* Unread dot */}
                  {!badge.notified && (
                    <div style={{
                      flexShrink: 0,
                      width: 8, height: 8,
                      background: 'var(--accent, #00d4aa)',
                      borderRadius: '50%', marginTop: 4,
                    }} />
                  )}
                </div>
                <div style={{ fontSize: '.8rem', color: 'var(--muted)', marginTop: 3, lineHeight: 1.4 }}>
                  {badge.description}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                  <span style={{
                    fontSize: '.7rem',
                    background: 'var(--surface, #1a1d2e)',
                    border: '1px solid var(--border)',
                    borderRadius: 6, padding: '2px 8px',
                    color: 'var(--muted)',
                    textTransform: 'capitalize',
                  }}>
                    {badge.category}
                  </span>
                  <span style={{ fontSize: '.72rem', color: 'var(--muted)' }}>
                    {relTime(badge.earned_at)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer hint */}
        {!isLoading && unreadCount > 0 && (
          <div style={{
            padding: '14px 20px',
            borderTop: '1px solid var(--border)',
            fontSize: '.75rem', color: 'var(--muted)',
            textAlign: 'center',
          }}>
            Click a notification to mark it as read
          </div>
        )}
      </aside>
    </>
  )
}
