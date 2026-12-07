// Starlight Survey: tuning numbers, palette, and the star map's worlds.
// Every name, colour and place here is original to this game.
export const W = 1280;
export const H = 720;

export const SHIP_SPEED = 290; // px/s on autopilot
export const THRUST_ACCEL = 620; // px/s^2 with WASD / arrows
export const SHIP_DRAG = 0.9; // velocity kept per second while coasting
export const FUEL_PER_PX = 0.032; // fuel burned per pixel flown
export const FUEL_THRUST_PER_S = 2.2; // fuel burned per second of manual thrust
export const SCAN_SECONDS = 1.4; // how long a planetary survey takes
export const SCRAPE_FUEL = 2; // fuel lost on an asteroid scrape
export const SCRAPE_COOLDOWN = 1.2;
export const ASTEROID_HIT_R = 17;
export const DOCK_R = 46; // distance from the station that counts as docked

export const BEST_KEY = 'starlight-survey-best';

// The station you launch from and must return to.
export const STATION = { x: 128, y: 360, name: 'Harborlight Station' };

// Six original worlds, each with its own resource. Positions are fixed so the
// map is the same every visit; only the starfield and debris are seeded.
export const PLANETS = [
  { id: 'vireo', name: 'Vireo', kind: 'Lush world', x: 268, y: 168, r: 42, base: '#3fae6a', dark: '#1e6b3c', light: '#8fe3ae', resource: 'Xenospores', yield: 18, blurb: 'spore forests under a green sky' },
  { id: 'tessell', name: 'Tessell', kind: 'Crystal world', x: 560, y: 118, r: 34, base: '#7fb2ff', dark: '#3a5ea8', light: '#cfe4ff', resource: 'Prism shards', yield: 22, blurb: 'singing crystal fields' },
  { id: 'morrow', name: 'Morrow', kind: 'Ice world', x: 906, y: 158, r: 38, base: '#bfe6f2', dark: '#6fa8bd', light: '#ffffff', resource: 'Water ice', yield: 15, blurb: 'frozen seas, warm vents below' },
  { id: 'caldera', name: 'Caldera', kind: 'Volcanic world', x: 1062, y: 430, r: 40, base: '#e0653a', dark: '#8a2f16', light: '#ffb08a', resource: 'Magma ore', yield: 20, blurb: 'rivers of slow fire' },
  { id: 'pelagos', name: 'Pelagos', kind: 'Ocean world', x: 690, y: 540, r: 46, base: '#2f7fc9', dark: '#174a7d', light: '#8ec8f5', resource: 'Deep kelp', yield: 16, blurb: 'a single endless ocean' },
  { id: 'sirocco', name: 'Sirocco', kind: 'Desert world', x: 490, y: 585, r: 36, base: '#e0a44a', dark: '#9a6a24', light: '#ffe1a0', resource: 'Sunstone', yield: 19, blurb: 'dunes that hum at noon' },
];

// One bonus site: a silent derelict worth a detour.
export const DERELICT = { id: 'ark', name: 'The Hollow Ark', x: 958, y: 318, resource: 'Salvage', yield: 25, blurb: 'a drifting ark, crew long gone' };

export const PALETTE = {
  spaceTop: '#070b1e',
  spaceBottom: '#0d1533',
  nebulaA: 'rgba(88, 60, 160, 0.16)',
  nebulaB: 'rgba(30, 110, 140, 0.14)',
  nebulaC: 'rgba(160, 60, 90, 0.12)',
  panel: 'rgba(8, 14, 34, 0.82)',
  panelEdge: 'rgba(140, 180, 255, 0.35)',
  text: '#dce8ff',
  dim: '#8fa3cc',
  gold: '#ffd27a',
  fuel: '#5fd68a',
  fuelLow: '#ff7a5c',
  ship: '#ffd27a',
  route: 'rgba(255, 210, 122, 0.55)',
};
