export default function Topbar() {
  const today = new Date();
  const options = { weekday: 'long', month: 'long', day: 'numeric' };
  const dateStr = today.toLocaleDateString('en-US', options);

  return (
    <div className="topbar">
      <div className="topbar-left">
        <h1>Good morning, Alex 👋</h1>
        <p>{dateStr} · 9 breaks scheduled today</p>
      </div>
      <div className="topbar-right">
        <button className="tb-btn">📤 Export Report</button>
        <button className="tb-btn primary">▶ Start Break Now</button>
        <div className="tb-notif">
          🔔
          <span className="tb-notif-badge">3</span>
        </div>
      </div>
    </div>
  );
}
