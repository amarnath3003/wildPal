// Offline first-aid database, searched by search_firstaid via keyword scoring.
// SEED SET — instructions.md Phase 2 expands this to ~30 entries using
// owai_demo/apex-survival/src/data/libraryContent.ts as source material.
// NOTE: redFlags text is scanned by the runtime's hard-coded escalation rules.

export interface FirstAidEntry {
  id: string;
  title: string;
  keywords: string[];
  steps: string[];
  redFlags: string[];
}

export const FIRST_AID: FirstAidEntry[] = [
  {
    id: 'bleeding',
    title: 'Severe bleeding',
    keywords: ['bleeding', 'blood', 'cut', 'wound', 'laceration', 'hemorrhage'],
    steps: [
      'Apply firm, direct pressure with the cleanest cloth available.',
      'Do not remove soaked dressings — add more layers on top.',
      'Elevate the limb above heart level if no fracture is suspected.',
      'If bleeding soaks through and will not stop, apply a tourniquet 5 cm above the wound and note the time.',
    ],
    redFlags: ['Spurting or severe bleeding that does not slow with pressure', 'Signs of shock: pale, cold, confused'],
  },
  {
    id: 'hypothermia',
    title: 'Hypothermia',
    keywords: ['cold', 'shivering', 'hypothermia', 'freezing', 'exposure'],
    steps: [
      'Get out of wind and wet clothing immediately.',
      'Insulate from the ground; wrap in dry layers, cover the head.',
      'Give warm, sweet drinks only if fully conscious.',
      'Warm the core first (chest, neck, armpits) — not the limbs.',
    ],
    redFlags: ['Shivering has stopped but the person is still cold', 'Confusion, slurred speech, or drowsiness'],
  },
  {
    id: 'snakebite',
    title: 'Snake bite',
    keywords: ['snake', 'bite', 'venom', 'serpent'],
    steps: [
      'Move away from the snake. Keep the person calm and still.',
      'Immobilize the bitten limb at or below heart level.',
      'Remove rings/watches before swelling starts.',
      'Do NOT cut, suck, ice, or tourniquet the bite.',
      'Mark the swelling edge with the time every 15 minutes.',
    ],
    redFlags: ['Any snake bite is a medical emergency — evacuate or call for help immediately'],
  },
  {
    id: 'sprain',
    title: 'Sprained ankle or wrist',
    keywords: ['sprain', 'twist', 'ankle', 'wrist', 'swollen', 'joint'],
    steps: [
      'Rest — stop using the joint.',
      'Ice or cold-water soak 20 minutes on, 20 off.',
      'Compress with an elastic wrap, not too tight.',
      'Elevate above heart level when resting.',
    ],
    redFlags: ['Cannot bear weight at all', 'Joint looks deformed', 'Numbness below the injury'],
  },
  {
    id: 'burns',
    title: 'Burns',
    keywords: ['burn', 'fire', 'scald', 'blister'],
    steps: [
      'Cool the burn under cool (not icy) running water for 20 minutes.',
      'Remove jewelry/clothing near the burn unless stuck to skin.',
      'Cover loosely with clean, non-fluffy material.',
      'Do not pop blisters or apply butter/ointments.',
    ],
    redFlags: ['Burn larger than the person\'s palm', 'Burns on face, hands, or genitals', 'Charred or white painless skin'],
  },
  {
    id: 'dehydration',
    title: 'Dehydration',
    keywords: ['thirst', 'dehydration', 'dizzy', 'heat', 'exhaustion', 'cramps'],
    steps: [
      'Move to shade and rest.',
      'Sip water steadily — do not chug.',
      'Add a pinch of salt or electrolytes if available.',
      'Cool the body with wet cloth on neck and wrists.',
    ],
    redFlags: ['No urination for 8+ hours', 'Confusion or fainting', 'Unable to keep fluids down'],
  },
];

/** Simple keyword scorer — good enough offline search for a 30-entry corpus. */
export function searchFirstAid(query: string, limit = 2): FirstAidEntry[] {
  const words = query.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  const scored = FIRST_AID.map(entry => {
    let score = 0;
    for (const word of words) {
      if (entry.title.toLowerCase().includes(word)) score += 3;
      if (entry.keywords.some(k => k.includes(word) || word.includes(k))) score += 2;
      if (entry.steps.some(s => s.toLowerCase().includes(word))) score += 1;
    }
    return { entry, score };
  })
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(s => s.entry);
}
