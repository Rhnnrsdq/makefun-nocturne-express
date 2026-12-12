// Keepsakes (relics). Pure definitions; hooks receive the combat api from combat.js.
// Hooks: combatStart(api) · turnStart(api, turn) · attackPlayed(api, countThisTurn) · enemyDied(api)
//        combatEnd(run) · rewardFare (flat bonus fare after fights)

export const KEEPSAKES = {
  stationbell: {
    name: 'Station Bell', icon: 'whistle', col: '#f3d38a', starter: true,
    text: 'After each fight, heal 6 HP.',
    combatEnd: (run) => { run.hp = Math.min(run.maxHp, run.hp + 6); return 'heal'; },
  },
  pocketwatch: {
    name: 'Brass Pocket Watch', icon: 'clock', col: '#e0b860',
    text: 'Draw 2 extra cards on the first turn of each fight.',
    turnStart: (api, turn) => { if (turn === 1) api.draw(2); },
  },
  lantern: {
    name: "Conductor's Lantern", icon: 'lamp', col: '#ffd27a',
    text: 'Gain 1 extra steam on the first turn of each fight.',
    turnStart: (api, turn) => { if (turn === 1) api.gainEnergy(1); },
  },
  scuttle: {
    name: 'Coal Scuttle', icon: 'coal', col: '#ff8a3a',
    text: 'Start each fight with 1 Momentum.',
    combatStart: (api) => api.applySelf('momentum', 1),
  },
  rivet: {
    name: 'Iron Rivet', icon: 'gear', col: '#b9c2d0',
    text: 'Start each fight with 10 guard.',
    combatStart: (api) => api.gainBlock(10),
  },
  ticketpunch: {
    name: 'Ticket Punch', icon: 'ticket', col: '#7ef0d0',
    text: 'Every 3rd attack in a turn deals 5 damage to ALL enemies.',
    attackPlayed: (api, n) => { if (n % 3 === 0) api.dmgAll(5); },
  },
  signalflag: {
    name: 'Signal Flag', icon: 'flag', col: '#e2423a',
    text: 'Enemies start each fight with 1 Derailed.',
    combatStart: (api) => api.applyAll('derailed', 1),
  },
  greatcoat: {
    name: 'Wool Greatcoat', icon: 'shield', col: '#5ab8e8',
    text: 'At the start of each turn, gain 3 guard.',
    turnStart: (api) => api.gainBlock(3),
  },
  emberlocket: {
    name: 'Ember Locket', icon: 'heart', col: '#ff6a5a',
    text: 'Whenever an enemy falls, gain 1 steam and draw 1 card.',
    enemyDied: (api) => { api.gainEnergy(1); api.draw(1); },
  },
  ghostcoin: {
    name: 'Ghost Coin', icon: 'star', col: '#cfe8ff',
    text: 'Gain 15 extra fare after every fight.',
    rewardFare: 15,
  },
  sootmask: {
    name: 'Soot Mask', icon: 'wave', col: '#9aa3c0',
    text: 'At the start of each fight, apply 3 Scald to ALL enemies.',
    combatStart: (api) => api.applyAll('scald', 3),
  },
};

export const KEEPSAKE_POOL = Object.keys(KEEPSAKES).filter((k) => !KEEPSAKES[k].starter);
