import { useState, useEffect } from 'react';
import { getRandomTip } from '../services/postureApi';

export default function PostureTipWidget() {
    const [tip, setTip] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Simulate a slight delay to show loading state (web-api skill)
        const timer = setTimeout(() => {
            setTip(getRandomTip());
            setLoading(false);
        }, 1200);
        return () => clearTimeout(timer);
    }, []);

    if (loading) {
        return (
            <div className="posture-tip-section reveal">
                <div className="posture-tip-widget" style={{ opacity: 0.5 }}>
                    <div className="tip-content">
                        <div className="tip-label">Loading daily tip...</div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="posture-tip-section reveal">
            <div className="posture-tip-widget">
                <div className="tip-icon-wrap">{tip.emoji}</div>
                <div className="tip-content">
                    <div className="tip-label">Daily Micro-Move</div>
                    <div className="tip-title">{tip.title}</div>
                    <div className="tip-duration">{tip.duration}</div>
                </div>
                <div className={`tip-cat-badge ${tip.catClass}`}>{tip.category}</div>
            </div>
        </div>
    );
}
