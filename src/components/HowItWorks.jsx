import WorkspaceSimulator from './WorkspaceSimulator';

const STEPS = [
    {
        num: '01',
        icon: '⚙️',
        title: 'Set Your Schedule',
        desc: 'Choose your break interval (20–90 min), work hours, and which body areas to target. Takes 60 seconds.',
    },
    {
        num: '02',
        icon: '🔔',
        title: 'Get Reminded',
        desc: 'A gentle notification pops on your screen (or watch). Never during meetings — we sync with your calendar.',
    },
    {
        num: '03',
        icon: '🏃',
        title: 'Do the Exercise',
        desc: 'Follow the animated 60–90 second routine. No equipment. No leaving your desk. No excuses.',
    },
    {
        num: '04',
        icon: '📈',
        title: 'Track Progress',
        desc: 'Log streaks, watch your pain score drop, and see weekly movement stats in your personal dashboard.',
    },
];

export default function HowItWorks() {
    return (
        <section className="section" id="demo" style={{ paddingTop: 0 }}>
            <div className="section-label reveal">
                <div className="section-label-line" />
                <span>How It Works</span>
            </div>
            <h2 className="section-title reveal reveal-delay-1">
                Dead simple.<br />
                <span className="dim">Seriously effective.</span>
            </h2>
            <p className="section-desc reveal reveal-delay-2">
                Four steps. Less than 2 minutes per break. Repeat all day. Watch your pain disappear over weeks.
            </p>
            <div className="steps-grid reveal reveal-delay-3" style={{ marginBottom: '40px' }}>
                {STEPS.map((s) => (
                    <div className="step-card" key={s.num}>
                        <div className="step-num">{s.num}</div>
                        <div className="step-icon">{s.icon}</div>
                        <div className="step-title">{s.title}</div>
                        <div className="step-desc">{s.desc}</div>
                    </div>
                ))}
            </div>
            
            <div className="reveal reveal-delay-4" style={{ display: 'flex', justifyContent: 'center' }}>
                <WorkspaceSimulator />
            </div>
        </section>
    );
}
