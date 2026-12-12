// Palette, stage sizes and run constants for Nocturne Express.

export const TITLE = 'Nocturne Express';
export const PREMISE = 'Conduct the last night train across a haunted line and reach the terminus before dawn.';

export const W = 1280;
export const H = 800;

export const PAL = {
  skyTop: '#0b0a24',
  skyMid: '#1a1b4a',
  skyLow: '#1d4a5a',
  hillFar: '#20305a',
  hillMid: '#172344',
  hillNear: '#0f1830',
  moon: '#f4ead0',
  moonGlow: 'rgba(244,226,170,0.18)',
  fog: 'rgba(170,200,215,0.10)',
  rail: '#8a8f9a',
  sleeper: '#2a1d18',
  brass: '#d4a24a',
  brassDark: '#8a6224',
  brassLight: '#f3d38a',
  amber: '#ffb347',
  lamp: '#ffd27a',
  red: '#e2423a',
  green: '#3fd28a',
  teal: '#2fb5b0',
  ink: '#0c0b1d',
  paper: '#efe3c4',
  paperDark: '#d8c79e',
  text: '#f4ead6',
  dim: '#9aa3c0',
  carriage: '#3a1626',
  carriageDark: '#240b17',
  window: '#ffcf73',
  hp: '#e2423a',
  guard: '#5ab8e8',
};

// Card rarity colours (border/gem) and type colours (header band).
export const RARITY_COL = {
  starter: '#8d8a80',
  common: '#b9b2a0',
  uncommon: '#3fb5d8',
  rare: '#f0b43c',
  curse: '#8a2b6a',
};
export const TYPE_COL = {
  attack: '#a8323a',
  skill: '#2c6f8a',
  power: '#7d4bb3',
  curse: '#4a2448',
};

export const RUN = {
  startHp: 80,
  startGold: 99,
  energy: 3,
  handSize: 5,
  maxHand: 10,
  columns: 7, // stations from first platform to terminus (boss) inclusive
  restHealPct: 0.3,
  removeCost: 75,
  maxTurns: 60,
};

export const STATIONS = [
  'Hollow Wells', 'Gallows Cross', 'Bleakmoor', 'Saint Ember', 'Wick Junction', 'Cinder Vale',
  'Lantern Hill', 'Owl Siding', 'Marrow Fen', 'Greywater', 'Thorncastle', 'Ninefold',
  'Pale Reach', 'Kettle Down', 'Ravensgate', 'Duskmere', 'Ashby Halt', 'Morrow End',
];
export const TERMINUS = 'Daybreak Terminus';
