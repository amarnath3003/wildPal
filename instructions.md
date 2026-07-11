# WildPal — Build Instructions (phased tasks)

You are working on **WildPal**, an offline-first wilderness AI companion (Expo + React Native, Android).
The heavy architecture is DONE and the app compiles. Your job is the phases below, in order.
Read `hackathon-plan.md` first for the product vision.

## Ground rules — read carefully

1. **Do NOT touch these files** (protocol/architecture-critical; a small change can silently break the agent loop, the KV-cache optimization, or the Live WebSocket protocol):
   - `src/llm/engine.ts`, `src/llm/manager.ts` (catalog additions are OK)
   - `src/agent/AgentRuntime.ts`, `src/agent/promptBuilder.ts`, `src/agent/actionParser.ts`, `src/agent/ledger.ts`
   - `src/live/LiveSession.ts`, `src/live/audioIn.ts`, `src/live/audioOut.ts`
   - If a task seems to require changing them, STOP and flag it instead.
2. **After every task:** run `npm run typecheck` — it must stay clean.
3. **New tools** for the agent: add to `src/agent/tools/registry.ts` following the existing `ToolSpec` pattern. Keep **flat args** (string/number/boolean/string[]), keep the total tool count ≤ 12, one-line descriptions (they go into the model prompt — every word costs tokens).
4. **Styling:** use `src/theme.ts` tokens and the primitives in `src/components/ui.tsx` (Card, Label, Body, Mono, Button, Badge). Keep a dark tactical aesthetic and port the look, not the code.
5. JS-only changes need no new native build for the dev client. Only adding a native dependency does (avoid adding any).
6. **Commit after each completed phase:** `git add -A && git commit -m "phase N: <summary>"`.

## Verified build workflow (when a rebuild is needed)

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"   # system Java breaks Gradle
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
cd android; .\gradlew assembleRelease     # APK → android/app/build/outputs/apk/release/
adb install -r app/build/outputs/apk/release/app-release.apk
```
For hot-reload dev on a USB phone: `npx expo run:android`.

---

## Phase 1 — Data expansion (pure content, no logic)

**1a. First aid:** expand `src/data/firstaid.ts` to ~30 entries using
reliable survival and first-aid source material.
Keep the exact `FirstAidEntry` shape. Every entry needs good `keywords` (that's
what search matches on) and honest `redFlags`. Cover at minimum: fractures,
choking, heat stroke, frostbite, blisters, ticks/insect stings, allergic
reaction/anaphylaxis, drowning, head injury, eye injury, poisoning/bad
mushroom, lightning, altitude sickness, cramps, splinters, nosebleed.

**1b. Checklists:** expand `src/data/checklists.ts` templates (storm-prep,
day-hike, night-camp exist) with: water-crossing, wildfire-smoke, lost-reorient
("STOP" protocol), winter-day, first-aid-kit-contents.

**1c. Library content:** create `src/data/library.ts` with survival guides
(fire, shelter, water purification, navigation without GPS, signaling) as
`{ id, title, category, sections: {heading, text}[] }`. Add a "Guides" section
to `src/screens/LibraryScreen.tsx` that renders them (collapsible cards).

## Phase 2 — Screen polish (UI only)

**2a. HomeScreen** → tactical dashboard: big telemetry tiles (GPS/altitude,
heading compass rose, pressure + trend arrow, battery, daylight countdown ring
or bar, network status), model cards below, API-key card last.

**2b. EmergencyScreen:** contact add/edit/delete UI (persist via
`appStore.setContacts`), a "signal mirror" card (white screen + instructions),
whistle pattern reference card (3 blasts = distress).

**2c. MapScreen:** waypoint list drawer under the bearing card (tap → navigate,
long-press → delete via `appStore.removeWaypoint`), "mark my position" button
(`appStore.addWaypoint('Marked position', lat, lon)`).

**2d. AssistantScreen small stuff:** empty-state hint text when no mission has
run ("Try: storm is coming, get me ready"), a NEW MISSION button when phase is
finished/aborted (calls `agent.clear()`), tok/s badge on decide rows (the
`decide` ledger event has `tokensPerSecond`).

## Phase 3 — Agent & Live extras (logic, but pattern-following)

**3a. `analyze_photo` tool** (ONLY if `engine.hasVision` is true on the dev
phone — ask the human to confirm the vision spike passed): add a tool that
takes no model-provided path; it should set a flag the AssistantScreen reads to
open `expo-image-picker`, then call
`engine.generate([...], { imagePath })` with a "describe what you see,
focusing on medically or safety-relevant details" prompt, then feed the
description back as the observation. Follow the approval-free 'safe' tier.
Also add an mmproj download button to HomeScreen (`manager.downloadMmproj`).

**3b. Live Translate mode (stretch):** a toggle on AssistantScreen that
reconnects the Live session with `GEMINI_LIVE_TRANSLATE_MODEL` (already in
`src/config.ts`) and a system instruction for two-way interpretation
(English ↔ local language). Keep it one small state + reconnect.

**3c. Demo mode:** a hidden long-press on the WildPal tab that swaps the
backend in `src/agent/service.ts` for `FakeBackend(DEMO_REPLIES)` from
`src/agent/testing.ts` — used to rehearse the UI without the model. Keep the
real backend as default.

## Phase 4 — On-device test pass (human runs, you fix ONLY what breaks)

Ask the human to run each on the phone and report exact errors:
1. Install APK → Home tab → download the recommended model on Wi-Fi.
2. Mission "storm is coming and it's getting dark, get me ready" → loop finishes ≤12 steps,
   checklist + waypoint + journal created.
3. Force-kill the app mid-mission → relaunch → RESUME MISSION continues from the ledger.
4. Approve gate: deny the emergency-SMS request → agent adapts and finishes.
5. Live session (Wi-Fi + API key): voice replies audible, transcript fills, "what is this?"
   with camera works, talking over WildPal interrupts it (barge-in).
6. Airplane mode during a Live session → banner "Signal lost — switching to the on-device
   brain" → mission continues offline.

⚠ If Live audio fails, the suspects are `react-native-live-audio-stream` (mic) or
`react-native-audio-api` (playback) on RN's new architecture. Do NOT guess-fix native
audio issues — collect the exact error/logcat output and hand it to a heavy-model session.

## Phase 5 — Submission collateral

- `README.md`: pitch, architecture diagram (copy from hackathon-plan.md §2),
  track-bar mapping table (§3), setup steps (API key, Maps key, model download),
  and the demo script (§9).
- Record the backup demo video (human does this; remind them).

## Things a human must do (remind them, don't attempt)

- Put a real Google Maps Android API key in `app.json` → `expo.android.config.googleMaps.apiKey`, then re-run `npx expo prebuild --platform android` and rebuild.
- Create `.env` with `EXPO_PUBLIC_GEMINI_API_KEY=...` (or paste the key in-app on Home).
- Download the Gemma model on each phone (Home tab, needs Wi-Fi once).
- Test the Live session on a real phone (mic/camera don't exist on PC).
