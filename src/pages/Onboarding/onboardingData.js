/* onboardingData.js */

export const userRoles = [
  { id: 'engineer', label: 'Software Engineer', sub: 'Code · debug · ship', emoji: '💻' },
  { id: 'designer', label: 'Designer', sub: 'Figma · pixels · decks', emoji: '🎨' },
  { id: 'manager', label: 'Manager / Lead', sub: 'Meetings · strategy', emoji: '📊' },
  { id: 'remote', label: 'Remote Worker', sub: 'WFH · no commute', emoji: '🏠' },
  { id: 'student', label: 'Student', sub: 'Study sessions', emoji: '📚' },
  { id: 'other', label: 'Other', sub: 'I sit at a desk', emoji: '🙋' },
];

export const painAreas = [
  { id: 'neck', name: 'Tech Neck', emoji: '🦒', zone: 'neck', desc: 'Forward head posture adds up to 60 lbs of load on the cervical spine.' },
  { id: 'back', name: 'Lower Back Pain', emoji: '🔥', zone: 'back', desc: 'Slumping compresses lumbar discs, weakens core stabilisers.' },
  { id: 'upper_back', name: 'Upper Back / Thoracic', emoji: '🌀', zone: 'back', desc: 'Hunching over keyboard rounds the thoracic spine and tightens pectorals.' },
  { id: 'wrist', name: 'Carpal Tunnel / Wrist', emoji: '🖱️', zone: 'wrist', desc: 'Repetitive typing compresses the median nerve. Numbness in hand.' },
  { id: 'hip', name: 'Hip Flexors / Glutes', emoji: '🦵', zone: 'hip', desc: 'Shortened iliopsoas and dormant glutes from sitting.' },
  { id: 'eyes', name: 'Eye Strain / Headaches', emoji: '👁️', zone: 'eyes', desc: 'Reduced blinking and fixed focal distance cause ciliary fatigue.' },
  { id: 'shoulder', name: 'Shoulders / Frozen Shoulder', emoji: '🧊', zone: 'neck', desc: 'Rounded shoulders from sustained typing. Restricted capsule.' },
  { id: 'legs', name: 'Legs / Ankle Swelling', emoji: '🦶', zone: 'legs', desc: 'Inactivity eliminates the calf pump. Venous pooling, DVT risk.' },
];

export const notificationTypes = [
  { id: 'exercise', name: 'Exercise Breaks', icon: '🏃', sub: 'Core feature — always on', color: 'rgba(200,241,53,.1)', default: true, disabled: true },
  { id: 'posture', name: 'Posture Check', icon: '🪑', sub: '2× daily', color: 'rgba(53,241,200,.1)', default: true },
  { id: 'hydration', name: 'Hydration Reminder', icon: '💧', sub: 'Every 90 min', color: 'rgba(53,140,241,.1)', default: true },
  { id: 'eye', name: 'Eye Break 20-20-20', icon: '👁️', sub: 'Every 30 min', color: 'rgba(140,53,241,.1)', default: true },
  { id: 'eod', name: 'End-of-Day Summary', icon: '📊', sub: 'Daily at end of work', color: 'rgba(241,169,53,.1)', default: false },
];

export const planNamingMap = {
  engineer: "The Coder's Relief Plan",
  designer: "The Creator's Flow Plan",
  manager: "The Executive Reset Plan",
  remote: "The WFH Warrior Plan",
  student: "The Study Break Plan",
  other: "The Desk Warrior Plan"
};
