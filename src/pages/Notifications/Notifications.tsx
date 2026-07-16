import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, ROUTES } from '../../lib/api';
import './Notifications.css';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type TabFilter = 'all' | 'break' | 'hydration' | 'badge' | 'streak' | 'general';

interface NotifRecord {
  id: string;
  user_id: string;
  type: 'break' | 'hydration' | 'badge' | 'streak' | 'general';
  title: string;
  message: string;
  url: string | null;
  status: 'unread' | 'read';
  read_at: string | null;
  created_at: string;
}

interface NotifResponse {
  notifications: NotifRecord[];
  unreadCount: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHours < 24) return `${diffHours} hr ago`;
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const TYPE_META: Record<string, { icon: string; color: string }> = {
  break:     { icon: '🧘‍♂️', color: 'session' },
  hydration: { icon: '💧',    color: 'badge'   },
  badge:     { icon: '🏆',    color: 'badge'   },
  streak:    { icon: '🔥',    color: 'session' },
  general:   { icon: '🔔',    color: 'general' },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Notifications() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabFilter>('all');

  // ── 1. Fetch notifications from the real endpoint ──────────────────────────
  const {
    data: notifData,
    isLoading,
    isError,
  } = useQuery<NotifResponse>({
    queryKey: ['notifications'],
    queryFn:  () => api.get<NotifResponse>(ROUTES.NOTIF.list),
    refetchInterval: 60_000, // Refresh every 60s as a fallback to realtime
  });

  // ── 2. Mark single notification as read ───────────────────────────────────
  const { mutate: markOneRead, isPending: isMarkingOne } = useMutation({
    mutationFn: (id: string) => api.patch(ROUTES.NOTIF.markRead(id), {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  // ── 3. Mark all as read ───────────────────────────────────────────────────
  const { mutate: markAllRead, isPending: isMarkingAll } = useMutation({
    mutationFn: () => api.post(ROUTES.NOTIF.readAll, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  // ── Derived state ─────────────────────────────────────────────────────────
  const notifications = notifData?.notifications ?? [];
  const unreadCount   = notifData?.unreadCount   ?? 0;

  const tabs: TabFilter[] = ['all', 'break', 'hydration', 'badge', 'streak', 'general'];

  const filtered = useMemo(() => {
    if (activeTab === 'all') return notifications;
    return notifications.filter(n => n.type === activeTab);
  }, [notifications, activeTab]);

  const isMarking = isMarkingOne || isMarkingAll;

  // ── Loading ───────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="notifications-page">
        <div className="nt-eye"><div className="nt-pill">Notifications</div></div>
        <h1 className="nt-title">Loading...</h1>
        <div className="nt-list">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="nt-item" style={{ opacity: 0.4, animationDelay: `${i * 60}ms` }}>
              <div className="nt-ico general" style={{ background: 'rgba(255,255,255,0.04)' }} />
              <div className="nt-body">
                <div className="nt-t" style={{ background: 'rgba(255,255,255,0.06)', height: 16, borderRadius: 8, width: '60%' }} />
                <div className="nt-s" style={{ background: 'rgba(255,255,255,0.04)', height: 12, borderRadius: 6, width: '80%', marginTop: 8 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (isError) {
    return (
      <div className="notifications-page">
        <div className="nt-eye"><div className="nt-pill">Notifications</div></div>
        <h1 className="nt-title">Your Activity</h1>
        <div className="nt-empty">
          <div className="nt-empty-ico">⚠️</div>
          <div className="nt-empty-t">Could not load notifications</div>
          <div className="nt-s">Please check your connection and try again.</div>
        </div>
      </div>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="notifications-page">
      <div className="nt-eye">
        <div className="nt-pill">Notifications</div>
        {unreadCount > 0 && (
          <div className="nt-badge">{unreadCount} unread</div>
        )}
      </div>
      <h1 className="nt-title">Your Activity</h1>

      <div className="nt-header-row">
        <div className="nt-tabs">
          {tabs.map(tab => (
            <button
              key={tab}
              className={`nt-tab ${activeTab === tab ? 'active' : ''}`}
              onClick={() => setActiveTab(tab)}
              id={`notif-tab-${tab}`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        <button
          className="mark-all-btn"
          onClick={() => markAllRead()}
          disabled={unreadCount === 0 || isMarking}
          id="notif-mark-all-read"
        >
          ✓ Mark all as read
        </button>
      </div>

      <div className="nt-list">
        {filtered.length === 0 ? (
          <div className="nt-empty">
            <div className="nt-empty-ico">✨</div>
            <div className="nt-empty-t">All caught up!</div>
            <div className="nt-s">No notifications in this category.</div>
          </div>
        ) : (
          filtered.map(item => {
            const meta = TYPE_META[item.type] ?? TYPE_META.general;
            const isUnread = item.status === 'unread';

            return (
              <div
                key={item.id}
                className={`nt-item ${isUnread ? 'unread' : ''}`}
                id={`notif-item-${item.id}`}
              >
                <div className={`nt-ico ${meta.color}`}>
                  {meta.icon}
                </div>

                <div className="nt-body">
                  <div className="nt-t">{item.title}</div>
                  <div className="nt-s">{item.message}</div>
                </div>

                <div className="nt-right">
                  <div className="nt-time">{getRelativeTime(item.created_at)}</div>
                  {isUnread && (
                    <button
                      className="nt-action"
                      onClick={() => markOneRead(item.id)}
                      disabled={isMarking}
                      id={`notif-read-${item.id}`}
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
