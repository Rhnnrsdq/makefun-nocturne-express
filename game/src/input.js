// Mouse + keyboard wiring. Clicks on [data-act] elements call main.js actions; the canvas handles enemy targeting.
import { W, H } from './config.js';
import { enemyAt } from './render.js';
import { initAudio, sfx } from './audio.js';

export function initInput({ stage, canvas, ui, G, A, refresh }) {
  const gesture = () => initAudio();
  addEventListener('pointerdown', gesture, { once: false });

  const toStage = (ev) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((ev.clientX - r.left) / r.width) * W, y: ((ev.clientY - r.top) / r.height) * H };
  };

  ui.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.disabled || !el.dataset.act || G.frozen) return;
    const fn = A[el.dataset.act];
    if (fn) { ev.stopPropagation(); fn(el.dataset.arg); }
  });

  canvas.addEventListener('mousemove', (ev) => {
    if (G.screen !== 'combat' || G.frozen) return;
    const { x, y } = toStage(ev);
    const uid = enemyAt(x, y);
    canvas.style.cursor = uid != null && G.sel != null ? 'crosshair' : 'default';
    if (uid !== G.hoverEnemy) { G.hoverEnemy = uid; refresh(); }
  });
  canvas.addEventListener('click', (ev) => {
    if (G.screen !== 'combat' || G.frozen) return;
    const { x, y } = toStage(ev);
    const uid = enemyAt(x, y);
    if (uid != null && G.sel != null) A.target(uid);
    else if (G.sel != null) A.deselect();
  });
  canvas.addEventListener('contextmenu', (ev) => { ev.preventDefault(); A.deselect(); });

  addEventListener('keydown', (ev) => {
    if (G.frozen || ev.target.tagName === 'INPUT' && ev.key !== 'Enter') return;
    initAudio();
    const k = ev.key;
    if (k === 'm' || k === 'M') { A.mute(); return; }
    if (k === 'Escape') { A.deselect(); return; }
    if (G.screen === 'combat') {
      if (k >= '1' && k <= '9') { A.card(Number(k) - 1); ev.preventDefault(); }
      else if (k === 'Enter' || k === ' ') { A.confirm(); ev.preventDefault(); }
      return;
    }
    if (k === 'Enter' || k === ' ') {
      // Confirm: the screen's primary button, or the first reachable station on the map.
      const el = ui.querySelector('.btn.brass:not(.hide):not([disabled])') || ui.querySelector('.node.reach');
      if (el) { ev.preventDefault(); sfx('click'); A[el.dataset.act]?.(el.dataset.arg); }
    }
  });
}
