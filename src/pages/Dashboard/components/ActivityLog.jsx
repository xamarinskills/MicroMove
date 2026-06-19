const activities = [
  {
    icon: '🧘',
    iconColor: 'green',
    title: 'Seated Cat-Cow',
    meta: 'Back & Core · 60 sec · 8 reps',
    time: '9:02 AM',
  },
  {
    icon: '✋',
    iconColor: 'teal',
    title: 'Wrist Extensor Stretch',
    meta: 'Wrists & Hands · 30 sec each',
    time: '9:03 AM',
  },
  {
    icon: '🦒',
    iconColor: 'orange',
    title: 'Chin Tucks + Neck Rolls',
    meta: 'Neck & Shoulders · 45 sec',
    time: '10:31 AM',
  },
  {
    icon: '💪',
    iconColor: 'pink',
    title: 'Glute Squeezes',
    meta: 'Hips & Glutes · 60 sec · 10 reps',
    time: '10:32 AM',
  },
  {
    icon: '🌬️',
    iconColor: 'green',
    title: '4-7-8 Deep Breathing',
    meta: 'Full Body Reset · 3 rounds',
    time: '11:45 AM',
  },
];

export default function ActivityLog() {
  return (
    <div className="log-card">
      <div className="card-header">
        <div>
          <div className="card-title">Recent Activity</div>
          <div className="card-sub">Today&apos;s completed breaks</div>
        </div>
        <button className="tab-btn">View All</button>
      </div>

      <div className="log-list">
        {activities.map((a, i) => (
          <div className="log-item" key={i}>
            <div className={`log-icon ${a.iconColor}`}>{a.icon}</div>
            <div className="log-body">
              <div className="log-title">{a.title}</div>
              <div className="log-meta">{a.meta}</div>
            </div>
            <div className="log-time">{a.time}</div>
            <div className="log-check">✓</div>
          </div>
        ))}
      </div>
    </div>
  );
}
