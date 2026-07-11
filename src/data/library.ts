// Offline survival guides rendered as collapsible cards on the Library screen.
// Field-craft distilled to the essentials — the story is "works with no signal".

export interface GuideSection {
  heading: string;
  text: string;
}

export interface Guide {
  id: string;
  title: string;
  category: 'FIRE' | 'SHELTER' | 'WATER' | 'NAVIGATION' | 'SIGNALING';
  summary: string;
  sections: GuideSection[];
}

export const GUIDES: Guide[] = [
  {
    id: 'fire',
    title: 'Building a fire',
    category: 'FIRE',
    summary: 'Tinder, kindling, fuel — small to big, dry and sheltered.',
    sections: [
      {
        heading: 'Prepare before you strike',
        text: 'Clear a bare patch down to soil or rock, away from overhanging branches and dry brush. Gather three piles first: tinder (dry grass, birch bark, char, cotton, resin-rich wood), pencil-thin kindling, and progressively larger fuel wood. You need far more than you think.',
      },
      {
        heading: 'Structure',
        text: 'Build a small teepee or lean-to of kindling over a loose ball of tinder, leaving a gap for air and for your spark. Fire needs heat, fuel, and oxygen — do not smother it. Light from the upwind side low down.',
      },
      {
        heading: 'Grow it slowly',
        text: 'Feed pencil-sized sticks first and only add bigger wood once flames are steady. In wet conditions, split wood to reach the dry core and shave a feather-stick. Keep a windbreak and a reflector (rock or log) to throw heat back.',
      },
      {
        heading: 'Safety & out',
        text: 'Never leave it unattended. Drown it, stir the ashes, and drown again until cold to the touch. In fire-restricted or wildfire-risk areas, do not light one at all.',
      },
    ],
  },
  {
    id: 'shelter',
    title: 'Emergency shelter',
    category: 'SHELTER',
    summary: 'Block wind, insulate from the ground, keep the rain off.',
    sections: [
      {
        heading: 'Pick the site',
        text: 'Flat and drained, not in a gully or dry creek bed (flash-flood risk). Avoid the ridge top (wind, lightning) and lone or dead trees (widow-makers). Use natural windbreaks — rock, deadfall, dense conifers.',
      },
      {
        heading: 'Insulate from below',
        text: 'The ground steals more heat than the air. Build a thick bed of dry leaves, boughs, or grass — a hand-span deep, compressed. This matters more than the roof for staying warm.',
      },
      {
        heading: 'Quick builds',
        text: 'A lean-to: one ridgepole between two supports, branches angled against the windward side, thatched with debris. A debris hut: a low A-frame just big enough to crawl into, piled knee-deep with leaves. Smaller is warmer — trap your body heat.',
      },
      {
        heading: 'Stay dry',
        text: 'Shed rain with a tarp, poncho, or shingled debris sloping away from you. Keep a small gap for airflow to cut condensation. Change out of wet clothing before you settle in.',
      },
    ],
  },
  {
    id: 'water',
    title: 'Finding & purifying water',
    category: 'WATER',
    summary: 'Assume it is contaminated — boil, filter, or purify.',
    sections: [
      {
        heading: 'Find it',
        text: 'Follow valleys downhill, green vegetation, and animal trails, which often converge on water. Collect morning dew with a cloth. Rainwater caught directly is the cleanest source. Avoid stagnant, foul, or discoloured water if you have any choice.',
      },
      {
        heading: 'Boil',
        text: 'The most reliable method: bring water to a rolling boil for at least 1 minute (3 minutes above ~2000 m). This kills bacteria, viruses, and protozoa like Giardia. Let sediment settle and pre-filter through cloth first.',
      },
      {
        heading: 'Filter & chemical',
        text: 'A pump/squeeze filter removes protozoa and bacteria but not viruses. Purification tablets (chlorine dioxide/iodine) handle microbes — follow the dose and wait time; cold or dirty water needs longer. Pre-filter cloudy water so treatment can work.',
      },
      {
        heading: 'Improvised',
        text: 'No kit: clarify by settling and cloth-filtering, then boil. Solar disinfection (SODIS) — a clear PET bottle of clear water in strong sun for 6+ hours — is a last resort, not a guarantee. Do not drink untreated water unless the alternative is dangerous dehydration.',
      },
    ],
  },
  {
    id: 'navigation',
    title: 'Navigation without GPS',
    category: 'NAVIGATION',
    summary: 'Sun, watch, stars, and terrain give you direction.',
    sections: [
      {
        heading: 'Sun & shadow',
        text: 'The sun rises roughly east and sets roughly west. Shadow-stick method: mark the tip of a stick\'s shadow, wait 15–20 minutes, mark again — the first mark is west, the line between them runs roughly east-west.',
      },
      {
        heading: 'Analog watch',
        text: 'Northern hemisphere: point the hour hand at the sun; halfway between it and 12 o\'clock is roughly south. Southern hemisphere: point 12 at the sun; halfway to the hour hand is roughly north. Rough, but useful.',
      },
      {
        heading: 'Stars',
        text: 'North: find Polaris using the Big Dipper\'s pointer stars — it sits due north and barely moves. South: the Southern Cross\'s long axis points toward the south celestial pole.',
      },
      {
        heading: 'Terrain & the app',
        text: 'Handrail off linear features — rivers, ridges, coastlines — and aim off to one side of a target so you know which way to turn on arrival. WildPal\'s compass bearing card still works with no map tiles: set a waypoint and follow the bearing.',
      },
    ],
  },
  {
    id: 'signaling',
    title: 'Signaling for rescue',
    category: 'SIGNALING',
    summary: 'Threes mean distress. Be big, bright, and contrasting.',
    sections: [
      {
        heading: 'The rule of three',
        text: 'Any signal in threes means distress: three whistle blasts, three fires, three flashes. Pause, then repeat. One blast back usually means "I hear you"; keep signaling so they can home in.',
      },
      {
        heading: 'Sound & light',
        text: 'A whistle carries far further than your voice and costs no energy — three long blasts, repeat every minute. At night, three torch flashes or SOS ( ··· ––– ··· ). WildPal\'s SOS screen strobe and siren are built for exactly this.',
      },
      {
        heading: 'Visual from the air',
        text: 'Make yourself big and unnatural: a large X (need help) or V (assistance) on open ground using rocks, logs, or gear. Use colours that contrast with the terrain. A signal mirror aimed at aircraft or distant searchers is visible for miles — flash toward any sound or movement.',
      },
      {
        heading: 'Smoke',
        text: 'Daytime: build up a fire, then pile on green vegetation for white smoke or oil/rubber for dark smoke — whichever contrasts with the sky and background. Three smoke columns is the classic distress signal.',
      },
    ],
  },
];
