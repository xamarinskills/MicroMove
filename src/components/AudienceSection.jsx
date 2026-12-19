const AUDIENCES = [
    {
        num: '01',
        icon: '💻',
        title: 'Desk Professionals',
        desc: 'Software engineers, analysts, finance pros, lawyers. 8+ hours seated with zoom calls and deadlines. You need this most.',
    },
    {
        num: '02',
        icon: '🏠',
        title: 'Remote Workers',
        desc: 'No office walks, no water cooler breaks, non-ergonomic home setups. The blurring of work-life means longer, unbroken sitting sessions.',
    },
    {
        num: '03',
        icon: '🎮',
        title: 'Gamers & Creators',
        desc: '8+ hours of intense screen focus. RSI in wrists, severe neck pain, DVT risk. MicroMove integrates without breaking your immersion.',
    },
    {
        num: '04',
        icon: '📚',
        title: 'Students',
        desc: 'Long study sessions, laptop-on-bed posture disasters. Pairs perfectly with Pomodoro timers. Proven to improve focus and retention.',
    },
    {
        num: '05',
        icon: '🏢',
        title: 'HR & Wellness Teams',
        desc: 'Scalable across 10 to 10,000 employees. Reduces ergonomic injury claims, proves wellness ROI with exportable weekly reports.',
    },
    {
        num: '06',
        icon: '🩺',
        title: 'Physios & Coaches',
        desc: 'Recommend specific exercise programs to patients for between-session reinforcement. Condition-tagged sets for back pain, carpal tunnel, sciatica.',
    },
];

export default function AudienceSection() {
    return (
        <section className="section" id="teams" style={{ paddingTop: 0 }}>
            <div className="section-label reveal">
                <div className="section-label-line" />
                <span>Who It&apos;s For</span>
            </div>
            <h2 className="section-title reveal reveal-delay-1" style={{ marginBottom: '48px' }}>
                Built for anyone<br />
                <span className="dim">chained to a screen.</span>
            </h2>
            <div className="audience-list reveal reveal-delay-2">
                {AUDIENCES.map((a) => (
                    <div className="audience-card" key={a.num}>
                        <div className="audience-number">{a.num}</div>
                        <div className="audience-icon">{a.icon}</div>
                        <div className="audience-title">{a.title}</div>
                        <div className="audience-desc">{a.desc}</div>
                    </div>
                ))}
            </div>
        </section>
    );
}
