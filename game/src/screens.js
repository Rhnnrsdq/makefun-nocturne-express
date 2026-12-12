// DOM screens: title, HUD, map, combat controls + hand, reward, shop, event, rest, deck picker, win, run over.
// Interactive elements carry data-act / data-arg; input.js routes clicks to main.js actions.
import { TITLE, PREMISE, RUN, PAL, TERMINUS } from './config.js';
import { cardView, canUpgrade, STATUS } from './cards.js';
import { KEEPSAKES } from './keepsakes.js';
import { ENEMIES } from './enemies.js';
import { NODE_INFO, reachable } from './run.js';
import { canPlay } from './combat.js';
import { cardHTML, iconSVG, ICONS } from './render.js';

const NODE_ICON = { fight: 'swords', elite: 'skull', rest: 'fire', shop: 'cup', event: 'question', boss: 'clock' };
const btn = (act, label, cls = '', arg = '', dis = false) => `<button class="btn ${cls}" data-act="${act}" data-arg="${arg}" ${dis ? 'disabled' : ''}>${label}</button>`;
const ks = (id, size = 26) => {
  const k = KEEPSAKES[id];
  return `<span class="ks" style="--kc:${k.col}" title="${k.name}: ${k.text}">${iconSVG(k.icon, k.col, size, 2)}</span>`;
};
const fmtTime = (ms) => `${Math.floor(ms / 60000)}m ${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}s`;

export function render(G) {
  const S = SCREENS[G.screen];
  return (S ? S(G) : '') + (G.run && G.screen !== 'title' ? hud(G) : '') + (G.toast ? `<div class="toast">${G.toast}</div>` : '');
}

// ---------------------------------------------------------------- HUD
function hud(G) {
  const r = G.run;
  const node = r.current ? r.map.byId[r.current] : null;
  const hp = G.combat && G.screen === 'combat' ? G.combat.player.hp : r.hp;
  return `<div class="hud">
    <div class="logo">${iconSVG('rail', PAL.brass, 20)}<span>${TITLE}</span></div>
    <div class="stat hp" title="Health">${iconSVG('heart', PAL.red, 20, 2.4)}<b>${hp}</b><small>/${r.maxHp}</small></div>
    <div class="stat gold" title="Fare">${iconSVG('coin', PAL.brassLight, 20, 2)}<b>${r.gold}</b><small>fare</small></div>
    <div class="stat deckbtn" data-act="viewDeck" title="View deck">${iconSVG('deck', '#cfe8ff', 20)}<b>${r.deck.length}</b><small>cards</small></div>
    <div class="stat station">${iconSVG('flag', PAL.green, 18)}<span>${node ? node.name : 'Midnight Depot'}</span><small>stop ${Math.max(0, r.depth + 1)}/${RUN.columns}</small></div>
    <div class="kss">${r.keepsakes.map((k) => ks(k, 22)).join('')}</div>
    <div class="seed">seed <b>${r.seed}</b></div>
    <div class="mute" data-act="mute" title="M to mute">${G.muted ? 'muted' : 'sound'}</div>
  </div>`;
}

// ---------------------------------------------------------------- screens
const SCREENS = {
  title: (G) => `<div class="title-screen">
    <div class="title-plate">
      <div class="title-kicker">The last train leaves at midnight</div>
      <h1>${TITLE}</h1>
      <p class="premise">${PREMISE}</p>
      <div class="controls">
        <div><b>Click</b> a card to lift it, click an enemy to play it</div>
        <div><b>1-9</b> select card &nbsp; <b>Enter / Space</b> end turn or confirm</div>
        <div><b>Esc</b> deselect &nbsp; <b>M</b> mute</div>
      </div>
      <div class="title-row">${btn('start', 'Board the Train', 'big brass')}
        <label class="seedbox">seed <input id="seedIn" value="${G.seed}" spellcheck="false"></label></div>
    </div></div>`,

  map(G) {
    const r = G.run;
    const reach = new Set(reachable(r));
    const W = 1080, H = 470;
    let lines = '', nodes = '';
    for (const n of Object.values(r.map.byId)) {
      for (const id of n.next) {
        const m = r.map.byId[id];
        const lit = r.visited.includes(n.id) && (r.visited.includes(m.id) || (r.current === n.id));
        const cls = r.visited.includes(n.id) && r.visited.includes(m.id) ? 'done' : lit ? 'open' : '';
        lines += `<line class="${cls}" x1="${n.x * W}" y1="${n.y * H}" x2="${m.x * W}" y2="${m.y * H}"/>`;
      }
    }
    for (const n of Object.values(r.map.byId)) {
      const st = r.current === n.id ? 'current' : r.visited.includes(n.id) ? 'visited' : reach.has(n.id) ? 'reach' : 'far';
      const info = NODE_INFO[n.type];
      const R = n.type === 'boss' ? 38 : 26;
      nodes += `<g class="node ${st} n-${n.type}" transform="translate(${n.x * W},${n.y * H})" ${st === 'reach' ? `data-act="travel" data-arg="${n.id}"` : ''}>
        <circle class="halo" r="${R + 10}"/><circle class="disc" r="${R}" style="--nc:${info.col}"/>
        <g transform="translate(${-R * 0.55},${-R * 0.55}) scale(${(R * 1.1) / 24})"><path d="${ICONS[NODE_ICON[n.type]]}" fill="none" stroke="${info.col}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>
        <text y="${R + 20}">${n.name}</text>${st === 'current' ? `<text class="here" y="${-R - 12}">YOU ARE HERE</text>` : ''}</g>`;
    }
    return `<div class="panel map-panel">
      <div class="panel-head"><h2>Route to ${TERMINUS}</h2><span>${r.current ? 'Choose the next station along the line' : 'Choose your first platform'} - dawn is coming</span></div>
      <svg class="map" viewBox="-30 -10 ${W + 60} ${H + 40}" width="${W + 20}" height="${H + 10}">${lines}${nodes}</svg>
      <div class="legend">${Object.entries(NODE_INFO).map(([k, v]) => `<span>${iconSVG(NODE_ICON[k], v.col, 18)} ${v.short}</span>`).join('')}
        <span class="lg-reach">pulsing = reachable</span></div>
    </div>`;
  },

  combat(G) {
    const c = G.combat;
    const p = c.player;
    const mods = { momentum: p.statuses.momentum || 0, bracing: p.statuses.bracing || 0, fog: !!p.statuses.fogbound };
    const n = c.hand.length;
    const spacing = Math.min(124, 660 / Math.max(1, n));
    const total = spacing * (n - 1);
    const cards = c.hand.map((card, i) => {
      const v = cardView(card);
      const off = i - (n - 1) / 2;
      const x = 640 - total / 2 + i * spacing - 75;
      const y = Math.min(572 + off * off * 3, 584); // bottom edge stays inside the 800px stage
      const cls = `${canPlay(c, i) ? '' : 'dim'} ${G.sel === i ? 'sel' : ''}`;
      return cardHTML(v, { mods, cls, act: 'card', arg: i, style: `left:${x}px;top:${y}px;--rot:${off * 4.5}deg;z-index:${10 + i}`, extra: `<div class="hotkey">${i + 1}</div>` });
    }).join('');
    const node = G.run.map.byId[G.run.current];
    const hint = c.over ? '' : G.sel != null ? (G.selNeedsTarget ? 'Choose a target' : 'Click the card again or press Enter to play') : '';
    const he = G.hoverEnemy != null ? c.enemies.find((e) => e.uid === G.hoverEnemy && e.hp > 0) : null;
    return `<div class="combat">
      <div class="banner">${node.name} <span>${NODE_INFO[node.type].name} - turn ${c.turn}</span></div>
      <div class="steam ${c.energy ? '' : 'empty'}"><b>${c.energy}</b><i>/</i><small>${c.maxEnergy}</small><span>STEAM</span></div>
      <div class="pile draw" title="Draw pile">${iconSVG('deck', '#cfe8ff', 26)}<b>${c.draw.length}</b><span>draw</span></div>
      <div class="pile discard" title="Discard pile">${iconSVG('deck', '#e8c9a8', 26)}<b>${c.discard.length}</b><span>discard</span></div>
      ${c.burned.length ? `<div class="pile burned" title="Burned this fight">${iconSVG('burn', '#ff8a3a', 20)}<b>${c.burned.length}</b></div>` : ''}
      ${btn('endTurn', 'End Turn', 'endturn brass', '', !!c.over)}
      ${hint ? `<div class="hint">${hint}</div>` : ''}
      ${he ? enemyTip(he) : ''}
      ${playerTip(p)}
      <div class="hand">${cards}</div>
    </div>`;
  },

  reward(G) {
    const rw = G.rewards;
    return `<div class="panel reward-panel">
      <div class="panel-head"><h2>Platform Cleared</h2><span>${G.run.lastStation} - the line holds for now</span></div>
      <div class="loot">
        <div class="loot-item fare">${iconSVG('coin', PAL.brassLight, 26)} <b>+${rw.fare}</b> fare collected</div>
        ${rw.keepsake ? `<div class="loot-item ${rw.ksTaken ? 'taken' : ''}" data-act="${rw.ksTaken ? '' : 'takeKeepsake'}">${ks(rw.keepsake, 28)} <b>${KEEPSAKES[rw.keepsake].name}</b> <small>${KEEPSAKES[rw.keepsake].text}</small>${rw.ksTaken ? '<em>taken</em>' : '<em>claim</em>'}</div>` : ''}
      </div>
      <h3>Choose a card for your deck</h3>
      <div class="choice-row">${rw.taken ? `<div class="taken-note">Added to deck.</div>` : rw.cards.map((id, i) => cardHTML(cardView({ id }), { act: 'takeCard', arg: i, cls: 'pickable' })).join('')}</div>
      <div class="foot"><span>Deck: ${G.run.deck.length} cards</span>${rw.taken ? btn('leave', 'Back to the map', 'brass') : btn('skipCard', 'Skip card', '') + btn('leave', 'Continue', 'brass hide')}</div>
    </div>`;
  },

  shop(G) {
    const s = G.shop, r = G.run;
    const items = s.cards.map((it, i) => `<div class="ware ${it.sold ? 'sold' : r.gold < it.price ? 'poor' : ''}">
      ${cardHTML(cardView({ id: it.id }), { act: it.sold ? '' : 'buyCard', arg: i, cls: 'pickable' })}
      <div class="price">${it.sold ? 'SOLD' : `${iconSVG('coin', PAL.brassLight, 16)} ${it.price}`}</div></div>`).join('');
    const k = s.keepsake;
    return `<div class="panel shop-panel">
      <div class="panel-head"><h2>The Buffet Car</h2><span>"Tea, tickets and curios, conductor. All sales final."</span></div>
      <div class="wares">${items}</div>
      <div class="shop-row">
        ${k ? `<div class="service ${k.sold ? 'sold' : r.gold < k.price ? 'poor' : ''}" data-act="${k.sold ? '' : 'buyKeepsake'}">${ks(k.id, 34)}<div><b>${KEEPSAKES[k.id].name}</b><small>${KEEPSAKES[k.id].text}</small></div><span class="price">${k.sold ? 'SOLD' : `${iconSVG('coin', PAL.brassLight, 16)} ${k.price}`}</span></div>` : ''}
        <div class="service ${s.removed ? 'sold' : r.gold < s.removeCost ? 'poor' : ''}" data-act="${s.removed ? '' : 'shopRemove'}">${iconSVG('burn', '#ff8a3a', 34)}<div><b>Ticket Shredder</b><small>Remove one card from your deck.</small></div><span class="price">${s.removed ? 'USED' : `${iconSVG('coin', PAL.brassLight, 16)} ${s.removeCost}`}</span></div>
      </div>
      <div class="foot"><span>${iconSVG('coin', PAL.brassLight, 18)} ${r.gold} fare</span>${btn('leave', 'Leave the buffet car', 'brass')}</div>
    </div>`;
  },

  event(G) {
    const ev = G.event;
    const body = G.eventResult
      ? `<p class="result">${G.eventResult.msg}</p><div class="foot">${btn('leave', 'Continue', 'brass')}</div>`
      : `<div class="choices">${ev.choices.map((ch, i) => `<button class="choice" data-act="eventChoice" data-arg="${i}" ${ch.can(G.run) ? '' : 'disabled'}><b>${ch.label}</b><span>${ch.detail}</span></button>`).join('')}</div>`;
    return `<div class="panel event-panel">
      <div class="event-art">${iconSVG('question', '#9ad0ff', 90, 1.4)}</div>
      <div class="event-body"><div class="kicker">A stranger aboard</div><h2>${ev.title}</h2><p>${ev.text}</p>${body}</div>
    </div>`;
  },

  rest(G) {
    const heal = Math.ceil(G.run.maxHp * RUN.restHealPct);
    const canUp = G.run.deck.some(canUpgrade);
    return `<div class="panel rest-panel">
      <div class="panel-head"><h2>A Quiet Siding</h2><span>The engine ticks as it cools. Nothing stirs - for now.</span></div>
      <div class="rest-row">
        <div class="tile" data-act="restHeal">${iconSVG('fire', PAL.amber, 70, 1.6)}<b>Rest by the stove</b><span>Heal ${heal} HP (${G.run.hp}/${G.run.maxHp})</span></div>
        <div class="tile ${canUp ? '' : 'off'}" data-act="${canUp ? 'restUpgrade' : ''}">${iconSVG('gear', PAL.brassLight, 70, 1.6)}<b>Tune the engine</b><span>Upgrade a card</span></div>
      </div></div>`;
  },

  pick(G) {
    const mode = G.pick.mode;
    const list = G.run.deck.filter((c) => mode !== 'upgrade' || canUpgrade(c));
    const titles = { upgrade: 'Choose a card to upgrade', remove: 'Choose a card to remove', view: `Your deck (${G.run.deck.length})` };
    return `<div class="panel pick-panel">
      <div class="panel-head"><h2>${titles[mode]}</h2><span>${mode === 'upgrade' ? 'Shown with its upgrade applied' : mode === 'remove' ? 'It will be gone for the rest of the run' : 'Every ticket you carry'}</span></div>
      <div class="grid">${list.map((c) => cardHTML(cardView(mode === 'upgrade' ? { ...c, up: true } : c), { act: mode === 'view' ? '' : 'pickCard', arg: c.uid, cls: mode === 'view' ? '' : 'pickable' })).join('')}</div>
      <div class="foot">${G.pick.cancel ? btn('pickCancel', mode === 'view' ? 'Close' : 'Cancel') : ''}</div>
    </div>`;
  },

  win: (G) => endScreen(G, true),
  dead: (G) => endScreen(G, false),
};

function endScreen(G, won) {
  const r = G.run;
  const stations = won ? r.visited.length : Math.max(0, r.visited.length - 1);
  return `<div class="panel end-panel ${won ? 'won' : 'lost'}">
    <div class="kicker">${won ? 'The sun rises over the terminus' : `Lost at ${r.lastStation}`}</div>
    <h1>${won ? 'Daybreak' : 'The Line Goes Dark'}</h1>
    <p>${won ? 'The Midnight Stationmaster crumbles into morning mist. Your passengers step out into the light.' : 'The lamps gutter out one by one. The night train runs on without a conductor.'}</p>
    <div class="stats">
      <div><b>${stations}</b><span>stations cleared</span></div>
      <div><b>${r.stats.cardsAdded}</b><span>cards collected</span></div>
      <div><b>${r.deck.length}</b><span>final deck</span></div>
      <div><b>${fmtTime(G.endTime - r.stats.start)}</b><span>time</span></div>
      <div><b>${r.seed}</b><span>seed</span></div>
    </div>
    <div class="kss big">${r.keepsakes.map((k) => ks(k, 30)).join('')}</div>
    <div class="foot">${btn('retry', won ? 'Ride this seed again' : 'Retry this seed', '')}${btn('newRun', won ? 'Play again' : 'New run', 'brass big')}</div>
  </div>`;
}

function enemyTip(e) {
  const def = ENEMIES[e.type];
  const sts = Object.keys(e.statuses).filter((k) => e.statuses[k] > 0).map((k) => `<div><b style="color:${STATUS[k].col}">${STATUS[k].name} ${e.statuses[k]}</b> ${STATUS[k].text}</div>`).join('');
  return `<div class="tip etip"><b>${e.name}</b>${e.elite ? ' <em>elite</em>' : e.boss ? ' <em>terminus</em>' : ''}<i>${def.blurb}</i>
    <div>Intent: <b>${e.intent.label}</b></div>${sts}</div>`;
}
function playerTip(p) {
  const keys = Object.keys(p.statuses).filter((k) => p.statuses[k] > 0);
  if (!keys.length) return '';
  return `<div class="tip ptip">${keys.map((k) => `<div><b style="color:${STATUS[k].col}">${STATUS[k].name} ${p.statuses[k]}</b> ${STATUS[k].text.replace('N', p.statuses[k])}</div>`).join('')}</div>`;
}
