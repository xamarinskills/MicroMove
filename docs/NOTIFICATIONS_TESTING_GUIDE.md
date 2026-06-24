# MicroMove Notification Testing & Architecture Guide (Dev/QA)

This guide documents the design, implementation, and manual QA validation steps for the MicroMove notification system, including sound synthesis, service worker events, and the Dev-only test controls panel.

---

## 🏗️ Notification System Architecture

MicroMove uses a hybrid notification dispatching model:

1. **System-Level Native Push Notifications:**
   - Handled via standard service worker registration and push subscription (`sw.js`).
   - Standard browser native desktop notifications trigger when push events are received from the server.
   
2. **In-App Global Presentation Layer:**
   - Rendered globally via the main layout wrapper (`AppLayout.tsx`).
   - If the app is active and open, real push notifications or local test triggers render as beautiful CSS slide-in toasts, custom modal overlays, or persistent pulsing widgets.
   - Designed to render on **whatever page or view the user is on** (Dashboard, Exercises, Schedule, etc.).

3. **Background Audio & Alert Sound Broadcast:**
   - Since service workers run in background contexts without DOM or audio capabilities, when a push event is received, `sw.js` broadcasts a `PUSH_NOTIFICATION_RECEIVED` `postMessage` to all open window clients.
   - The active client tab (running the `AppLayout` listener) intercepts this message, checks if **Sound alerts** are enabled in user settings, and plays a synthesized chime immediately.

```mermaid
sequenceDiagram
    participant SW as Service Worker (sw.js)
    participant Client as Browser Tab (AppLayout.tsx)
    participant Audio as Web Audio Context

    Note over SW: Receives Server Push Event
    SW->>SW: self.registration.showNotification()
    SW->>Client: postMessage("PUSH_NOTIFICATION_RECEIVED")
    Note over Client: Intercepts message in background/foreground
    Client->>Client: Check settings (sound_alerts === true)
    Client->>Audio: Play synthesized D5 ➔ A5 notification chime
    Client->>Client: Render Slide-In Toast Notification
```

---

## 🔊 Programmatic Sound alerts (Web Audio API)

To guarantee audio playback across all platforms without depending on external asset paths (which can fail to load or result in `404` errors in sandboxed/preview environments), MicroMove uses the browser's **Web Audio API** to synthesize alert sounds programmatically.

- **Waveform Type:** `sine`
- **Tonal Chime Sequence:**
  1. Dual-tone sequence starting at frequency **587.33 Hz** (D5 pitch) for a duration of `0.4s` at `0.15` gain.
  2. Followed at an offset of `0.15s` by frequency **880 Hz** (A5 pitch) for `0.6s` duration.
  3. Uses `exponentialRampToValueAtTime` to softly decay the envelope, preventing pops or clicks.

---

## 🛠️ Testing panel Controls (Dev/QA Mode Only)

When the development environment is active (detected via `import.meta.env.DEV || window.VITE_ENABLE_DEV_TOOLS || window.QA_MODE`), a **Notification Testing (Dev Only)** card appears at the bottom of the Notifications Settings panel.

### Inline Controls (Next to Setting Toggles)

- **Sound Alerts [Test] Button:** Plays the dual-tone chime sound to verify the system speaker works.
- **Desktop Banner Notification [Test] Button:** Requests permission and fires a native browser-level popup notification containing break preview text.
- **Floating Widget Reminder [Test] Button:** Triggers the persistent pulsing bottom-right widget (auto-dismisses in 10s).

### Testing Panel Card Buttons

| Trigger Button | Rendered Target | Expected Visual / Sound Behavior |
| :--- | :--- | :--- |
| **Test Desktop Notification** | Native Browser Popup | Asks for permissions and pops system notification bubble; triggers sound chime. |
| **Test Sound Alert** | Speaker Output | Synthesizes and plays the soft alert chime. |
| **Test Floating Widget** | Bottom-Right Widget | Overlays a pulsing neon-green stretched ball with detail text in the bottom right (remains for 10 seconds). |
| **Test Badge Unlocked** | Global Modal Overlay | Opens a full-screen blurred dark modal celebrating a badge unlock with float animation; chimes on entry. |
| **Test Streak Reminder** | Slide-In Global Toast | Slides in a top-right toast displaying a streak warning alert; chimes. |
| **Test Hydration Reminder** | Slide-In Global Toast | Slides in a top-right toast prompting the user to drink water; chimes. |
| **Test Success Modal** | Global Modal Overlay | Opens a completion modal celebrating a successful exercise; chimes on entry. |

---

## 🔍 Troubleshooting & Browser Permission Settings

If notifications or sounds do not appear during testing, verify the following configuration points:

1. **Browser Permission Reset:**
   - In your browser's URL bar, click the site settings padlock icon and check if **Notifications** are set to **Allow**.
   - If they are blocked, reset the permission and click **Test Desktop Notification** to trigger the permission prompt.
   
2. **System Focus / Do Not Disturb (DND) Mode:**
   - Ensure your operating system (macOS / Windows) does not have **Focus Mode** or **Do Not Disturb** active, which silences desktop banners.
   
3. **Autoplay Policy Restrictions:**
   - Modern browsers block tabs from playing audio until the user has interacted with the document (clicked, typed, etc.).
   - Make sure you have clicked somewhere on the MicroMove page before testing audio chimes.
