const scheduleItems = [
  {
    time: '9:00 AM',
    exercise: 'Neck Stretches + Shoulder Rolls',
    status: 'done',
    dotContent: '✓',
  },
  {
    time: '10:30 AM',
    exercise: 'Wrist Reset + Chin Tucks',
    status: 'done',
    dotContent: '✓',
  },
  {
    time: '12:00 PM',
    exercise: 'Cat-Cow + Hip Flexor Stretch',
    status: 'now',
    dotContent: '▶',
  },
  {
    time: '1:30 PM',
    exercise: 'Ankle Pumps + Glute Squeezes',
    status: 'future',
    dotContent: '4',
  },
  {
    time: '3:00 PM',
    exercise: 'Wall Angels + Pelvic Tilts',
    status: 'future',
    dotContent: '5',
  },
  {
    time: null,
    exercise: '4 more today...',
    status: 'future',
    dotContent: '+4',
    muted: true,
  },
];

export default function TodaySchedule() {
  return (
    <div className="upcoming-card">
      <div className="card-title">Today&apos;s Schedule</div>
      <div className="card-sub" style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: 2 }}>
        9 breaks · 9AM–6PM
      </div>

      <div className="schedule-timeline">
        {scheduleItems.map((item, i) => (
          <div className="sched-item" key={i}>
            <div className={`sched-dot ${item.status}`}>{item.dotContent}</div>
            <div className="sched-body">
              {item.time && <div className="sched-time">{item.time}</div>}
              <div
                className="sched-ex"
                style={item.muted ? { color: 'var(--muted)' } : undefined}
              >
                {item.exercise}
              </div>
            </div>
            {item.status === 'done' && <div className="sched-status-done">Done</div>}
            {item.status === 'now' && <div className="sched-status-now">Now</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
