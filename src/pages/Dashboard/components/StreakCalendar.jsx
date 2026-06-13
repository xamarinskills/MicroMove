// Streak data for a month calendar view
// Types: 'done' | 'partial' | 'today' | 'future' | 'empty'
const calendarDays = [
  // Week 1 (starts mid-week for March alignment)
  'future', 'future', 'future', 'future', 'done', 'done', 'done',
  // Week 2
  'done', 'done', 'done', 'done', 'done', 'partial', 'future',
  // Week 3
  'done', 'done', 'done', 'done', 'done', 'done', 'done',
  // Week 4
  'done', 'done', 'done', 'done', 'today', 'future', 'future',
];

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function StreakCalendar() {
  return (
    <div className="streak-section">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="card-title">March Streak</div>
          <div className="card-sub">22/27 days complete</div>
        </div>
        <div className="streak-best">🔥 Best: 14d</div>
      </div>

      <div className="streak-calendar">
        {dayLabels.map((d, i) => (
          <div className="streak-day-label" key={`label-${i}`}>{d}</div>
        ))}
        {calendarDays.map((type, i) => {
          let cls = 'streak-day';
          if (type === 'done') cls += ' done';
          if (type === 'partial') cls += ' partial';
          if (type === 'today') cls += ' today-streak done';
          if (type === 'future') cls += ' future';
          return <div className={cls} key={`day-${i}`} />;
        })}
      </div>
    </div>
  );
}
