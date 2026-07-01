// src/components/AIHealthCoach/QuickActions.jsx
// Horizontal scrollable row of 6 quick-action pill buttons

import styles from './coach.module.css';

const QUICK_ACTIONS = [
  {
    id: 'morning_checkin',
    icon: '🌅',
    label: 'Morning Check-in',
    message:
      "Good morning! I'm starting my workday. Can you give me a quick morning wellness check-in and a 60-second movement routine I can do at my desk?",
  },
  {
    id: 'analyze_workout',
    icon: '🏋️',
    label: 'Analyze Last Workout',
    type: 'analyze_workout',
  },
  {
    id: 'nutrition_tips',
    icon: '🥗',
    label: 'Nutrition Tips',
    message:
      'Give me 3 practical nutrition tips for someone who works at a desk, focusing on energy, focus, and posture health throughout the workday.',
  },
  {
    id: 'recovery_advice',
    icon: '🧘',
    label: 'Recovery Advice',
    message:
      'My body feels tight. Can you suggest a 5-minute desk-based stretching routine targeting neck, shoulders, and lower back?',
  },
  {
    id: 'goal_check',
    icon: '🎯',
    label: 'Goal Check',
    message:
      "I'd like to check in on my wellness goals. Ask me a couple of questions, then give me targeted advice on what to focus on this week.",
  },
  {
    id: 'weekly_summary',
    icon: '📊',
    label: 'Weekly Summary',
    message:
      'Help me review my wellness week. Ask me a few questions about breaks, energy, and pain points, then give me a brief summary with a focus area for next week.',
  },
];

export default function QuickActions({ onAction, isLoading }) {
  return (
    <div className={styles.quickActionsWrapper}>
      <div className={styles.quickActionsRow}>
        {QUICK_ACTIONS.map(action => (
          <button
            key={action.id}
            className={styles.quickActionBtn}
            onClick={() => onAction(action)}
            disabled={isLoading}
            aria-label={action.label}
            title={action.label}
          >
            <span className={styles.quickActionIcon}>{action.icon}</span>
            <span className={styles.quickActionLabel}>{action.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
