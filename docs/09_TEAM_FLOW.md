# 09 — Team Flow

## Purpose

The Team page (`/team`) is designed for corporate wellness programs. A company admin creates a team, invites members, and the Team page displays aggregated wellness metrics for the whole group.

---

## How Data Loads

The `useTeam` hook fires these queries:

```
GET /api/teams/my               → Get the user's teams
GET /api/teams/{id}/members     → Get team members list
GET /api/teams/{id}/stats       → Get aggregated team wellness stats
```

If the user is not in any team, the page shows an "No Team Yet" state with a call-to-action.

---

## User Roles

| Role | Permissions |
|---|---|
| `owner` | Full control: invite/remove members, edit team, view all stats, export |
| `coach` | View all stats, invite members, cannot delete team |
| `member` | View own stats and team leaderboard |

---

## Team Dashboard Metrics

The `GET /api/teams/{id}/stats` endpoint returns rich aggregated data:

| Metric | Description |
|---|---|
| `total_breaks_week` | Total breaks completed by all members this week |
| `participation_rate` | % of members who completed at least 1 break this week |
| `avg_pain_score` | Average pain score across all members |
| `top_streak` | Member with the highest current streak |
| `per_member` | Per-member breakdown: streak, breaks, pain_score |
| `leaderboard` | Ranked list of members by points |
| `heatmap` | 91-cell (13 weeks × 7 days) activity grid |
| `feed` | Activity feed: "John completed a break 5 min ago" |
| `departments` | Per-department break counts and targets |
| `insights` | AI-generated wellness insights (wins, alerts, tips) |

---

## Buttons and Actions

### Invite Member (Coach / Owner only)

**Button:** "Invite Member" or "Add Member"

**API Called:** `POST /api/teams/{id}/members/invite`

**Request:**
```json
{ "email": "colleague@company.com" }
```

**Table written:** `team_members` (pending invitation status)

**Effect:** Invalidates team members cache; team member appears in list.

---

### Remove Member (Owner only)

**Button:** "Remove" next to member name

**API Called:** `DELETE /api/teams/{id}/members/{userId}`

**Table updated:** `team_members` — row deleted

---

### Export Report (Coach / Owner only)

**Button:** "Export Report" (top-right of page)

**API Called:** `GET /api/teams/{id}/export`

**Returns:** JSON file downloaded to browser as:
```
team-wellness-report-{date}.json
```

**Contains:** All aggregated team stats and member data.

---

### View Team Leaderboard

**Visible to all members**

Shows ranked list with:
- Rank position
- Member display name
- Department
- Total points
- Avatar (if set)

**Table read:** `user_streaks.total_points` joined with `team_members` and `profiles`

---

## Team Badges

Joining or leading a team unlocks badges:

| Badge | Trigger |
|---|---|
| Team Player | Join any team |
| Team Motivator | Finish in top 3 on team leaderboard for a week |
| Team Champion | Lead team leaderboard for a full month |

---

## Current Status

| Data | Status |
|---|---|
| `teams` table | 0 rows — no teams created yet |
| `team_members` table | 0 rows — no team memberships |
| Feature | Fully built, awaiting first team creation |

---

## How Teams Affect the Dashboard

Team members' individual sessions still count toward their personal:
- Streak
- Badge progress
- Total sessions

The team page aggregates these for the coach/admin view.

---

## Tables Used

| Table | Role |
|---|---|
| `teams` | Team details (name, created_by, description) |
| `team_members` | Membership records (user_id, team_id, role) |
| `user_streaks` | Source for per-member points and streak data |
| `scheduled_sessions` | Source for breaks completed by each member |
| `profiles` | Display name and avatar for member cards |
| `user_badges` | Badge counts per member |

---

## Example Scenario: Company Sets Up Team

```
1. Admin creates an account and upgrades to Team plan
2. Admin goes to Team page → clicks "Create Team"
3. Team name "Acme Wellness" created → teams table row inserted
4. Admin invites 10 colleagues by email
5. Colleagues receive invite → join team → team_members rows created
6. "Team Player" badge awarded to each member on join

Over the next week:
7. Each member completes their breaks daily
8. Team stats aggregate:
   - participation_rate shows 80% (8/10 members active)
   - leaderboard shows top performers
   - department breakdown shows Marketing vs Engineering
9. Admin clicks "Export Report" → downloads wellness JSON
10. Team Champion badge awarded after 1 month of leadership
```
