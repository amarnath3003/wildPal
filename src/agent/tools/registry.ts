// The agent's hands: ≤10 tools, flat args (plan §5.6). safetyTier:
// 'human_approval' routes through the runtime's approval gate — the model
// cannot bypass it. ask_user/finish are meta-actions handled inside the
// runtime; they are registered here only so the prompt documents them.
import * as SMS from 'expo-sms';
import type { ToolSpec } from '../types';
import { environment } from '../../sensors/environment';
import { formatEnv } from '../promptBuilder';
import { appStore } from '../../state/appStore';
import { searchFirstAid } from '../../data/firstaid';
import { CHECKLIST_TEMPLATES } from '../../data/checklists';
import { bearingDeg, compassPoint, distanceM, formatDistance } from '../../utils/geo';

function str(value: unknown, name: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Argument "${name}" must be a non-empty string.`);
  }
  return value.trim();
}

function strArray(value: unknown, name: string): string[] {
  if (Array.isArray(value) && value.every(v => typeof v === 'string') && value.length > 0) {
    return value as string[];
  }
  throw new Error(`Argument "${name}" must be a non-empty array of strings.`);
}

// ------------------------------------------------------------------- sense

const get_environment: ToolSpec = {
  name: 'get_environment',
  description: 'Read all sensors: GPS, heading, pressure trend, battery, network, daylight left.',
  args: {},
  safetyTier: 'safe',
  execute: async () => formatEnv(await environment.snapshot()),
};

const get_waypoints: ToolSpec = {
  name: 'get_waypoints',
  description: 'List saved waypoints with distance and bearing from the current position.',
  args: {},
  safetyTier: 'safe',
  execute: async () => {
    const { waypoints } = appStore.state;
    if (waypoints.length === 0) return 'No waypoints saved yet.';
    const here = environment.lastPosition;
    return waypoints
      .map(wp => {
        if (!here) return `- ${wp.name} (${wp.lat.toFixed(5)}, ${wp.lon.toFixed(5)})`;
        const d = distanceM(here.lat, here.lon, wp.lat, wp.lon);
        const b = bearingDeg(here.lat, here.lon, wp.lat, wp.lon);
        return `- ${wp.name}: ${formatDistance(d)} away, bearing ${Math.round(b)}° (${compassPoint(b)})`;
      })
      .join('\n');
  },
};

const read_checklist: ToolSpec = {
  name: 'read_checklist',
  description: 'Read a checklist by name, or list all checklists and templates when name is omitted.',
  args: { name: 'string — checklist name (optional)' },
  safetyTier: 'safe',
  execute: async args => {
    const { checklists } = appStore.state;
    const name = typeof args.name === 'string' ? args.name.trim() : '';
    if (!name) {
      const active = Object.keys(checklists);
      const templates = Object.keys(CHECKLIST_TEMPLATES);
      return `Active checklists: ${active.join(', ') || 'none'}. Templates available: ${templates.join(', ')}.`;
    }
    const items = checklists[name];
    if (items) {
      return `Checklist "${name}":\n${items.map(i => `- [${i.done ? 'x' : ' '}] ${i.text}`).join('\n')}`;
    }
    const template = CHECKLIST_TEMPLATES[name];
    if (template) {
      return `Template "${name}" (not yet active):\n${template.map(t => `- ${t}`).join('\n')}`;
    }
    throw new Error(`No checklist or template named "${name}".`);
  },
};

const search_firstaid: ToolSpec = {
  name: 'search_firstaid',
  description: 'Search the offline first-aid database. Returns steps and red-flag warnings.',
  args: { query: 'string — symptoms or injury, e.g. "snake bite on leg"' },
  safetyTier: 'safe',
  execute: async args => {
    const query = str(args.query, 'query');
    const hits = searchFirstAid(query);
    if (hits.length === 0) return `No first-aid entry matched "${query}". Try different words.`;
    return hits
      .map(
        e =>
          `${e.title}:\n${e.steps.map(s => `- ${s}`).join('\n')}\nRED FLAGS: ${e.redFlags.join('; ')}`
      )
      .join('\n\n');
  },
};

// --------------------------------------------------------------------- act

const add_checklist_items: ToolSpec = {
  name: 'add_checklist_items',
  description: 'Add items to a named checklist (created if missing). Duplicates are skipped.',
  args: {
    checklist: 'string — checklist name, e.g. "storm"',
    items: 'string[] — items to add',
  },
  safetyTier: 'safe',
  execute: async args => {
    const checklist = str(args.checklist, 'checklist');
    const items = strArray(args.items, 'items');
    appStore.addChecklistItems(checklist, items);
    const total = appStore.state.checklists[checklist]?.length ?? items.length;
    return `Added ${items.length} item(s) to "${checklist}" (now ${total} items).`;
  },
};

const set_waypoint: ToolSpec = {
  name: 'set_waypoint',
  description: 'Save a named waypoint. Uses the current GPS position unless lat/lon are given.',
  args: {
    name: 'string — waypoint name',
    lat: 'number — latitude (optional, defaults to here)',
    lon: 'number — longitude (optional, defaults to here)',
  },
  safetyTier: 'safe',
  execute: async args => {
    const name = str(args.name, 'name');
    let lat = typeof args.lat === 'number' ? args.lat : 0;
    let lon = typeof args.lon === 'number' ? args.lon : 0;
    if (lat === 0 && lon === 0) {
      const here = environment.lastPosition ?? (await environment.snapshot()).gps;
      if (!here) throw new Error('No GPS fix available to place the waypoint.');
      lat = here.lat;
      lon = here.lon;
    }
    const wp = appStore.addWaypoint(name, lat, lon);
    return `Waypoint "${wp.name}" saved at ${wp.lat.toFixed(5)}, ${wp.lon.toFixed(5)}.`;
  },
};

const start_navigation: ToolSpec = {
  name: 'start_navigation',
  description: 'Start bearing navigation to a saved waypoint (compass card + map line).',
  args: { name: 'string — name of an existing waypoint' },
  safetyTier: 'safe',
  execute: async args => {
    const name = str(args.name, 'name');
    const wp = appStore.state.waypoints.find(
      w => w.name.toLowerCase() === name.toLowerCase()
    );
    if (!wp) throw new Error(`No waypoint named "${name}". Use get_waypoints to list them.`);
    appStore.setNavigationTarget(wp.id);
    const here = environment.lastPosition;
    if (!here) return `Navigation to "${wp.name}" started (waiting for GPS fix).`;
    const d = distanceM(here.lat, here.lon, wp.lat, wp.lon);
    const b = bearingDeg(here.lat, here.lon, wp.lat, wp.lon);
    return `Navigating to "${wp.name}": ${formatDistance(d)}, bearing ${Math.round(b)}° (${compassPoint(b)}).`;
  },
};

const write_log: ToolSpec = {
  name: 'write_log',
  description: 'Append an entry to the trip journal (timestamps automatically).',
  args: { text: 'string — journal entry' },
  safetyTier: 'safe',
  execute: async args => {
    const text = str(args.text, 'text');
    appStore.addJournalEntry(text);
    return 'Journal entry saved.';
  },
};

// ----------------------------------------------------------------- guarded

const activate_sos: ToolSpec = {
  name: 'activate_sos',
  description: 'Turn on the SOS strobe and siren on the Emergency screen.',
  args: {},
  safetyTier: 'human_approval',
  execute: async () => {
    appStore.setSos(true);
    return 'SOS strobe and siren ACTIVATED. Open the Emergency tab.';
  },
};

const draft_emergency_sms: ToolSpec = {
  name: 'draft_emergency_sms',
  description: 'Open the SMS composer to the emergency contacts with a prefilled message and GPS position.',
  args: { message: 'string — the message to send' },
  safetyTier: 'human_approval',
  execute: async args => {
    const message = str(args.message, 'message');
    const available = await SMS.isAvailableAsync();
    if (!available) throw new Error('SMS is not available on this device.');
    const here = environment.lastPosition;
    const position = here ? ` My position: ${here.lat.toFixed(5)}, ${here.lon.toFixed(5)}` : '';
    const numbers = appStore.state.contacts.map(c => c.phone);
    if (numbers.length === 0) throw new Error('No emergency contacts configured.');
    await SMS.sendSMSAsync(numbers, `${message}${position}`);
    return 'SMS composer opened with the drafted message. The user decides whether to send.';
  },
};

// -------------------------------------------------------------------- meta
// Handled inside AgentRuntime; execute() never runs. Registered so the
// system prompt documents them.

const ask_user: ToolSpec = {
  name: 'ask_user',
  description: 'Ask the user a question and wait for their answer.',
  args: { question: 'string — the question' },
  safetyTier: 'safe',
  execute: async () => {
    throw new Error('ask_user is handled by the runtime');
  },
};

const finish: ToolSpec = {
  name: 'finish',
  description: 'End the mission with a short summary of what was done.',
  args: { summary: 'string — mission summary' },
  safetyTier: 'safe',
  execute: async () => {
    throw new Error('finish is handled by the runtime');
  },
};

export const TOOLS: ToolSpec[] = [
  get_environment,
  get_waypoints,
  read_checklist,
  search_firstaid,
  add_checklist_items,
  set_waypoint,
  start_navigation,
  write_log,
  activate_sos,
  draft_emergency_sms,
  ask_user,
  finish,
];
