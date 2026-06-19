import { getAllTips } from '../services/postureApi';

const EXERCISES = getAllTips();

export default function ExerciseCarousel() {
    // Duplicate for seamless infinite loop
    const doubled = [...EXERCISES, ...EXERCISES];

    return (
        <section className="section" style={{ paddingTop: 0 }} id="exercises">
            <div className="section-label reveal">
                <div className="section-label-line" />
                <span>Exercise Library</span>
            </div>
            <h2 className="section-title reveal reveal-delay-1" style={{ marginBottom: '40px' }}>
                50+ exercises.<br />
                <span className="dim">Zero equipment.</span>
            </h2>
            <div className="ex-scroll-wrap">
                <div className="ex-scroll-track">
                    {doubled.map((ex, i) => (
                        <div className="ex-card" key={i}>
                            <span className={`ex-cat-badge ${ex.catClass}`}>{ex.category}</span>
                            <div className="ex-name">{ex.title}</div>
                            <div className="ex-time">⏱ {ex.duration}</div>
                            <div className="ex-anim">{ex.emoji}</div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
