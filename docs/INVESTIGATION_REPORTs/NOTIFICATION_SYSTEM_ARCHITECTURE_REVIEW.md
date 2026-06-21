# Notification System Architecture Review
**MicroMove Production-Grade Notification Infrastructure**

This document provides a comprehensive architecture review, gap analysis, and implementation roadmap for the MicroMove notification ecosystem across Web, Mobile, Email, and Smartwatch channels.

---

## Executive Summary: "WhatsApp Web-Style" Sliding Alerts

For a Web/Desktop notification to slide in from the right-hand corner of the screen (similar to WhatsApp Web, Slack, and Microsoft Teams), the system must handle two distinct states:

```mermaid
graph TD
    Event[Event Triggered on Backend] --> ActiveTab{Is User on Active Web Tab?}
    ActiveTab -- Yes --> InApp[Render HTML/CSS Custom Sliding Toast in Web App]
    ActiveTab -- No --> System[Dispatch Push Payload via OS Banner Alert]
    System --> BrowserBanner[System Push Notification displayed by OS/Browser]
```

1. **In-App (Foreground):** When the user has the MicroMove tab active, we display custom HTML/CSS toasts that smoothly slide in from the right side of the page, ensuring brand consistency.
2. **Out-of-App (Background/Suspended):** When the user has the tab closed, minimized, or is browsing another website, the Service Worker handles the incoming push event and triggers the browser's native OS notification system.

---

## Phase 1 — Current State Analysis

| Feature | Implemented | Working | Missing | Notes |
| :--- | :---: | :---: | :---: | :--- |
| **Notification API Integration** | Yes | Yes | — | Front-end requests permissions and registers service worker on toggle. |
| **Service Worker (`sw.js`)** | Yes | Yes | — | Background execution of push listeners and client window redirect on click. |
| **Push Subscription** | Yes | Yes | — | Employs browser `PushManager` with local VAPID keys. |
| **Background Notifications** | Yes | Yes | — | Delivered via Service Worker when the tab is in the background. |
| **Permission Request Flow** | Yes | Yes | — | Triggered responsively on user interaction with the settings toggle. |

---

## Phase 2 — Web Push Notification Architecture

To deliver WhatsApp Web-style notifications, we recommend a hybrid architecture combining **Firebase Cloud Messaging (FCM)** for cross-platform delivery and a **Web Client Toast Manager** for foreground events.

### Recommended Architecture Flow

```
+------------------+     (Database Log)     +-------------------+
|  Backend Event   |----------------------->| Supabase Database |
+------------------+                        +-------------------+
        |
        | (Secure POST)
        v
+------------------+     (Push Payload)     +-------------------+
|  Firebase (FCM)  |----------------------->|  Service Worker   |
+------------------+                        +-------------------+
                                                      |
                                                      | (Show System Banner)
                                                      v
                                            +-------------------+
                                            | Operating System  |
                                            +-------------------+
```

### Why FCM?
While direct Web Push (VAPID) is sufficient for web-only clients, using FCM as a unified push gateway allows the backend to send alerts to Web, Android, and iOS clients using a single standardized payload schema and SDK.

### Pros & Cons of FCM
* **Pros:**
  * **Unified API:** One payload format targets Web, iOS, Android, and wearable devices.
  * **Scalability:** Firebase handles connection queueing, retries, and network-level caching.
  * **Analytics:** Provides built-in tracking of delivery rates, click-through rates, and drop-offs.
* **Cons:**
  * **Dependency:** Introduces an external service dependency (Google Firebase).
  * **Setup overhead:** Requires Firebase configuration files (`firebase-config.js`) on the client.

---

## Phase 3 — Mobile Future Roadmap

We strongly recommend **sharing the notification infrastructure** between Web, iOS, Android, and .NET MAUI clients.

```
                  +--------------------------+
                  |  Express API Notification|
                  +--------------------------+
                               |
                               v
                  +--------------------------+
                  | Firebase Cloud Messaging |
                  +--------------------------+
                 /             |              \
                /              |               \
               v               v                v
         +-----------+   +-----------+   +-----------+
         | Web Push  |   | iOS APNs  |   |  Android  |
         +-----------+   +-----------+   +-----------+
```

### Recommendation: Unified Push Gateway (FCM)
* **Web:** FCM delivers to standard Web Push Service Workers via Web VAPID credentials.
* **Android:** FCM delivers natively.
* **iOS:** FCM bridges to Apple Push Notification service (APNs) using the APNs key (.p8) uploaded to the Firebase Console.
* **Benefits:** Prevents duplicating database tables, scheduling queues, and token rotation engines for different operating systems.

---

## Phase 4 — Email Notifications

For dispatching emails (e.g., Progress Reports, Streak Achievements, and Digests), we compare four options:

| Service | Cost / Scale | Setup Complexity | Best For | Recommendation |
| :--- | :--- | :--- | :--- | :--- |
| **Resend** | Cheap (Free Tier) | Low (Modern Developer API) | Devs who love clean React-based templates | **Highly Recommended** |
| **SendGrid** | Moderate | Medium (Classic REST) | High volume enterprise marketing | Good alternative |
| **Postmark** | High | Low | High-reliability transactional emails | Best for critical system alerts |
| **Supabase SMTP** | Free | Zero Config | Simple auth emails (Verification/Forgot Pass) | Do not use for transactional |

### Recommendation: Resend + React Email
Using **Resend** alongside `react-email` templates allows developers to write email designs in React (HTML and CSS layout components) and send them with minimal latency. We will continue utilizing **Supabase Built-in SMTP** only for auth-specific triggers (e.g. signup confirmation, password resets).

---

## Phase 5 — Smartwatch Notifications

Smartwatch notification handling depends on whether the watch is running in **Companion (Mirrored) Mode** or **Standalone Mode**.

```
[Companion Mode] (Standard)
Backend -> Push to Mobile -> OS Bluetooth Bridge -> Smartwatch Display

[Standalone Mode] (Wear OS Standalone)
Backend -> Direct Web Push -> Watch Browser Service Worker
```

### Database Schema Future-proofing Strategy
To support Smartwatches later without database schema migrations, we must decouple the *device registration* from the *recipient profile*:
1. Keep the `user_devices` table flexible (supporting platforms like `'watchos'`, `'wearos'`, and `'garmin'`).
2. Implement device capability flags (e.g., `supports_voice`, `is_screen_restricted`) as a JSONB metadata column inside `user_devices`.

---

## Phase 6 — Supabase Database Analysis & Proposed Tables

To implement this architecture, we propose introducing the following database tables on Supabase:

### 1. `notification_preferences`
Tracks what notifications a user wants to receive and through which channels.
```sql
CREATE TABLE public.notification_preferences (
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE PRIMARY KEY,
  email_breaks BOOLEAN DEFAULT true NOT NULL,
  email_streaks BOOLEAN DEFAULT true NOT NULL,
  email_reports BOOLEAN DEFAULT true NOT NULL,
  push_breaks BOOLEAN DEFAULT true NOT NULL,
  push_streaks BOOLEAN DEFAULT true NOT NULL,
  push_badges BOOLEAN DEFAULT true NOT NULL,
  push_hydration BOOLEAN DEFAULT true NOT NULL,
  quiet_hours_enabled BOOLEAN DEFAULT false NOT NULL,
  quiet_hours_start TIME WITHOUT TIME ZONE DEFAULT '22:00'::time NOT NULL,
  quiet_hours_end TIME WITHOUT TIME ZONE DEFAULT '07:00'::time NOT NULL,
  mute_weekends BOOLEAN DEFAULT false NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

### 2. `push_subscriptions`
Stores VAPID and FCM push registration endpoints per device.
```sql
CREATE TABLE public.push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  platform VARCHAR(20) CHECK (platform IN ('web', 'ios', 'android', 'wearos', 'watchos')) NOT NULL,
  token TEXT UNIQUE NOT NULL, -- Endpoint URL or device token
  browser VARCHAR(50), -- Chrome, Safari, Firefox
  metadata JSONB DEFAULT '{}'::jsonb NOT NULL, -- Extra device specs
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

### 3. `notification_history` (In-App Notification Center)
Powers the web top-right dropdown, allowing users to view past alerts.
```sql
CREATE TABLE public.notification_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type VARCHAR(50) NOT NULL, -- 'break', 'badge', 'streak', 'hydration', 'pain'
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  url TEXT DEFAULT '/' NOT NULL,
  status VARCHAR(20) DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'archived')) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE
);
```

### 4. `notification_queue`
For scheduling delayed notifications (e.g. "Streak Risk" warning sent if the daily target is not reached by 4:00 PM).
```sql
CREATE TABLE public.notification_queue (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  type VARCHAR(50) NOT NULL,
  payload JSONB NOT NULL,
  scheduled_at TIMESTAMP WITH TIME ZONE NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'sent', 'failed')) NOT NULL,
  attempts INTEGER DEFAULT 0 NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);
```

---

## Phase 7 — Settings Page Gap Analysis

We identified the following UI/UX and backend gaps:

### 1. Missing Notification Types
* **Badge Unlocks:** Celebrations when a user unlocks a new badge.
* **Streak Milestones:** Reminders warning the user that their streak will expire in 2 hours.
* **Hydration Reminders:** Recurrent water drinking prompts.
* **Team Activity:** Social pushes (e.g., "Sumit started a break! Join them?").
* **Pain Improvement:** Insights on pain score drops.

### 2. Missing Delivery Channels
* Standard web pushes work, but we are missing **Email settings toggles** and **Mobile App preferences**.

### 3. Missing Controls
* **Quiet Hours:** Mute reminders during late-night or early-morning hours.
* **Weekend Mute:** Ability to turn off office break reminders on Saturdays/Sundays.
* **Test Notification Button:** Standard user-facing test button to verify delivery (different from DevTools).

---

## Phase 8 — Event Sources & Dispatch Mapping

| Event Source | Trigger Condition | Notification Type | Delivery Channels |
| :--- | :--- | :--- | :--- |
| **Scheduler** | Interval reached (e.g., 60m) | `break` | Browser Push, Smartwatch |
| **Scheduler** | Streak expiring in 2h | `streak_risk` | Push, Email, Smartwatch |
| **Badge Engine** | Criteria met (unnotified) | `badge_unlocked` | Push, In-App Alert |
| **Pain Tracker** | Pain drop > 2 points | `pain_insight` | In-App Alert, Email |
| **Hydration Tracker** | Glass due (90m interval) | `hydration` | Browser Push, Watch |
| **Team Hub** | Member challenges user | `team_invite` | In-App Alert, Push |

---

## Phase 9 — Security & Compliance Review

1. **FCM Token Rotation:** Old tokens must be automatically deleted from `push_subscriptions` when a client receives a `410 Gone` response or when a user logs out.
2. **User Opt-in Flow:** Browsers require an explicit user gesture (e.g. clicking a button/toggle) before requesting permissions. The system must never auto-prompt on page load.
3. **GDPR / Privacy:** Push payloads must **not** contain raw Personally Identifiable Information (PII) like full names, emails, or medical logs. Payloads must contain generic messages (e.g. *"Time for a posture check!"*) and URLs referencing resource IDs.

---

## Phase 10 — Recommended Implementation Order

We propose breaking down the implementation into 5 sequential phases:

```
[Phase 1: In-App Center & Database]
       |
       v
[Phase 2: FCM Push Gateway Integration]
       |
       v
[Phase 3: Email Integration via Resend]
       |
       v
[Phase 4: Mobile FCM & APNs Bridge]
       |
       v
[Phase 5: Smartwatch Companion Mirroring]
```

### Phase Details

#### Phase 1: Database Logs & In-App Notification Center
* **Description:** Create the tables `public.notifications` and `notification_preferences`, write routes for fetching/reading items, and replace the hardcoded "3" badge with a dynamic dropdown in [AppLayout.tsx](file:///Users/sumit/Documents/Posture/Test/src/components/AppLayout.tsx).
* **Complexity:** Low
* **Risk:** Low
* **Dependencies:** None

#### Phase 2: FCM Gateway (Web Push Transition)
* **Description:** Transition the backend `pushNotification.ts` service from direct local VAPID keys to Firebase Cloud Messaging (FCM). Configure FCM on the web client.
* **Complexity:** Medium
* **Risk:** Medium (Requires Firebase console credentials setup)
* **Dependencies:** Phase 1

#### Phase 3: Transactional Email Channel (Resend)
* **Description:** Integrate the `Resend` service on the Express backend, create standard email templates, and hook them up to settings preferences.
* **Complexity:** Low
* **Risk:** Low
* **Dependencies:** Phase 1

#### Phase 4: Mobile Push Bridge (iOS & Android)
* **Description:** Upload Apple Developer APNs certificates to Firebase Console. Implement push listeners in the mobile application codebase to receive FCM messages.
* **Complexity:** High
* **Risk:** Medium (Requires Apple Developer account permissions)
* **Dependencies:** Phase 2
