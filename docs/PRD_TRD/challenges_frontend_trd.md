# Technical Requirements Document (TRD)
## Frontend UI — Challenges Module

---

## 1. Overview
This document defines the frontend (UI) requirements for the **Challenges** module in the Micro Exercise platform.

The goal is to deliver a highly engaging, responsive, and gamified interface that encourages users to join and complete challenges.

---

## 2. Tech Stack Assumptions
- Framework: React / Next.js
- Styling: TailwindCSS or CSS Modules
- State Management: Redux / Zustand / Context API
- API Integration: REST / GraphQL
- Charts: Recharts / Chart.js
- Animation: Framer Motion

---

## 3. Routing Structure

| Route | Description |
|------|-------------|
| /challenges | Landing page |
| /challenges/:id | Challenge detail |
| /challenges/create | Admin create challenge |
| /challenges/:id/leaderboard | Leaderboard view |

---

## 4. Sidebar Navigation

### Component: SidebarMenu

#### Requirements
- Add "Challenges" menu item
- Icon: Trophy or Fire icon
- Active state highlighting
- Badge support (optional)

#### States
- Default
- Active
- Hover
- Notification badge visible

---

## 5. Challenges Landing Page

### Component Structure
- Header
- Filters Bar
- Challenge Sections
- Challenge Cards Grid

### Sections
- Active Challenges
- Recommended Challenges
- Team Challenges
- Completed Challenges

---

## 6. Challenge Card Component

### Props
- title
- type
- progress
- daysRemaining
- participants
- status

### UI Elements
- Title
- Type Badge
- Progress Bar
- Days Remaining
- CTA Button (Join / Continue / View)
- Icon/Thumbnail

---

## 7. Challenge Detail Page

### Sections
- Header (Title, Description)
- Progress Overview
- Goal & Rules
- Participants / Leaderboard
- CTA Actions

### Components
- Progress Bar / Ring
- Daily Checklist
- Leaderboard List
- Join/Leave Button

---

## 8. Leaderboard Component

### Layout
- Rank
- Avatar
- Name
- Progress
- Highlight current user

---

## 9. Filters & Search

### Filters
- Type
- Status
- Duration

### Search
- Search by challenge name

---

## 10. State Management

### Global State
- challenges list
- selected challenge
- user participation status

### Derived State
- progress percentage
- eligibility

---

## 11. API Integration

### Endpoints
- GET /challenges
- GET /challenges/:id
- POST /challenges/:id/join
- GET /challenges/:id/leaderboard

---

## 12. UI States

### Loading
- Skeleton loaders

### Empty
- No challenges message

### Error
- Retry option

---

## 13. Responsiveness

- Mobile-first design
- Breakpoints:
  - Mobile
  - Tablet
  - Desktop

---

## 14. Animations

- Card hover effects
- Progress bar animation
- Page transitions

---

## 15. Accessibility

- Keyboard navigation
- ARIA labels
- Color contrast compliance

---

## 16. Performance

- Lazy loading
- Pagination or infinite scroll
- Memoization

---

## 17. MVP Scope

- Sidebar integration
- Landing page
- Challenge detail page
- Join functionality
- Basic leaderboard

---

## 18. Future Enhancements

- Custom challenge creation UI
- Social sharing
- AI recommendations
- Advanced analytics

---

## 19. Acceptance Criteria

- UI renders correctly across devices
- Users can join challenges
- Progress updates visually
- Leaderboard displays correctly
- No blocking UI bugs

---

## 20. File Structure (Suggested)

components/
  challenges/
    ChallengeCard.jsx
    ChallengeList.jsx
    ChallengeDetail.jsx
    Leaderboard.jsx
    Filters.jsx

pages/
  challenges/
    index.jsx
    [id].jsx

store/
  challengesStore.js

---

## End of Document
