const PAINS = [
    {
        emoji: '🦒',
        title: 'Tech Neck',
        desc: 'Forward head posture adds up to 60 lbs of pressure on your cervical spine. The longer you sit, the worse it gets.',
        tag: 'Most Common',
    },
    {
        emoji: '🖱️',
        title: 'Carpal Tunnel',
        desc: 'Repetitive wrist movements from typing and mousing compress the median nerve, causing numbness and shooting pain.',
        tag: 'Preventable',
    },
    {
        emoji: '🔥',
        title: 'Lumbar Pain',
        desc: "Slumping flattens your spine's natural curve and compresses discs. 8 hours of sitting = serious long-term damage.",
        tag: 'High Risk',
    },
    {
        emoji: '💀',
        title: 'Dead Butt Syndrome',
        desc: 'Your gluteal muscles literally forget how to fire. This cascades into knee pain, hip pain, and lower back collapse.',
        tag: 'Underrated',
    },
    {
        emoji: '👁️',
        title: 'Digital Eye Strain',
        desc: 'Staring at a fixed distance reduces blinking by 60%, causing dryness, burning, and persistent headaches.',
        tag: 'Daily Issue',
    },
    {
        emoji: '🦵',
        title: 'Tight Hip Flexors',
        desc: 'Sitting locks your hips in constant flexion, shortening muscles and deactivating glutes — compounding every other issue.',
        tag: 'Root Cause',
    },
];

export default function PainSection() {
    return (
        <section className="section">
            <div className="section-label reveal">
                <div className="section-label-line" />
                <span>The Problem</span>
            </div>
            <h2 className="section-title reveal reveal-delay-1">
                Your desk is quietly<br />
                <span className="dim">destroying your body.</span>
            </h2>
            <p className="section-desc reveal reveal-delay-2">
                Prolonged sitting creates 30 documented pain conditions — from tech neck to deep vein
                thrombosis. Most can be prevented with just 90 seconds of movement.
            </p>
            <div className="pain-grid reveal reveal-delay-3">
                {PAINS.map((p) => (
                    <div className="pain-card" key={p.title}>
                        <span className="pain-emoji">{p.emoji}</span>
                        <div className="pain-card-title">{p.title}</div>
                        <div className="pain-card-desc">{p.desc}</div>
                        <div className="pain-card-tag">{p.tag}</div>
                    </div>
                ))}
            </div>
        </section>
    );
}
