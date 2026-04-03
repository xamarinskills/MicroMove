import { useEffect, useRef } from 'react';

const painItems = [
  { name: '🦒 Tech Neck', before: '8.1', after: '2.4 ↓', width: 75, type: 'improving' },
  { name: '🔥 Lower Back', before: '6.5', after: '3.1 ↓', width: 52, type: 'improving' },
  { name: '🖱️ Wrist / Carpal', before: '5.2', after: '3.8 ↓', width: 27, type: 'improving' },
  { name: '👁️ Eye Strain', before: '7.0', after: '2.0 ↓', width: 71, type: 'improving' },
  { name: '🦵 Hip Tightness', before: '4.8', after: '4.1 ↓', width: 15, type: 'neutral' },
];

export default function PainTracker() {
  const barRefs = useRef([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      barRefs.current.forEach((el) => {
        if (!el) return;
        const targetWidth = el.dataset.width;
        el.style.width = '0';
        requestAnimationFrame(() => {
          el.style.transition = 'width 1.6s cubic-bezier(0.4,0,0.2,1)';
          el.style.width = targetWidth + '%';
        });
      });
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="log-card">
      <div className="card-header">
        <div>
          <div className="card-title">Pain Tracker</div>
          <div className="card-sub">Your focus areas · Before vs Now</div>
        </div>
        <button className="tab-btn">Update</button>
      </div>

      <div className="pain-tracker-list">
        {painItems.map((item, i) => (
          <div className="pain-item" key={item.name}>
            <div className="pain-row">
              <div className="pain-name">{item.name}</div>
              <div className="pain-score-wrap">
                <span className="pain-before">{item.before}</span>
                <span className="pain-after">{item.after}</span>
              </div>
            </div>
            <div className="pain-prog-bg">
              <div
                className={`pain-prog-fill ${item.type}`}
                ref={(el) => (barRefs.current[i] = el)}
                data-width={item.width}
              />
            </div>
          </div>
        ))}

        <div className="pain-tip">
          <strong style={{ color: 'var(--accent)' }}>Tip:</strong> Hip tightness needs more lunge
          stretches. We&apos;ve added 2 extra hip breaks to your afternoon schedule.
        </div>
      </div>
    </div>
  );
}
