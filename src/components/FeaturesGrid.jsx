const FEATURES = [
    {
        icon: '⏰',
        title: 'Smart Break Scheduler',
        desc: 'Fully customizable intervals from 20–90 minutes. Automatically pauses during meetings by syncing with Google Calendar or Outlook. Snooze up to twice without breaking your streak.',
        chips: ['Mobile', 'Web', 'Calendar Sync'],
        wide: false,
    },
    {
        icon: '🎯',
        title: 'Pain Point Mapping',
        desc: 'During onboarding, tap your pain areas on a body avatar. The algorithm then prioritizes exercises that target your specific problem zones, not random generic routines.',
        chips: ['AI-Powered', 'Personalized'],
        wide: false,
    },
    {
        icon: '🔥',
        title: 'Streaks & Health Score',
        desc: 'Daily streaks, weekly pain score tracking, and progress dashboards that show you the direct correlation between your breaks and how good you feel. Gamification that actually motivates.',
        chips: ['Dashboard', 'Badges'],
        wide: false,
    },
    {
        icon: '🖥️',
        title: 'Desktop Floating Widget + Browser Extension',
        desc: 'A tiny floating widget lives in the corner of your screen — always visible, never intrusive. The Chrome/Edge extension pops an exercise card over any website. Picture-in-Picture mode lets you watch the exercise video in a transparent overlay while you keep working.',
        chips: ['Chrome Extension', 'PiP Mode', 'Floating Widget', 'Always On'],
        wide: true,
    },
    {
        icon: '📱',
        title: 'Wearable Integration',
        desc: 'Apple Watch, Fitbit, and WearOS support with haptic reminders. Reads your step count — if you just took a walk, it skips the next break reminder intelligently.',
        chips: ['Apple Watch', 'Fitbit'],
        wide: false,
    },
    {
        icon: '🏢',
        title: 'Team Challenges',
        desc: 'Company leaderboards, team wellness reports, and group challenges. HR teams get aggregated dashboards to prove ROI. $3–5/user/month for the enterprise tier.',
        chips: ['B2B', 'HR Reports'],
        wide: false,
    },
];

export default function FeaturesGrid() {
    return (
        <section className="section" style={{ paddingTop: 0 }} id="features">
            <div className="section-label reveal">
                <div className="section-label-line" />
                <span>Key Features</span>
            </div>
            <h2 className="section-title reveal reveal-delay-1" style={{ marginBottom: '48px' }}>
                Everything you need.<br />
                <span className="dim">Nothing you don&apos;t.</span>
            </h2>
            <div className="features-grid reveal reveal-delay-2">
                {FEATURES.map((f) => (
                    <div className={`feature-card${f.wide ? ' wide' : ''}`} key={f.title}>
                        <div className="feature-icon-wrap">{f.icon}</div>
                        <div className="feature-title">{f.title}</div>
                        <div className="feature-desc">{f.desc}</div>
                        <div className="feature-meta">
                            {f.chips.map((c) => (
                                <span className="feature-chip" key={c}>{c}</span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
