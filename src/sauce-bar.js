/**
 * "Pour your own". He, the plate and the bottles are pictures rendered ahead of time from the 3D scene
 * (tools/sauce-art.mjs); only the sauce is drawn live, in 2D. V.M is the camera that took the pictures,
 * so sauce lands on the food where it would in 3D.
 */
import { foodHeight } from './food-shape.js';
import { clamp, hash, lerp } from './util.js';
import V from './sauce-view.js';

const M = V.M, INK = { green: ['#168a57', '#3ecb8b', '#c4ffe0'], white: ['#c3b49f', '#fff8ea', '#ffffff'], red: ['#7e0710', '#d8141f', '#ff9a8a'] }, ORDER = ['green', 'white', 'red'];
/** Point on the plate to picture pixels; s is the size of one plate unit there. */
const project = (x, y, z) => { const w = M[3] * x + M[7] * y + M[11] * z + M[15]; return { x: ((M[0] * x + M[4] * y + M[8] * z + M[12]) / w * 0.5 + 0.5) * V.W, y: (0.5 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / w * 0.5) * V.H - V.top, s: (M[0] / w) * 0.5 * V.W, w }; };
/** And back, on the plane through the middle of the food. */
const unproject = (px, py, y = 0.27) => { const nx = (2 * px) / V.W - 1, ny = 1 - (2 * (py + V.top)) / V.H, a = M[0] - nx * M[3], b = M[8] - nx * M[11], c = nx * (M[7] * y + M[15]) - M[4] * y - M[12], d = M[1] - ny * M[3], e = M[9] - ny * M[11], f = ny * (M[7] * y + M[15]) - M[5] * y - M[13], q = a * e - b * d; return { x: clamp((c * e - b * f) / q, -1.3, 1.3), z: clamp((a * f - c * d) / q, -1, 1.1) }; };
const onFood = (x, z) => (x / 0.68) ** 2 + (z / 0.66) ** 2 < 1;
/** Is this spot behind the mound, as seen from the camera? */
const hidden = (x, y, z) => { const dx = V.eye[0] - x, dy = V.eye[1] - y, dz = V.eye[2] - z, l = Math.hypot(dx, dy, dz); for (let s = 0.05; s < 0.75; s += 0.05) { const X = x + (dx / l) * s, Z = z + (dz / l) * s; if (onFood(X, Z) && foodHeight(X, Z) > y + (dy / l) * s + 0.012) return true; } return false; };
const W0 = project(0, 0.546, 0).w;

export function startSauceBar(root) {
  const cv = root.querySelector('canvas'), g = cv.getContext('2d'), d = cv.dataset, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pic = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  Promise.all([d.base, d.looks, d.front, d.bottles].map(pic)).then(([base, looks, front, bottles]) => {
    const layer = () => document.createElement('canvas').getContext('2d'), done = layer(), wet = [layer(), layer(), layer()]; // wet: rim, body, shine
    let k = 1, beads = [], sauce = 'green', wetSauce = 'green', pouring = false, auto = 0, t = 0, last = 0, on = false, held = false, joy = 0.4, look = 0, aim = { x: 0.35, z: 0.1 }, tip = { x: 0.9, z: 0.35 }, from = null;
    window.__sauce = { get beads() { return beads.length; }, get sauce() { return sauce; }, manual() { held = true; run(); }, step(dt) { draw(dt); } };

    const dot = (b) => {
      if (b.c !== wetSauce) { for (const l of wet) { done.drawImage(l.canvas, 0, 0); l.clearRect(0, 0, cv.width, cv.height); } wetSauce = b.c; }
      const y = foodHeight(b.x, b.z) + 0.017; if (hidden(b.x, y, b.z)) return; const p = project(b.x, y, b.z), r = b.r * p.s * k, X = p.x * k, Y = p.y * k;
      const c = (l, a, q, R) => { l.fillStyle = INK[b.c][ORDER.indexOf(b.c) >= 0 ? q : 0]; l.beginPath(); l.arc(X + a[0] * r, Y + a[1] * r, R * r, 0, 7); l.fill(); };
      c(wet[0], [0.1, 0.24], 0, 1.16); c(wet[1], [0, 0], 1, 1); c(wet[2], [-0.32, -0.42], 2, 0.2);
    };
    const lay = (x, z) => { if (beads.length > 6000) return; const b = { x, z, c: sauce, r: 0.028 + 0.002 * hash(beads.length) }; beads.push(b); dot(b); };
    function pour() {
      if (!onFood(tip.x, tip.z)) { from = null; return; } if (!from) { from = { ...tip }; lay(tip.x, tip.z); return; }
      const dx = tip.x - from.x, dz = tip.z - from.z, n = Math.min(90, Math.floor(Math.hypot(dx, dz, foodHeight(tip.x, tip.z) - foodHeight(from.x, from.z)) / 0.009));
      if (n) { for (let i = 1; i <= n; i++) { const x = from.x + (dx * i) / n, z = from.z + (dz * i) / n; if (onFood(x, z)) lay(x, z); } from = { ...tip }; }
      else { const a = hash(beads.length * 1.7) * 6.28, q = 0.06 * Math.sqrt(hash(beads.length * 2.3)); if (onFood(tip.x + Math.cos(a) * q, tip.z + Math.sin(a) * q)) lay(tip.x + Math.cos(a) * q, tip.z + Math.sin(a) * q); }
    }
    function draw(dt) {
      t += dt; if (auto > 0) { auto = Math.max(0, auto - dt / 3); const u = 1 - auto; aim.x = lerp(-0.5, 0.52, u); aim.z = Math.sin(u * 30) * 0.4; if (!auto) release(); }
      const e = 1 - Math.exp(-dt * (auto ? 40 : 18)); tip.x += (aim.x - tip.x) * e; tip.z += (aim.z - tip.z) * e; const flow = pouring || auto > 0; if (flow) pour();
      const greens = beads.length ? beads.reduce((n, b) => n + (b.c === 'green'), 0) / beads.length : 1; joy += ((flow ? (sauce === 'green' ? 1.1 : 0.1) : 0.4 + 0.7 * clamp(beads.length / 700) * greens) - joy) * (1 - Math.exp(-dt * 5)); look += (clamp(tip.x * 1.1, -0.8, 0.8) - look) * (1 - Math.exp(-dt * 8));
      const L = V.look, i = Math.round((look / 0.8) * 3) + 3, m = flow && sauce !== 'green' ? 2 : joy > 0.72 ? 1 : 0, bob = calm.matches ? 0 : Math.sin(t * 2.4);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0);
      // The picture, with a window cut where his head is, then the head that matches where he is looking
      g.save(); g.beginPath(); g.rect(0, 0, V.w, V.h); g.rect(L.x + 3, L.y + 3, L.w - 6, L.h - 6); g.clip('evenodd'); g.drawImage(base, 0, 0, V.w, V.h); g.restore(); { const u = L.w / L.cw; g.drawImage(looks, i * L.cw + 1.5, m * L.ch + 1.5, L.cw - 3, L.ch - 3, L.x + 1.5 * u, L.y + 1.5 * u, L.w - 3 * u, L.h - 3 * u); } // inset, so neighbouring tiles never bleed in
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(done.canvas, 0, 0); for (const l of wet) g.drawImage(l.canvas, 0, 0); g.setTransform(k, 0, 0, k, 0, 0); g.drawImage(front, V.front.x, V.front.y);
      const h = foodHeight(tip.x, tip.z), s = project(tip.x, h + 0.02, tip.z), b = project(tip.x + 0.036, h + (flow ? 0.306 : 0.452) + bob * 0.009, tip.z + 0.018), q = W0 / b.w, B = V.bottle;
      if (flow && onFood(tip.x, tip.z)) { g.lineCap = 'round'; for (const [w, c, o] of [[17, 0, 0], [12, 1, 0], [3, 2, -3]]) { g.lineWidth = w; g.strokeStyle = INK[sauce][c]; g.beginPath(); g.moveTo(b.x + o, b.y); g.quadraticCurveTo((b.x + s.x) / 2 + 2 * Math.sin(t * 30) + o, (b.y + s.y) / 2, s.x + o, s.y); g.stroke(); } }
      g.drawImage(bottles, ORDER.indexOf(sauce) * B.w, 0, B.w, B.h, b.x - B.tx * q, b.y - B.ty * q, B.w * q, B.h * q);
    }
    function resize() { const w = cv.clientWidth; if (!w) return; k = (w * Math.min(devicePixelRatio || 1, 2)) / V.w; for (const c of [cv, done.canvas, ...wet.map((l) => l.canvas)]) { c.width = Math.round(V.w * k); c.height = Math.round(V.h * k); } wetSauce = beads[0]?.c || sauce; beads.forEach(dot); draw(0); }
    const point = (e) => { const b = cv.getBoundingClientRect(); aim = unproject(((e.clientX - b.left) / b.width) * V.w, ((e.clientY - b.top) / b.height) * V.h); }, wake = () => { if (!on) draw(0.016); };
    function release() { pouring = false; from = null; root.classList.remove('pouring'); }
    cv.addEventListener('pointermove', (e) => { if (!auto && (e.pointerType === 'mouse' || pouring)) { point(e); wake(); } });
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; auto = 0; point(e); tip = { x: lerp(tip.x, aim.x, 0.7), z: lerp(tip.z, aim.z, 0.7) }; from = null; pouring = true; root.classList.add('pouring'); if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); wake(); });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, release); cv.addEventListener('contextmenu', (e) => e.preventDefault());
    root.querySelectorAll('[name=sauce]').forEach((i) => i.addEventListener('change', () => { sauce = i.value; from = null; wake(); }));
    root.querySelector('[data-pour]').addEventListener('click', () => { from = null; auto = 1; if (calm.matches) while (auto > 0) draw(0.016); });
    root.querySelector('[data-clean]').addEventListener('click', () => { beads = []; for (const l of [done, ...wet]) l.clearRect(0, 0, cv.width, cv.height); auto = 0; release(); wake(); });
    new ResizeObserver(resize).observe(cv);
    const loop = (now) => { if (!on) return; draw(clamp((now - last) / 1000, 0, 0.05)); last = now; requestAnimationFrame(loop); };
    let seen = false; function run() { const v = seen && !held && !document.hidden && !calm.matches; if (v === on) return; on = v; if (on) { last = performance.now(); requestAnimationFrame(loop); } }
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(cv); document.addEventListener('visibilitychange', run);
    resize(); root.classList.add('ready');
  }).catch((e) => console.warn('Sauce pictures did not load:', e)); // the still picture stays up
}
