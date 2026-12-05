// Tuning, layout and look of The Meridian Survey: every number the world,
// the ship and the renderer agree on lives here, so a balance tweak is one edit.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 5200, height: 3600 };
export const STEP = 1 / 60;

// Ship handling: thrust, drag and the speeds that make drift feel real.
export const SHIP = {
  radius: 16,
  thrust: 340,
  maxSpeed: 320,
  drag: 0.55,
  fuelPerSecond: 1.1,
  hull: 100,
  fuel: 100,
  scanRange: 320,
  scanCost: 4,
};

// What a survey run is worth, and what the station charges.
export const ECONOMY = {
  surveyData: 12,
  relicData: 25,
  relicCredits: 40,
  mineralPerShard: 6,
  mineralPrice: 2,
  dataPrice: 3,
  fuelPrice: 1,
  fuelBatch: 25,
  upgradeCost: 60,
};

// The seven worlds of the Meridian system. Each carries its own palette and
// surface recipe; the renderer paints each one once to an offscreen canvas.
export const PLANETS = [
  {
    id: 'aurelia', name: 'Aurelia', kind: 'ocean', x: 1300, y: 1000, radius: 140,
    base: '#1d6fb8', deep: '#0b3d6e', light: '#7cc4ee', accent: '#eaf6ff',
    blurb: 'Blue ocean world, cloud bands over deep seas.',
  },
  {
    id: 'kestrel', name: 'Kestrel', kind: 'desert', x: 2100, y: 2100, radius: 120,
    base: '#c97b2e', deep: '#7a4413', light: '#f0b26a', accent: '#ffe0ae',
    blurb: 'Amber dune sea, old riverbeds in the sand.',
  },
  {
    id: 'brume', name: 'Brume', kind: 'ringed', x: 3000, y: 900, radius: 210,
    base: '#c9a86a', deep: '#8a6a34', light: '#f2ddab', accent: '#fff3cf',
    blurb: 'Banded gas giant, rings of bright ice.',
  },
  {
    id: 'glacis', name: 'Glacis', kind: 'ice', x: 3900, y: 2000, radius: 130,
    base: '#a8c8e0', deep: '#5d84a8', light: '#e8f4ff', accent: '#ffffff',
    blurb: 'Frozen ocean, pressure ridges and white caps.',
  },
  {
    id: 'pyra', name: 'Pyra', kind: 'lava', x: 4600, y: 1000, radius: 110,
    base: '#3a1512', deep: '#180808', light: '#ff7a2a', accent: '#ffd23e',
    blurb: 'Young volcanic world, glowing cracks.',
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'jungle', x: 3400, y: 2900, radius: 140,
    base: '#2e7d32', deep: '#123f1c', light: '#7cc47a', accent: '#d8f2b0',
    blurb: 'Thick green canopy, storm swirls.',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'barren', x: 1800, y: 3000, radius: 100,
    base: '#8d8578', deep: '#4c463e', light: '#c9c0b0', accent: '#efe8d8',
    blurb: 'Cratered grey rock, silent and old.',
  },
];

// Worlds that hide a relic signal: scanning one finishes a relic.
export const RELIC_WORLDS = ['brume', 'pyra', 'cinder'];

export const STATION = { x: 520, y: 1800, radius: 64, dockRange: 150 };

// The asteroid belt sits between the inner worlds and the outer ones.
export const BELT = { cx: 2650, cy: 1550, rx: 950, ry: 420, count: 46 };
export const SHARD_COUNT = 26;

// Nebula clouds painted behind everything, in world space.
export const NEBULAE = [
  { x: 900, y: 600, radius: 1100, color: 'rgba(46, 134, 193, 0.20)' },
  { x: 4200, y: 2600, radius: 1300, color: 'rgba(142, 68, 173, 0.20)' },
  { x: 2600, y: 3200, radius: 1000, color: 'rgba(214, 137, 60, 0.16)' },
  { x: 4800, y: 500, radius: 800, color: 'rgba(26, 188, 156, 0.14)' },
];

// Deep-space backdrop colours.
export const SKY = { top: '#050914', bottom: '#0a1230', vignette: 'rgba(2, 4, 12, 0.55)' };

// HUD text colours.
export const INK = {
  panel: 'rgba(6, 14, 30, 0.78)',
  panelEdge: 'rgba(120, 180, 255, 0.35)',
  title: '#eaf3ff',
  dim: '#9db8d8',
  bright: '#ffffff',
  gold: '#ffd23e',
  good: '#7ee2a0',
  warn: '#ffb347',
  bad: '#ff6b6b',
  cyan: '#6fd3ff',
};

export const BEST_KEY = 'meridian-survey-best';
