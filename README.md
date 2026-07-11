# WildPal — the wilderness companion that degrades gracefully

An offline-first wilderness AI assistant for Android. When you have signal,
**Gemini Live** is your eyes and ears — talk to it hands-free while pointing
the camera ("what mushroom is this, is it edible?") and it answers in real
time with voice. When signal drops — the *normal* state in the wild — WildPal
hands the mission ledger to an **on-device Gemma 4 agent** that keeps sensing,
planning, and acting, fully offline.

One surface, two brains, seamless handoff.

Built for:
1. **Problem Statement 1 — Real-Time Multimodal Interaction** (Gemini Live API, `gemini-3.1-flash-live-preview`)
2. **Special Prize — Best Use of Gemma 4** (E2B, on-device, local-first agent)

## Feature set (all on-device data, no server of ours)

- **Assistant** — one screen, brain auto-selected by connectivity:
  - **ONLINE** → Gemini Live session: streaming mic audio + live camera frames, voice replies, barge-in interruption. Point the camera at anything and ask about it. A Live Translate mode does two-way voice interpretation.
  - **OFFLINE** → Gemma 4 mission agent: sense → decide → validate → act → check loop with autonomous tool calling (waypoints, checklists, logs, first-aid lookup, SOS drafting).
- **Sensor-aware context** — GPS, heading (magnetometer), altitude, barometer trend, battery, network state, daylight-remaining (NOAA formula). Injected into both brains.
- **Maps & navigation** — Google Maps waypoint markers the agent can set autonomously, straight-line polyline, plus an always-offline compass bearing card.
- **Emergency** — SOS screen strobe + synthesized siren, editable emergency contacts, signal-mirror mode, whistle-code reference, pre-filled SMS compose. The agent can *draft* SOS/SMS but a human approval gate always sits in front.
- **Offline library** — 34-entry first-aid database, mission checklists, and five survival guides (fire, shelter, water, navigation, signaling), all searchable/browsable with no signal.

## Architecture

```
                    ┌──────────── connectivity watcher ────────────┐
                    ▼                                              ▼
            ONLINE: Gemini Live                        OFFLINE: Gemma 4 E2B (llama.rn)
      WS: audio 16k PCM up / 24k PCM down          MISSION → SENSE → DECIDE → VALIDATE
      camera JPEG frames ~1fps                        → ACT → CHECK → (REPLAN | finish)
      sensor context via session update                bad JSON → repair ≤2 → defer
                    │                                  guarded tool → APPROVAL GATE
                    └────────► shared mission ledger ◄─────────────┘
                        (AsyncStorage, append-only, survives kill → RESUME)
```

The **shared ledger** is the handoff: Live session events and Gemma agent
transitions append to the same persisted mission ledger. Signal drop
mid-mission → Gemma resumes from the ledger. Kill the app → resume banner.

```
src/
  config.ts              gemini key, model ids, agent hard limits
  theme.ts                dark tactical theme
  llm/                    engine.ts · catalog.ts · manager.ts · modelSelect.ts (RAM→quant)
  agent/                  AgentRuntime.ts (state machine) · promptBuilder.ts (append-only)
                          actionParser.ts (extract JSON, repair, validate) · ledger.ts · service.ts
  agent/tools/            registry.ts — sense/act/guarded/meta tools (≤12, flat args)
  live/                   LiveSession.ts (raw WS BidiGenerateContent) · audioIn.ts / audioOut.ts
  hooks/                  useEnvironment · useAgent · useLive
  state/                  appStore.ts — waypoints/checklists/journal/contacts, AsyncStorage
  data/                   firstaid.ts · checklists.ts · library.ts
  screens/                HomeScreen · AssistantScreen · MapScreen · EmergencyScreen · LibraryScreen
  components/             TelemetryStrip · Timeline · ui.tsx
App.tsx                   custom tab shell (no nav lib — fewer native deps)
```

## Track-bar mapping

| Bar | Where it's shown |
|---|---|
| PS1: real-time, not a chatbox | Live voice+camera ("what mushroom is this?") with barge-in; sensor context streamed into the session; doesn't work typed into a chatbox |
| PS1: decisions a chat UI never makes | Connectivity handoff mid-conversation; camera-noticed observations; interruption handling |
| Gemma: not a straight arrow | Visible SENSE→DECIDE→ACT→CHECK timeline; replans on tool failure |
| Gemma: local error recovery | JSON repair re-prompts, tool-failure replanning — amber timeline entries |
| Gemma: local state | Append-only ledger persisted every transition; kill-and-resume demo |
| Gemma: human deferral | Approval gates on SOS/SMS; deny-and-adapt; hard-coded red flags |
| Gemma: best use of E2B/E4B | RAM-tier auto quant select (QAT Q2 for 6 GB, Q4 for 8 GB+, E4B for 12 GB+); on-device JSON function calling |

## Setup

### 1. Install dependencies

```powershell
npm install
```

### 2. Gemini API key (for the Live layer)

Get a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey), then either:

- copy `.env.example` to `.env` and set `EXPO_PUBLIC_GEMINI_API_KEY=...`, **or**
- paste it in-app on the Home tab (stored in AsyncStorage, no rebuild needed).

### 3. Google Maps API key (for the Map tab)

Put a Google Maps Android API key in `app.json` →
`expo.android.config.googleMaps.apiKey`, then re-run prebuild (step 5).

### 4. Download the Gemma model (on-device, per phone)

Open the app → Home tab → **DOWNLOAD RECOMMENDED** (needs Wi-Fi once). The
model tier is auto-selected from device RAM — see `src/llm/modelSelect.ts`.

### 5. Build & install

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx expo prebuild --platform android --no-install
cd android; .\gradlew assembleRelease
adb install -r app/build/outputs/apk/release/app-release.apk
```

For hot-reload dev on a USB phone: `npx expo run:android`.

## Demo script (~3 min)

1. **Act 1 — online.** Open Assistant, go Live: point the camera at a
   plant/mushroom — "is this edible?" — real-time voice answer; interrupt it
   mid-sentence (barge-in). Sensor strip visible the whole time.
2. **The moment.** Start a mission ("storm's coming — get me ready"), then
   kill the signal (airplane mode, visibly). Banner: *"Signal lost —
   switching to on-device brain."*
3. **Act 2 — offline.** Gemma 4 continues the mission: senses environment →
   builds a shelter checklist → sets a waypoint + bearing nav → logs the
   journal → requests SOS-SMS approval → **deny** → adapts and finishes.
   Timeline shows an amber JSON-repair/tool-recovery entry: *"that's a loop,
   not an arrow."*
4. **Kill-and-resume.** Force-kill the app mid-mission → relaunch → resume
   banner → continues from the ledger.
5. *(If vision shipped)* "I got bitten — look at this" → photo → Gemma VLM →
   first-aid red flag → escalation card.

No model on hand or want a dry run first? Long-press the **WP** center tab
for ~1 second to flip on **DEMO MODE** — the mission runs a scripted script
(including a JSON-repair beat) with no model download required, so the
timeline UI can be rehearsed cold. Long-press again to turn it off.

## What's cut, on purpose

Turn-by-turn routing · custom tile caching (Google Maps cache + the offline
bearing card is the navigation story) · chat history UI · settings/onboarding
beyond an API-key field · iOS · encryption · weather APIs (barometer trend +
daylight formula is the offline weather story) · Gemma audio-input (voice
offline is out of scope for this build).

## Ground truth (measured)

Gemma 4 E2B QAT UD-Q2_K_XL (2.19 GB) runs via llama.rn on a OnePlus 5T (SD835,
6 GB RAM) at **4.7 tok/s**; release APK builds locally (first build ~10 min,
incremental ~50 s); download → validate → load → generate fully offline.
