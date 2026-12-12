// Boot and screen routing for Nocturne Express.
import { W, H } from './config.js';
import { parseSeed } from './random.js';
import * as R from './run.js';
import * as K from './combat.js';
import { cardView } from './cards.js';
import { render } from './screens.js';
import { initRender, drawFrame, applyEvents, setSpeed, enemyCenter, PLAYER_POS, resetCombatVisuals } from './render.js';
import { initInput } from './input.js';
import { sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const G = {
  screen: 'title', seed: parseSeed(params.get('seed')) ?? (Date.now() % 100000),
  run: null, combat: null, node: null, sel: null, selNeedsTarget: false, hoverEnemy: null,
  rewards: null, shop: null, event: null, eventResult: null, pick: null, toast: '', muted: false, frozen: false, endTime: 0,
};

const stage = document.getElementById('stage');
const ui = document.getElementById('ui');
const fxLayer = document.getElementById('fx');
const canvas = document.getElementById('bg');
initRender(canvas);

export function refresh() { ui.innerHTML = render(G); }
let toastTimer = 0;
function toast(msg) {
  G.toast = msg; refresh();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { G.toast = ''; refresh(); }, 1600);
}
function go(screen) {
  G.screen = screen;
  G.sel = null;
  setSpeed(screen === 'combat' ? 22 : screen === 'title' ? 90 : 60);
  refresh();
}
function setUrlSeed(seed) {
  const p = new URLSearchParams(location.search);
  p.set('seed', seed);
  history.replaceState(null, '', `${location.pathname}?${p}`);
}

// ---------------------------------------------------------------- combat flow
function beginCombat(node) {
  resetCombatVisuals();
  G.combat = K.createCombat(G.run, R.encounterFor(G.run, node), node.id);
  G.combat.events.length = 0;
  go('combat');
  sfx('whistle');
}

function play(i, targetUid) {
  const c = G.combat;
  const el = ui.querySelector(`.hand .card[data-arg="${i}"]`);
  const v = cardView(c.hand[i]);
  if (!K.playCard(c, i, targetUid)) return;
  sfx('card');
  if (el) flyCard(el, v.target === 'enemy' ? enemyCenter(c.events[0].target) : v.type === 'attack' ? { x: 920, y: 330 } : { x: PLAYER_POS.x, y: PLAYER_POS.y - 100 });
  applyEvents(c.events, sfx);
  c.events.length = 0;
  G.sel = null;
  refresh();
  checkOver();
}

function flyCard(el, to) {
  const fly = el.cloneNode(true);
  fly.classList.add('flyer');
  fly.removeAttribute('data-act');
  fxLayer.appendChild(fly);
  const x0 = parseFloat(el.style.left), y0 = parseFloat(el.style.top) - 50;
  fly.style.left = x0 + 'px'; fly.style.top = y0 + 'px';
  const dx = to.x - (x0 + 75), dy = to.y - (y0 + 105);
  const anim = fly.animate([
    { transform: 'translate(0,0) rotate(0) scale(1.05)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 60}px) rotate(-8deg) scale(0.8)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px,${dy}px) rotate(14deg) scale(0.3)`, opacity: 0 },
  ], { duration: 340, easing: 'ease-in' });
  anim.onfinish = () => fly.remove();
}

function checkOver() {
  const c = G.combat;
  if (!c.over || c.done) return;
  c.done = true;
  setTimeout(() => {
    R.finishFight(G.run, c.player.hp);
    const node = G.run.map.byId[G.run.current];
    if (G.run.over === 'dead') { G.endTime = Date.now(); sfx('lose'); go('dead'); return; }
    if (node.type === 'boss') { G.run.over = 'win'; G.endTime = Date.now(); sfx('victory'); go('win'); return; }
    G.rewards = R.fightRewards(G.run, node);
    R.claimFare(G.run, G.rewards);
    sfx('coin');
    go('reward');
  }, 1100);
}

// ---------------------------------------------------------------- actions (data-act targets)
function newRunWith(seed) {
  G.seed = seed;
  G.run = R.newRun(seed);
  G.combat = null;
  setUrlSeed(seed);
  sfx('whistle');
  go('map');
}

const A = {
  start() {
    const v = document.getElementById('seedIn')?.value;
    newRunWith(parseSeed(v) ?? G.seed);
  },
  retry: () => newRunWith(G.run.seed),
  newRun: () => newRunWith((Date.now() * 7) % 1000000),
  mute() { G.muted = toggleMute(); refresh(); },
  travel(id) {
    const node = R.travel(G.run, id);
    if (!node) return;
    sfx('bell');
    if (['fight', 'elite', 'boss'].includes(node.type)) beginCombat(node);
    else if (node.type === 'rest') go('rest');
    else if (node.type === 'shop') { G.shop = R.makeShop(G.run, node); go('shop'); }
    else { G.event = R.eventFor(G.run, node); G.eventResult = null; go('event'); }
  },
  card(arg) {
    const c = G.combat;
    if (!c || c.over || G.screen !== 'combat') return;
    const i = Number(arg);
    if (i >= c.hand.length) return;
    if (G.sel === i) { if (!G.selNeedsTarget) play(i, null); return; }
    if (!K.canPlay(c, i)) {
      const v = cardView(c.hand[i]);
      toast(v.unplayable ? `${v.name} cannot be played` : 'Not enough steam');
      return;
    }
    G.sel = i;
    G.selNeedsTarget = K.needsTarget(c, i);
    sfx('click');
    refresh();
  },
  target(uid) { if (G.sel != null && G.screen === 'combat') play(G.sel, uid); },
  confirm() {
    if (G.sel == null) return A.endTurn();
    if (!G.selNeedsTarget) return play(G.sel, null);
    const t = G.hoverEnemy ?? K.alive(G.combat)[0]?.uid;
    play(G.sel, t);
  },
  deselect() { if (G.sel != null) { G.sel = null; refresh(); } else if (G.screen === 'pick' && G.pick.cancel) A.pickCancel(); },
  endTurn() {
    const c = G.combat;
    if (!c || c.over || G.screen !== 'combat') return;
    G.sel = null;
    K.endTurn(c);
    applyEvents(c.events, sfx);
    c.events.length = 0;
    setTimeout(() => sfx('turn'), 500);
    refresh();
    checkOver();
  },
  takeCard(i) {
    const rw = G.rewards;
    if (rw.taken) return;
    R.addCard(G.run, rw.cards[Number(i)]);
    rw.taken = true;
    sfx('card');
    refresh();
  },
  skipCard() { A.leave(); },
  takeKeepsake() { const rw = G.rewards; if (rw.keepsake && !rw.ksTaken) { R.addKeepsake(G.run, rw.keepsake); rw.ksTaken = true; sfx('coin'); refresh(); } },
  leave() {
    if (G.screen === 'reward' && G.rewards.keepsake && !G.rewards.ksTaken) R.addKeepsake(G.run, G.rewards.keepsake);
    go('map');
  },
  buyCard(i) { if (R.buyCard(G.run, G.shop, Number(i))) { sfx('coin'); refresh(); } else toast('Not enough fare'); },
  buyKeepsake() { if (R.buyKeepsake(G.run, G.shop)) { sfx('coin'); refresh(); } else toast('Not enough fare'); },
  shopRemove() {
    if (G.run.gold < G.shop.removeCost) return toast('Not enough fare');
    G.pick = { mode: 'remove', cancel: true, back: 'shop', shop: true };
    go('pick');
  },
  eventChoice(i) {
    const res = R.chooseEvent(G.run, G.run.map.byId[G.run.current], G.event, Number(i));
    if (!res) return;
    G.eventResult = res;
    sfx('click');
    if (res.pick) { G.pick = { mode: res.pick, cancel: false, back: 'event' }; go('pick'); } else refresh();
  },
  restHeal() { const n = R.restHeal(G.run); sfx('block'); go('map'); toast(`Rested by the stove: +${n} HP`); },
  restUpgrade() { G.pick = { mode: 'upgrade', cancel: true, back: 'rest', rest: true }; go('pick'); },
  pickCard(uid) {
    const p = G.pick;
    uid = Number(uid);
    if (p.mode === 'upgrade') { R.upgradeCard(G.run, uid); sfx('block'); if (p.rest) G.run.stats.stations++; }
    if (p.mode === 'remove') { if (p.shop) R.buyRemoval(G.run, G.shop, uid); else R.removeCard(G.run, uid); sfx('curse'); }
    go(p.rest ? 'map' : p.back);
  },
  pickCancel() { if (G.pick?.cancel) go(G.pick.back); },
  viewDeck() {
    if (G.screen === 'pick') return;
    G.pick = { mode: 'view', cancel: true, back: G.screen };
    const sel = G.sel;
    go('pick');
    G.sel = sel;
  },
};

// ---------------------------------------------------------------- stage scaling + loop
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  stage.style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', fit);
fit();

const shot = params.get('shot');
if (shot) {
  Object.assign(G, stageShot(shot, G.seed));
  G.frozen = true;
  stage.classList.add('frozen');
  setSpeed(0);
} else if (params.get('seed') != null && params.get('play') === '1') {
  newRunWith(G.seed);
}
initInput({ stage, canvas, ui, G, A, refresh });
refresh();

let last = performance.now();
function loop(now) {
  const dt = G.frozen ? 0 : Math.min(0.05, (now - last) / 1000);
  last = now;
  drawFrame(G, dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
