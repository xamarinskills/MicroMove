import React from 'react';
import AppSidebar from '../../components/shared/AppSidebar';
import Cursor from '../../components/Cursor';
import KpiRow from './components/KpiRow';
import EngagementChart from './components/EngagementChart';
import HrInsights from './components/HrInsights';
import WellnessHeatmap from './components/WellnessHeatmap';
import TeamChallenges from './components/TeamChallenges';
import MemberTable from './components/MemberTable';
import TeamLeaderboard from './components/TeamLeaderboard';
import DeptBreakdown from './components/DeptBreakdown';
import ActivityFeed from './components/ActivityFeed';
import { teamKpis, weeklyTrend, teamMembers, deptStats, hrInsights, activityFeed, challenges } from './teamData';
import './TeamAdmin.css';

export default function TeamAdminPage() {
  return (
    <div className="team-page">
      <Cursor />
      <AppSidebar />
      <main className="team-main">
        <header className="team-topbar">
          <div className="ttb-left">
            <h1>🏢 Apex Corp — Team Wellness Dashboard</h1>
            <p>48 active members · Week of March 24–28, 2025 · 94% participation rate</p>
          </div>
          <div className="ttb-right">
            <select className="period-select">
              <option>This Week</option>
              <option>This Month</option>
              <option>Last 90 Days</option>
              <option>This Year</option>
            </select>
            <button className="tb-btn outline-green">📤 Export PDF Report</button>
            <button className="tb-btn primary">+ Invite Members</button>
          </div>
        </header>

        <div className="team-content">
          {/* Export Nudge */}
          <div className="export-card">
            <div className="export-icon">📋</div>
            <div className="export-body">
              <div className="export-title">March Wellness Report Ready</div>
              <div className="export-sub">
                48 members · 1,284 breaks completed · avg pain score down 41% · ready for insurance submission
              </div>
            </div>
            <div className="export-actions">
              <button className="tb-btn">Preview</button>
              <button className="tb-btn primary">📥 Download PDF</button>
            </div>
          </div>

          <KpiRow kpis={teamKpis} />

          <div className="grid-2-1">
            <EngagementChart data={weeklyTrend} />
            <TeamLeaderboard members={teamMembers} />
          </div>

          <div className="grid-3">
            <DeptBreakdown depts={deptStats} />
            <HrInsights insights={hrInsights} />
            <ActivityFeed activities={activityFeed} />
          </div>

          <div className="grid-2">
            <WellnessHeatmap />
            <TeamChallenges challenges={challenges} />
          </div>

          <MemberTable members={teamMembers} />
        </div>
      </main>
    </div>
  );
}
