// Card pool, statuses and upgrade definitions. Pure data + effect descriptors, no DOM.
//
// Effect ops: dmg{n,hits} (target) · dmgAll{n,hits} · block{n} · draw{n} · energy{n}
// apply{s,n,to:'target'|'all'|'self'} · hp{n} (lose HP) · power{s,n} · dmgGuard · doubleGuard
// Upgrades: `up` overrides {cost, fx, retain, exhaust} on the base card.

export const STATUS = {
  derailed: { name: 'Derailed', icon: 'rail', col: '#e2423a', debuff: true, tick: true, text: 'Takes 50% more attack damage.' },
  fogbound: { name: 'Fogbound', icon: 'moon', col: '#8fa6c8', debuff: true, tick: true, text: 'Deals 25% less attack damage.' },
  scald: { name: 'Scald', icon: 'fire', col: '#ff7a3a', debuff: true, text: 'Loses N HP at turn start, then 1 less.' },
  momentum: { name: 'Momentum', icon: 'fist', col: '#ffb347', text: 'Attacks deal +N damage per hit.' },
  bracing: { name: 'Bracing', icon: 'shield', col: '#5ab8e8', text: 'Cards grant +N guard.' },
  hull: { name: 'Riveted Hull', icon: 'gear', col: '#c9b27a', power: true, text: 'End of turn: gain N guard.' },
  timetable: { name: 'Timetable', icon: 'clock', col: '#9ad0ff', power: true, text: 'Draw N extra cards each turn.' },
  lampoil: { name: 'Lamp Oil', icon: 'lamp', col: '#ffd27a', power: true, text: 'Whenever a card burns, gain N guard.' },
  nightshift: { name: 'Night Shift', icon: 'moon', col: '#b48cff', power: true, text: 'Turn start: deal N damage to all enemies.' },
  firebox: { name: 'Firebox', icon: 'coal', col: '#ff8a3a', power: true, text: 'Turn start: gain N Momentum.' },
  spiritfare: { name: 'Spirit Fare', icon: 'ticket', col: '#7ef0d0', power: true, text: 'Whenever you play an attack, gain N guard.' },
};

const C = (id, name, type, rarity, cost, icon, fx, up, extra = {}) => ({ id, name, type, rarity, cost, icon, fx, up, ...extra });

export const CARDS = Object.fromEntries([
  // ---- starters
  C('punch', 'Punch Ticket', 'attack', 'starter', 1, 'ticket', [{ op: 'dmg', n: 6 }], { fx: [{ op: 'dmg', n: 9 }] }),
  C('brace', 'Coupling Brace', 'skill', 'starter', 1, 'shield', [{ op: 'block', n: 5 }], { fx: [{ op: 'block', n: 8 }] }),
  C('signal', 'Signal Lamp', 'attack', 'starter', 2, 'lamp', [{ op: 'dmg', n: 8 }, { op: 'apply', s: 'derailed', n: 2, to: 'target' }],
    { fx: [{ op: 'dmg', n: 10 }, { op: 'apply', s: 'derailed', n: 3, to: 'target' }] }),

  // ---- commons
  C('clip', 'Clip Twice', 'attack', 'common', 1, 'swords', [{ op: 'dmg', n: 4, hits: 2 }], { fx: [{ op: 'dmg', n: 6, hits: 2 }] }),
  C('shovel', 'Shovel Swing', 'attack', 'common', 2, 'coal', [{ op: 'dmg', n: 14 }], { fx: [{ op: 'dmg', n: 19 }] }),
  C('cinder', 'Cinder Spray', 'attack', 'common', 1, 'fire', [{ op: 'dmgAll', n: 5 }], { fx: [{ op: 'dmgAll', n: 8 }] }),
  C('handbrake', 'Hand Brake', 'skill', 'common', 1, 'wheel', [{ op: 'block', n: 6 }, { op: 'draw', n: 1 }], { fx: [{ op: 'block', n: 9 }, { op: 'draw', n: 1 }] }),
  C('quickfare', 'Quick Fare', 'attack', 'common', 0, 'ticket', [{ op: 'dmg', n: 4 }, { op: 'draw', n: 1 }], { fx: [{ op: 'dmg', n: 6 }, { op: 'draw', n: 1 }] }),
  C('glare', 'Lantern Glare', 'skill', 'common', 1, 'eye', [{ op: 'apply', s: 'fogbound', n: 2, to: 'target' }, { op: 'block', n: 4 }],
    { fx: [{ op: 'apply', s: 'fogbound', n: 3, to: 'target' }, { op: 'block', n: 7 }] }),
  C('spike', 'Rail Spike', 'attack', 'common', 1, 'rail', [{ op: 'dmg', n: 7 }, { op: 'apply', s: 'derailed', n: 1, to: 'target' }],
    { fx: [{ op: 'dmg', n: 9 }, { op: 'apply', s: 'derailed', n: 2, to: 'target' }] }),
  C('timecheck', 'Timetable Check', 'skill', 'common', 1, 'clock', [{ op: 'draw', n: 2 }], { fx: [{ op: 'draw', n: 3 }] }),
  C('coal', 'Shovel Coal', 'skill', 'common', 0, 'coal', [{ op: 'energy', n: 1 }], { fx: [{ op: 'energy', n: 2 }] }, { exhaust: true }),
  C('soot', 'Soot Cloud', 'skill', 'common', 1, 'wave', [{ op: 'apply', s: 'scald', n: 5, to: 'target' }], { fx: [{ op: 'apply', s: 'scald', n: 8, to: 'target' }] }),
  C('boiler', 'Boiler Burn', 'attack', 'common', 0, 'fire', [{ op: 'hp', n: 3 }, { op: 'dmg', n: 9 }], { fx: [{ op: 'hp', n: 3 }, { op: 'dmg', n: 12 }] }),
  C('stub', 'Ticket Stub', 'skill', 'common', 1, 'ticket', [{ op: 'block', n: 7 }], { fx: [{ op: 'block', n: 10 }] }, { retain: true }),
  C('whistle', "Guard's Whistle", 'skill', 'common', 1, 'whistle', [{ op: 'apply', s: 'derailed', n: 1, to: 'all' }, { op: 'block', n: 3 }],
    { fx: [{ op: 'apply', s: 'derailed', n: 2, to: 'all' }, { op: 'block', n: 4 }] }),
  C('headlamp', 'Headlamp Flash', 'attack', 'common', 1, 'lamp', [{ op: 'dmg', n: 6 }, { op: 'apply', s: 'fogbound', n: 1, to: 'target' }],
    { fx: [{ op: 'dmg', n: 8 }, { op: 'apply', s: 'fogbound', n: 2, to: 'target' }] }),

  // ---- uncommons
  C('rush', 'Express Rush', 'attack', 'uncommon', 2, 'bolt', [{ op: 'dmg', n: 5, hits: 3 }], { fx: [{ op: 'dmg', n: 6, hits: 3 }] }),
  C('vent', 'Steam Vent', 'attack', 'uncommon', 2, 'wave', [{ op: 'dmgAll', n: 9 }, { op: 'apply', s: 'derailed', n: 1, to: 'all' }],
    { fx: [{ op: 'dmgAll', n: 12 }, { op: 'apply', s: 'derailed', n: 1, to: 'all' }] }),
  C('spareboiler', 'Spare Boiler', 'skill', 'uncommon', 0, 'heart', [{ op: 'hp', n: 4 }, { op: 'energy', n: 2 }], { fx: [{ op: 'hp', n: 2 }, { op: 'energy', n: 2 }] }),
  C('cowcatcher', 'Cowcatcher', 'skill', 'uncommon', 2, 'shield', [{ op: 'block', n: 14 }], { fx: [{ op: 'block', n: 19 }] }),
  C('throttle', 'Throttle Up', 'skill', 'uncommon', 1, 'fist', [{ op: 'apply', s: 'momentum', n: 2, to: 'self' }], { fx: [{ op: 'apply', s: 'momentum', n: 3, to: 'self' }] }, { exhaust: true }),
  C('slam', 'Carriage Slam', 'attack', 'uncommon', 1, 'wheel', [{ op: 'dmgGuard' }], { cost: 0 }),
  C('farejump', 'Fare Dodger', 'attack', 'uncommon', 1, 'star', [{ op: 'dmg', n: 11 }, { op: 'draw', n: 1 }], { fx: [{ op: 'dmg', n: 15 }, { op: 'draw', n: 1 }] }, { exhaust: true }),
  C('redsignal', 'Signal Red', 'skill', 'uncommon', 1, 'flag', [{ op: 'apply', s: 'derailed', n: 2, to: 'target' }, { op: 'apply', s: 'fogbound', n: 2, to: 'target' }],
    { fx: [{ op: 'apply', s: 'derailed', n: 3, to: 'target' }, { op: 'apply', s: 'fogbound', n: 3, to: 'target' }] }, { exhaust: true }),
  C('stance', 'Footplate Stance', 'skill', 'uncommon', 1, 'shield', [{ op: 'apply', s: 'bracing', n: 2, to: 'self' }, { op: 'block', n: 3 }],
    { fx: [{ op: 'apply', s: 'bracing', n: 3, to: 'self' }, { op: 'block', n: 4 }] }, { exhaust: true }),
  C('hull', 'Riveted Hull', 'power', 'uncommon', 1, 'gear', [{ op: 'power', s: 'hull', n: 3 }], { fx: [{ op: 'power', s: 'hull', n: 5 }] }),
  C('timetable', 'Timetable', 'power', 'uncommon', 2, 'clock', [{ op: 'power', s: 'timetable', n: 1 }], { cost: 1 }),
  C('lampoil', 'Lamp Oil', 'power', 'uncommon', 1, 'lamp', [{ op: 'power', s: 'lampoil', n: 3 }], { fx: [{ op: 'power', s: 'lampoil', n: 5 }] }),
  C('spiritfare', 'Spirit Fare', 'power', 'uncommon', 1, 'ticket', [{ op: 'power', s: 'spiritfare', n: 2 }], { fx: [{ op: 'power', s: 'spiritfare', n: 3 }] }),

  // ---- rares
  C('firebox', 'Stoke the Firebox', 'power', 'rare', 2, 'coal', [{ op: 'power', s: 'firebox', n: 1 }], { cost: 1 }),
  C('nightshift', 'Night Shift', 'power', 'rare', 2, 'moon', [{ op: 'power', s: 'nightshift', n: 3 }], { fx: [{ op: 'power', s: 'nightshift', n: 5 }] }),
  C('fullsteam', 'Full Steam', 'skill', 'rare', 0, 'bolt', [{ op: 'energy', n: 2 }, { op: 'draw', n: 2 }], { fx: [{ op: 'energy', n: 3 }, { op: 'draw', n: 2 }] }, { exhaust: true }),
  C('terminus', 'Terminus Strike', 'attack', 'rare', 3, 'rail', [{ op: 'dmg', n: 26 }, { op: 'apply', s: 'derailed', n: 2, to: 'target' }],
    { fx: [{ op: 'dmg', n: 34 }, { op: 'apply', s: 'derailed', n: 3, to: 'target' }] }),
  C('phantom', 'Phantom Express', 'attack', 'rare', 2, 'skull', [{ op: 'dmgAll', n: 4, hits: 3 }], { fx: [{ op: 'dmgAll', n: 5, hits: 3 }] }),
  C('bankfire', 'Bank the Fire', 'skill', 'rare', 1, 'shield', [{ op: 'doubleGuard' }], { cost: 0 }),
  C('inferno', 'Furnace Heart', 'attack', 'rare', 1, 'fire', [{ op: 'hp', n: 6 }, { op: 'dmg', n: 20 }], { fx: [{ op: 'hp', n: 6 }, { op: 'dmg', n: 27 }] }),
  C('lastcall', 'Last Call', 'skill', 'rare', 1, 'whistle', [{ op: 'block', n: 8 }, { op: 'apply', s: 'momentum', n: 1, to: 'self' }, { op: 'draw', n: 1 }],
    { fx: [{ op: 'block', n: 11 }, { op: 'apply', s: 'momentum', n: 2, to: 'self' }, { op: 'draw', n: 1 }] }, { retain: true }),

  // ---- curse (enemy-inflicted / event; not in reward pool)
  C('dread', 'Dread', 'curse', 'curse', -1, 'skull', [], null, { unplayable: true, text: 'Unplayable. End of turn in hand: lose 1 HP.' }),
].map((c) => [c.id, c]));

export const STARTER_DECK = ['punch', 'punch', 'punch', 'punch', 'punch', 'brace', 'brace', 'brace', 'brace', 'signal'];

export const POOL = Object.values(CARDS).filter((c) => c.rarity === 'common' || c.rarity === 'uncommon' || c.rarity === 'rare');

// Resolved view of a card instance {id, up}: merged numbers, cost, flags.
export function cardView(inst) {
  const def = CARDS[inst.id];
  const u = inst.up && def.up ? def.up : {};
  const fx = u.fx || def.fx;
  const v = {
    ...def,
    uid: inst.uid,
    up: !!inst.up,
    name: inst.up ? def.name + '+' : def.name,
    cost: u.cost ?? def.cost,
    fx,
    exhaust: u.exhaust ?? !!def.exhaust,
    retain: u.retain ?? !!def.retain,
  };
  v.target = fx.some((e) => e.op === 'dmg' || e.op === 'dmgGuard' || (e.op === 'apply' && e.to === 'target')) ? 'enemy' : 'none';
  v.text = def.text || describe(v);
  return v;
}

export const canUpgrade = (inst) => !inst.up && !!CARDS[inst.id].up;

// Rules text from effect descriptors. `mods` (optional) shows live numbers: {momentum, bracing, fog}.
export function describe(v, mods) {
  const parts = [];
  const dmg = (n) => {
    if (!mods) return n;
    let d = n + (mods.momentum || 0);
    if (mods.fog) d = Math.floor(d * 0.75);
    return Math.max(0, d);
  };
  const blk = (n) => (mods ? n + (mods.bracing || 0) : n);
  for (const e of v.fx) {
    const s = e.s && STATUS[e.s] ? STATUS[e.s].name : '';
    switch (e.op) {
      case 'dmg': parts.push(`Deal ${dmg(e.n)} damage${e.hits > 1 ? ` ${e.hits} times` : ''}.`); break;
      case 'dmgAll': parts.push(`Deal ${dmg(e.n)} damage to ALL enemies${e.hits > 1 ? ` ${e.hits} times` : ''}.`); break;
      case 'block': parts.push(`Gain ${blk(e.n)} guard.`); break;
      case 'draw': parts.push(`Draw ${e.n} card${e.n > 1 ? 's' : ''}.`); break;
      case 'energy': parts.push(`Gain ${e.n} steam.`); break;
      case 'hp': parts.push(`Lose ${e.n} HP.`); break;
      case 'apply': parts.push(e.to === 'self' ? `Gain ${e.n} ${s}.` : `Apply ${e.n} ${s}${e.to === 'all' ? ' to ALL enemies' : ''}.`); break;
      case 'power': parts.push(STATUS[e.s].text.replace('N', e.n)); break;
      case 'dmgGuard': parts.push('Deal damage equal to your guard.'); break;
      case 'doubleGuard': parts.push('Double your guard.'); break;
    }
  }
  if (v.retain) parts.push('Retain.');
  if (v.exhaust) parts.push('Burn.');
  return parts.join(' ');
}
