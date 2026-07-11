# WildPal Design Brief for Google Stitch

WildPal is an offline-first wilderness companion app for Android. The UI should feel like a mission console, not a chat app. It needs to support two modes on one surface:

- Online: Gemini Live with camera, mic, and real-time voice answers.
- Offline: Gemma 4 on-device agent with sensing, planning, tool use, approvals, and resume-from-ledger behavior.

The design should make the handoff between those two brains feel obvious, trustworthy, and dramatic.

## Product Goals

- Help a user survive and navigate in the wild with minimal taps.
- Keep the app usable when signal is lost, battery is low, or tiles do not load.
- Show live sensor state at all times.
- Make emergency actions fast, high contrast, and hard to miss.
- Make the offline agent feel active, deliberate, and understandable through a visible timeline.

## Visual Direction

### Tone

- Modern tactical.
- Wilderness-aware.
- Calm under pressure.
- Functional first, cinematic second.

### Avoid

- Generic SaaS blue.
- Purple gradients.
- Chat bubble centric layouts.
- Soft, playful, consumer-social styling.
- Heavy glassmorphism.

### Palette

Use a dark forest base with strong utility accents.

- Background: `#0b0f0c`
- Surface: `#121a14`
- Surface 2: `#18231b`
- Border: `#243528`
- Primary text: `#e8f0e9`
- Secondary text: `#8fa697`
- WildPal green: `#5dd97c`
- Dim green: `#2c5e3b`
- Amber: `#e8b04b`
- Red: `#e35d5d`
- Blue: `#5da9e3`

Use color semantically:

- Green for online, healthy, ready, success.
- Blue for connected cloud mode.
- Amber for recovery, repair, caution, waiting for user.
- Red for emergency, SOS, red flags, danger.

### Typography

- Headings: compact, strong sans serif.
- Body: readable sans serif.
- Telemetry, logs, coordinates, tool output: monospace.

Type should feel dense and practical, not airy or editorial.

### Shape and Texture

- Rounded but not bubbly.
- Medium radius cards.
- Thin borders and subtle shadow depth.
- Add faint topographic contour lines, grid hints, or map-like texture in backgrounds.
- Use small glowing indicators for live states, not big decorative effects.

### Motion

- Keep motion restrained and functional.
- Use slide, fade, and pulse for state changes.
- Use a stronger transition for connectivity handoff.
- Use an urgent strobe effect only on the Emergency screen.

## App Structure

Create a bottom tab shell with five screens:

1. Home
2. Assistant
3. Map
4. Emergency
5. Library

The app should not include a traditional onboarding flow. Keep the first launch simple and operational.

## Global UI Patterns

### Top Status Strip

A persistent compact strip near the top or inside the shell that shows:

- Connectivity state: Online, Offline, Handoff in progress.
- Battery percentage.
- GPS fix state.
- Daylight remaining.
- Optional mission label.

Use a chip-based layout so the user can read the environment in one glance.

### Mission Ledger

The core interaction model is a timeline of events.

Event types:

- Mission start
- Environment snapshot
- Decide step
- Tool result
- Repair attempt
- Approval request
- Approval result
- User reply
- Finish

Render these as stacked timeline cards with icons, timestamps, and color-coded severity.

### Brain State Indicator

The Assistant screen must clearly show which brain is active:

- Gemini Live when online.
- Gemma 4 when offline.

Use a prominent pill or split card with the label:

- `LIVE`
- `OFFLINE`
- `SWITCHING`

Include a short explanation line like:

- `Camera and voice active`
- `Working from local mission state`
- `Signal lost, resuming offline`

## Screen Definitions

### 1. Home Screen

Purpose: give the user a fast operational overview.

Layout:

- Hero status card at the top.
- A compact mission summary card.
- Telemetry strip with GPS, battery, heading, pressure, daylight.
- Quick actions row.
- Recent timeline entries.

Content:

- Current mode.
- Current mission title.
- Signal quality.
- Nearby waypoint count.
- Emergency readiness.

Quick actions:

- Start mission
- Open assistant
- Show map
- SOS

Visual feel:

- Most important screen for situational awareness.
- Slightly more dashboard-like than the others.

### 2. Assistant Screen

Purpose: the main interaction surface for both online and offline brains.

Layout:

- Large brain state card.
- Camera preview area when live mode is active.
- Voice waveform and mic state.
- Assistant response area.
- Mission ledger timeline below.
- Approval cards when the agent needs human confirmation.

Online state:

- Show a live camera frame card.
- Show a voice input indicator.
- Show transcribed user intent or live answer text.
- Show the active Gemini Live badge.

Offline state:

- Replace camera focus with the agent timeline.
- Show the current agent step:
  - SENSE
  - DECIDE
  - ACT
  - CHECK
- Show tool calls as compact log rows.
- Show repair attempts in amber.
- Show finish or next action in green.

Important UI moments:

- Hand-off banner when connectivity changes.
- Resume banner when returning to a saved ledger.
- Approval card for guarded actions like SOS or emergency SMS.

### 3. Map Screen

Purpose: navigation and waypoint management.

Layout:

- Map viewport or map placeholder.
- Bearing card with compass direction.
- Waypoint list.
- Route summary and distance.
- Offline fallback panel.

Offline fallback design:

- If map tiles are unavailable, the app should still show:
  - Compass bearing.
  - Straight-line direction.
  - Next waypoint name.
  - Distance estimate.

Waypoint interaction:

- Add waypoint.
- Set active waypoint.
- Mark arrived.
- Show agent-created waypoint markers differently from user-created ones.

### 4. Emergency Screen

Purpose: the fastest, clearest, most high-stakes screen.

Layout:

- Very large SOS button.
- Strobe toggle.
- Siren toggle.
- Emergency contacts cards.
- Compose SMS preview.
- Approval gate for sending messages.

Visual language:

- Strong red accents.
- High contrast.
- Minimal clutter.
- Immediate hierarchy.

Behavior:

- Always keep the SOS action visible.
- Draft messages should be editable before sending.
- Require explicit human approval for guarded actions.
- Show a clear denial state that the agent can adapt to.

### 5. Library Screen

Purpose: offline knowledge access.

Layout:

- Search bar.
- Category chips.
- Result list.
- Detail view for selected topic.

Categories:

- First aid
- Shelter
- Water
- Fire
- Navigation
- Signals
- Animals

Design:

- Make it feel like an indexed field guide.
- Keep each item compact, scannable, and readable offline.
- Search results should look utility-first, not content-feed-like.

## Core Components

Create these reusable components for the app:

- `BottomNav`
- `StatusChip`
- `TelemetryStrip`
- `MissionCard`
- `TimelineEntry`
- `ApprovalCard`
- `BrainStateCard`
- `CameraPreviewCard`
- `VoiceWaveform`
- `QuickActionButton`
- `WaypointCard`
- `CompassBearingCard`
- `EmergencyActionCard`
- `SearchBar`
- `CategoryChip`
- `OfflineFallbackCard`

## States To Design

Include visual states for:

- Online
- Offline
- Switching from online to offline
- Switching from offline to online
- No camera permission
- No microphone permission
- No location permission
- No GPS fix
- Low battery
- Approval pending
- Approval denied
- Tool failure
- JSON repair attempt
- Resume after app restart
- Empty library search

These states should feel intentional, not like errors in the app.

## Content Style

Copy should be short and operational.

Good examples:

- `Signal lost, switching to local brain.`
- `Mission resumed from ledger.`
- `Approval needed before sending SOS SMS.`
- `No map tiles cached. Bearing card stays available.`
- `Repair attempt 1 of 2.`

Avoid:

- Long paragraphs.
- Marketing language.
- Casual chatty phrasing.
- Overexplaining obvious state.

## Interaction Rules

- Favor one-tap actions.
- Keep the current mission visible while navigating other tabs.
- Never hide the emergency action behind menus.
- Preserve the mission ledger across navigation.
- Make connectivity changes feel like a first-class product event.
- The assistant should feel like it is acting, not merely chatting.

## Responsive Layout

Design primarily for Android phones in portrait.

- Use full-width cards.
- Allow content to stack vertically.
- Keep key controls reachable with one thumb.
- Avoid tiny touch targets.

Secondary tablet behavior can be simple scaling and wider card columns, but phone is the priority.

## Data and Visual Hierarchy

Each screen should prioritize these kinds of information:

- Home: status first, mission second, logs third.
- Assistant: brain state first, interaction second, timeline third.
- Map: navigation first, waypoints second, fallback third.
- Emergency: SOS first, contacts second, draft preview third.
- Library: search first, categories second, results third.

## Suggested Empty State Text

- Home empty: `No active mission. Start one when ready.`
- Assistant offline empty: `Local brain waiting for mission.`
- Map empty: `No waypoint selected yet.`
- Emergency empty: `Add emergency contacts to enable quick actions.`
- Library empty: `Search first aid, shelter, water, fire, or navigation.`

## Build Notes For Stitch

When generating the frontend:

- Use a dark tactical visual system.
- Build a native-feeling mobile app, not a web dashboard.
- Keep the Assistant screen as the centerpiece.
- Make the timeline visible and interactive.
- Make the emergency flow prominent and serious.
- Do not add unnecessary settings, onboarding, or social features.
- Do not include a generic chat history UI.

## One-Sentence Product Summary

WildPal is a wilderness companion app that stays useful when signal disappears by switching from a live cloud assistant to a local on-device agent without breaking the mission flow.
