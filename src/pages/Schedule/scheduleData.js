export const DEFAULT_SETTINGS = {
  activeDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
  startTime: '09:00',
  endTime: '18:00',
  intervalMin: 45,
  allowSnooze: true,
  snoozeMin: 5,
  maxSnoozes: 2,
  notifs: {
    ex: true,
    pos: true,
    hyd: true,
    eye: true,
    eod: true,
    morn: false,
    hrv: false
  },
  dnd: {
    calendar: true,
    typing: true,
    focus: false,
    manual: false,
    manualDur: 30
  },
  display: {
    style: 'widget', // widget, popup, pip, overlay
    sound: 'on', // on, vibrate, silent
    volume: 60,
    theme: 'chime',
    voice: false,
    dimming: false,
    preview: true
  }
};

export const NOTIF_TYPES = [
  { id: 'ex', icon: '🏃', class: 'ni-green', name: 'Exercise Break', desc: 'reminders to stretch and move' },
  { id: 'pos', icon: '🪑', class: 'ni-teal', name: 'Posture Check', desc: '2× per day (morning & afternoon)' },
  { id: 'hyd', icon: '💧', class: 'ni-blue', name: 'Hydration Reminder', desc: 'stay hydrated throughout the day' },
  { id: 'eye', icon: '👁️', class: 'ni-blue', name: 'Eye Break (20-20-20)', desc: 'Every 30 min · 20 sec look-away' },
  { id: 'eod', icon: '📊', class: 'ni-orange', name: 'End-of-Day Summary', desc: 'Daily at work end · streaks + stats' },
  { id: 'morn', icon: '☀️', class: 'ni-green', name: 'Morning Warm-Up Prompt', desc: 'Daily at work start · 3-min sequence' },
  { id: 'hrv', icon: '❤️', class: 'ni-pink', name: 'Weekly Pain Check-In', desc: 'Every Friday 4 PM · survey' }
];

export const INTEGRATIONS = [
  { id: 'gcal', icon: '📅', name: 'Google Calendar', status: 'alex@gmail.com', connected: true },
  { id: 'outlook', icon: '📘', name: 'Microsoft Outlook', status: 'Not connected', connected: false },
  { id: 'slack', icon: '💬', name: 'Slack', status: 'Sets status during breaks', connected: true },
  { id: 'watch', icon: '⌚', name: 'Apple Watch / WearOS', status: 'Not connected', connected: false },
  { id: 'health', icon: '🍎', name: 'Apple Health / Google Fit', status: 'Not connected', connected: false }
];

export const EXERCISE_NAMES = [
  'Chin Tucks + Shoulder Rolls',
  'Wrist Extensor Stretch',
  'Seated Cat-Cow',
  'Hip Flexor Lunge',
  'Ankle Pumps + Calf Raises',
  'Wall Angels',
  'Glute Squeezes',
  '4-7-8 Deep Breathing',
  'Seated Twist',
  'Neck Side Stretch'
];
