// Builds the decide-turn message list. Append-only across a mission (plan
// §5.2): system prompt and earlier turns are byte-stable so llama.cpp's KV
// prefix cache only processes the newest observation. Compaction (ledger.ts)
// is chunked so it invalidates the cache rarely, not per turn.
import type { ChatMessage, EnvironmentSnapshot, LedgerEvent, ToolSpec } from './types';
import type { PersistedMission } from './ledger';

export function buildSystemPrompt(tools: ToolSpec[]): string {
  const toolDocs = tools
    .map(t => {
      const args = Object.entries(t.args)
        .map(([name, doc]) => `${name}: ${doc}`)
        .join('; ');
      const gate = t.safetyTier === 'human_approval' ? ' [REQUIRES USER APPROVAL]' : '';
      return `- ${t.name}(${args || 'no args'})${gate} — ${t.description}`;
    })
    .join('\n');

  return [
    'You are WildPal, an offline wilderness survival agent running fully on-device.',
    'You accomplish the mission step by step by calling exactly one tool per turn.',
    '',
    'TOOLS:',
    toolDocs,
    '',
    'EVERY reply must be ONLY one JSON object, nothing else:',
    '{"thought":"one short sentence of reasoning","action":"tool_name","args":{...},"confidence":0.0-1.0}',
    '',
    'RULES:',
    '- One tool per turn. Use flat args exactly as documented.',
    '- OBSERVATION messages are tool results. A FAILED observation is information: adapt and try another way, do not repeat the identical call.',
    '- If the user denies an approval, respect it and adapt the plan.',
    '- If you are unsure what the user wants, use ask_user.',
    '- Prefer few, decisive steps. When the mission is accomplished, call finish with a short summary.',
    '',
    'Example turn:',
    '{"thought":"Storm prep needs a shelter checklist first.","action":"add_checklist_items","args":{"checklist":"storm","items":["collect water","secure tarp"]},"confidence":0.9}',
  ].join('\n');
}

export function formatEnv(env: EnvironmentSnapshot): string {
  const lines: string[] = [];
  if (env.gps) {
    lines.push(
      `GPS: ${env.gps.lat.toFixed(5)}, ${env.gps.lon.toFixed(5)}` +
        (env.gps.altitudeM != null ? ` alt ${Math.round(env.gps.altitudeM)}m` : '')
    );
  } else {
    lines.push('GPS: unavailable');
  }
  lines.push(`Heading: ${env.headingDeg != null ? Math.round(env.headingDeg) + '°' : 'unavailable'}`);
  lines.push(
    env.pressureHpa != null
      ? `Pressure: ${env.pressureHpa.toFixed(1)} hPa (${env.pressureTrend})`
      : 'Pressure: unavailable (no barometer)'
  );
  lines.push(
    `Battery: ${env.batteryPct != null ? Math.round(env.batteryPct) + '%' : 'unknown'}${env.charging ? ' (charging)' : ''}`
  );
  lines.push(`Network: ${env.online ? 'online' : 'OFFLINE'}`);
  if (env.daylight) {
    lines.push(
      env.daylight.minutesToSunset > 0
        ? `Daylight: ~${Math.round(env.daylight.minutesToSunset)} min to sunset`
        : 'Daylight: after sunset (dark)'
    );
  }
  return lines.join('\n');
}

/**
 * Render the ledger into the alternating assistant/user turn structure:
 *   system
 *   user: MISSION + initial ENVIRONMENT (+ compacted summary + handoff)
 *   assistant: action JSON        (each decide)
 *   user: OBSERVATION / feedback  (each result)
 */
export function buildMessages(
  state: PersistedMission,
  systemPrompt: string
): ChatMessage[] {
  const messages: ChatMessage[] = [{ role: 'system', text: systemPrompt }];

  const opening: string[] = [`MISSION: ${state.mission ?? ''}`];
  if (state.compactedSummary) {
    opening.push('', 'EARLIER PROGRESS (summarized):', state.compactedSummary);
  }

  let openingDone = false;
  const pushUser = (text: string) => {
    const last = messages[messages.length - 1];
    if (last.role === 'user') last.text += '\n\n' + text;
    else messages.push({ role: 'user', text });
  };

  for (const event of state.events) {
    switch (event.type) {
      case 'mission':
        break; // already in the opening
      case 'handoff':
        opening.push('', `CONTEXT FROM THE ONLINE SESSION: ${event.summary}`);
        break;
      case 'env':
        if (!openingDone) {
          opening.push('', 'ENVIRONMENT:', event.text);
          openingDone = true;
          messages.push({ role: 'user', text: opening.join('\n') });
        } else {
          pushUser(`ENVIRONMENT UPDATE:\n${event.text}`);
        }
        break;
      case 'decide':
        if (!openingDone) {
          openingDone = true;
          messages.push({ role: 'user', text: opening.join('\n') });
        }
        messages.push({ role: 'assistant', text: JSON.stringify(event.action) });
        break;
      case 'observation':
        pushUser(`OBSERVATION (${event.tool}${event.ok ? '' : ' FAILED'}): ${event.text}`);
        break;
      case 'repair':
        pushUser(
          `Your last reply was not a valid action (${event.error}). Reply with ONLY the JSON object in the required format.`
        );
        break;
      case 'approval_request':
        break; // resolved by approval_result
      case 'approval_result':
        pushUser(
          event.approved
            ? `OBSERVATION (approval): user APPROVED ${event.tool}.`
            : `OBSERVATION (approval): user DENIED ${event.tool}. Adapt the plan without it.`
        );
        break;
      case 'ask_user':
        break; // resolved by user_reply
      case 'user_reply':
        pushUser(`USER: ${event.text}`);
        break;
      case 'note':
        if (event.severity !== 'info') pushUser(`SYSTEM NOTE: ${event.text}`);
        break;
      case 'finish':
        break;
    }
  }

  if (!openingDone) {
    messages.push({ role: 'user', text: opening.join('\n') });
  }
  return messages;
}
