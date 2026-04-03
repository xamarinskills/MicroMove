/* teamData.js */

export const teamKpis = [
  { id: 'breaks', label: 'Total Breaks This Week', val: '1,284', delta: '↑ +18% vs last week', pct: 82, color: 'var(--accent)', icon: '☑️', bg: 'rgba(200, 241, 53, 0.1)' },
  { id: 'participation', label: 'Team Participation', val: '94%', delta: '↑ 45/48 members active', pct: 94, color: 'var(--accent2)', icon: '👥', bg: 'rgba(53, 241, 200, 0.1)' },
  { id: 'daily_avg', label: 'Avg Daily Breaks', val: '7.4', delta: '↑ Target: 9/day', pct: 72, color: 'var(--accent4)', icon: '🏃', bg: 'rgba(241, 169, 53, 0.1)' },
  { id: 'pain_score', label: 'Team Pain Score', val: '3.8/10', delta: '↓ from 6.5 last month', pct: 38, color: 'var(--accent)', icon: '💊', bg: 'rgba(241, 53, 140, 0.1)' },
  { id: 'streak', label: 'Longest Active Streak', val: '31d', delta: 'Maya Chen · Engineering', pct: 88, color: 'var(--accent4)', icon: '🔥', bg: 'rgba(241, 169, 53, 0.1)' },
];

export const weeklyTrend = [
  { day: 'Mon', val: 188, label: 'Mon' },
  { day: 'Tue', val: 236, label: 'Tue' },
  { day: 'Wed', val: 274, label: 'Wed' },
  { day: 'Thu', val: 310, label: 'Thu', best: true },
  { day: 'Fri', val: 216, label: 'Fri ●', current: true },
  { day: 'Sat', val: 26, label: 'Sat', weekend: true },
  { day: 'Sun', val: 18, label: 'Sun', weekend: true },
];

export const teamMembers = [
  { id: 1, name: 'Maya Chen', initials: 'MC', email: 'maya.chen@apexcorp.com', dept: 'Engineering', status: 'active', streak: 31, breaks: 62, pain: 2.1, health: 94, grad: '135deg,#C8F135,#35F1C8' },
  { id: 2, name: 'James Rodriguez', initials: 'JR', email: 'james.rodriguez@apexcorp.com', dept: 'Product', status: 'active', streak: 18, breaks: 57, pain: 3.4, health: 88, grad: '135deg,#94A3B8,#64748B' },
  { id: 3, name: 'Aisha Patel', initials: 'AP', email: 'aisha.patel@apexcorp.com', dept: 'Design', status: 'active', streak: 24, breaks: 53, pain: 2.8, health: 91, grad: '135deg,#F1A935,#F1358C' },
  { id: 4, name: 'Tom Walsh', initials: 'TW', email: 'tom.walsh@apexcorp.com', dept: 'Sales', status: 'active', streak: 11, breaks: 48, pain: 4.1, health: 79, grad: '135deg,#358CF1,#8C35F1' },
  { id: 5, name: 'Hannah Lee', initials: 'HL', email: 'hannah.lee@apexcorp.com', dept: 'Marketing', status: 'active', streak: 7, breaks: 43, pain: 2.2, health: 82, grad: '135deg,#35F1C8,#358CF1' },
  { id: 6, name: 'David Kim', initials: 'DK', email: 'david.kim@apexcorp.com', dept: 'Finance', status: 'active', streak: 5, breaks: 38, pain: 5.2, health: 71, grad: '135deg,#F1358C,#8C35F1' },
  { id: 7, name: 'Lisa Thornton', initials: 'LT', email: 'lisa.thornton@apexcorp.com', dept: 'Engineering', status: 'active', streak: 14, breaks: 35, pain: 3.0, health: 76, grad: '135deg,#C8F135,#F1A935' },
  { id: 8, name: 'Marcus Webb', initials: 'MW', email: 'marcus.webb@apexcorp.com', dept: 'Sales', status: 'away', streak: 0, breaks: 12, pain: 6.1, health: 45, grad: '135deg,#64748B,#475569' },
  { id: 9, name: 'Priya Sharma', initials: 'PS', email: 'priya.sharma@apexcorp.com', dept: 'HR', status: 'active', streak: 9, breaks: 29, pain: 3.8, health: 68, grad: '135deg,#35F1C8,#C8F135' },
  { id: 10, name: 'Chris Nguyen', initials: 'CN', email: 'chris.nguyen@apexcorp.com', dept: 'Product', status: 'inactive', streak: 0, breaks: 4, pain: 7.2, health: 31, grad: '135deg,#475569,#334155' },
];

export const deptStats = [
  { name: 'Engineering', val: 8.9, count: 12, color: 'var(--accent)', pct: 99 },
  { name: 'Product', val: 8.1, count: 8, color: 'var(--accent2)', pct: 90 },
  { name: 'Design', val: 7.6, count: 6, color: 'var(--accent4)', pct: 84 },
  { name: 'Marketing', val: 7.2, count: 7, color: 'var(--accent6)', pct: 80 },
  { name: 'Finance', val: 6.4, count: 5, color: 'var(--accent5)', pct: 71 },
  { name: 'Sales', val: 4.2, count: 10, color: 'var(--accent3)', pct: 47, warning: true },
];

export const hrInsights = [
  { id: 1, type: 'win', title: 'Team pain score improved 41%', desc: 'Down from 6.5 → 3.8 in 30 days. Neck and lower back improvements lead.', icon: '🎉' },
  { id: 2, type: 'alert', title: 'Sales team disengagement risk', desc: '3 members haven\'t logged in for 7+ days. Early churn signal.', icon: '⚠️' },
  { id: 3, type: 'tip', title: 'Thursday is your best day', desc: 'Team completes 26% more breaks on Thursdays. Schedule challenges then.', icon: '💡' },
  { id: 4, type: 'info', title: 'Eye health adoption lagging', desc: 'Only 34% have enabled 20-20-20 eye breaks. Consider enabling by default.', icon: '📊' },
];

export const activityFeed = [
  { id: 1, user: 'Maya Chen', initials: 'MC', action: 'hit a 🔥 30-day streak', type: 'streak', time: '2 min ago', grad: '135deg,#C8F135,#35F1C8' },
  { id: 2, user: 'Aisha Patel', initials: 'AP', action: 'completed the Design Team Challenge', type: 'challenge', time: '18 min ago', grad: '135deg,#F1A935,#F1358C' },
  { id: 3, user: 'Hannah Lee', initials: 'HL', action: 'reported neck pain dropped 7 → 2', type: 'milestone', time: '1h ago', grad: '135deg,#35F1C8,#358CF1' },
  { id: 4, user: 'Tom Walsh', initials: 'TW', action: 'joined March Madness Challenge', type: 'join', time: '2h ago', grad: '135deg,#358CF1,#8C35F1' },
];

export const challenges = [
  { id: 1, name: 'March Movement Madness', status: 'active', desc: 'Complete 9 breaks/day for March. Leader: Maya Chen (62 breaks).', pct: 74, footer: '41/48 participating · 74% to goal', prize: '£50 voucher', icon: '🏃' },
  { id: 2, name: 'Streak Week — Sales vs Eng', status: 'active', desc: 'Which team maintains the highest avg daily streak?', pct: 60, footer: 'Eng: 8.9 avg vs Sales: 4.2 avg · 3 days left', prize: 'Team lunch', icon: '🔥', color: 'var(--accent4)' },
  { id: 3, name: 'Eye Health Sprint', status: 'upcoming', desc: 'Complete 20-20-20 eye breaks every day for 2 weeks.', pct: 0, footer: 'Starts Apr 1 · 7 days · all members', prize: 'Eye Health Badge', icon: '👁️', color: 'var(--accent6)' },
];
