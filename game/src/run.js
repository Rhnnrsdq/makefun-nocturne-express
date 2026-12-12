// Route-map generation, run state, rewards, shop, events and rest. Pure logic, no DOM.
import { RUN, STATIONS, TERMINUS } from './config.js';
import { stream } from './random.js';
import { CARDS, POOL, STARTER_DECK, canUpgrade } from './cards.js';
import { KEEPSAKES, KEEPSAKE_POOL } from './keepsakes.js';
import { ENCOUNTERS } from './enemies.js';

export const NODE_INFO = {
  fight: { name: 'Haunted Platform', short: 'Fight', col: '#e2423a' },
  elite: { name: 'Elite Boarding', short: 'Elite', col: '#ff8a3a' },
  rest: { name: 'Quiet Siding', short: 'Siding', col: '#3fd28a' },
  shop: { name: 'Buffet Car', short: 'Buffet', col: '#f0b43c' },
  event: { name: 'A Stranger', short: 'Stranger', col: '#9ad0ff' },
  boss: { name: TERMINUS, short: 'Terminus', col: '#b48cff' },
};

// ---------------------------------------------------------------- map
// Columns 0..N-1, the last holds the single boss node. Edges never cross.
export function generateMap(seed) {
  const rng = stream(seed, 'map');
  const N = RUN.columns;
  const names = rng.shuffle([...STATIONS]);
  const cols = [];
  let nameIdx = 0;
  for (let c = 0; c < N; c++) {
    const count = c === N - 1 ? 1 : c === 0 ? 2 : rng.chance(0.4) ? 3 : 2;
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type;
      if (c === N - 1) type = 'boss';
      else if (c === 0) type = 'fight';
      else if (c === N - 2) type = i === 0 && count > 2 ? 'shop' : 'rest';
      else if (c === 1) type = rng.weighted([['fight', 5], ['event', 3]]);
      else if (c === 2) type = rng.weighted([['fight', 4], ['event', 3], ['shop', 2]]);
      else type = rng.weighted([['fight', 4], ['elite', 3], ['event', 2], ['shop', 1]]);
      nodes.push({ id: `${c}-${i}`, col: c, idx: i, type, name: c === N - 1 ? TERMINUS : names[nameIdx++ % names.length], next: [] });
    }
    cols.push(nodes);
  }
  // Guarantee variety: one elite in col 3 or 4, one shop somewhere before the siding column.
  const mid = [...cols[3], ...cols[4]];
  if (!mid.some((n) => n.type === 'elite')) rng.pick(mid).type = 'elite';
  const pre = cols.slice(1, N - 2).flat();
  if (!cols.flat().some((n) => n.type === 'shop')) rng.pick(pre.filter((n) => n.type !== 'elite')).type = 'shop';

  for (let c = 0; c < N - 1; c++) {
    const a = cols[c], b = cols[c + 1];
    const lo = [], hi = [];
    for (let i = 0; i < a.length; i++) {
      lo[i] = Math.floor((i * b.length) / a.length);
      hi[i] = Math.max(lo[i], Math.floor(((i + 1) * b.length - 1) / a.length));
    }
    for (let i = 0; i < a.length; i++) {
      if (hi[i] + 1 < b.length && (i + 1 >= a.length || lo[i + 1] >= hi[i] + 1) && rng.chance(0.35)) hi[i]++;
      for (let j = lo[i]; j <= hi[i]; j++) a[i].next.push(b[j].id);
    }
  }
  // Layout positions (0..1) with a little seeded jitter.
  for (const nodes of cols) for (const n of nodes) {
    n.x = 0.06 + (0.88 * n.col) / (N - 1);
    n.y = nodes.length === 1 ? 0.5 : 0.2 + (0.6 * n.idx) / (nodes.length - 1) + (rng.next() - 0.5) * 0.06;
  }
  const byId = {};
  for (const n of cols.flat()) byId[n.id] = n;
  return { cols, byId };
}

// ---------------------------------------------------------------- run state
let uidCounter = 1;
export const makeCard = (id, up = false) => ({ uid: uidCounter++, id, up });

export function newRun(seed) {
  return {
    seed,
    map: generateMap(seed),
    hp: RUN.startHp, maxHp: RUN.startHp, gold: RUN.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    keepsakes: ['stationbell'],
    current: null, // node id
    visited: [],
    depth: -1,
    stats: { stations: 0, fights: 0, cardsAdded: 0, start: Date.now(), turns: 0 },
    over: null, // 'win' | 'dead'
    lastStation: 'Midnight Depot',
  };
}

export function reachable(run) {
  if (!run.current) return run.map.cols[0].map((n) => n.id);
  return run.map.byId[run.current].next;
}

export function travel(run, nodeId) {
  if (!reachable(run).includes(nodeId)) return null;
  const node = run.map.byId[nodeId];
  run.current = nodeId;
  run.visited.push(nodeId);
  run.depth = node.col;
  run.lastStation = node.name;
  return node;
}

export function encounterFor(run, node) {
  const rng = stream(run.seed, 'enc' + node.id);
  if (node.type === 'boss') return ENCOUNTERS.boss[0];
  if (node.type === 'elite') return rng.pick(ENCOUNTERS.elite);
  return rng.pick(node.col <= 1 ? ENCOUNTERS.easy : ENCOUNTERS.hard);
}

// ---------------------------------------------------------------- rewards
function rollCards(rng, n, weights, exclude = []) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const rarity = rng.weighted(weights);
    const c = rng.pick(POOL.filter((p) => p.rarity === rarity));
    if (!out.includes(c.id) && !exclude.includes(c.id)) out.push(c.id);
  }
  return out;
}

export function fightRewards(run, node) {
  const rng = stream(run.seed, 'reward' + node.id);
  const elite = node.type === 'elite';
  const w = elite ? [['common', 40], ['uncommon', 42], ['rare', 18]] : [['common', 58], ['uncommon', 34], ['rare', 8]];
  // Always offer one card of each tier position: guarantees variety on screen.
  let cards = rollCards(rng, 3, w);
  let fare = elite ? rng.int(30, 40) : rng.int(12, 20);
  for (const k of run.keepsakes) fare += KEEPSAKES[k].rewardFare || 0;
  const keepsake = elite ? randomKeepsake(run, rng) : null;
  return { cards, fare, keepsake, taken: false };
}

export function randomKeepsake(run, rng) {
  const left = KEEPSAKE_POOL.filter((k) => !run.keepsakes.includes(k));
  return left.length ? rng.pick(left) : null;
}

export function claimFare(run, rewards) { run.gold += rewards.fare; }
export function addCard(run, id, up = false) { run.deck.push(makeCard(id, up)); run.stats.cardsAdded++; }
export function addKeepsake(run, k) { if (k && !run.keepsakes.includes(k)) run.keepsakes.push(k); }
export function removeCard(run, uid) { run.deck = run.deck.filter((c) => c.uid !== uid); }
export function upgradeCard(run, uid) {
  const c = run.deck.find((d) => d.uid === uid);
  if (c && canUpgrade(c)) { c.up = true; return true; }
  return false;
}

// Combat result back into the run (hp + keepsake end hooks).
export function finishFight(run, hpLeft) {
  run.hp = Math.max(0, hpLeft);
  run.stats.fights++;
  if (run.hp <= 0) { run.over = 'dead'; return; }
  run.stats.stations++;
  for (const k of run.keepsakes) KEEPSAKES[k].combatEnd?.(run);
}

// ---------------------------------------------------------------- rest
export function restHeal(run) {
  const amt = Math.ceil(run.maxHp * RUN.restHealPct);
  run.hp = Math.min(run.maxHp, run.hp + amt);
  run.stats.stations++;
  return amt;
}

// ---------------------------------------------------------------- shop
const PRICE = { common: [45, 55], uncommon: [70, 82], rare: [135, 160] };
export function makeShop(run, node) {
  const rng = stream(run.seed, 'shop' + node.id);
  const ids = [
    ...rollCards(rng, 2, [['common', 1]]),
    ...rollCards(rng, 2, [['uncommon', 1]]),
    ...rollCards(rng, 1, [['rare', 1]]),
  ];
  const cards = ids.map((id) => ({ id, price: rng.int(...PRICE[CARDS[id].rarity]), sold: false }));
  const k = randomKeepsake(run, rng);
  return { cards, keepsake: k ? { id: k, price: rng.int(140, 170), sold: false } : null, removeCost: RUN.removeCost, removed: false };
}

export function buyCard(run, shop, i) {
  const item = shop.cards[i];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true; addCard(run, item.id);
  return true;
}
export function buyKeepsake(run, shop) {
  const k = shop.keepsake;
  if (!k || k.sold || run.gold < k.price) return false;
  run.gold -= k.price; k.sold = true; addKeepsake(run, k.id);
  return true;
}
export function buyRemoval(run, shop, uid) {
  if (shop.removed || run.gold < shop.removeCost) return false;
  run.gold -= shop.removeCost; shop.removed = true; removeCard(run, uid);
  return true;
}

// ---------------------------------------------------------------- events
// Each choice: {label, detail, can(run), apply(run, rng) -> {msg, pick?:'remove'|'upgrade'}}
export const EVENTS = [
  {
    id: 'passenger', title: 'The Lost Passenger',
    text: 'A pale child in a sailor suit sits alone in third class, clutching a ticket for a train that left in 1911. "Is this my stop?"',
    choices: [
      { label: 'Pay her fare', detail: 'Lose 35 fare. Gain a keepsake.', can: (r) => r.gold >= 35,
        apply: (r, rng) => { r.gold -= 35; const k = randomKeepsake(r, rng); addKeepsake(r, k); return { msg: k ? `She leaves you a ${KEEPSAKES[k].name}.` : 'She smiles and fades.' }; } },
      { label: 'Walk her to the window', detail: 'Lose 6 HP. Upgrade a card.', can: (r) => r.hp > 6 && r.deck.some(canUpgrade),
        apply: (r) => { r.hp -= 6; return { msg: 'Her cold hand guides yours.', pick: 'upgrade' }; } },
      { label: 'Leave her be', detail: 'Nothing happens.', can: () => true, apply: () => ({ msg: 'The compartment is empty when you look back.' }) },
    ],
  },
  {
    id: 'mailcar', title: 'The Abandoned Mail Car',
    text: 'Sacks of undelivered letters, all addressed to people long dead. Something glints among them. Something else is breathing.',
    choices: [
      { label: 'Rummage through it', detail: 'Gain 70 fare. Add a Dread curse to your deck.', can: () => true,
        apply: (r) => { r.gold += 70; r.deck.push(makeCard('dread')); return { msg: 'Coins - and a letter addressed to you.' }; } },
      { label: 'Read one letter', detail: 'Lose 4 HP. Gain a random uncommon card.', can: (r) => r.hp > 4,
        apply: (r, rng) => { r.hp -= 4; const c = rng.pick(POOL.filter((p) => p.rarity === 'uncommon')); addCard(r, c.id); return { msg: `The words become ${c.name}.` }; } },
      { label: 'Seal the door', detail: 'Nothing happens.', can: () => true, apply: () => ({ msg: 'The breathing stops. Probably.' }) },
    ],
  },
  {
    id: 'fortune', title: "The Fortune Teller's Carriage",
    text: 'Velvet curtains, a crystal of fog. "The line ends at dawn, conductor. I can lighten your load - for a price."',
    choices: [
      { label: 'Let her read your palm', detail: 'Lose 8 HP. Gain a random rare card.', can: (r) => r.hp > 8,
        apply: (r, rng) => { r.hp -= 8; const c = rng.pick(POOL.filter((p) => p.rarity === 'rare')); addCard(r, c.id); return { msg: `She sees ${c.name} in your future.` }; } },
      { label: 'Pay to forget', detail: 'Lose 40 fare. Remove a card from your deck.', can: (r) => r.gold >= 40 && r.deck.length > 5,
        apply: (r) => { r.gold -= 40; return { msg: 'Choose what to forget.', pick: 'remove' }; } },
      { label: 'Decline politely', detail: 'Nothing happens.', can: () => true, apply: () => ({ msg: '"We shall meet at the terminus."' }) },
    ],
  },
  {
    id: 'tender', title: 'The Coal Tender Spill',
    text: 'The tender has split open over the track. Black coal, still warm, and in it a faint ember that hums like a heart.',
    choices: [
      { label: 'Swallow the ember', detail: 'Gain 7 max HP. Lose 30 fare to the stoker.', can: (r) => r.gold >= 30,
        apply: (r) => { r.gold -= 30; r.maxHp += 7; r.hp += 7; return { msg: 'Warmth floods your chest.' }; } },
      { label: 'Shovel it all back', detail: 'Lose 10 HP. Upgrade 2 random cards.', can: (r) => r.hp > 10,
        apply: (r, rng) => {
          r.hp -= 10;
          const ups = rng.shuffle(r.deck.filter(canUpgrade)).slice(0, 2);
          for (const c of ups) c.up = true;
          return { msg: `Upgraded: ${ups.map((c) => CARDS[c.id].name).join(', ') || 'nothing'}.` };
        } },
      { label: 'Step around it', detail: 'Nothing happens.', can: () => true, apply: () => ({ msg: 'The ember gutters out behind you.' }) },
    ],
  },
  {
    id: 'signalbox', title: 'The Signal Box Keeper',
    text: 'An old keeper with a lantern for an eye waves you into his box. "Tea, conductor? Or a lesson in signals?"',
    choices: [
      { label: 'Take the tea', detail: 'Heal 15 HP.', can: () => true,
        apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 15); return { msg: 'Strong, sweet and very hot.' }; } },
      { label: 'Learn the signals', detail: 'Add Signal Red to your deck. Lose 5 HP.', can: (r) => r.hp > 5,
        apply: (r) => { r.hp -= 5; addCard(r, 'redsignal'); return { msg: 'Red means stop. Everything stops.' }; } },
    ],
  },
];

export function eventFor(run, node) {
  return stream(run.seed, 'event' + node.id).pick(EVENTS);
}

export function chooseEvent(run, node, ev, i) {
  const ch = ev.choices[i];
  if (!ch || !ch.can(run)) return null;
  run.stats.stations++;
  return ch.apply(run, stream(run.seed, 'evchoice' + node.id));
}
