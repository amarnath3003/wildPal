# WildPal — Hackathon README

WildPal is an offline-first wilderness companion for Android. It is built to prove two things at once: real-time multimodal interaction when signal is available, and a local-first Gemma 4 agent that keeps working when the network disappears.

The product has one surface and two brains:

- **Gemini Live online** for hands-free camera + voice interaction.
- **Gemma 4 offline** for sensing, planning, tool use, approvals, and resume-from-ledger behavior.

Built for these hackathon goals:

1. **Problem Statement 1 — Real-Time Multimodal Interaction** using Gemini Live API (`gemini-3.1-flash-live-preview`).
2. **Special Prize — Best Use of Gemma 4** using an on-device, local-first agent.

## What WildPal Does

- Shows live sensor state at all times: GPS, heading, altitude, pressure trend, battery, network, and daylight remaining.
- Switches between an online Gemini Live session and an offline Gemma 4 mission agent automatically.
- Keeps a shared mission ledger so the offline agent can resume from the exact state the live session left behind.
- Supports maps, waypoints, emergency actions, first-aid lookup, and survival checklists.
- Keeps everything local on-device except the Gemini Live connection and the optional API keys.

## Architecture

```text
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

The shared ledger is the handoff. Live session events and Gemma agent transitions append to the same persisted timeline, so signal loss or app restarts do not break the mission.

## Track Mapping

| Hackathon bar | Where WildPal shows it |
|---|---|
| PS1: real-time, not a chatbox | Live voice + camera with barge-in and sensor context streamed into the session |
| PS1: decisions a chat UI never makes | Connectivity handoff mid-conversation and camera-noticed observations |
| Gemma: not a straight arrow | Visible SENSE → DECIDE → ACT → CHECK timeline with replans on tool failure |
| Gemma: local error recovery | JSON repair re-prompts and tool-failure recovery in amber timeline entries |
| Gemma: local state | Append-only ledger persisted every transition, including kill-and-resume |
| Gemma: human deferral | Approval gates on SOS and emergency SMS requests |
| Gemma: best use of E2B/E4B | RAM-tier model selection and on-device JSON function calling |

## Setup

1. Install dependencies.

```powershell
npm install
```

2. Add a Gemini API key for the Live layer.

Create a `.env` file with `EXPO_PUBLIC_GEMINI_API_KEY=...`, or paste the key in the app on the Home tab.

3. Add a Google Maps Android API key.

Put it in `app.json` under `expo.android.config.googleMaps.apiKey`, then re-run prebuild.

4. Download the Gemma model on-device.

Open the app on a phone, go to Home, and download the recommended model once on Wi-Fi. The model tier is chosen from device RAM.

5. Build the Android release APK.

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npx expo prebuild --platform android --no-install
cd android; .\gradlew assembleRelease
```

The APK ends up at `android/app/build/outputs/apk/release/`.

## Demo Script

1. Start online in Assistant, point the camera at a plant or mushroom, and ask what it is. Interrupt the answer mid-sentence to show barge-in.
2. Start a mission like “storm’s coming, get me ready,” then switch to airplane mode to show the handoff banner.
3. Watch Gemma continue offline: sense the environment, build a checklist, set a waypoint, log the journal, and request approval for an emergency action.
4. Deny the approval request and show the agent adapt and finish.
5. Kill the app mid-mission and relaunch it to demonstrate resume-from-ledger.

If you need a dry run without the model, the app includes a demo mode for rehearsing the UI flow.

## Measured Ground Truth

Gemma 4 E2B QAT UD-Q2_K_XL (2.19 GB) runs via llama.rn on a OnePlus 5T (SD835, 6 GB RAM) at about 4.7 tok/s. Release APK builds locally, and the offline download → validate → load → generate path works end to end.

## What Is Intentionally Cut

Turn-by-turn routing, custom tile caching, chat history UI, iOS, encryption, weather APIs, and offline audio input are out of scope for this build.
