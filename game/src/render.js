// Canvas renderer: night backdrop, train, conductor, enemy figures, intents and effects.
// Also the shared icon set (SVG path strings, used by DOM and canvas via Path2D) and card markup.
import { W, H, PAL, RARITY_COL, TYPE_COL, TITLE } from './config.js';
import { STATUS, describe } from './cards.js';
import { alive, intentDamage } from './combat.js';

// ---------------------------------------------------------------- icons
export const ICONS = {
  ticket: 'M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v10',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  lamp: 'M9 3h6M8 6h8l1 9H7zM7 15h10M12 15v4M9 21h6M12 9v3',
  coal: 'M5 17l3-7 4 2 3-5 4 10zM4 20h16',
  fist: 'M7 11V7a1.5 1.5 0 0 1 3 0v4M10 10V6a1.5 1.5 0 0 1 3 0v4M13 10V7a1.5 1.5 0 0 1 3 0v5M7 11a2 2 0 0 0-2 2c0 4 3 8 7 8s5-3 5-6v-3',
  swords: 'M4 4l10 10M4 4h4M4 4v4M20 4L10 14M20 4h-4M20 4v4M7 17l-3 3M17 17l3 3M8 13l3 3M16 13l-3 3',
  fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8z',
  wave: 'M3 9c3-3 5 3 9 0s6 3 9 0M3 15c3-3 5 3 9 0s6 3 9 0',
  bolt: 'M13 2L5 14h6l-1 8 8-12h-6z',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 7v5l3 3',
  gear: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2',
  skull: 'M12 3a8 8 0 0 0-8 8c0 3 2 5 3 5v3h10v-3c1 0 3-2 3-5a8 8 0 0 0-8-8zM9 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3M15 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3M10 19v2M14 19v2',
  heart: 'M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z',
  flag: 'M5 21V3M5 4h12l-3 4 3 4H5',
  star: 'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-1z',
  wheel: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M12 3v6M12 15v6M3 12h6M15 12h6',
  whistle: 'M3 10h11a5 5 0 1 1-5 5H3zM14 10V6h4',
  rail: 'M7 2v20M17 2v20M4 6h16M4 12h16M4 18h16',
  moon: 'M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z',
  coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M15 9c-1-1-5-1.5-5 1s5 1.5 5 4-4 2-5 1M12 6v2M12 16v2',
  sword: 'M20 4L9 15M20 4h-5M20 4v5M9 15l-3-1-2 2 4 4 2-2-1-3M6 18l-3 3',
  up: 'M12 20V5M5 12l7-7 7 7',
  down: 'M12 4v15M5 12l7 7 7-7',
  plus: 'M12 5v14M5 12h14',
  deck: 'M5 6h11v15H5zM8 3h11v15',
  cup: 'M5 8h12v5a6 6 0 0 1-12 0zM17 9h2a2 2 0 0 1 0 4h-2M4 21h16',
  question: 'M9 9a3 3 0 1 1 4 2.8c-1 .5-1 1.2-1 2.2M12 18v.5',
  burn: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3-1-5 1-8zM4 21h16',
};

export function iconSVG(name, col = 'currentColor', size = 24, sw = 2) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${ICONS[name] || ICONS.star}"/></svg>`;
}
const P2D = {};
function drawIcon(ctx, name, x, y, size, col, sw = 2.2) {
  P2D[name] ||= new Path2D(ICONS[name]);
  ctx.save();
  ctx.translate(x - size / 2, y - size / 2);
  ctx.scale(size / 24, size / 24);
  ctx.lineWidth = sw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = col;
  ctx.stroke(P2D[name]);
  ctx.restore();
}

// ---------------------------------------------------------------- card markup (DOM)
const RAR_LABEL = { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare', curse: 'Curse' };
export function cardHTML(v, { mods, cls = '', style = '', act = '', arg = '', extra = '' } = {}) {
  const text = v.text && v.type === 'curse' ? v.text : describe(v, mods);
  const rc = RARITY_COL[v.rarity];
  return `<div class="card t-${v.type} r-${v.rarity} ${v.up ? 'up' : ''} ${cls}" style="--rc:${rc};--tc:${TYPE_COL[v.type]};${style}" ${act ? `data-act="${act}" data-arg="${arg}"` : ''}>
  <div class="cframe"><div class="cname">${v.name}</div>
  <div class="cart">${iconSVG(v.icon, v.type === 'curse' ? '#d38bd0' : PAL.brassLight, 52, 1.8)}</div>
  <div class="ctype"><span>${v.type}</span><i style="background:${rc}"></i><span>${RAR_LABEL[v.rarity]}</span></div>
  <div class="ctext"><p>${text.replace(/(\d+)/g, '<b>$1</b>').replace(/(Retain|Burn)\./g, '<em class="kw">$1</em>').replace(/ALL enemies/g, '<u>ALL</u> enemies')}</p></div></div>
  ${v.cost >= 0 ? `<div class="cost">${v.cost}</div>` : ''}${extra}</div>`;
}

// ---------------------------------------------------------------- scene state + effects
let ctx;
const scene = { scroll: 0, speed: 60, shake: 0, t: 0 };
const floats = [];
const parts = [];
const vis = {}; // per-enemy visual state by uid
const pv = { flash: 0, dispHp: null, lunge: 0 };
let layout = [];
let G_DT = 0;
let fogs = [];
let stars = null;

export function initRender(canvas) {
  ctx = canvas.getContext('2d');
  let s = 12345;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  stars = Array.from({ length: 140 }, () => ({ x: r() * W, y: r() * 380, r: r() * 1.4 + 0.3, p: r() * 6 }));
  fogs = Array.from({ length: 26 }, () => ({ x: r() * W, y: 360 + r() * 200, r: 60 + r() * 120, v: 8 + r() * 20, a: 0.04 + r() * 0.07 }));
  for (let i = 0; i < 18; i++) parts.push(steamPuff(r() * W, r()));
}
function steamPuff(x, rr = Math.random()) {
  return { kind: 'steam', x, y: 150 + rr * 90, vx: -40 - rr * 30, vy: -6, r: 18 + rr * 26, age: rr * 6, life: 14, col: 'rgba(210,220,235,' };
}

export function fxFloat(x, y, text, col, size = 34, age = 0) { floats.push({ x, y, text, col, size, age, life: 1.3 }); }
export function fxBurst(x, y, col, n = 14, age = 0, seed = 1) {
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, sp = 80 + r() * 220;
    parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, r: 2 + r() * 3, age, life: 0.7, col });
  }
}
export function fxShake(n) { scene.shake = Math.max(scene.shake, n); }
export function setSpeed(v) { scene.speed = v; }

export function enemyAt(x, y) {
  for (const L of layout) if (L.e.hp > 0 && Math.abs(x - L.x) < L.w / 2 && y < L.y + 30 && y > L.y - L.h - 20) return L.e.uid;
  return null;
}
export function enemyCenter(uid) {
  const L = layout.find((l) => l.e.uid === uid);
  return L ? { x: L.x, y: L.y - L.h * 0.55 } : { x: 900, y: 380 };
}
export const PLAYER_POS = { x: 470, y: 505 };

// Translate combat events into visuals + sounds. `delay` staggers them (ms). In frozen mode age sets a pose.
export function applyEvents(events, sfx, frozenAge = null) {
  let delay = 0;
  let seed = 1;
  for (const e of events) {
    if (e.t === 'play') delay += frozenAge == null ? 220 : 0;
    if (e.t === 'act') delay += frozenAge == null ? 420 : 0;
    const run = () => applyOne(e, sfx, frozenAge ?? 0, seed++);
    if (frozenAge != null || delay === 0) run(); else setTimeout(run, delay);
  }
}
function applyOne(e, sfx, age, seed) {
  const isP = e.who === 'player';
  const pos = isP ? { x: PLAYER_POS.x, y: PLAYER_POS.y - 110 } : e.who != null ? enemyCenter(e.who) : null;
  switch (e.t) {
    case 'dmg':
      if (e.n > 0) {
        fxFloat(pos.x + (seed % 3 - 1) * 18, pos.y, `-${e.n}`, e.kind === 'scald' ? '#ff9a4a' : '#ff5a4a', e.n >= 12 ? 46 : 34, age);
        fxBurst(pos.x, pos.y, isP ? '#ff6a5a' : '#ffd27a', e.n >= 12 ? 22 : 12, age, seed);
        if (isP) pv.flash = 1; else if (vis[e.who]) vis[e.who].flash = 1;
        if (e.n >= 12) fxShake(e.n >= 20 ? 14 : 8);
        sfx?.('hit', e.n);
      }
      if (e.blocked > 0) { fxFloat(pos.x + 40, pos.y - 30, `${e.blocked} guarded`, PAL.guard, 22, age); sfx?.('block'); }
      break;
    case 'block': fxFloat(pos.x, pos.y - 20, `+${e.n} guard`, PAL.guard, 26, age); sfx?.('block'); break;
    case 'status': {
      const S = STATUS[e.s];
      fxFloat(pos.x, pos.y - 50, `${S.name} ${e.n > 0 ? '+' : ''}${e.n}`, S.col, 22, age);
      break;
    }
    case 'act': if (vis[e.who]) vis[e.who].lunge = 1; break;
    case 'die': if (vis[e.who]) vis[e.who].dying = true; sfx?.('die'); break;
    case 'phase': fxShake(16); fxFloat(pos.x, pos.y - 120, 'THE LAST HOUR', '#ff6a5a', 40, age); sfx?.('phase'); break;
    case 'summon': fxBurst(enemyCenter(e.who).x, enemyCenter(e.who).y, '#cfe8ff', 18, age, seed); break;
    case 'curse': fxFloat(PLAYER_POS.x, PLAYER_POS.y - 200, `+${e.n} Dread`, '#d38bd0', 26, age); sfx?.('curse'); break;
    case 'draw': sfx?.('draw'); break;
    case 'energy': fxFloat(110, 600, `+${e.n} steam`, PAL.amber, 24, age); break;
    case 'burn': fxFloat(640, 560, 'Burned', '#ff8a3a', 22, age); break;
  }
}

// ---------------------------------------------------------------- frame
export function drawFrame(G, dt) {
  G_DT = dt;
  const t = (scene.t += dt);
  const c = G.combat && G.screen === 'combat' ? G.combat : null;
  scene.scroll += scene.speed * dt;
  scene.shake = Math.max(0, scene.shake - dt * 40);
  ctx.save();
  if (scene.shake > 0 && dt > 0) ctx.translate((Math.random() - 0.5) * scene.shake, (Math.random() - 0.5) * scene.shake);
  drawSky(t);
  drawHills(t);
  drawPoles();
  drawTrack();
  drawFog(dt);
  drawTrain(t, G);
  drawConductor(t, c);
  if (c) drawEnemies(c, t, dt, G);
  drawParticles(dt);
  drawFloats(dt);
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(3,2,14,0.55)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function drawSky(t) {
  const g = ctx.createLinearGradient(0, 0, 0, 470);
  g.addColorStop(0, PAL.skyTop); g.addColorStop(0.55, PAL.skyMid); g.addColorStop(1, PAL.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of stars) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.3 + s.p);
    ctx.fillStyle = '#fff6dc';
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // moon + halo
  const mx = 1010, my = 118;
  const halo = ctx.createRadialGradient(mx, my, 30, mx, my, 220);
  halo.addColorStop(0, 'rgba(255,236,190,0.35)'); halo.addColorStop(1, 'rgba(255,236,190,0)');
  ctx.fillStyle = halo; ctx.fillRect(mx - 230, my - 230, 460, 460);
  const mg = ctx.createRadialGradient(mx - 14, my - 14, 6, mx, my, 50);
  mg.addColorStop(0, '#fffaf0'); mg.addColorStop(1, '#e6d6a8');
  circle(mx, my, 48, mg);
  ctx.fillStyle = 'rgba(160,140,100,0.25)';
  for (const [dx, dy, r] of [[-14, -8, 9], [12, 10, 12], [16, -18, 5], [-6, 20, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }
  // thin clouds across the moon
  ctx.fillStyle = 'rgba(40,44,90,0.55)';
  for (let i = 0; i < 3; i++) {
    const x = ((t * (6 + i * 3) + i * 400) % (W + 400)) - 200;
    ellipse(W - x, 140 + i * 46, 160, 9, 'rgba(40,44,90,0.5)');
  }
}

function hill(y0, amp, freq, speed, col, seedOff) {
  const off = scene.scroll * speed;
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) {
    const u = (x + off) * freq + seedOff;
    ctx.lineTo(x, y0 - amp * (0.5 + 0.3 * Math.sin(u) + 0.2 * Math.sin(u * 2.7 + 1.3)));
  }
  ctx.lineTo(W, H);
  ctx.fillStyle = col;
  ctx.fill();
}
function drawHills() {
  hill(400, 90, 0.004, 0.05, PAL.hillFar, 0);
  // distant lit cottage windows on the mid hills
  hill(430, 70, 0.007, 0.12, PAL.hillMid, 2);
  const off = (scene.scroll * 0.12) % 700;
  for (let i = 0; i < 3; i++) {
    const x = i * 700 - off + 300;
    ctx.fillStyle = PAL.lamp; ctx.fillRect(x, 392 + (i % 2) * 8, 4, 4);
  }
  hill(455, 40, 0.012, 0.25, PAL.hillNear, 4);
}

function drawPoles() {
  const gap = 300, off = (scene.scroll * 0.6) % gap;
  ctx.strokeStyle = '#0a0f20'; ctx.lineWidth = 1.2;
  const tops = [];
  for (let x = -off - gap; x < W + gap; x += gap) tops.push(x);
  for (let w = 0; w < 3; w++) {
    ctx.beginPath();
    for (let i = 0; i < tops.length - 1; i++) {
      const a = tops[i], b = tops[i + 1], y = 268 + w * 9;
      ctx.moveTo(a, y);
      ctx.quadraticCurveTo((a + b) / 2, y + 24, b, y);
    }
    ctx.stroke();
  }
  // Lineside semaphore signals at mid depth: red/green lamps glowing through the fog.
  const sg = 820, so = (scene.scroll * 0.4) % sg;
  for (let x = -so + 140; x < W + 60; x += sg) {
    const red = Math.floor((x + scene.scroll * 0.4) / sg) % 2 === 0;
    ctx.fillStyle = '#0a0d1a'; ctx.fillRect(x - 2, 330, 4, 130); ctx.fillRect(x - 9, 326, 18, 22);
    ctx.save(); ctx.translate(x + 9, 336); ctx.rotate(red ? 0 : -0.6); ctx.fillStyle = '#1a1e2e'; ctx.fillRect(0, -3, 26, 6); ctx.restore();
    aura(x, 337, 34, red ? 'rgba(226,66,58,0.45)' : 'rgba(63,210,138,0.45)');
    circle(x, 337, 3.5, red ? '#ff5a4a' : '#5affaa');
  }
  for (const x of tops) {
    ctx.fillStyle = '#0c1020';
    ctx.fillRect(x - 3, 258, 6, 230);
    ctx.fillRect(x - 22, 266, 44, 4);
    ctx.fillRect(x - 16, 278, 32, 3);
    ctx.fillStyle = '#4a6a80';
    for (const d of [-18, -6, 6, 18]) ctx.fillRect(x + d - 1, 262, 2, 4);
  }
}

function drawTrack() {
  const g = ctx.createLinearGradient(0, 470, 0, H);
  g.addColorStop(0, '#141a2c'); g.addColorStop(1, '#07080f');
  ctx.fillStyle = g; ctx.fillRect(0, 470, W, H - 470);
  // gravel speckle
  const off = scene.scroll % 40;
  ctx.fillStyle = 'rgba(120,130,160,0.10)';
  for (let x = -off; x < W; x += 40) for (let k = 0; k < 6; k++) ctx.fillRect(x + ((k * 13) % 40), 575 + k * 34, 3, 2);
  // sleepers + rails
  const so = scene.scroll % 44;
  ctx.fillStyle = PAL.sleeper;
  for (let x = -so; x < W; x += 44) { ctx.fillRect(x, 560, 30, 16); }
  ctx.fillStyle = PAL.rail; ctx.fillRect(0, 556, W, 5);
  ctx.fillStyle = 'rgba(255,230,180,0.35)'; ctx.fillRect(0, 556, W, 1.5);
}

function drawFog(dt) {
  for (const f of fogs) {
    f.x -= f.v * dt;
    if (f.x < -f.r * 2) f.x = W + f.r * 2;
    const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    g.addColorStop(0, `rgba(170,200,220,${f.a})`); g.addColorStop(1, 'rgba(170,200,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }
}

// ---------------------------------------------------------------- train
function drawTrain(t, G) {
  const top = 300, bot = 505;
  // flatcar deck (enemies stand here) to the right of the carriage
  ctx.fillStyle = '#1b1210'; ctx.fillRect(560, bot, W - 560, 18);
  ctx.fillStyle = '#2e1f17';
  for (let x = 560; x < W; x += 38) ctx.fillRect(x, bot + 2, 34, 6);
  ctx.fillStyle = PAL.brassDark; ctx.fillRect(560, bot + 16, W - 560, 3);
  bogie(700, t); bogie(1120, t);
  // coupling
  ctx.fillStyle = '#111'; ctx.fillRect(530, bot + 6, 40, 7);
  // carriage body
  const g = ctx.createLinearGradient(0, top, 0, bot);
  g.addColorStop(0, '#5a2236'); g.addColorStop(0.5, PAL.carriage); g.addColorStop(1, PAL.carriageDark);
  ctx.fillStyle = g; rrect(-20, top, 450, bot - top, 10); ctx.fill();
  // roof
  ctx.fillStyle = '#16101c'; rrect(-30, top - 22, 470, 30, 14); ctx.fill();
  ctx.fillStyle = 'rgba(244,226,170,0.25)'; ctx.fillRect(-30, top - 20, 470, 2);
  // brass trim lines
  ctx.fillStyle = PAL.brass; ctx.fillRect(-20, top + 18, 450, 3); ctx.fillRect(-20, bot - 46, 450, 3);
  // windows with warm light + ghost passengers
  for (let i = 0; i < 4; i++) {
    const x = 10 + i * 102, y = top + 36;
    const wg = ctx.createLinearGradient(0, y, 0, y + 84);
    wg.addColorStop(0, '#ffe2a0'); wg.addColorStop(1, '#e08a3a');
    ctx.fillStyle = PAL.brassDark; rrect(x - 4, y - 4, 82, 92, 12); ctx.fill();
    ctx.fillStyle = wg; rrect(x, y, 74, 84, 10); ctx.fill();
    if (i % 2 === 0 || i === 3) {
      ctx.fillStyle = 'rgba(60,30,40,0.55)';
      const px = x + 22 + (i * 11) % 30;
      ellipse(px, y + 40, 11, 13, 'rgba(60,30,40,0.55)');
      ctx.beginPath(); ctx.moveTo(px - 20, y + 84); ctx.quadraticCurveTo(px, y + 46, px + 20, y + 84); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 6, y + 6, 6, 70);
  }
  // name plate
  ctx.fillStyle = '#1a0b12'; rrect(80, bot - 38, 250, 24, 5); ctx.fill();
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 1.5; rrect(80, bot - 38, 250, 24, 5); ctx.stroke();
  ctx.fillStyle = PAL.brassLight; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(TITLE.toUpperCase().split('').join(' '), 205, bot - 21);
  // rivets
  ctx.fillStyle = PAL.brassLight;
  for (let x = 0; x < 430; x += 22) { ctx.fillRect(x, top + 12, 2, 2); ctx.fillRect(x, bot - 8, 2, 2); }
  // front balcony + railing (player platform)
  ctx.fillStyle = '#1b1012'; ctx.fillRect(420, bot - 4, 140, 12);
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(430, bot - 60); ctx.lineTo(560, bot - 60); ctx.stroke();
  ctx.lineWidth = 2;
  for (let x = 436; x <= 556; x += 15) { ctx.beginPath(); ctx.moveTo(x, bot - 60); ctx.lineTo(x, bot - 4); ctx.stroke(); }
  bogie(110, t); bogie(330, t);
  // hanging lamp on the balcony post
  ctx.fillStyle = '#222'; ctx.fillRect(552, top - 10, 5, bot - top);
  const lx = 556, ly = top + 26;
  const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
  lg.addColorStop(0, 'rgba(255,200,110,0.55)'); lg.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = lg; ctx.fillRect(lx - 120, ly - 120, 240, 240);
  ctx.fillStyle = PAL.lamp; rrect(lx - 8, ly - 10, 16, 20, 4); ctx.fill();
  ctx.strokeStyle = PAL.brassDark; ctx.lineWidth = 2; rrect(lx - 8, ly - 10, 16, 20, 4); ctx.stroke();
}
function bogie(x, t) {
  const y = 532;
  ctx.fillStyle = '#0d0d12'; ctx.fillRect(x - 60, y - 12, 120, 10);
  for (const dx of [-34, 34]) {
    ctx.fillStyle = '#16161e'; circle(x + dx, y + 8, 18, '#16161e');
    ctx.strokeStyle = PAL.brassDark; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + dx, y + 8, 15, 0, 7); ctx.stroke();
    const a = scene.scroll / 15;
    ctx.beginPath(); ctx.moveTo(x + dx, y + 8); ctx.lineTo(x + dx + Math.cos(a) * 14, y + 8 + Math.sin(a) * 14); ctx.stroke();
  }
}

// ---------------------------------------------------------------- conductor (player)
function drawConductor(t, c) {
  const { x, y } = PLAYER_POS;
  ctx.save();
  ctx.translate(x + (pv.lunge > 0 ? pv.lunge * 10 : 0), y);
  const bob = Math.sin(t * 2) * 1.5;
  // coat
  const g = ctx.createLinearGradient(-30, -120, 30, 0);
  g.addColorStop(0, '#24305e'); g.addColorStop(1, '#121a38');
  ctx.fillStyle = g;
  poly([-26, -112 + bob, 26, -112 + bob, 34, -8, -34, -8]);
  ctx.fillStyle = '#0b0f22'; ctx.fillRect(-20, -10, 12, 10); ctx.fillRect(8, -10, 12, 10);
  ctx.fillStyle = PAL.brass;
  for (let i = 0; i < 4; i++) { circle(-6, -100 + i * 20 + bob, 2.6, PAL.brass); circle(6, -100 + i * 20 + bob, 2.6, PAL.brass); }
  // arm holding lantern forward
  ctx.strokeStyle = '#1c2650'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(20, -100 + bob); ctx.lineTo(44, -70); ctx.stroke();
  const lg = ctx.createRadialGradient(50, -54, 2, 50, -54, 90);
  lg.addColorStop(0, 'rgba(255,210,120,0.6)'); lg.addColorStop(1, 'rgba(255,210,120,0)');
  ctx.fillStyle = lg; ctx.fillRect(-40, -144, 180, 180);
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(46, -70); ctx.lineTo(50, -64); ctx.stroke();
  ctx.fillStyle = PAL.lamp; rrect(43, -64, 14, 18, 3); ctx.fill();
  ctx.strokeStyle = PAL.brassDark; ctx.lineWidth = 2; rrect(43, -64, 14, 18, 3); ctx.stroke();
  // head
  circle(2, -128 + bob, 15, '#e8c9a8');
  ctx.fillStyle = '#5a3a2a'; ellipse(6, -121 + bob, 9, 3.5, '#5a3a2a'); // moustache
  circle(8, -131 + bob, 1.8, '#1a1010');
  // cap
  ctx.fillStyle = '#141c3c'; rrect(-15, -152 + bob, 32, 14, 4); ctx.fill();
  ctx.fillRect(-4, -140 + bob, 28, 4);
  ctx.fillStyle = PAL.brass; ctx.fillRect(-15, -142 + bob, 32, 3);
  circle(3, -147 + bob, 3, PAL.brassLight);
  if (pv.flash > 0) { ctx.globalAlpha = pv.flash * 0.6; ctx.fillStyle = '#ff4a3a'; ctx.fillRect(-40, -160, 100, 160); ctx.globalAlpha = 1; }
  ctx.restore();
  pv.flash = Math.max(0, pv.flash - G_DT * 3);
  if (!c) return;
  const p = c.player;
  if (pv.dispHp == null || Math.abs(pv.dispHp - p.hp) > 200) pv.dispHp = p.hp;
  pv.dispHp += (p.hp - pv.dispHp) * 0.15;
  hpBar(x, y + 22, 150, pv.dispHp, p.hp, p.maxHp, p.block);
  statusRow(x, y + 44, p.statuses);
}

function hpBar(cx, y, w, disp, hp, max, block) {
  const x = cx - w / 2;
  ctx.fillStyle = 'rgba(5,4,16,0.85)'; rrect(x - 3, y - 3, w + 6, 18, 6); ctx.fill();
  ctx.fillStyle = '#4a1418'; rrect(x, y, w, 12, 4); ctx.fill();
  ctx.fillStyle = '#ff9a7a'; rrect(x, y, Math.max(0, (w * disp) / max), 12, 4); ctx.fill();
  ctx.fillStyle = block > 0 ? PAL.guard : PAL.hp; rrect(x, y, Math.max(0, (w * hp) / max), 12, 4); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`${Math.max(0, Math.round(hp))} / ${max}`, cx, y + 10.5);
  if (block > 0) {
    ctx.save(); ctx.translate(x - 16, y + 6);
    ctx.fillStyle = '#1d4f78'; ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(13, -10); ctx.lineTo(13, 2); ctx.quadraticCurveTo(10, 12, 0, 16); ctx.quadraticCurveTo(-10, 12, -13, 2); ctx.lineTo(-13, -10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#9fd8ff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 14px system-ui, sans-serif'; ctx.fillText(block, 0, 5);
    ctx.restore();
  }
}

function statusRow(cx, y, statuses) {
  const keys = Object.keys(statuses).filter((k) => statuses[k] > 0);
  const step = 30;
  let x = cx - ((keys.length - 1) * step) / 2;
  for (const k of keys) {
    const S = STATUS[k];
    ctx.fillStyle = 'rgba(8,8,24,0.9)'; circle(x, y, 12, 'rgba(8,8,24,0.9)');
    ctx.strokeStyle = S.col; ctx.lineWidth = S.power ? 2.5 : 1.5;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.stroke();
    if (S.power) { ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    drawIcon(ctx, S.icon, x, y, 15, S.col, 2.2);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(statuses[k], x + 10, y + 13);
    x += step;
  }
}

// ---------------------------------------------------------------- enemies
const FIG_H = { wraith: 210, imp: 125, moth: 170, hound: 125, specter: 235, ghoul: 178, porter: 216, widow: 234, wisp: 110, inspector: 282, behemoth: 262, stationmaster: 410 };
const FIG_W = { hound: 190, ghoul: 180, behemoth: 220, stationmaster: 260, moth: 170 };

export function computeLayout(c) {
  const list = c.enemies.filter((e) => e.hp > 0 || (vis[e.uid] && vis[e.uid].fade < 1));
  const n = list.length;
  const span = Math.min(560, 200 * (n - 1));
  layout = list.map((e, i) => {
    const s = e.boss ? 0.85 : n >= 4 ? 0.8 : 1;
    const x = n === 1 ? 920 : 920 - span / 2 + (span * i) / (n - 1);
    return { e, x, y: 505, s, h: FIG_H[e.fig] * s, w: (FIG_W[e.fig] || 130) * s };
  });
}

function drawEnemies(c, t, dt, G) {
  computeLayout(c);
  const targeting = G.sel != null && G.selNeedsTarget;
  for (const L of layout) {
    const e = L.e;
    const v = (vis[e.uid] ||= { flash: 0, dispHp: e.hp, lunge: 0, fade: 0, dying: false });
    if (e.hp <= 0) v.fade = Math.min(1, v.fade + dt * 1.5);
    v.dispHp += (e.hp - v.dispHp) * 0.15;
    ctx.save();
    ctx.translate(L.x - v.lunge * 26, L.y);
    ctx.globalAlpha = 1 - v.fade;
    // ground shadow
    ellipse(0, 4, L.w * 0.45, 9, 'rgba(0,0,0,0.45)');
    if (targeting && e.hp > 0 && (G.hoverEnemy === e.uid)) {
      ctx.strokeStyle = PAL.red; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.ellipse(0, 4, L.w * 0.55, 16, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.scale(L.s, L.s);
    FIGS[e.fig](t + e.uid, e);
    if (v.flash > 0) {
      // Hit flash: redraw the figure as a white silhouette on top.
      ctx.globalAlpha = v.flash * 0.75 * (1 - v.fade);
      ctx.filter = 'brightness(0) invert(1)';
      FIGS[e.fig](t + e.uid, e);
      ctx.filter = 'none';
    }
    ctx.restore();
    v.flash = Math.max(0, v.flash - dt * 3.5);
    v.lunge = Math.max(0, v.lunge - dt * 3);
    if (e.hp <= 0) continue;
    // name, HP, statuses, intent
    ctx.fillStyle = PAL.text; ctx.font = '600 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(e.name, L.x, L.y + 18);
    hpBar(L.x, L.y + 26, Math.min(150, L.w * 0.9 + 20), v.dispHp, e.hp, e.maxHp, e.block);
    statusRow(L.x, L.y + 60, e.statuses);
    drawIntent(c, e, L.x, L.y - L.h - 50, t);
  }
}

const INTENT_STYLE = {
  attack: ['#b8282e', 'sword', 'Attack'], attackDebuff: ['#b8282e', 'sword', 'Attack + hex'], attackGuard: ['#9a3a4a', 'sword', 'Attack + guard'],
  guard: ['#2a6aa0', 'shield', 'Guarding'], buff: ['#b07a1a', 'up', 'Powering up'], debuff: ['#6a3aa0', 'down', 'Weakening you'],
  curse: ['#8a2b6a', 'skull', 'Cursing you'], summon: ['#1f8a86', 'plus', 'Summoning'], charge: ['#d06a10', 'bolt', 'Winding up!'],
};
function drawIntent(c, e, x, y, t) {
  const it = e.intent;
  if (!it) return;
  const [col, icon, word] = INTENT_STYLE[it.kind];
  const d = intentDamage(c, e);
  const heavy = it.kind === 'charge' || (d && d.per * d.hits >= 20);
  const label = d ? (d.hits > 1 ? `${d.per}×${d.hits}` : `${d.per}`) : '';
  ctx.font = 'bold 22px system-ui, sans-serif';
  const w = 48 + (label ? ctx.measureText(label).width + 6 : 0);
  const pulse = 1 + (heavy ? 0.06 * Math.sin(t * 6) : 0.02 * Math.sin(t * 3));
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.4) * 3);
  ctx.scale(pulse, pulse);
  if (heavy) { ctx.shadowColor = '#ff8a2a'; ctx.shadowBlur = 24; }
  ctx.fillStyle = col; rrect(-w / 2, -20, w, 40, 20); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = heavy ? '#ffd27a' : 'rgba(255,240,210,0.85)'; ctx.lineWidth = 2.5; rrect(-w / 2, -20, w, 40, 20); ctx.stroke();
  drawIcon(ctx, icon, -w / 2 + 22, 0, 24, '#fff', 2.6);
  if (label) { ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(label, -w / 2 + 40, 8); }
  // Combo intents get a small secondary badge (guard / hex) on the pill's right shoulder.
  const extra = it.kind === 'attackGuard' ? ['shield', '#2a6aa0'] : it.kind === 'attackDebuff' ? ['down', '#6a3aa0'] : null;
  if (extra) {
    circle(w / 2 - 2, -16, 11, extra[1]);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(w / 2 - 2, -16, 11, 0, 7); ctx.stroke();
    drawIcon(ctx, extra[0], w / 2 - 2, -16, 14, '#fff', 2.4);
  }
  ctx.restore();
  // Caption pill: "WORD · Move name", sized to the full text so nothing spills out.
  ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center';
  const cap = `${word.toUpperCase()} · ${it.label}`;
  const lw = ctx.measureText(cap).width + 18;
  ctx.fillStyle = 'rgba(8,6,20,0.82)';
  rrect(x - lw / 2, y + 24, lw, 19, 9.5); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 1.5; rrect(x - lw / 2, y + 24, lw, 19, 9.5); ctx.stroke();
  ctx.fillStyle = heavy ? '#ffd27a' : '#f0e6cc';
  ctx.fillText(cap, x, y + 38);
}

// ---- figure helpers (origin at feet, up is negative y)
function circle(x, y, r, f) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = f; ctx.fill(); }
function ellipse(x, y, rx, ry, f, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fillStyle = f; ctx.fill(); }
function poly(p, f) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); if (f) ctx.fillStyle = f; ctx.fill(); }
function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function glow(x, y, r, col, blur = 14) { ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = blur; circle(x, y, r, col); ctx.restore(); }
function lg(y0, y1, a, b) { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function aura(x, y, r, col) { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
function line(pts, col, w) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }

const FIGS = {
  wraith(t) {
    const b = Math.sin(t * 2) * 5 - 12;
    aura(0, -110 + b, 120, 'rgba(90,200,220,0.16)');
    ctx.beginPath();
    ctx.moveTo(0, -192 + b);
    ctx.bezierCurveTo(40, -190 + b, 50, -150 + b, 52, -120 + b);
    ctx.lineTo(64, -30 + b);
    for (let i = 0; i <= 8; i++) ctx.lineTo(64 - i * 16, (i % 2 ? -4 : -26) + b + Math.sin(t * 4 + i) * 5);
    ctx.lineTo(-52, -120 + b);
    ctx.bezierCurveTo(-50, -150 + b, -40, -190 + b, 0, -192 + b);
    ctx.fillStyle = lg(-190, 0, '#4a6a86', 'rgba(30,50,70,0.25)'); ctx.fill();
    ellipse(-2, -158 + b, 22, 26, '#05060f');
    glow(-10, -160 + b, 3.5, '#7ff6ff'); glow(6, -160 + b, 3.5, '#7ff6ff');
    line([-40, -120 + b, -62, -96 + b], '#3a5470', 10);
    ctx.save(); ctx.translate(-70, -92 + b); ctx.rotate(-0.4);
    ctx.fillStyle = PAL.paper; ctx.fillRect(-14, -9, 28, 18);
    ctx.fillStyle = '#05060f'; circle(-6, 0, 2.5, '#05060f'); circle(4, 0, 2.5, '#05060f');
    ctx.restore();
  },
  imp(t, e) {
    const b = Math.abs(Math.sin(t * 4)) * -8;
    aura(0, -50, 90, 'rgba(255,120,40,0.18)');
    poly([-30, -86 + b, -46, -120 + b, -16, -94 + b], '#2a1a14'); poly([30, -86 + b, 46, -120 + b, 16, -94 + b], '#2a1a14');
    line([20, -20, 50, -6, 62, -26], '#1d1210', 5);
    ctx.fillStyle = lg(-100, 0, '#3a2620', '#120a08'); ctx.beginPath(); ctx.ellipse(0, -48 + b, 44, 42, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 2;
    line([-24, -62 + b, -10, -48 + b, -20, -30 + b], '#ff7a2a', 2); line([18, -70 + b, 26, -50 + b, 12, -36 + b], '#ff9a3a', 2);
    glow(-14, -62 + b, 5, '#ffcf4a'); glow(14, -62 + b, 5, '#ffcf4a');
    poly([-16, -40 + b, 16, -40 + b, 0, -30 + b], '#ff5a1a');
    ctx.fillStyle = '#120a08'; ctx.fillRect(-26, -10, 12, 10); ctx.fillRect(14, -10, 12, 10);
    if (e.statuses.momentum) aura(0, -50 + b, 60, 'rgba(255,170,60,0.25)');
  },
  moth(t) {
    const f = 0.75 + 0.25 * Math.sin(t * 9), y = -95 + Math.sin(t * 2) * 8;
    aura(0, y, 130, 'rgba(255,220,140,0.12)');
    for (const sx of [-1, 1]) {
      ctx.save(); ctx.translate(0, y); ctx.scale(sx * f, 1);
      ellipse(42, -26, 52, 34, lg(-60, 10, '#cdb88a', '#5e4c34'), -0.4);
      ellipse(34, 26, 36, 26, lg(0, 50, '#a8936a', '#4a3a28'), 0.5);
      circle(50, -30, 12, '#2a1a10'); circle(50, -30, 7, '#e8c860'); circle(50, -30, 3, '#2a1a10');
      ctx.restore();
    }
    ellipse(0, y + 6, 13, 40, lg(y - 40, y + 46, '#e8d8b0', '#8a7450'));
    for (let i = 0; i < 4; i++) ctx.fillRect(-12, y - 10 + i * 12, 24, 2);
    line([-4, y - 34, -18, y - 64, -26, y - 60], '#cdb88a', 2); line([4, y - 34, 18, y - 64, 26, y - 60], '#cdb88a', 2);
    glow(-6, y - 30, 4, '#ffe060'); glow(6, y - 30, 4, '#ffe060');
  },
  hound(t) {
    const b = Math.sin(t * 5) * 2;
    line([62, -76 + b, 92, -100, 100, -92], '#6a3018', 6);
    for (const [x, ph] of [[-46, 0], [-26, 1], [30, 2], [50, 3]]) line([x, -60, x + Math.sin(t * 5 + ph) * 6, -2], '#5a2a14', 9);
    ctx.fillStyle = lg(-100, -30, '#a8522c', '#4a2010');
    ctx.beginPath(); ctx.ellipse(6, -70 + b, 70, 28, -0.05, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,10,4,0.6)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(10 + i * 12, -60 + b, 18, -2.2, -1.2); ctx.stroke(); }
    poly([-50, -86 + b, -96, -82 + b, -104, -66 + b, -84, -58 + b, -50, -60 + b], '#8a4020');
    poly([-60, -88 + b, -54, -110 + b, -46, -88 + b], '#5a2410');
    poly([-90, -66 + b, -100, -60 + b, -78, -58 + b], '#f0e0c0');
    glow(-72, -78 + b, 4, '#ffe24a');
    ctx.fillStyle = PAL.brassLight; for (let i = 0; i < 5; i++) circle(-30 + i * 16, -90 + b, 2, '#c0a060');
  },
  specter(t, e) {
    const red = e.intent && (e.intent.kind === 'charge' || (e.intent.actions[0].n || 0) > 14);
    const col = red ? '#ff3a2a' : '#3aff9a';
    aura(0, -205, 120, red ? 'rgba(255,60,40,0.3)' : 'rgba(60,255,150,0.22)');
    ctx.fillStyle = 'rgba(160,200,230,0.18)';
    ctx.beginPath(); ctx.moveTo(-10, -170); ctx.bezierCurveTo(-80, -140 + Math.sin(t * 2) * 10, -60, -40, -40, 0); ctx.lineTo(40, 0);
    ctx.bezierCurveTo(60, -40, 80, -140 - Math.sin(t * 2) * 10, 10, -170); ctx.fill();
    ctx.fillStyle = lg(-200, 0, '#3a3f4f', '#15161e'); ctx.fillRect(-8, -200, 16, 200);
    ctx.fillRect(-26, -8, 52, 8);
    ctx.save(); ctx.translate(0, -165); ctx.rotate(red ? -0.1 : -0.7);
    ctx.fillStyle = '#eee'; ctx.fillRect(-90, -7, 84, 14); ctx.fillStyle = '#c82a2a';
    for (let i = 0; i < 3; i++) ctx.fillRect(-86 + i * 26, -7, 13, 14);
    ctx.restore();
    circle(0, -205, 25, '#22242e');
    ctx.strokeStyle = PAL.brassDark; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -205, 25, 0, 7); ctx.stroke();
    glow(0, -205, 15, col, 30);
    circle(-5, -210, 4, 'rgba(255,255,255,0.7)');
  },
  ghoul(t) {
    const b = Math.sin(t * 1.6) * 3;
    aura(0, -90, 110, 'rgba(110,200,120,0.12)');
    line([-60, -110 + b, -86, -60, -82, -4], '#3a2a1e', 16); line([60, -110 + b, 84, -60, 90, -4], '#3a2a1e', 16);
    const planks = [[-62, -60, 124, 26, 0.05], [-58, -88, 116, 26, -0.06], [-52, -116, 104, 26, 0.08], [-40, -140, 80, 24, -0.04], [-56, -32, 112, 28, -0.03]];
    for (const [x, y, w, h, r] of planks) {
      ctx.save(); ctx.translate(0, y + b); ctx.rotate(r);
      ctx.fillStyle = '#4a3424'; ctx.fillRect(x, 0, w, h);
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, h - 4, w, 4); ctx.fillRect(x + w * 0.3, 6, w * 0.4, 2);
      ctx.fillStyle = '#8a8f9a'; ctx.fillRect(x + 8, 9, 6, 6); ctx.fillRect(x + w - 14, 9, 6, 6);
      ctx.restore();
    }
    ellipse(0, -156 + b, 24, 18, '#2a2018');
    glow(-9, -158 + b, 4, '#9aff6a'); glow(9, -158 + b, 4, '#9aff6a');
    ctx.fillStyle = '#4a7a3a'; ctx.fillRect(-30, -62 + b, 20, 5); ctx.fillRect(14, -112 + b, 26, 5);
  },
  porter(t) {
    const b = Math.sin(t * 1.8) * 2;
    line([-12, -80, -14, -2], '#1a0e14', 9); line([12, -80, 14, -2], '#1a0e14', 9);
    poly([-26, -170 + b, 26, -170 + b, 34, -70, -34, -70], lg(-170, -70, '#7a1e2e', '#3a0c16'));
    ctx.fillStyle = PAL.brass; for (let i = 0; i < 4; i++) circle(0, -160 + i * 22 + b, 2.5, PAL.brass);
    ellipse(0, -186 + b, 15, 18, '#c8c0b8');
    circle(-6, -188 + b, 4, '#1a0a14'); circle(6, -188 + b, 4, '#1a0a14');
    glow(-6, -188 + b, 1.5, '#d070ff', 8); glow(6, -188 + b, 1.5, '#d070ff', 8);
    ctx.fillStyle = '#5a1222'; ctx.fillRect(-16, -214 + b, 32, 16); ctx.fillStyle = PAL.brass; ctx.fillRect(-16, -202 + b, 32, 3);
    line([-24, -160 + b, -50, -110], '#5a1626', 10);
    ctx.save(); ctx.translate(-62, -96 + b); ctx.rotate(-0.08);
    ctx.fillStyle = '#4a2e1a'; ctx.fillRect(-36, -26, 72, 52);
    ctx.fillStyle = PAL.brass; for (const [x, y] of [[-36, -26], [28, -26], [-36, 18], [28, 18]]) ctx.fillRect(x, y, 8, 8);
    ctx.strokeStyle = '#d070ff'; ctx.lineWidth = 2; ctx.shadowColor = '#d070ff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.stroke();
    ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * (Math.PI * 4 / 5); ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 15, Math.sin(a) * 15); } ctx.stroke();
    ctx.restore();
  },
  widow(t) {
    const b = Math.sin(t * 1.5) * 4;
    aura(0, -40, 120, 'rgba(180,200,230,0.15)');
    ctx.fillStyle = lg(-180, 0, '#3a2246', '#120818');
    ctx.beginPath(); ctx.moveTo(-20, -170 + b); ctx.bezierCurveTo(-50, -110, -70, -40, -76, 0); ctx.lineTo(76, 0); ctx.bezierCurveTo(70, -40, 50, -110, 20, -170 + b); ctx.fill();
    ellipse(0, -186 + b, 16, 19, '#d8d0e0');
    ctx.fillStyle = 'rgba(20,10,30,0.7)'; ctx.beginPath(); ctx.moveTo(-26, -175 + b); ctx.quadraticCurveTo(0, -230 + b, 26, -175 + b); ctx.lineTo(34, -120 + b); ctx.lineTo(-34, -120 + b); ctx.fill();
    glow(-6, -188 + b, 2.5, '#bfffea'); glow(6, -188 + b, 2.5, '#bfffea');
    line([-18, -160 + b, -50, -200 + b], '#2a1636', 9);
    line([-50, -200 + b, -50, -186 + b], '#444', 1.5);
    aura(-50, -176 + b, 60, 'rgba(120,255,200,0.35)');
    ctx.fillStyle = '#7affd0'; rrect(-58, -186 + b, 16, 20, 4); ctx.fill();
    for (let i = 0; i < 3; i++) ellipse(-60 + i * 60, -6, 50, 10, 'rgba(200,220,240,0.12)');
  },
  wisp(t) {
    const y = -70 + Math.sin(t * 3) * 10;
    ctx.fillStyle = 'rgba(200,230,255,0.25)';
    ctx.beginPath(); ctx.moveTo(-14, y); ctx.quadraticCurveTo(10 + Math.sin(t * 4) * 10, y + 40, 30, y + 58); ctx.quadraticCurveTo(0, y + 30, 14, y); ctx.fill();
    aura(0, y, 50, 'rgba(200,235,255,0.5)');
    circle(0, y, 20, '#e8f6ff');
    circle(-6, y - 3, 3, '#1a2a4a'); circle(6, y - 3, 3, '#1a2a4a');
  },
  inspector(t, e) {
    const b = Math.sin(t * 1.4) * 2;
    aura(0, -140, 160, 'rgba(255,90,60,0.12)');
    line([-22, -90, -26, -2], '#0c1024', 14); line([22, -90, 26, -2], '#0c1024', 14);
    poly([-48, -220 + b, 48, -220 + b, 62, -60, -62, -60], lg(-220, -60, '#2a3a6a', '#10162e'));
    ctx.fillStyle = PAL.brass; for (let i = 0; i < 5; i++) { circle(-14, -205 + i * 28 + b, 4, PAL.brass); circle(14, -205 + i * 28 + b, 4, PAL.brass); }
    ctx.fillStyle = PAL.brassLight; ctx.fillRect(-62, -222 + b, 28, 8); ctx.fillRect(34, -222 + b, 28, 8);
    ellipse(0, -238 + b, 22, 24, '#b8b0a8');
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(-22, -250 + b, 44, 12);
    glow(9, -240 + b, 7, '#ff4a2a', 18);
    ctx.strokeStyle = PAL.brassLight; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(9, -240 + b, 9, 0, 7); ctx.stroke();
    ctx.fillStyle = '#141c3c'; rrect(-30, -276 + b, 60, 22, 6); ctx.fill(); ctx.fillRect(-36, -258 + b, 50, 6);
    ctx.fillStyle = PAL.brass; ctx.fillRect(-30, -262 + b, 60, 4); circle(0, -268 + b, 5, PAL.brassLight);
    line([-46, -200 + b, -78, -140 + b], '#1e2a54', 16);
    ctx.save(); ctx.translate(-84, -128 + b); ctx.rotate(-0.5 + Math.sin(t * 3) * 0.1);
    ctx.fillStyle = '#9aa0aa'; ctx.fillRect(-6, -40, 12, 50); ctx.fillRect(-26, -46, 40, 14);
    ctx.fillStyle = '#d0d4dc'; ctx.fillRect(-26, -32, 40, 6); ctx.restore();
    line([46, -200 + b, 66, -130 + b], '#1e2a54', 16);
    ctx.fillStyle = PAL.paper; ctx.fillRect(56, -140 + b, 30, 38); ctx.fillStyle = '#7a2a2a'; ctx.fillRect(56, -140 + b, 4, 38);
    if (e.statuses.momentum) aura(0, -150, 90, 'rgba(255,170,60,0.25)');
  },
  behemoth(t, e) {
    const b = Math.sin(t * 2) * 2;
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.6 + i * 0.25) % 1);
      circle(-40 - k * 30, -260 - k * 90, 14 + k * 26, `rgba(120,120,135,${0.5 - k * 0.5})`);
    }
    aura(0, -110, 150, 'rgba(255,120,40,0.15)');
    line([-40, -40, -46, -2], '#20232a', 22); line([40, -40, 46, -2], '#20232a', 22);
    line([-70, -170 + b, -104, -110, -96, -64], '#4a4f58', 16); line([70, -170 + b, 104, -110, 96, -64], '#4a4f58', 16);
    circle(-96, -60, 20, '#2a2d34'); circle(96, -60, 20, '#2a2d34');
    ctx.fillStyle = lg(-210, -30, '#5a606c', '#23262e'); rrect(-78, -210 + b, 156, 178, 26); ctx.fill();
    ctx.fillStyle = '#c0c6d0'; for (let i = 0; i < 7; i++) { circle(-66 + i * 22, -200 + b, 2.5, '#9aa0aa'); circle(-66 + i * 22, -42 + b, 2.5, '#9aa0aa'); }
    ctx.fillStyle = '#2a2d34'; ctx.fillRect(-56, -226 + b, 30, 20);
    ctx.fillStyle = '#1a1c22'; ctx.fillRect(-52, -260 + b, 22, 40);
    const hot = e.intent && e.intent.kind === 'charge';
    aura(0, -92 + b, 70, hot ? 'rgba(255,140,40,0.7)' : 'rgba(255,120,40,0.4)');
    ctx.fillStyle = hot ? '#ffcf4a' : '#ff7a1a'; rrect(-44, -116 + b, 88, 46, 8); ctx.fill();
    ctx.fillStyle = '#1a1c22'; for (let i = 0; i < 5; i++) ctx.fillRect(-40 + i * 19, -116 + b, 5, 46);
    circle(30, -166 + b, 20, '#e8e0c8'); ctx.strokeStyle = '#333'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(30, -166 + b, 20, 0, 7); ctx.stroke();
    const a = hot ? -0.3 : -2 + Math.sin(t) * 0.3;
    line([30, -166 + b, 30 + Math.cos(a) * 15, -166 + b + Math.sin(a) * 15], '#c82a2a', 3);
    glow(-26, -166 + b, 6, '#ffb03a');
  },
  stationmaster(t, e) {
    const p2 = e.phase === 2, b = Math.sin(t * 1.2) * 3;
    aura(0, -200, 240, p2 ? 'rgba(255,50,50,0.28)' : 'rgba(150,110,255,0.22)');
    ctx.fillStyle = lg(-280, 0, p2 ? '#3a0e1e' : '#24163e', '#08040e');
    ctx.beginPath(); ctx.moveTo(-60, -260 + b); ctx.bezierCurveTo(-120, -180, -140, -80, -150, 0);
    for (let i = 0; i <= 10; i++) ctx.lineTo(-150 + i * 30, (i % 2 ? -14 : 0) + Math.sin(t * 2 + i) * 4);
    ctx.bezierCurveTo(140, -80, 120, -180, 60, -260 + b); ctx.fill();
    ctx.strokeStyle = PAL.brass; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-60, -260 + b); ctx.lineTo(-20, -120); ctx.moveTo(60, -260 + b); ctx.lineTo(20, -120); ctx.stroke();
    ctx.fillStyle = PAL.brass; for (let i = 0; i < 4; i++) circle(0, -230 + i * 30 + b, 4, PAL.brass);
    line([-60, -250 + b, -120, -170 + b, -128, -120 + b], '#1c1030', 22);
    line([60, -250 + b, 116, -200 + b, 132, -250 + b], '#1c1030', 22);
    // bell in left hand
    ctx.save(); ctx.translate(-130, -100 + b); ctx.rotate(Math.sin(t * 3) * 0.2);
    poly([-22, 20, -16, -14, 0, -24, 16, -14, 22, 20], PAL.brass); circle(0, 24, 5, PAL.brassDark); ctx.restore();
    // lantern in right hand
    aura(134, -262 + b, 70, p2 ? 'rgba(255,80,60,0.6)' : 'rgba(180,140,255,0.5)');
    ctx.fillStyle = p2 ? '#ff6a4a' : '#c8a8ff'; rrect(124, -276 + b, 20, 26, 5); ctx.fill();
    // clock-face head
    const hx = 0, hy = -312 + b;
    glow(hx, hy, 50, p2 ? '#ffb0a0' : '#f4ead0', 30);
    circle(hx, hy, 46, '#f1e6c6');
    ctx.strokeStyle = PAL.brassDark; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(hx, hy, 48, 0, 7); ctx.stroke();
    ctx.fillStyle = '#2a1a2a';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.fillRect(hx + Math.cos(a) * 38 - 2, hy + Math.sin(a) * 38 - 2, 4, 4); }
    const spin = p2 ? t * 2 : 0;
    line([hx, hy, hx + Math.cos(-Math.PI / 2 - 0.08 + spin) * 34, hy + Math.sin(-Math.PI / 2 - 0.08 + spin) * 34], '#2a1a2a', 3);
    line([hx, hy, hx + Math.cos(-Math.PI / 2 - 0.3 + spin / 12) * 22, hy + Math.sin(-Math.PI / 2 - 0.3 + spin / 12) * 22], '#2a1a2a', 5);
    glow(hx - 16, hy + 8, 5, '#ff3a3a', 16); glow(hx + 16, hy + 8, 5, '#ff3a3a', 16);
    if (p2) line([hx + 10, hy - 44, hx + 2, hy - 20, hx + 14, hy - 4, hx + 6, hy + 20], '#5a1a1a', 2);
    ctx.fillStyle = '#100818'; ctx.fillRect(hx - 30, hy - 96, 60, 44); ctx.fillRect(hx - 48, hy - 56, 96, 8);
    ctx.fillStyle = p2 ? '#c82a2a' : '#6a4aa0'; ctx.fillRect(hx - 30, hy - 66, 60, 6);
  },
};

// ---------------------------------------------------------------- particles + floats
function drawParticles(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.age += dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'steam') {
      if (p.x < -80) { p.x = W + 60; p.age = 0; }
      const a = 0.16 * Math.min(1, p.age) * (p.y < 100 ? 0.5 : 1);
      ellipse(p.x, p.y - p.age * 4, p.r + p.age * 3, (p.r + p.age * 3) * 0.7, p.col + a + ')');
      continue;
    }
    p.vy += 400 * dt;
    if (p.age > p.life) { parts.splice(i, 1); continue; }
    ctx.globalAlpha = 1 - p.age / p.life;
    circle(p.x, p.y, p.r, p.col);
    ctx.globalAlpha = 1;
  }
}
function drawFloats(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    f.age += dt;
    if (f.age > f.life) { floats.splice(i, 1); continue; }
    const k = f.age / f.life;
    ctx.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
    ctx.font = `900 ${f.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(10,6,20,0.9)';
    const y = f.y - 60 * Math.sqrt(k);
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, y);
    ctx.globalAlpha = 1;
  }
}

export function resetCombatVisuals() {
  for (const k of Object.keys(vis)) delete vis[k];
  floats.length = 0;
  pv.dispHp = null;
}
