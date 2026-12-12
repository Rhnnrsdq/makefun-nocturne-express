// Combat state machine: draw, play, statuses, enemy turns, win/lose. Pure logic, no DOM.
// Every state change pushes a small event into c.events so the renderer can animate it.
import { RUN } from './config.js';
import { stream } from './random.js';
import { CARDS, STATUS, cardView } from './cards.js';
import { spawnEnemy, chooseIntent, checkPhase } from './enemies.js';
import { KEEPSAKES } from './keepsakes.js';

export function createCombat(run, enemyIds, tag) {
  const c = {
    rngDeck: stream(run.seed, 'deck' + tag),
    rngAI: stream(run.seed, 'ai' + tag),
    depth: Math.max(0, run.depth),
    player: { hp: run.hp, maxHp: run.maxHp, block: 0, statuses: {} },
    enemies: [],
    draw: [], hand: [], discard: [], burned: [],
    energy: 0, maxEnergy: RUN.energy,
    turn: 0, attacksThisTurn: 0, cardsPlayed: 0,
    keepsakes: run.keepsakes.slice(),
    events: [], over: null, nextUid: 1000,
  };
  const rngSpawn = stream(run.seed, 'spawn' + tag);
  for (const id of enemyIds) c.enemies.push(spawnEnemy(id, rngSpawn, c.depth, c.nextUid++));
  c.draw = c.rngDeck.shuffle(run.deck.map((d) => ({ uid: d.uid, id: d.id, up: d.up })));
  for (const e of c.enemies) chooseIntent(e, aiCtx(c));
  for (const k of c.keepsakes) KEEPSAKES[k].combatStart?.(api(c));
  startTurn(c);
  return c;
}

// ---------------------------------------------------------------- helpers
export const alive = (c) => c.enemies.filter((e) => e.hp > 0);
const aiCtx = (c) => ({ rng: c.rngAI, allies: alive(c).length });
const ev = (c, e) => c.events.push(e);
const st = (ent, s) => ent.statuses[s] || 0;

function addStatus(c, ent, s, n, who) {
  ent.statuses[s] = st(ent, s) + n;
  ev(c, { t: 'status', who, s, n });
}

function gainBlock(c, n, fromCard) {
  const amt = Math.max(0, n + (fromCard ? st(c.player, 'bracing') : 0));
  c.player.block += amt;
  ev(c, { t: 'block', who: 'player', n: amt });
}

export function attackValue(src, target, base) {
  let d = base + st(src, 'momentum');
  if (st(src, 'fogbound')) d = Math.floor(d * 0.75);
  if (target && st(target, 'derailed')) d = Math.floor(d * 1.5);
  return Math.max(0, d);
}

// Apply raw damage to an entity (after attack modifiers), through block.
function hurt(c, ent, who, dmg, kind = 'hit') {
  const blocked = Math.min(ent.block, dmg);
  ent.block -= blocked;
  const lost = Math.min(ent.hp, dmg - blocked);
  ent.hp -= lost;
  ev(c, { t: 'dmg', who, n: lost, blocked, kind });
  if (who === 'player') {
    if (ent.hp <= 0) c.over = 'lose';
  } else if (ent.hp <= 0) {
    ent.block = 0;
    ent.statuses = {};
    ev(c, { t: 'die', who });
    for (const k of c.keepsakes) KEEPSAKES[k].enemyDied?.(api(c));
    // Minions flee once every non-minion foe is gone.
    if (!alive(c).some((e) => !e.minion)) for (const m of alive(c)) { m.hp = 0; ev(c, { t: 'die', who: m.uid, fled: true }); }
    if (!alive(c).length && !c.over) c.over = 'win';
  } else if (checkPhase(ent)) {
    chooseIntent(ent, aiCtx(c));
    ev(c, { t: 'phase', who });
  }
  return lost;
}

function loseHp(c, n) {
  const lost = Math.min(c.player.hp, n);
  c.player.hp -= lost;
  ev(c, { t: 'dmg', who: 'player', n: lost, blocked: 0, kind: 'self' });
  if (c.player.hp <= 0) c.over = 'lose';
}

function drawCards(c, n) {
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= RUN.maxHand) return;
    if (!c.draw.length) {
      if (!c.discard.length) return;
      c.draw = c.rngDeck.shuffle(c.discard);
      c.discard = [];
      ev(c, { t: 'shuffle' });
    }
    c.hand.push(c.draw.pop());
    ev(c, { t: 'draw' });
  }
}

function burn(c, card) {
  c.burned.push(card);
  ev(c, { t: 'burn', id: card.id });
  const oil = st(c.player, 'lampoil');
  if (oil) gainBlock(c, oil, false);
}

// Keepsake api: a narrow surface the relic hooks can touch.
function api(c) {
  return {
    gainBlock: (n) => gainBlock(c, n, false),
    gainEnergy: (n) => { c.energy += n; ev(c, { t: 'energy', n }); },
    draw: (n) => drawCards(c, n),
    applySelf: (s, n) => addStatus(c, c.player, s, n, 'player'),
    applyAll: (s, n) => { for (const e of alive(c)) addStatus(c, e, s, n, e.uid); },
    dmgAll: (n) => { for (const e of alive(c)) if (!c.over) hurt(c, e, e.uid, n, 'relic'); },
  };
}

// Tick a status that counts down (scald deals damage first).
function tickStatuses(c, ent, who) {
  for (const s of Object.keys(ent.statuses)) {
    if (STATUS[s].tick) { ent.statuses[s]--; if (ent.statuses[s] <= 0) delete ent.statuses[s]; }
  }
}
function scald(c, ent, who) {
  const n = st(ent, 'scald');
  if (!n) return;
  if (who === 'player') loseHp(c, n);
  else hurt(c, ent, who, n, 'scald');
  if (ent.statuses.scald) { ent.statuses.scald--; if (!ent.statuses.scald) delete ent.statuses.scald; }
}

// ---------------------------------------------------------------- turns
export function startTurn(c) {
  if (c.over) return;
  c.turn++;
  c.attacksThisTurn = 0;
  c.player.block = 0;
  c.energy = c.maxEnergy;
  ev(c, { t: 'turn', n: c.turn });
  scald(c, c.player, 'player');
  if (c.over) return;
  const p = c.player;
  if (st(p, 'firebox')) addStatus(c, p, 'momentum', st(p, 'firebox'), 'player');
  if (st(p, 'nightshift')) for (const e of alive(c)) if (!c.over) hurt(c, e, e.uid, st(p, 'nightshift'), 'power');
  for (const k of c.keepsakes) KEEPSAKES[k].turnStart?.(api(c), c.turn);
  drawCards(c, RUN.handSize + st(p, 'timetable'));
}

export function canPlay(c, i) {
  const card = c.hand[i];
  if (!card || c.over) return false;
  const v = cardView(card);
  return !v.unplayable && v.cost <= c.energy;
}

export function needsTarget(c, i) {
  const card = c.hand[i];
  return !!card && cardView(card).target === 'enemy' && alive(c).length > 1;
}

export function playCard(c, i, targetUid) {
  if (!canPlay(c, i)) return false;
  const card = c.hand[i];
  const v = cardView(card);
  let target = null;
  if (v.target === 'enemy') {
    const live = alive(c);
    target = live.find((e) => e.uid === targetUid) || (live.length === 1 ? live[0] : null);
    if (!target) return false;
  }
  c.hand.splice(i, 1);
  c.energy -= v.cost;
  c.cardsPlayed++;
  ev(c, { t: 'play', id: card.id, uid: card.uid, type: v.type, target: target ? target.uid : null });
  const p = c.player;
  for (const e of v.fx) {
    if (c.over) break;
    switch (e.op) {
      case 'dmg':
        for (let h = 0; h < (e.hits || 1) && target.hp > 0 && !c.over; h++) hurt(c, target, target.uid, attackValue(p, target, e.n), 'hit');
        break;
      case 'dmgAll':
        for (let h = 0; h < (e.hits || 1); h++) for (const t of alive(c)) if (!c.over) hurt(c, t, t.uid, attackValue(p, t, e.n), 'hit');
        break;
      case 'dmgGuard': if (target.hp > 0) hurt(c, target, target.uid, attackValue(p, target, p.block), 'hit'); break;
      case 'block': gainBlock(c, e.n, true); break;
      case 'doubleGuard': gainBlock(c, p.block, false); break;
      case 'draw': drawCards(c, e.n); break;
      case 'energy': c.energy += e.n; ev(c, { t: 'energy', n: e.n }); break;
      case 'hp': loseHp(c, e.n); break;
      case 'apply':
        if (e.to === 'self') addStatus(c, p, e.s, e.n, 'player');
        else if (e.to === 'all') for (const t of alive(c)) addStatus(c, t, e.s, e.n, t.uid);
        else if (target.hp > 0) addStatus(c, target, e.s, e.n, target.uid);
        break;
      case 'power': addStatus(c, p, e.s, e.n, 'player'); break;
    }
  }
  if (v.type === 'attack') {
    c.attacksThisTurn++;
    if (st(p, 'spiritfare')) gainBlock(c, st(p, 'spiritfare'), false);
    for (const k of c.keepsakes) if (!c.over) KEEPSAKES[k].attackPlayed?.(api(c), c.attacksThisTurn);
  }
  if (v.type === 'power') { /* powers leave play */ } else if (v.exhaust) burn(c, card);
  else c.discard.push(card);
  return true;
}

export function endTurn(c) {
  if (c.over) return;
  const p = c.player;
  // Hand: retain keeps, Dread stings, the rest is discarded.
  const keep = [];
  for (const card of c.hand) {
    const v = cardView(card);
    if (card.id === 'dread') { loseHp(c, 1); c.discard.push(card); } else if (v.retain) keep.push(card);
    else c.discard.push(card);
  }
  c.hand = keep;
  if (c.over) return;
  if (st(p, 'hull')) gainBlock(c, st(p, 'hull'), false);
  tickStatuses(c, p, 'player');
  enemyTurn(c);
  if (c.over) return;
  startTurn(c);
}

export function intentDamage(c, e) {
  const a = e.intent?.actions.find((x) => x.type === 'attack');
  if (!a) return null;
  return { per: attackValue(e, c.player, a.n), hits: a.hits || 1 };
}

function enemyTurn(c) {
  ev(c, { t: 'enemyPhase' });
  for (const e of c.enemies.slice()) {
    if (e.hp <= 0 || c.over) continue;
    e.block = 0;
    scald(c, e, e.uid);
    if (e.hp <= 0 || c.over) continue;
    ev(c, { t: 'act', who: e.uid, kind: e.intent.kind, label: e.intent.label });
    for (const a of e.intent.actions) {
      if (c.over) break;
      switch (a.type) {
        case 'attack':
          for (let h = 0; h < (a.hits || 1) && !c.over; h++) hurt(c, c.player, 'player', attackValue(e, c.player, a.n), 'hit');
          break;
        case 'block': e.block += a.n; ev(c, { t: 'block', who: e.uid, n: a.n }); break;
        case 'blockAll': for (const o of alive(c)) { o.block += a.n; ev(c, { t: 'block', who: o.uid, n: a.n }); } break;
        case 'buff': addStatus(c, e, a.s, a.n, e.uid); break;
        case 'debuff': addStatus(c, c.player, a.s, a.n, 'player'); break;
        case 'curse':
          for (let k = 0; k < a.n; k++) c.discard.push({ uid: c.nextUid++, id: 'dread', up: false });
          ev(c, { t: 'curse', n: a.n });
          break;
        case 'summon': {
          if (alive(c).length >= 4) break;
          const m = spawnEnemy(a.id, c.rngAI, c.depth, c.nextUid++);
          c.enemies.push(m);
          chooseIntent(m, aiCtx(c));
          m.fresh = true;
          ev(c, { t: 'summon', who: m.uid });
          break;
        }
        case 'charge': ev(c, { t: 'charge', who: e.uid }); break;
      }
    }
    tickStatuses(c, e, e.uid);
  }
  if (c.over) return;
  for (const e of alive(c)) { if (e.fresh) e.fresh = false; else chooseIntent(e, aiCtx(c)); }
}

export const pileCounts = (c) => ({ draw: c.draw.length, discard: c.discard.length, burned: c.burned.length });
export const isCurse = (id) => CARDS[id].type === 'curse';
