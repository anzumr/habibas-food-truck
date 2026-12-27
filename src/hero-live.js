import { Stage } from './gl/stage.js';
import { DURATION, BEAT } from './story.js';
import { BOX } from './sauce.js';

/** The opening, rendered live in 3D. Used to make the videos, and as the fallback where video cannot play. */
export async function startLive(root) {
const canvas = document.createElement('canvas'), copy = document.createElement('div');
canvas.setAttribute('aria-hidden', 'true'); copy.className = 'hero-copy'; copy.setAttribute('aria-hidden', 'true'); copy.innerHTML = '<p><b>Best of the Best</b><span>halal food truck</span></p>'; root.prepend(canvas, copy);
const btnPlay = root.querySelector('[data-play]'), btnReplay = root.querySelector('[data-replay]');
let stage;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const REST = DURATION + 0.5; // the held frame for reduced motion

let t0 = 0, t = 0, last = 0, playing = false, quality = 1, slow = 0, seen = true;

function layout() {
  const w = root.clientWidth, h = root.clientHeight;
  stage.resize(w, h, Math.min(devicePixelRatio || 1, 2) * quality);
  const b = stage.titleBox();
  copy.style.cssText = `left:${b.x}px;top:${b.y + (BOX.h + (stage.portrait ? 26 : 6)) * b.k}px;width:${b.w}px;font-size:${b.w * (stage.portrait ? 0.1 : 0.082)}px`;
}
function paint() {
  stage.draw(t);
  root.classList.toggle('told', t >= BEAT.writeEnd - 0.15);
}
/** If the device cannot keep up, trade pixels for smoothness rather than stutter. */
function govern(dt) {
  slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 24 && quality > 0.5) { quality = Math.max(0.5, quality - 0.2); slow = 0; layout(); }
}
function tick(now) {
  if (!playing) return;
  const dt = (now - last) / 1000; last = now;
  if (dt > 0 && dt < 0.25) govern(dt);
  t += Math.min(dt, 1 / 20);
  paint();
  requestAnimationFrame(tick);
}
function setPlaying(on) {
  if (btnPlay) {
  btnPlay.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation');
  btnPlay.dataset.state = on ? 'playing' : 'paused';
  }
  if (on === playing) return;
  playing = on; if (on) { last = performance.now(); requestAnimationFrame(tick); }
}
let wanted = true;
const sync = () => stage && setPlaying(wanted && seen && !document.hidden);
btnPlay?.addEventListener('click', () => { wanted = !playing; sync(); });
btnReplay?.addEventListener('click', () => { t = 0; wanted = true; paint(); sync(); });
document.addEventListener('visibilitychange', sync);
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (stage) sync(); }, { threshold: 0.05 }).observe(root);
let rz; addEventListener('resize', () => { if (!stage) return; cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { layout(); paint(); }); });

// Hooks for the frame tools: seek to any time, deterministically.
window.__hero = { seek(v) { wanted = false; sync(); t = v; paint(); }, get stage() { return stage; }, get t() { return t; }, get quality() { return quality; }, duration: DURATION };

document.fonts.load('20px Lalezar', 'Aحل').catch(() => {}).then(() => new Promise((f) => requestAnimationFrame(() => setTimeout(f)))).then(async () => {
  const at = new URLSearchParams(location.search).get('t');
  if (calm.matches) { t = REST; wanted = false; }
  if (at) { t = +at; wanted = false; }
  try { stage = new Stage(canvas); } catch (e) { root.dispatchEvent(new CustomEvent('nolive')); console.warn('No WebGL:', e.message); return; }
  layout(); if (!at) await stage.warm(); paint(); root.classList.add('ready'); t0 = performance.now(); sync();
});
}
