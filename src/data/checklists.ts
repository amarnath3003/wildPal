// Pre-built checklist templates the agent can draw from (read_checklist shows
// them; add_checklist_items builds mission-specific ones on top).
// SEED SET — instructions.md Phase 2 expands from apex-survival content.

export const CHECKLIST_TEMPLATES: Record<string, string[]> = {
  'storm-prep': [
    'Fill all water containers',
    'Secure or take down tarp/tent guy-lines',
    'Move gear away from drainage paths and dead branches',
    'Gather and cover dry firewood',
    'Charge phone from power bank now',
    'Identify lowest-risk shelter spot (not the tallest tree)',
  ],
  'day-hike': [
    'Water: 2L minimum per person',
    'Navigation: offline map area + compass',
    'Extra layer + rain shell',
    'Headlamp with fresh batteries',
    'First-aid kit',
    'Tell someone the route and return time',
  ],
  'night-camp': [
    'Site: flat, drained, no widow-makers overhead',
    'Water source located and treated',
    'Food hung or sealed away from tent',
    'Fire fully contained, water nearby',
    'Gear staged for a fast exit in the dark',
  ],
};
