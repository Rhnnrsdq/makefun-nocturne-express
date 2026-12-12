// Node check for Nocturne Express pure modules: pool validation (+ auto-played runs once run/combat exist).
import { CARDS, POOL, STARTER_DECK, STATUS, cardView } from '../game/src/cards.js';
import { ENEMIES, ENCOUNTERS } from '../game/src/enemies.js';
import { KEEPSAKES } from '../game/src/keepsakes.js';
import assert from 'node:assert/strict';

const count = (arr, key) => arr.reduce((m, x) => ((m[x[key]] = (m[x[key]] || 0) + 1), m), {});
assert.ok(POOL.length >= 34, `pool has ${POOL.length} cards, need 34`);
assert.equal(STARTER_DECK.length, 10);
for (const c of Object.values(CARDS)) {
  const v = cardView({ id: c.id, up: false });
  assert.ok(v.text.length > 0, `${c.id} has rules text`);
  if (c.up) assert.ok(cardView({ id: c.id, up: true }).name.endsWith('+'));
  for (const e of c.fx) if (e.s) assert.ok(STATUS[e.s], `${c.id} unknown status ${e.s}`);
  assert.ok(c.cost <= 3);
}
const powers = POOL.filter((c) => c.type === 'power').length;
assert.ok(powers >= 4, 'need 4 powers');
const mech = (op) => POOL.some((c) => c.fx.some((e) => e.op === op));
for (const op of ['block', 'draw', 'energy', 'dmgAll', 'hp', 'apply', 'power']) assert.ok(mech(op), `mechanic ${op}`);
assert.ok(POOL.some((c) => c.exhaust) && POOL.some((c) => c.retain), 'exhaust + retain');
assert.ok(POOL.some((c) => c.fx.some((e) => e.hits > 1)), 'multi-hit');
const normal = Object.values(ENEMIES).filter((e) => !e.elite && !e.boss);
const elites = Object.values(ENEMIES).filter((e) => e.elite);
const bosses = Object.values(ENEMIES).filter((e) => e.boss);
assert.ok(normal.length >= 8 && elites.length >= 2 && bosses.length >= 1);
for (const list of Object.values(ENCOUNTERS)) for (const enc of list) for (const id of enc) assert.ok(ENEMIES[id], id);
assert.ok(Object.keys(KEEPSAKES).length >= 8);

console.log('cards by type:', count(POOL, 'type'), '| by rarity:', count(POOL, 'rarity'),
  `| pool ${POOL.length}, starter deck ${STARTER_DECK.length}, powers ${powers}`);
console.log(`enemies: ${normal.length} normal, ${elites.length} elite, ${bosses.length} boss | keepsakes: ${Object.keys(KEEPSAKES).length}`);

// ---------------------------------------------------------------- full auto-played runs
const R = await import('../game/src/run.js');
const K = await import('../game/src/combat.js');
const { canUpgrade } = await import('../game/src/cards.js');

function botFight(c) {
  let turns = 0;
  while (!c.over && turns < 60) {
    // Greedy: powers, then attacks, then guard - unless a big hit is coming, then guard first.
    const incoming = K.alive(c).reduce((s, e) => { const d = K.intentDamage(c, e); return s + (d ? d.per * d.hits : 0); }, 0);
    const order = incoming >= 14 ? ['power', 'skill', 'attack'] : ['power', 'attack', 'skill'];
    for (const want of order) {
      let played = true;
      while (played && !c.over) {
        played = false;
        for (let i = 0; i < c.hand.length; i++) {
          const v = cardView(c.hand[i]);
          if (v.type !== want || !K.canPlay(c, i)) continue;
          const tgt = K.alive(c).sort((a, b) => a.hp - b.hp)[0];
          if (K.playCard(c, i, tgt?.uid)) { played = true; break; }
        }
      }
    }
    c.events.length = 0;
    if (!c.over) { K.endTurn(c); turns++; }
  }
  return turns;
}

let wins = 0, stationsTotal = 0, totalTurns = 0;
const RUNS = 40;
for (let seed = 1; seed <= RUNS; seed++) {
  const run = R.newRun(seed);
  // map must reach the boss from every start
  const boss = run.map.cols.at(-1)[0].id;
  const reach = (id) => id === boss || run.map.byId[id].next.some(reach);
  for (const n of run.map.cols.flat()) assert.ok(reach(n.id), `seed ${seed}: ${n.id} cannot reach boss`);
  assert.ok(run.map.cols.flat().length >= 11 && run.map.cols.flat().length <= 18);
  // determinism: same seed -> same map + first rewards
  const twin = R.newRun(seed);
  assert.equal(JSON.stringify(twin.map.cols.flat().map((n) => [n.type, n.next])), JSON.stringify(run.map.cols.flat().map((n) => [n.type, n.next])));

  let guard = 0;
  while (!run.over && guard++ < 20) {
    const opts = R.reachable(run).map((id) => run.map.byId[id]);
    const pick = (run.hp < run.maxHp * 0.5 && opts.find((n) => n.type === 'rest')) || opts.find((n) => n.type !== 'elite') || opts[0];
    const node = R.travel(run, pick.id);
    if (['fight', 'elite', 'boss'].includes(node.type)) {
      const c = K.createCombat(run, R.encounterFor(run, node), node.id);
      totalTurns += botFight(c);
      assert.ok(c.over, `seed ${seed}: fight at ${node.id} did not end`);
      R.finishFight(run, c.player.hp);
      if (run.over) break;
      if (node.type === 'boss') { run.over = 'win'; break; }
      const rw = R.fightRewards(run, node);
      R.claimFare(run, rw);
      R.addCard(run, rw.cards[0]);
      if (rw.keepsake) R.addKeepsake(run, rw.keepsake);
    } else if (node.type === 'rest') {
      const up = run.deck.find(canUpgrade);
      if (run.hp < run.maxHp * 0.7 || !up) R.restHeal(run); else R.upgradeCard(run, up.uid);
    } else if (node.type === 'shop') {
      const shop = R.makeShop(run, node);
      shop.cards.forEach((_, i) => R.buyCard(run, shop, i));
    } else if (node.type === 'event') {
      const e = R.eventFor(run, node);
      const i = e.choices.findIndex((ch) => ch.can(run));
      const res = R.chooseEvent(run, node, e, i);
      if (res?.pick === 'upgrade') R.upgradeCard(run, run.deck.find(canUpgrade).uid);
      if (res?.pick === 'remove') R.removeCard(run, run.deck[0].uid);
    }
  }
  assert.ok(run.over === 'win' || run.over === 'dead', `seed ${seed} did not terminate`);
  if (process.env.DBG) console.log(seed, run.over, run.lastStation, run.map.byId[run.current].type, run.hp, run.deck.length);
  if (run.over === "win") wins++;
  stationsTotal += run.over === 'win' ? run.visited.length : run.visited.length - 1;
}
console.log(`runs ${RUNS}, wins ${wins}, deaths ${RUNS - wins}, avg stations cleared ${(stationsTotal / RUNS).toFixed(2)} / ${R.newRun(1).map.cols.length}, avg fight-turns/run ${(totalTurns / RUNS).toFixed(1)}`);
