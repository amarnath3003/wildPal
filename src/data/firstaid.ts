// Offline first-aid database, searched by search_firstaid via keyword scoring.
// NOTE: redFlags text is scanned by the runtime's hard-coded escalation rules.
// Content distilled from standard wilderness first-aid teaching (Red Cross /
// WMS style). Not a substitute for training; steps are field triage, not care.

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
    keywords: ['bleeding', 'blood', 'cut', 'wound', 'laceration', 'hemorrhage', 'gash'],
    steps: [
      'Apply firm, direct pressure with the cleanest cloth available.',
      'Do not remove soaked dressings — add more layers on top.',
      'Elevate the limb above heart level if no fracture is suspected.',
      'If bleeding soaks through and will not stop, apply a tourniquet 5 cm above the wound and note the time.',
    ],
    redFlags: ['Spurting or severe bleeding that does not slow with pressure', 'Signs of shock: pale, cold, confused'],
  },
  {
    id: 'cpr',
    title: 'Not breathing / cardiac arrest (CPR)',
    keywords: ['cpr', 'not breathing', 'no pulse', 'cardiac', 'arrest', 'unresponsive', 'collapsed', 'heart'],
    steps: [
      'Check response and breathing. If unresponsive and not breathing normally, start CPR.',
      'Push hard and fast in the centre of the chest, ~5 cm deep, 100–120 pushes per minute.',
      'Give 30 compressions then 2 rescue breaths; repeat. Let the chest fully recoil.',
      'Swap rescuers every 2 minutes if possible. Do not stop until help arrives or they breathe.',
    ],
    redFlags: ['Unresponsive and not breathing normally — this is a life-threatening emergency, get help immediately'],
  },
  {
    id: 'choking',
    title: 'Choking',
    keywords: ['choking', 'choke', 'airway', 'obstruction', 'cannot breathe', 'gagging', 'heimlich'],
    steps: [
      'If they can cough or speak, encourage hard coughing — do not interfere.',
      'If they cannot breathe: give up to 5 sharp back blows between the shoulder blades.',
      'If that fails, give up to 5 abdominal thrusts (Heimlich) inward and upward.',
      'Alternate 5 back blows and 5 thrusts until the object clears or they go limp.',
      'If they become unresponsive, start CPR.',
    ],
    redFlags: ['Cannot cough, speak, or breathe', 'Turning blue or losing consciousness'],
  },
  {
    id: 'anaphylaxis',
    title: 'Allergic reaction / anaphylaxis',
    keywords: ['allergy', 'allergic', 'anaphylaxis', 'anaphylactic', 'swelling', 'hives', 'epipen', 'reaction'],
    steps: [
      'If they have an adrenaline auto-injector (EpiPen), help them use it into the outer thigh now.',
      'Lay them flat with legs raised; if breathing is hard, let them sit up.',
      'Loosen tight clothing; remove the sting or trigger if visible.',
      'A second dose can be given after 5–15 minutes if no improvement and one is available.',
    ],
    redFlags: ['Swelling of lips, tongue, or throat', 'Wheezing or difficulty breathing', 'Sudden weakness, dizziness, or collapse'],
  },
  {
    id: 'hypothermia',
    title: 'Hypothermia',
    keywords: ['cold', 'shivering', 'hypothermia', 'freezing', 'exposure', 'chill'],
    steps: [
      'Get out of wind and wet clothing immediately.',
      'Insulate from the ground; wrap in dry layers, cover the head.',
      'Give warm, sweet drinks only if fully conscious.',
      'Warm the core first (chest, neck, armpits) — not the limbs. Handle gently.',
    ],
    redFlags: ['Shivering has stopped but the person is still cold', 'Confusion, slurred speech, or drowsiness'],
  },
  {
    id: 'frostbite',
    title: 'Frostbite',
    keywords: ['frostbite', 'frozen', 'numb', 'fingers', 'toes', 'white skin', 'cold injury'],
    steps: [
      'Get to shelter and out of the cold before rewarming.',
      'Do NOT rewarm if there is any chance the part could refreeze — that causes worse damage.',
      'Rewarm in water that is warm to the elbow (37–39°C), not hot, for 20–30 minutes.',
      'Do not rub the area, walk on frostbitten feet, or break blisters.',
    ],
    redFlags: ['Skin is hard, waxy, white, or turning grey-blue', 'No feeling after rewarming', 'Blackened tissue'],
  },
  {
    id: 'heatstroke',
    title: 'Heat stroke',
    keywords: ['heatstroke', 'heat stroke', 'overheating', 'hot', 'heat', 'sunstroke', 'collapse'],
    steps: [
      'This is life-threatening. Move to shade and cool aggressively at once.',
      'Remove excess clothing; wet the skin and fan, or immerse in cool water if possible.',
      'Put cold packs or wet cloth on neck, armpits, and groin.',
      'If alert, sip cool water. Do not give fluids to a confused or unconscious person.',
    ],
    redFlags: ['Hot skin with confusion, agitation, or unconsciousness', 'Body feels burning hot', 'Seizure'],
  },
  {
    id: 'dehydration',
    title: 'Dehydration / heat exhaustion',
    keywords: ['thirst', 'dehydration', 'dizzy', 'heat exhaustion', 'exhaustion', 'weak', 'faint'],
    steps: [
      'Move to shade and rest, lie down with legs slightly raised.',
      'Sip water steadily — do not chug.',
      'Add a pinch of salt or electrolytes if available.',
      'Cool the body with wet cloth on neck and wrists.',
    ],
    redFlags: ['No urination for 8+ hours', 'Confusion or fainting', 'Unable to keep fluids down'],
  },
  {
    id: 'cramps',
    title: 'Muscle cramps',
    keywords: ['cramp', 'cramps', 'spasm', 'charley horse', 'muscle', 'seizing'],
    steps: [
      'Stop the activity and gently stretch the cramping muscle.',
      'Massage and apply gentle warmth to the muscle.',
      'Rehydrate with water plus electrolytes or a pinch of salt.',
      'Rest before continuing; cramps often signal low fluids or salt.',
    ],
    redFlags: ['Cramps with confusion or very hot skin (possible heat illness)', 'A muscle that stays hard and painfully swollen'],
  },
  {
    id: 'fracture',
    title: 'Fracture / broken bone',
    keywords: ['fracture', 'broken', 'bone', 'break', 'snap', 'deformed', 'limb'],
    steps: [
      'Do not try to straighten a badly deformed limb — support it as found.',
      'Immobilize the joint above and below with a splint (poles, pad, tape).',
      'Pad the splint well and check fingers/toes stay warm and pink after tying.',
      'Apply cold and elevate if possible; treat for shock and pain.',
    ],
    redFlags: ['Bone breaking the skin (open fracture)', 'Limb cold, blue, or numb below the break', 'Loss of pulse past the injury'],
  },
  {
    id: 'dislocation',
    title: 'Dislocated joint',
    keywords: ['dislocation', 'dislocated', 'joint', 'shoulder', 'out of socket', 'popped out'],
    steps: [
      'Do not force the joint back in unless trained and evacuation is impossible.',
      'Support the limb in the most comfortable position with a sling or padding.',
      'Apply cold to reduce swelling; check circulation past the joint.',
      'Keep the person still and evacuate for proper reduction.',
    ],
    redFlags: ['Numbness, coldness, or no pulse beyond the joint', 'Obvious deformity with severe pain'],
  },
  {
    id: 'sprain',
    title: 'Sprain / strain (ankle or wrist)',
    keywords: ['sprain', 'twist', 'ankle', 'wrist', 'swollen', 'joint', 'strain'],
    steps: [
      'Rest — stop using the joint (RICE).',
      'Ice or cold-water soak 20 minutes on, 20 off.',
      'Compress with an elastic wrap, snug but not cutting off circulation.',
      'Elevate above heart level when resting.',
    ],
    redFlags: ['Cannot bear any weight or use the limb at all', 'Joint looks deformed', 'Numbness below the injury'],
  },
  {
    id: 'head-injury',
    title: 'Head injury / concussion',
    keywords: ['head', 'concussion', 'skull', 'knocked out', 'brain', 'dizzy', 'confused'],
    steps: [
      'Sit or lay them down and keep them still; control any scalp bleeding with gentle pressure.',
      'Watch closely for at least 24 hours; wake periodically if they sleep.',
      'No alcohol, no strenuous activity, and stop the trip if symptoms worsen.',
      'If a spinal injury is possible, do not move the neck — keep it in line.',
    ],
    redFlags: ['Loss of consciousness, one pupil larger than the other', 'Repeated vomiting or worsening confusion', 'Clear fluid or blood from ear or nose', 'A seizure after the hit'],
  },
  {
    id: 'spinal',
    title: 'Suspected spinal / neck injury',
    keywords: ['spine', 'spinal', 'neck', 'back injury', 'fall', 'paralysis', 'tingling'],
    steps: [
      'Do not move them unless they are in immediate danger.',
      'Hold the head and neck still, in line with the spine.',
      'If you must move them (water, fire), keep the whole body rigid and rolled as a unit.',
      'Keep them warm and still; monitor breathing.',
    ],
    redFlags: ['Numbness, tingling, or weakness in limbs', 'Loss of bladder or bowel control', 'Neck or back pain after a hard fall'],
  },
  {
    id: 'burns',
    title: 'Burns',
    keywords: ['burn', 'fire', 'scald', 'blister', 'scorched'],
    steps: [
      'Cool the burn under cool (not icy) running water for 20 minutes.',
      'Remove jewelry/clothing near the burn unless stuck to skin.',
      'Cover loosely with clean, non-fluffy material or cling film.',
      'Do not pop blisters or apply butter/ointments.',
    ],
    redFlags: ['Burn larger than the person\'s palm', 'Burns on face, hands, feet, joints, or genitals', 'Charred or white painless skin', 'Burns from breathing smoke or fire'],
  },
  {
    id: 'sunburn',
    title: 'Sunburn',
    keywords: ['sunburn', 'sun', 'uv', 'red skin', 'peeling'],
    steps: [
      'Get out of the sun and cool the skin with cool water or damp cloth.',
      'Drink extra water — sunburn dehydrates you.',
      'Leave blisters intact; cover with loose, clean cloth.',
      'Cover up for the rest of the trip; do not re-expose burned skin.',
    ],
    redFlags: ['Widespread blistering', 'Fever, chills, or dizziness (sun poisoning)', 'Signs of heat illness'],
  },
  {
    id: 'blisters',
    title: 'Blisters',
    keywords: ['blister', 'blisters', 'hotspot', 'rubbing', 'foot', 'heel', 'chafe'],
    steps: [
      'Treat hot-spots early: cover with tape or moleskin before a blister forms.',
      'If small and intact, leave it and pad around it with a moleskin donut.',
      'If large and painful, clean it, pierce the edge with a sterilized needle, drain, and keep the roof on.',
      'Cover with a clean dressing and re-tape before walking.',
    ],
    redFlags: ['Spreading redness, warmth, pus, or red streaks (infection)', 'Fever'],
  },
  {
    id: 'wound-infection',
    title: 'Wound care & infection',
    keywords: ['infection', 'infected', 'pus', 'red streak', 'swollen wound', 'dirty wound', 'clean wound'],
    steps: [
      'Irrigate the wound with lots of clean/treated water under pressure to flush debris.',
      'Cover with a clean dressing; change it daily and keep it dry.',
      'Watch for infection: spreading redness, swelling, warmth, pus, or red streaks.',
      'Do not close a dirty or animal-bite wound tightly — let it drain.',
    ],
    redFlags: ['Red streaks spreading from the wound', 'Fever with a wound', 'Increasing pain, swelling, or pus'],
  },
  {
    id: 'impaled',
    title: 'Impaled object',
    keywords: ['impaled', 'stuck', 'stab', 'object', 'stake', 'penetrating', 'embedded'],
    steps: [
      'Do NOT pull the object out — it may be plugging a bleed.',
      'Stabilize it in place with bulky padding packed around it.',
      'Control bleeding with pressure around, not on, the object.',
      'Keep the person calm and still and evacuate.',
    ],
    redFlags: ['Any impaled object in the chest, abdomen, neck, or eye', 'Heavy bleeding', 'Signs of shock'],
  },
  {
    id: 'snakebite',
    title: 'Snake bite',
    keywords: ['snake', 'bite', 'venom', 'serpent', 'fang'],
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
    id: 'ticks',
    title: 'Ticks',
    keywords: ['tick', 'ticks', 'lyme', 'embedded tick', 'attached'],
    steps: [
      'Grip the tick with fine tweezers as close to the skin as possible.',
      'Pull straight out with steady, even pressure — do not twist or crush it.',
      'Do not burn it or smother it with oil; that can make it regurgitate.',
      'Clean the bite and wash hands. Note the date and watch the site.',
    ],
    redFlags: ['A spreading bull\'s-eye rash days to weeks later', 'Fever, aches, or fatigue after a bite (possible Lyme)'],
  },
  {
    id: 'sting',
    title: 'Insect stings (bee/wasp)',
    keywords: ['sting', 'stung', 'bee', 'wasp', 'hornet', 'insect', 'venom'],
    steps: [
      'Scrape a bee sting out sideways with a card; do not squeeze it.',
      'Wash the area and apply something cold to reduce swelling and pain.',
      'Watch closely for an allergic reaction for at least 30 minutes.',
      'Remove rings near a stung hand before it swells.',
    ],
    redFlags: ['Swelling of the face, lips, tongue, or throat', 'Difficulty breathing or wheezing (anaphylaxis)', 'Many stings at once'],
  },
  {
    id: 'poisoning',
    title: 'Poisoning / bad mushroom or plant',
    keywords: ['poison', 'poisoning', 'mushroom', 'toxic', 'ate', 'berry', 'plant', 'nausea', 'vomiting'],
    steps: [
      'Note what and when it was eaten; keep a sample or photo if safe.',
      'Do NOT force vomiting unless a poison-control expert tells you to.',
      'If alert, rinse the mouth and sip water.',
      'Keep them still and monitor breathing and consciousness; evacuate.',
    ],
    redFlags: ['Drowsiness, seizures, or difficulty breathing', 'Vomiting that starts hours after eating a mushroom (dangerous species)', 'Suspected toxic mushroom or unknown berry'],
  },
  {
    id: 'diarrhea',
    title: 'Diarrhea / waterborne illness',
    keywords: ['diarrhea', 'stomach', 'giardia', 'vomiting', 'gut', 'bad water', 'sick'],
    steps: [
      'Focus on fluids: sip treated water with electrolytes or a pinch of salt and sugar.',
      'Rest and avoid heavy or greasy food; eat bland food as tolerated.',
      'Treat all future water (boil, filter, or purify) to stop reinfection.',
      'Wash hands to protect others in the group.',
    ],
    redFlags: ['Blood in stool or vomit', 'Signs of severe dehydration (no urine, confusion)', 'High fever or severe abdominal pain'],
  },
  {
    id: 'abdominal',
    title: 'Severe abdominal pain',
    keywords: ['abdominal', 'stomach pain', 'belly', 'gut pain', 'appendix', 'cramping'],
    steps: [
      'Let them rest in the most comfortable position; do not give food.',
      'Give only small sips of water.',
      'Do not give painkillers that hide worsening pain if evacuation is likely.',
      'Monitor and evacuate if pain is severe, constant, or worsening.',
    ],
    redFlags: ['Rigid, board-like belly', 'Pain settling in the lower right abdomen (possible appendicitis)', 'Blood in vomit or stool', 'Pain with fainting or shock'],
  },
  {
    id: 'drowning',
    title: 'Drowning / near-drowning',
    keywords: ['drowning', 'water', 'submerged', 'rescue', 'not breathing', 'river'],
    steps: [
      'Get them out of the water safely — do not become a second victim.',
      'If not breathing, start rescue breaths then CPR immediately.',
      'Remove wet clothing and warm them; drowning often brings hypothermia.',
      'Even if they recover, they must be checked — lungs can worsen hours later.',
    ],
    redFlags: ['Not breathing or unresponsive', 'Persistent coughing, breathlessness, or blue lips after rescue'],
  },
  {
    id: 'eye-injury',
    title: 'Eye injury',
    keywords: ['eye', 'eyes', 'vision', 'grit', 'foreign body', 'chemical', 'scratch'],
    steps: [
      'For grit, flush the open eye with clean water from the inner corner outward.',
      'Do not rub the eye or try to remove anything stuck in the eyeball.',
      'For a penetrating injury, cover BOTH eyes lightly to stop movement and evacuate.',
      'For chemicals, flush continuously for at least 15 minutes.',
    ],
    redFlags: ['Object embedded in the eyeball', 'Sudden loss of vision', 'Chemical burn to the eye'],
  },
  {
    id: 'nosebleed',
    title: 'Nosebleed',
    keywords: ['nosebleed', 'nose', 'bleeding nose', 'epistaxis'],
    steps: [
      'Sit up and lean slightly forward — do not tilt the head back.',
      'Pinch the soft part of the nose firmly for 10–15 minutes without checking.',
      'Breathe through the mouth; apply something cold to the bridge.',
      'Avoid blowing or picking the nose for several hours after.',
    ],
    redFlags: ['Bleeding that will not stop after 20–30 minutes of pressure', 'Heavy bleeding after a head injury', 'Feeling faint from blood loss'],
  },
  {
    id: 'splinter',
    title: 'Splinters',
    keywords: ['splinter', 'sliver', 'thorn', 'embedded', 'wood', 'spine'],
    steps: [
      'Clean the area and your tweezers/needle first.',
      'If the end sticks out, grip it and pull straight out along the entry angle.',
      'If it is under the skin, ease the skin open with a sterilized needle and lift it out.',
      'Wash, and watch for infection over the next days.',
    ],
    redFlags: ['Deep splinter you cannot remove', 'Spreading redness, warmth, or pus', 'A dirty puncture with no recent tetanus cover'],
  },
  {
    id: 'lightning',
    title: 'Lightning strike',
    keywords: ['lightning', 'struck', 'electric', 'storm', 'shock'],
    steps: [
      'It is safe to touch them — victims carry no charge.',
      'If not breathing, start CPR at once; lightning victims often revive.',
      'Treat burns where the current entered and exited.',
      'Move the group to lower risk (off ridges, away from lone trees and water).',
    ],
    redFlags: ['Not breathing or no pulse', 'Unconsciousness, confusion, or an abnormal heartbeat', 'Deep burns'],
  },
  {
    id: 'altitude',
    title: 'Altitude sickness',
    keywords: ['altitude', 'ams', 'mountain sickness', 'high', 'headache', 'breathless', 'hape', 'hace'],
    steps: [
      'Stop climbing. Mild symptoms (headache, nausea) mean do not go higher.',
      'Rest, hydrate, and let the body acclimatize.',
      'If symptoms worsen or do not clear, descend — descent is the cure.',
      'Descend immediately for any confusion, unsteadiness, or breathlessness at rest.',
    ],
    redFlags: ['Confusion, clumsiness, or trouble walking (HACE)', 'Breathlessness at rest, cough, or gurgly breathing (HAPE)', 'Symptoms that worsen despite rest'],
  },
  {
    id: 'shock',
    title: 'Shock',
    keywords: ['shock', 'pale', 'clammy', 'faint', 'weak pulse', 'collapse'],
    steps: [
      'Treat the cause (bleeding, injury) first.',
      'Lay them flat and raise the legs about 30 cm unless that hurts an injury.',
      'Keep them warm with layers above and below; loosen tight clothing.',
      'Reassure them, keep still, and give nothing to eat or drink. Evacuate.',
    ],
    redFlags: ['Pale, cold, clammy skin with a fast, weak pulse', 'Rapid breathing, thirst, restlessness, or confusion', 'Fading consciousness'],
  },
  {
    id: 'hypoglycemia',
    title: 'Low blood sugar (hypoglycemia)',
    keywords: ['blood sugar', 'hypoglycemia', 'diabetic', 'diabetes', 'shaky', 'sweaty', 'confused'],
    steps: [
      'If alert and able to swallow, give fast sugar: glucose, juice, or sweets.',
      'Follow with slower food (bread, trail mix) once they improve.',
      'Let them rest; recheck in 10–15 minutes and repeat sugar if still unwell.',
      'If unconscious, do NOT give anything by mouth — place in recovery position and evacuate.',
    ],
    redFlags: ['Unconsciousness or seizure', 'Confusion that does not clear after sugar', 'Unable to swallow safely'],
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
