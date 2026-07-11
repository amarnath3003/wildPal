# WildPal — Hackathon Plan v3 (BUILD phase)

**Tracks:**
1. **Problem Statement 1 — Real-Time Multimodal Interaction** (Gemini Live API, `gemini-3.1-flash-live-preview`)
2. **Special Prize — Best Use of Gemma 4** (E2B on-device, local-first agent)

**Status:** Building now. Feasibility is done (see §8 — everything Gemma-side is measured on real hardware). This plan is the product spec.

---

## 1. The product

**WildPal — the wilderness companion that degrades gracefully.**

An offline-first wilderness AI assistant for Android. When you have signal, **Gemini Live** is your eyes and ears — you talk to it hands-free while pointing the camera ("what mushroom is this, is it edible?"), it answers in real time with voice. When signal drops — the *normal* state in the wild — WildPal hands the mission ledger to an **on-device Gemma 4 agent** that keeps sensing, planning, and acting, fully offline.

One surface, two brains, seamless handoff. The handoff of live mission state between cloud and on-device is the never-been-built beat that hits both track bars at once.

**Feature set (all on-device data, no server of ours):**
- **Assistant** — one screen, brain auto-selected by connectivity:
  - ONLINE → Gemini Live session: streaming mic audio + live camera frames, voice replies, barge-in interruption. Ask about anything you point the camera at.
  - OFFLINE → Gemma 4 mission agent: sense → decide → validate → act → check loop with autonomous tool calling (waypoints, checklists, logs, first-aid lookup, SOS drafting).
- **Sensor-aware context** — GPS, heading (magnetometer), altitude, barometer trend, battery, network state, daylight-remaining (NOAA formula). Injected into BOTH brains (Live session gets it as context; Gemma gets it via `get_environment`).
- **Maps & navigation** — Google Maps (react-native-maps), waypoint markers the *agent* can set autonomously, straight-line polyline, plus an always-offline compass bearing card (guaranteed navigator when tiles aren't cached).
- **Emergency** — SOS screen strobe, siren (synthesized, no asset), emergency contacts, pre-filled SMS compose. Agent can *draft* SOS/SMS but a human approval gate always sits in front (deferral boundary for the Gemma track bar).
- **Offline library** — first-aid, checklists, survival content seeded from `apex-survival`'s data, searchable by the agent via keyword scoring.

## 2. Architecture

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

- **Shared ledger** is the handoff: Live session events and Gemma agent transitions append to the same persisted mission ledger. Signal drop mid-mission → Gemma resumes from the ledger. Kill the app → resume banner.
- **Repo layout** (`wildPal/`, fresh Expo app):

```
src/
  config.ts              gemini key (EXPO_PUBLIC_GEMINI_API_KEY / paste-in), model ids
  theme.ts               dark tactical theme (apex-survival aesthetic)
  llm/                   engine.ts · catalog.ts · manager.ts · modelSelect.ts (RAM→quant)
  agent/                 AgentRuntime.ts (state machine) · promptBuilder.ts (append-only)
                         actionParser.ts (extract JSON, repair, validate) · ledger.ts · types.ts
  agent/tools/           registry.ts — {name, description, args, safetyTier, execute}
                         sense.ts: get_environment · get_waypoints · read_checklist · search_firstaid
                         act.ts:   add_checklist_items · set_waypoint · start_navigation · write_log
                         guarded.ts: activate_sos · draft_emergency_sms   (HUMAN_APPROVAL)
                         meta.ts:  ask_user · finish
  live/                  LiveSession.ts (raw WS BidiGenerateContent) · audioIn.ts (mic PCM16 16k)
                         audioOut.ts (24k PCM playback, react-native-audio-api) · useLive.ts
  hooks/                 useEnvironment · useAgent · useConnectivity
  state/                 appStore.ts — waypoints/checklists/journal/contacts, AsyncStorage
  data/                  firstaid.ts · checklists.ts · library.ts · seeds.ts (from apex-survival)
  screens/               HomeScreen (telemetry dashboard) · AssistantScreen (both brains)
                         MapScreen · EmergencyScreen · LibraryScreen
  components/            BottomNav · TelemetryStrip · ApprovalCard · TimelineEntry · ...
App.tsx                  custom tab shell (no nav lib — fewer native deps)
```

- **Action format** (Gemma decide turn): `{"thought":"...","action":"tool_name","args":{...},"confidence":0.0-1.0}`, temp 0.2, ~120 output tokens max.
- Key agent behaviors: malformed JSON → repair re-prompt (≤2) → defer · tool failure becomes an observation the model replans around · approval denial = observation, not exception · hard-coded red-flag escalation independent of model output · max 12 iterations · battery guard · every transition persisted.

## 3. Track-bar mapping (goes in the submission)

| Bar | Where it's shown |
|---|---|
| PS1: real-time, not a chatbox | Live voice+camera ("what mushroom is this?") with barge-in; sensor context streamed into the session; doesn't work typed into a chatbox |
| PS1: decisions a chat UI never makes | Connectivity handoff mid-conversation; camera-noticed observations; interruption handling |
| Gemma: not a straight arrow | Visible SENSE→DECIDE→ACT→CHECK timeline; replans on tool failure |
| Gemma: local error recovery | JSON repair re-prompts, tool-failure replanning — amber timeline entries |
| Gemma: local state | Append-only ledger persisted every transition; kill-and-resume demo |
| Gemma: human deferral | Approval gates on SOS/SMS; deny-and-adapt; hard-coded red flags |
| Gemma: best use of E2B/E4B | RAM-tier auto quant select (QAT Q2 for 6 GB, Q4 for 8 GB+, E4B for 12 GB+); on-device JSON function calling |

## 4. Devices & models

| Role | Device | Model |
|---|---|---|
| Dev (in hand) | OnePlus 5T (SD835, 6 GB) | E2B QAT UD-Q2_K_XL (2.19 GB) — proven 4.7 tok/s |
| Demo (to source) | ~2021+ phone, SD 7/8-series, 8 GB+ | E2B Q4_K_M (2.9 GB) |
| Stretch | 12 GB+ device | E4B Q4_K_M (4.6 GB) |

`modelSelect.ts` picks by total RAM at startup. No smaller Gemma 4 exists than the 2.19 GB QAT build.

## 5. Performance rules (hard requirements, from measured 4.7 tok/s)

1. Decide turns ≤ ~120 output tokens.
2. Prompts append-only (mission + tool docs + ledger) → KV prefix cache reuse. Never rewrite earlier prompt content mid-mission.
3. Ledger compaction beyond ~8 entries (plain code).
4. Stream the `thought` field live into the timeline.
5. Demo missions scripted at 3–5 loop iterations.
6. ≤10 tools, flat args.

## 6. Gemini Live layer (PS1)

- **Model:** `gemini-3.1-flash-live-preview` via raw WebSocket (`BidiGenerateContent`), API key auth. (Live Translate `gemini-3.5-live-translate-preview` is a stretch beat: talking to a local/rescuer across languages.)
- **Audio in:** `react-native-live-audio-stream`, 16 kHz PCM16 mono chunks → `realtimeInput.audio`.
- **Audio out:** 24 kHz PCM streamed into `react-native-audio-api` buffer playback (also used to synthesize the SOS siren — one lib, two jobs).
- **Video:** `expo-camera` capture ~1 fps, ~768 px JPEG base64 → `realtimeInput.video`.
- **Context:** sensor snapshot + active mission ledger summary sent as session context; on disconnect, Live transcript highlights append to the ledger so Gemma inherits the conversation.
- **Barge-in:** server VAD interruption (default) — stop local playback on `interrupted` signal.
- ⚠️ This is the one unproven layer (everything Gemma-side is measured). It gets built early and tested on the 5T over Wi-Fi immediately.

## 7. Build order (we are here)

1. ✅ Plan v3 agreed.
2. **Scaffold** `wildPal` Expo app: package.json, app.json (permissions: camera, mic, location; llama.rn plugin; maps key slot), tsconfig.
3. **Port LLM layer** from gemma4-test (engine/catalog/manager) + modelSelect + mmproj-ready catalog entries.
4. **Agent core** — runtime, prompt builder, parser, ledger. Pure TS, testable with a fake backend.
5. **Tools + sensors** — registry, sense/act/guarded/meta; useEnvironment (expo-location/sensors/battery).
6. **Offline data** — firstaid/checklists/library/seeds (adapted from apex-survival).
7. **Screens + shell** — Home, Assistant (timeline + approval cards + resume banner), Map, Emergency, Library.
8. **Live layer** — LiveSession, audio in/out, camera frames, connectivity watcher, handoff.
9. **Compile** — `tsc --noEmit`, `expo prebuild`, `gradlew assembleRelease`, install on 5T.
10. On-device pass: model download, mission run, Live session (needs `EXPO_PUBLIC_GEMINI_API_KEY` + Maps key).

Build workflow (verified on this PC):
```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx expo prebuild --platform android --no-install
cd android; .\gradlew assembleRelease    # APK → app/build/outputs/apk/release/
```
`reactNativeArchitectures=arm64-v8a` · `n_threads: 4` · Android = CPU.

## 8. Ground truth (measured 2026-07-10, `owai_demo/gemma4-test`)

Gemma 4 E2B QAT UD-Q2_K_XL (2.19 GB) runs via llama.rn 0.12.5 on OnePlus 5T at **4.7 tok/s**; standalone release APK builds on this PC (first build ~10 min, incremental ~50 s); download→validate→load→generate fully offline; llama.cpp registers `LLM_ARCH_GEMMA4`; E2B vision mmproj exists (986 MB, untested). iOS parked (needs $99 Apple account).

**Reference code:** `owai_demo/gemma4-test/` (engine/manager/catalog — proven) · `owai_demo/owai-chat/` (mmproj multimodal pattern, theme) · `owai_demo/apex-survival/` (feature set, tactical UI design, sensor hooks, library/first-aid data — Capacitor web app, port patterns not code).

## 9. Demo script (~3 min)

1. **Act 1 — online.** Open Assistant, go Live: point camera at a plant/mushroom — "is this edible?" — real-time voice answer; interrupt it mid-sentence (barge-in). Sensor strip visible the whole time.
2. **The moment.** Start mission ("storm's coming — get me ready"), then kill the signal (airplane mode, visibly). Banner: *"Signal lost — switching to on-device brain."*
3. **Act 2 — offline.** Gemma 4 continues the mission: senses environment → builds shelter checklist → sets waypoint + bearing nav → logs journal → requests SOS-SMS approval → **deny** → adapts and finishes. Timeline shows an amber JSON-repair/tool-recovery entry: *"that's a loop, not an arrow."*
4. **Kill-and-resume.** Force-kill mid-mission → relaunch → resume banner → continues from ledger.
5. *(If vision shipped)* "I got bitten — look at this" → photo → Gemma VLM → first-aid red flag → escalation card.

## 10. Cut list — do not build

Turn-by-turn routing · custom tile caching (GMaps cache + bearing card is the story) · chat history UI · settings/onboarding beyond an API-key field · iOS · encryption · weather APIs (barometer trend + daylight formula is the offline weather story) · Gemma audio-input (llama.cpp E4B audio is broken; voice offline = out of scope).

## 11. Risks

| Risk | Mitigation |
|---|---|
| Live audio streaming libs misbehave in RN | Built first among the new work; fallback = half-duplex (tap-to-talk, text+TTS out) which still shows camera+voice; worst case Live demo runs text-in/audio-out |
| Demo phone not sourced | Works on 5T (slower); scripted 2–3 iteration mission; backup screen-recording |
| Q2 JSON discipline poor | Repair loop absorbs + is a visible feature; demo phone runs Q4 |
| GMaps tiles blank offline | Pan the demo region while online just before; bearing card is the guaranteed fallback and the agent narrates the switch |
| Venue network flaky for Live | Phone hotspot fallback; offline act is the finale anyway — the story survives |
