import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import './Notifications.css';

// ---------------------------------------------------------------------------
// Types & Helpers
// ---------------------------------------------------------------------------

type TabFilter = 'all' | 'badge' | 'session' | 'goal';

interface NotifItem {
  id: string;
  type: 'badge' | 'session' | 'goal';
  title: string;
  subtitle: React.ReactNode;
  icon: string;
  createdAt: Date;
  isRead: boolean;
  raw?: any;
}

function getRelativeTime(date: Date): string {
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

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function Notifications() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<TabFilter>('all');

  // 1. Fetch Badges
  const { data: badgeData, isLoading: badgesLoading } = useQuery({
    queryKey: ['unnotified-badges'],
    queryFn: () => api.get<any[]>('/api/badges/user/unnotified'),
  });

  // 2. Fetch Dashboard (for recent activity)
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get<any>('/api/dashboard'),
  });

  // 3. Fetch Goals
  const { data: goalsData, isLoading: goalsLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.get<any[]>('/api/progress/goals'),
  });

  // Mark as Read Mutation
  const { mutate: markBadgeRead, isPending: isMarking } = useMutation({
    mutationFn: (badgeId: string) => api.post(`/api/badges/user/${badgeId}/notify`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['unnotified-badges'] });
    }
  });

  // Process & Merge Data
  const notifications = useMemo(() => {
    const items: NotifItem[] = [];

    // Parse badges (always unread by definition of the endpoint)
    if (badgeData && Array.isArray(badgeData)) {
      badgeData.forEach(b => {
        items.push({
          id: `badge-${b.id}`,
          type: 'badge',
          title: 'Badge Unlocked! 🎉',
          subtitle: <>You earned <strong>{b.badge?.name}</strong> (+{b.badge?.points} pts)</>,
          icon: b.badge?.icon_url || '🏆',
          createdAt: new Date(b.earned_at),
          isRead: false,
          raw: b
        });
      });
    }

    // Parse sessions
    if (dashboardData?.recent_activity && Array.isArray(dashboardData.recent_activity)) {
      dashboardData.recent_activity.forEach((act: any) => {
        items.push({
          id: `session-${act.id}`,
          type: 'session',
          title: 'Session Completed',
          subtitle: <>Finished <strong>{act.exercise_name || 'Workout'}</strong> ({Math.round((act.duration_sec || 0)/60)} min)</>,
          icon: '💪',
          createdAt: new Date(act.completed_at),
          isRead: true, // Sessions don't have an unread state currently
          raw: act
        });
      });
    }

    // Parse goals (completed goals)
    if (goalsData && Array.isArray(goalsData)) {
      const completedGoals = goalsData.filter(g => g.status === 'completed');
      completedGoals.forEach(g => {
        items.push({
          id: `goal-${g.id}`,
          type: 'goal',
          title: 'Goal Achieved! 🎯',
          subtitle: <>You hit your target: <strong>{g.title}</strong></>,
          icon: '🎯',
          createdAt: new Date(g.updated_at || g.created_at),
          isRead: true, // Assuming auto-read
          raw: g
        });
      });
    }

    // Sort by Date DESC
    return items.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [badgeData, dashboardData, goalsData]);

  const isLoading = badgesLoading || dashboardLoading || goalsLoading;

  // Filter
  const filtered = useMemo(() => {
    if (activeTab === 'all') return notifications;
    return notifications.filter(n => n.type === activeTab);
  }, [notifications, activeTab]);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkAllRead = () => {
    if (isMarking || !badgeData) return;
    badgeData.forEach(b => markBadgeRead(b.badge_id));
  };

  if (isLoading) {
    return (
      <div className="notifications-page">
        <div className="nt-eye"><div className="nt-pill">Notifications</div></div>
        <h1 className="nt-title">Loading...</h1>
      </div>
    );
  }

  return (
    <div className="notifications-page">
      <div className="nt-eye">
        <div className="nt-pill">Notifications</div>
        {unreadCount > 0 && <div className="nt-badge">{unreadCount} unread</div>}
      </div>
      <h1 className="nt-title">Your Activity</h1>

      <div className="nt-header-row">
        <div className="nt-tabs">
          <button className={`nt-tab ${activeTab === 'all' ? 'active' : ''}`} onClick={() => setActiveTab('all')}>All</button>
          <button className={`nt-tab ${activeTab === 'badge' ? 'active' : ''}`} onClick={() => setActiveTab('badge')}>Badges</button>
          <button className={`nt-tab ${activeTab === 'session' ? 'active' : ''}`} onClick={() => setActiveTab('session')}>Sessions</button>
          <button className={`nt-tab ${activeTab === 'goal' ? 'active' : ''}`} onClick={() => setActiveTab('goal')}>Goals</button>
        </div>

        <button 
          className="mark-all-btn" 
          onClick={handleMarkAllRead}
          disabled={unreadCount === 0 || isMarking}
        >
          ✓ Mark all as read
        </button>
      </div>

      <div className="nt-list">
        {filtered.length === 0 ? (
          <div className="nt-empty">
            <div className="nt-empty-ico">✨</div>
            <div className="nt-empty-t">All caught up!</div>
            <div className="nt-s">No new notifications in this category.</div>
          </div>
        ) : (
          filtered.map(item => (
            <div key={item.id} className={`nt-item ${!item.isRead ? 'unread' : ''}`}>
              <div className={`nt-ico ${item.type}`}>
                {item.icon.startsWith('http') ? <img src={item.icon} alt="icon" width="24" height="24" /> : item.icon}
              </div>
              <div className="nt-body">
                <div className="nt-t">{item.title}</div>
                <div className="nt-s">{item.subtitle}</div>
              </div>
              <div className="nt-right">
                <div className="nt-time">{getRelativeTime(item.createdAt)}</div>
                {!item.isRead && item.type === 'badge' && (
                  <button 
                    className="nt-action"
                    onClick={() => markBadgeRead(item.raw.badge_id)}
                    disabled={isMarking}
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
