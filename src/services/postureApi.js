// Static posture tips service — matches the exercise library shown in the landing page.
// To swap to a real API: replace getRandomTip/getAllTips with async fetch calls.

export const TIPS = [
    { id: 1, emoji: '🦒', title: 'Chin Tucks', duration: '45 sec · 10 reps', category: 'Neck', catClass: 'cat-neck' },
    { id: 2, emoji: '🐈', title: 'Seated Cat-Cow', duration: '60 sec · 8 reps', category: 'Back', catClass: 'cat-back' },
    { id: 3, emoji: '✋', title: 'Wrist Extensor', duration: '30 sec each', category: 'Wrist', catClass: 'cat-wrist' },
    { id: 4, emoji: '🦵', title: 'Hip Flexor Lunge', duration: '20 sec each', category: 'Hips', catClass: 'cat-hip' },
    { id: 5, emoji: '👟', title: 'Ankle Pumps', duration: '60 sec · 15 reps', category: 'Legs', catClass: 'cat-legs' },
    { id: 6, emoji: '🌟', title: 'Reach for Sky', duration: '15 sec hold', category: 'Full Body', catClass: 'cat-full' },
    { id: 7, emoji: '🔄', title: 'Shoulder Rolls', duration: '45 sec · 10 reps', category: 'Neck', catClass: 'cat-neck' },
    { id: 8, emoji: '🌀', title: 'Seated Twist', duration: '10 sec each', category: 'Back', catClass: 'cat-back' },
    { id: 9, emoji: '🖐️', title: 'Fist to Fan', duration: '30 sec · 10 reps', category: 'Wrist', catClass: 'cat-wrist' },
    { id: 10, emoji: '💪', title: 'Glute Squeezes', duration: '60 sec · 10 reps', category: 'Glutes', catClass: 'cat-hip' },
    { id: 11, emoji: '🦶', title: 'Calf Raises', duration: '60 sec · 15 reps', category: 'Legs', catClass: 'cat-legs' },
    { id: 12, emoji: '🌬️', title: 'Deep 4-7-8 Breath', duration: '3 rounds', category: 'Full Body', catClass: 'cat-full' },
];

export function getRandomTip() {
    return TIPS[Math.floor(Math.random() * TIPS.length)];
}

export function getAllTips() {
    return TIPS;
}

// ── Real API (uncomment when backend is ready) ──────────────────────────────
// const BASE = import.meta.env.VITE_API_BASE_URL || '';
// export async function fetchRandomTip(signal) {
//   const res = await fetch(`${BASE}/api/tips/random`, { signal });
//   if (!res.ok) throw new Error(`HTTP ${res.status}`);
//   return res.json();
// }
