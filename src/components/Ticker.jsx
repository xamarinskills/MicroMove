const ITEMS = [
    'Move Every 45 Minutes',
    '50+ Micro-Exercises',
    'Beat Tech Neck',
    'Prevent Carpal Tunnel',
    '90-Second Breaks',
    'Daily Streaks',
    'Protect Your Spine',
];

export default function Ticker() {
    // Duplicate items for seamless infinite loop
    const doubled = [...ITEMS, ...ITEMS];
    return (
        <div style={{ paddingTop: '69px' }}>
            <div className="ticker-wrap">
                <div className="ticker-track">
                    {doubled.map((item, i) => (
                        <div className="ticker-item" key={i}>
                            {item} <span className="ticker-sep">✦</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
