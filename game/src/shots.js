// Screenshot staging (?shot=cover|map|reward|boss). Every state is built through the game's own run and
// combat logic: real map walk, real fights (auto-played), real hands dealt from real piles, real statuses.
import * as R from './run.js';
import * as K from './combat.js';
import { cardView } from './cards.js';
import { ENCOUNTERS } from './enemies.js';
import { applyEvents, computeLayout } from './render.js';

// One greedy turn (powers, attacks, then guard), the same policy as tools/check-deck.mjs.
// `defend`: guard first when a big hit is coming (the check tool's rule).
function autoTurn(c, prefer = [], defend = false) {
  const incoming = K.alive(c).reduce((s, e) => { const d = K.intentDamage(c, e); return s + (d ? d.per * d.hits : 0); }, 0);
  const order = defend && incoming >= 14 ? ['power', 'skill', 'attack'] : ['power', 'attack', 'skill'];
  for (const want of order) {
    let played = true;
    while (played && !c.over) {
      played = false;
      for (let i = 0; i < c.hand.length; i++) {
        const v = cardView(c.hand[i]);
        if (v.type !== want || !K.canPlay(c, i)) continue;
        if (prefer.length && !prefer.includes(v.id) && c.hand.some((h, j) => prefer.includes(h.id) && K.canPlay(c, j))) continue;
        const t = K.alive(c).sort((a, b) => a.hp - b.hp)[0];
        if (K.playCard(c, i, t?.uid)) { played = true; break; }
      }
    }
  }
  c.events.length = 0;
}
function autoFight(run, node, defend = false) {
  const c = K.createCombat(run, R.encounterFor(run, node), node.id);
  for (let n = 0; n < 40 && !c.over; n++) { autoTurn(c, [], defend); if (!c.over) K.endTurn(c); }
  R.finishFight(run, Math.max(1, c.player.hp)); // staging never ends the run early
  return c;
}

// Resolve the station just travelled to, as a player would (take the first reward card).
function resolve(run, node, takeIds = []) {
  if (['fight', 'elite'].includes(node.type)) {
    autoFight(run, node);
    const rw = R.fightRewards(run, node);
    R.claimFare(run, rw);
    const pick = rw.cards.find((id) => takeIds.includes(id)) ?? rw.cards[0];
    R.addCard(run, pick);
    if (rw.keepsake) R.addKeepsake(run, rw.keepsake);
    return rw;
  }
  if (node.type === 'rest') R.restHeal(run);
  if (node.type === 'shop') {
    const shop = R.makeShop(run, node);
    if (shop.keepsake) R.buyKeepsake(run, shop);
    shop.cards.forEach((_, i) => R.buyCard(run, shop, i));
  }
  if (node.type === 'event') {
    const ev = R.eventFor(run, node);
    const i = ev.choices.findIndex((ch) => ch.can(run));
    const res = R.chooseEvent(run, node, ev, i);
    if (res?.pick === 'upgrade') R.upgradeCard(run, run.deck.find((c) => !c.up && c.id !== 'dread').uid);
    if (res?.pick === 'remove') R.removeCard(run, run.deck[0].uid);
  }
  return null;
}

// Walk `steps` stations, preferring the given node types in order.
function walk(run, steps, prefer = ['fight', 'event', 'shop', 'rest', 'elite']) {
  for (let s = 0; s < steps; s++) {
    const opts = R.reachable(run).map((id) => run.map.byId[id]);
    const node = prefer.map((t) => opts.find((n) => n.type === t)).find(Boolean) || opts[0];
    R.travel(run, node.id);
    resolve(run, node);
  }
}

// Move named cards (from the draw/discard piles) into the hand; `top` goes on top of the draw pile.
function stageHand(c, ids, top = []) {
  c.draw.push(...c.hand);
  c.hand = [];
  const take = (id) => {
    for (const pile of [c.draw, c.discard]) {
      const k = pile.findIndex((x) => x.id === id);
      if (k >= 0) return pile.splice(k, 1)[0];
    }
    return null;
  };
  for (const id of ids) { const x = take(id); if (x) c.hand.push(x); }
  for (const id of top) { const x = take(id); if (x) c.draw.push(x); }
}
const idx = (c, id) => c.hand.findIndex((h) => h.id === id);

export function stageShot(mode, seed) {
  const run = R.newRun(seed);
  run.stats.start = Date.now() - 14 * 60000 - 32000;
  const base = { seed, run, sel: null, selNeedsTarget: false, hoverEnemy: null };

  if (mode === 'map') {
    walk(run, 4);
    return { ...base, screen: 'map' };
  }

  if (mode === 'reward') {
    // Ride the line until a platform offers three different rarities.
    for (let s = 0; s < 5; s++) {
      const opts = R.reachable(run).map((id) => run.map.byId[id]);
      const fights = opts.filter((n) => n.type === 'fight' || n.type === 'elite');
      const good = fights.find((n) => new Set(R.fightRewards(run, n).cards.map((id) => cardView({ id }).rarity)).size === 3);
      const node = good || fights[0] || opts[0];
      R.travel(run, node.id);
      if (good) {
        // A rested conductor with a few collected cards boards this elite; the HP after it is earned in the fight.
        for (const id of ['cowcatcher', 'rush', 'throttle', 'hull']) R.addCard(run, id);
        run.hp = run.maxHp;
        autoFight(run, node, true);
        const rw = R.fightRewards(run, node);
        R.claimFare(run, rw);
        return { ...base, screen: 'reward', rewards: rw };
      }
      resolve(run, node);
    }
    const node = run.map.byId[run.current];
    return { ...base, screen: 'reward', rewards: R.fightRewards(run, node) };
  }

  if (mode === 'boss') {
    walk(run, run.map.cols.length - 1, ['shop', 'event', 'fight', 'rest', 'elite']);
    R.addCard(run, 'hull');
    run.hp = Math.max(run.hp, Math.round(run.maxHp * 0.8));
    const boss = run.map.cols.at(-1)[0];
    R.travel(run, boss.id);
    const c = K.createCombat(run, ENCOUNTERS.boss[0], boss.id);
    stageHand(c, ['hull', 'punch', 'punch', 'brace', 'signal']);
    K.playCard(c, idx(c, 'hull'));
    autoTurn(c);
    K.endTurn(c);
    // Fight on until the Stationmaster enters the last hour and readies his big toll.
    const b = c.enemies[0];
    for (let n = 0; n < 30 && !c.over; n++) {
      if (b.phase === 2 && b.intent.label === 'Midnight Toll') break;
      autoTurn(c);
      if (!c.over) K.endTurn(c);
      if (c.player.hp < 20) c.player.hp = 20 + (n % 5); // keep the conductor standing for the portrait
    }
    c.events.length = 0;
    return { ...base, screen: 'combat', combat: c };
  }

  // cover: mid-fight against two enemies with a lifted card and a damage number in the air.
  walk(run, 2);
  for (const id of ['handbrake', 'quickfare', 'spike', 'vent', 'stub', 'terminus', 'hull']) R.addCard(run, id);
  R.addKeepsake(run, 'signalflag');
  R.addKeepsake(run, 'lantern');
  const opts = R.reachable(run).map((id) => run.map.byId[id]);
  const node = opts.find((n) => n.type === 'fight') || opts[0];
  R.travel(run, node.id);
  const enc = R.encounterFor(run, node);
  const c = K.createCombat(run, enc.length === 2 ? enc : ['porter', 'wraith'], node.id);
  // Turn 1: a Signal Lamp on the larger foe (real Derailed), one punch, then the enemies answer.
  stageHand(c, ['signal', 'punch', 'brace', 'punch', 'punch']);
  const big = () => K.alive(c).sort((a, b) => b.hp - a.hp)[0];
  K.playCard(c, idx(c, 'signal'), big().uid);
  K.playCard(c, idx(c, 'punch'), big().uid);
  K.endTurn(c);
  stageHand(c, ['handbrake', 'quickfare', 'spike', 'vent', 'stub'], ['hull', 'terminus']);
  K.playCard(c, idx(c, 'handbrake'));
  c.events.length = 0;
  computeLayout(c);
  K.playCard(c, idx(c, 'quickfare'), big().uid);
  applyEvents(c.events.filter((e) => e.t === 'dmg'), null, 0.35);
  c.events.length = 0;
  const sel = idx(c, 'spike');
  return { ...base, screen: 'combat', combat: c, sel, selNeedsTarget: K.needsTarget(c, sel), hoverEnemy: K.alive(c)[0].uid };
}
