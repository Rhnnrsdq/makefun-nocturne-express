// Enemy types, intent patterns and encounter tables. Pure logic, no DOM.
//
// An intent is {kind, label, actions[]}. kind drives the badge icon:
// attack · attackDebuff · attackGuard · guard · buff · debuff · curse · summon · charge.
// Actions: attack{n,hits} · block{n} · blockAll{n} · buff{s,n} · debuff{s,n} · curse{n} · summon{id} · charge.

const atk = (e, n) => n + e.dmgBonus;
const I = (kind, label, ...actions) => ({ kind, label, actions });

// Cycle through `moves` (functions of e) starting at a seeded offset.
const cycle = (moves) => (e, ctx) => {
  if (e.turn === 0) e.offset = Math.floor(ctx.rng.next() * moves.length);
  return moves[(e.turn + e.offset) % moves.length](e, ctx);
};

export const ENEMIES = {
  wraith: {
    name: 'Fare-Dodger Wraith', hp: [20, 24], fig: 'wraith', blurb: 'Rides for free. Forever.',
    intent: cycle([
      (e) => I('attack', 'Swipe', { type: 'attack', n: atk(e, 7) }),
      (e) => I('attackDebuff', 'Chill Touch', { type: 'attack', n: atk(e, 4) }, { type: 'debuff', s: 'fogbound', n: 1 }),
      () => I('guard', 'Fade', { type: 'block', n: 6 }),
    ]),
  },
  imp: {
    name: 'Coal Imp', hp: [12, 15], fig: 'imp', blurb: 'Lives in the tender. Bites.',
    intent: cycle([
      (e) => I('attack', 'Ember Bites', { type: 'attack', n: atk(e, 3), hits: 2 }),
      () => I('buff', 'Stokes Itself', { type: 'buff', s: 'momentum', n: 2 }),
    ]),
  },
  moth: {
    name: 'Lamp Moth', hp: [16, 19], fig: 'moth', blurb: 'Drawn to your lantern.',
    intent: (e) => (e.turn % 3 === 0
      ? I('debuff', 'Wing Dust', { type: 'debuff', s: 'fogbound', n: 2 })
      : I('attack', 'Flutter', { type: 'attack', n: atk(e, 5) })),
  },
  hound: {
    name: 'Rust Hound', hp: [26, 30], fig: 'hound', blurb: 'Runs alongside the rails.',
    intent: (e, ctx) => {
      const bite = () => I('attackDebuff', 'Hamstring', { type: 'attack', n: atk(e, 5) }, { type: 'debuff', s: 'derailed', n: 1 });
      const maul = () => I('attack', 'Maul', { type: 'attack', n: atk(e, 9) });
      if (e.last === 'Maul' && e.last2 === 'Maul') return bite();
      return ctx.rng.chance(0.6) ? maul() : bite();
    },
  },
  specter: {
    name: 'Signal Specter', hp: [34, 38], fig: 'specter', blurb: 'Its lamp turns red before the crash.',
    intent: (e) => [
      () => I('charge', 'Lamp Turns Red', { type: 'charge' }),
      () => I('attack', 'Collision', { type: 'attack', n: atk(e, 18) }),
      () => I('attackGuard', 'Semaphore Jab', { type: 'attack', n: atk(e, 6) }, { type: 'block', n: 5 }),
    ][e.turn % 3](),
  },
  ghoul: {
    name: 'Sleeper Ghoul', hp: [38, 44], fig: 'ghoul', blurb: 'Pried itself out of the track bed.',
    intent: cycle([
      (e) => I('attackGuard', 'Brace the Sleepers', { type: 'block', n: 10 }, { type: 'attack', n: atk(e, 4) }),
      (e) => I('attack', 'Plank Crush', { type: 'attack', n: atk(e, 11) }),
      (e) => I('attack', 'Plank Crush', { type: 'attack', n: atk(e, 11) }),
    ]),
  },
  porter: {
    name: 'Hexing Porter', hp: [30, 34], fig: 'porter', blurb: 'Carries luggage nobody packed.',
    intent: (e) => [
      () => I('curse', 'Hex the Luggage', { type: 'curse', n: 2 }),
      () => I('attack', 'Trunk Swing', { type: 'attack', n: atk(e, 8) }),
      () => I('attack', 'Tip Demanded', { type: 'attack', n: atk(e, 4), hits: 2 }),
    ][e.turn % 3](),
  },
  widow: {
    name: "Brakeman's Widow", hp: [36, 40], fig: 'widow', blurb: 'Calls the fog to her side.',
    intent: (e, ctx) => {
      if (e.turn === 0 || (ctx.allies < 3 && e.turn % 3 === 0)) return I('summon', 'Call the Fog', { type: 'summon', id: 'wisp' });
      return e.turn % 2 ? I('attack', 'Lantern Lash', { type: 'attack', n: atk(e, 8) })
        : I('guard', 'Shroud', { type: 'blockAll', n: 6 });
    },
  },
  wisp: {
    name: 'Fog Wisp', hp: [8, 10], fig: 'wisp', minion: true, blurb: 'A breath of cold mist.',
    intent: cycle([
      (e) => I('attack', 'Brush', { type: 'attack', n: atk(e, 4) }),
      () => I('debuff', 'Cling', { type: 'debuff', s: 'fogbound', n: 1 }),
    ]),
  },

  // ---- elites
  inspector: {
    name: 'The Ticket Inspector', hp: [70, 76], fig: 'inspector', elite: true, blurb: 'Your papers are not in order.',
    intent: (e) => {
      if (e.turn === 0) return I('debuff', 'Inspect Papers', { type: 'debuff', s: 'derailed', n: 2 }, { type: 'debuff', s: 'fogbound', n: 1 });
      return [
        () => I('attack', 'Hole Punch', { type: 'attack', n: atk(e, 14) }),
        () => I('attack', 'Stamp Stamp Stamp', { type: 'attack', n: atk(e, 5), hits: 3 }),
        () => I('buff', 'Write You Up', { type: 'buff', s: 'momentum', n: 3 }, { type: 'block', n: 10 }),
      ][(e.turn - 1) % 3]();
    },
  },
  behemoth: {
    name: 'Furnace Behemoth', hp: [82, 90], fig: 'behemoth', elite: true, startBlock: 12, blurb: 'A boiler that learned to walk.',
    intent: (e) => [
      () => I('buff', 'Stoke Boiler', { type: 'block', n: 12 }, { type: 'buff', s: 'momentum', n: 2 }),
      () => I('attack', 'Piston Punch', { type: 'attack', n: atk(e, 8), hits: 2 }),
      () => I('charge', 'Pressure Rising', { type: 'charge' }),
      () => I('attack', 'Overheat', { type: 'attack', n: atk(e, 24) }),
    ][e.turn % 4](),
  },

  // ---- terminus boss (two phases)
  stationmaster: {
    name: 'The Midnight Stationmaster', hp: [150, 150], fig: 'stationmaster', boss: true, blurb: 'He keeps the last hour. He will not give it back.',
    intent: (e, ctx) => {
      if (e.phase !== 2) {
        return [
          () => I('attack', 'Toll the Bell', { type: 'attack', n: atk(e, 12) }),
          () => (ctx.allies < 3
            ? I('summon', 'Call the Fog', { type: 'summon', id: 'wisp' }, { type: 'block', n: 8 })
            : I('guard', 'Lock the Gates', { type: 'block', n: 14 })),
          () => I('curse', 'Clock Strikes', { type: 'curse', n: 2 }, { type: 'attack', n: atk(e, 6) }),
          () => I('attack', 'Minute Hands', { type: 'attack', n: atk(e, 6), hits: 3 }),
        ][e.turn % 4]();
      }
      return [
        () => I('charge', 'The Hour Approaches', { type: 'charge' }),
        () => I('attack', 'Midnight Toll', { type: 'attack', n: atk(e, 24) }),
        () => I('attack', 'Ticking Hands', { type: 'attack', n: atk(e, 4), hits: 4 }),
        () => I('buff', 'Wind the Clock', { type: 'buff', s: 'momentum', n: 2 }, { type: 'block', n: 15 }),
      ][e.turn % 4]();
    },
  },
};

// Boss phase change: below half HP the Stationmaster sheds debuffs, guards and switches patterns.
export function checkPhase(e) {
  if (ENEMIES[e.type].boss && e.phase !== 2 && e.hp > 0 && e.hp <= e.maxHp / 2) {
    e.phase = 2;
    e.turn = 0;
    e.block += 20;
    for (const s of ['derailed', 'fogbound', 'scald']) delete e.statuses[s];
    return true;
  }
  return false;
}

export const ENCOUNTERS = {
  easy: [['wraith'], ['imp', 'imp'], ['moth', 'imp'], ['hound'], ['wraith', 'moth']],
  hard: [['specter'], ['ghoul', 'imp'], ['porter', 'wraith'], ['widow'], ['hound', 'moth'], ['ghoul'], ['specter', 'imp'], ['porter', 'moth']],
  elite: [['inspector'], ['behemoth']],
  boss: [['stationmaster']],
};

// Build an enemy instance scaled by station depth (0-based column).
export function spawnEnemy(id, rng, depth, uid) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + 0.07 * depth;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * scale);
  return {
    uid, type: id, name: def.name, fig: def.fig, maxHp, hp: maxHp,
    block: def.startBlock || 0, statuses: {}, turn: 0, phase: 1,
    dmgBonus: def.boss ? 0 : Math.floor(depth / 2), intent: null, last: null, last2: null,
    elite: !!def.elite, boss: !!def.boss, minion: !!def.minion,
  };
}

export function chooseIntent(e, ctx) {
  const it = ENEMIES[e.type].intent(e, ctx);
  e.intent = it;
  e.last2 = e.last;
  e.last = it.label;
  e.turn++;
  return it;
}
