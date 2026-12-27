/** Steinway Street at blue hour, from the photos: brick shops, amber trees, light arches strung over the road, the info kiosk. */
import * as T from 'three';
import { bake } from './bake.js';
import { TAU, clamp, hash, lerp, ss } from '../util.js';
import { HYDRANT_X, LOOP, PIGEON_X, STOP, TRUCK_X, V as SPEED, X0 } from '../story.js';
import { U, phys } from './hero.js';
import { roundBox } from './truck3d.js';
import { cap, ell, sculpt, smax, smin, blend } from './sdf.js';
import { canvas, fbm, glow, normalFrom, tex } from './tex.js';

const V3 = T.Vector3, FONT = 'Lalezar';
export const KERB = -0.72, ROAD_Y = -0.22, FAR = -15;
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const add = (g, ...o) => { g.add(...o); return g; };

// ── Shopfronts ──────────────────────────────────────────────────────────────
const W = 7, GF = 3.95, FL = 3.0;
const SHOPS = [
  { n: 'BAKERY', a: 'مخبز', f: 2, brick: '#8d4a3b', sign: '#7a2f12', ink: '#ffe9c4', aw: ['#c8781f', '#f6e3bd'] },
  { n: 'JEWELRY', f: 1, brick: '#c9b89a', sign: '#1d2a4d', ink: '#ffd98a', aw: ['#22315c', '#22315c'] },
  { n: 'CAFÉ', a: 'مقهى', f: 0, brick: '#a55a44', sign: '#0f4a3a', ink: '#ffe6b0', aw: ['#12604a', '#e9dcc0'] },
  { n: 'SHOES', f: 0, brick: '#d3c7b2', sign: '#8e1f2b', ink: '#fff', aw: ['#8e1f2b', '#8e1f2b'] },
  { n: 'SWEETS', a: 'حلويات', f: 0, brick: '#9c6a4d', sign: '#5a1f4f', ink: '#ffe3f1', aw: ['#7a2c69', '#f3d9e8'] },
  { n: 'PHARMACY', f: 2, brick: '#b9a78c', sign: '#0d5c3c', ink: '#eafff2', aw: ['#0f6b46', '#0f6b46'], band: 1 },
  { n: '', f: 0, brick: '#d3c7b2', sign: '#5b1420', ink: '#e9c9a0', aw: ['#8e1f2b', '#f0e2cc'] },
  { n: 'BARBER', f: 1, brick: '#7d4437', sign: '#20325e', ink: '#fff', aw: ['#b3202c', '#f4efe6'] },
  { n: 'FLOWERS', f: 2, brick: '#a8705a', sign: '#33502a', ink: '#fbffe8', aw: ['#4e7a35', '#eef4da'] },
];
function facade(s, i) {
  const h = GF + s.f * FL + 0.5, PX = 96, w = W * PX, H = Math.round(h * PX), lit = canvas(w / 2, Math.round(H / 2), (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, w, H); c.scale(0.5, 0.5); }), L = lit.getContext('2d');
  const map = tex(w, H, (c) => {
    c.fillStyle = s.brick; c.fillRect(0, 0, w, H);
    for (let y = 0, r = 0; y < H; y += 9, r++) for (let x = (r % 2) * -11; x < w; x += 22) { const k = hash(x * 3.1 + r * 7.7 + i); c.fillStyle = k > 0.5 ? `rgba(255,220,190,${(k - 0.5) * 0.28})` : `rgba(30,8,10,${(0.5 - k) * 0.42})`; c.fillRect(x, y, 20.5, 7.6); }
    c.fillStyle = 'rgba(40,20,24,.18)'; for (let y = 8; y < H; y += 9) c.fillRect(0, y, w, 1.4);
    const top = c.createLinearGradient(0, 0, 0, 60); top.addColorStop(0, 'rgba(0,0,0,.45)'); top.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = top; c.fillRect(0, 0, w, 60);
    // Upper windows
    for (let f = 0; f < s.f; f++) {
      const y = 0.5 * PX + f * FL * PX + 46, wh = FL * PX * 0.62, n = s.band ? 5 : 4;
      if (s.band) { c.fillStyle = '#e8e0d2'; c.fillRect(20, y - 16, w - 40, wh + 32); }
      for (let q = 0; q < n; q++) {
        const ww = s.band ? (w - 70) / n - 8 : 84, x = s.band ? 36 + q * ((w - 70) / n) : 50 + q * ((w - 100 - 84) / 3), on = hash(i * 31 + f * 7 + q * 3.3) > 0.42;
        c.fillStyle = 'rgba(20,8,14,.5)'; c.fillRect(x - 8, y - 6, ww + 18, wh + 18); c.fillStyle = '#efe6d6'; c.fillRect(x - 7, y - 9, ww + 14, wh + 14); c.fillStyle = '#d9ccb6'; c.fillRect(x - 13, y + wh + 3, ww + 26, 11); if (!s.band) { c.fillStyle = '#d9ccb6'; c.fillRect(x - 13, y - 21, ww + 26, 15); }
        const pane = (d) => { const g = d.createLinearGradient(0, y, 0, y + wh); if (on) { g.addColorStop(0, '#ffcb78'); g.addColorStop(1, '#f39a3e'); } else { g.addColorStop(0, '#31456f'); g.addColorStop(1, '#6d86ad'); } d.fillStyle = g; d.fillRect(x, y, ww, wh); };
        pane(c); if (on) { pane(L); for (const d of [c, L]) { d.fillStyle = 'rgba(120,50,20,.45)'; d.beginPath(); d.moveTo(x, y); d.quadraticCurveTo(x + ww * 0.42, y + wh * 0.5, x + 4, y + wh); d.lineTo(x, y + wh); d.fill(); d.beginPath(); d.moveTo(x + ww, y); d.quadraticCurveTo(x + ww * 0.58, y + wh * 0.5, x + ww - 4, y + wh); d.lineTo(x + ww, y + wh); d.fill(); } }
        c.fillStyle = '#efe6d6'; c.fillRect(x, y + wh * 0.48, ww, 7); c.fillRect(x + ww / 2 - 2.5, y, 5, wh); L.fillStyle = '#000'; L.fillRect(x, y + wh * 0.48, ww, 7); L.fillRect(x + ww / 2 - 2.5, y, 5, wh);
        if (hash(i * 3 + q * 11 + f) > 0.78) { c.fillStyle = '#c3c8cc'; c.fillRect(x + 8, y + wh - 40, ww - 16, 40); L.fillStyle = '#000'; L.fillRect(x + 8, y + wh - 40, ww - 16, 40); c.fillStyle = '#7f868d'; for (let k = 0; k < 6; k++) c.fillRect(x + 13, y + wh - 34 + k * 5.5, ww - 26, 2); }
      }
    }
    // Shop window and door
    const gy = H - GF * PX, sy = gy + 170, sh = H - sy - 38;
    c.fillStyle = '#2a2026'; c.fillRect(0, gy, w, H - gy);
    for (const d of [c, L]) {
      const g = d.createLinearGradient(0, sy, 0, sy + sh); g.addColorStop(0, '#ffe7ae'); g.addColorStop(0.5, '#ffc46c'); g.addColorStop(1, '#c97a34'); d.fillStyle = g; d.fillRect(26, sy, w - 52, sh);
      // Shelves, goods and a couple of people inside
      for (let r = 0; r < 3; r++) { d.fillStyle = 'rgba(90,40,16,.75)'; d.fillRect(26, sy + 58 + r * 52, w * 0.52, 5); for (let k = 0; k < 17; k++) { const hh = 14 + hash(k * 3 + r * 5 + i) * 24; d.fillStyle = ['#a8322c', '#f3d9a2', '#3f7d5c', '#7a3d78', '#d98a2b', '#5877a8', '#fff3da'][Math.floor(hash(k + r * 9 + i * 3) * 7)]; d.globalAlpha = 0.85; d.beginPath(); d.roundRect(34 + k * 20, sy + 58 + r * 52 - hh, 15, hh, 4); d.fill(); d.globalAlpha = 1; } }
      for (const [px, s2] of [[w * 0.63, 1], [w * 0.86, 0.92]]) { if (hash(px + i) < 0.35) continue; d.fillStyle = 'rgba(58,24,24,.82)'; d.beginPath(); d.arc(px, sy + 62 / s2, 17 * s2, 0, TAU); d.fill(); d.beginPath(); d.roundRect(px - 29 * s2, sy + 62 / s2 + 18, 58 * s2, sh, 22); d.fill(); }
      d.fillStyle = 'rgba(255,255,255,.22)'; d.beginPath(); d.moveTo(60, sy + sh); d.lineTo(190, sy); d.lineTo(250, sy); d.lineTo(120, sy + sh); d.fill();
      d.fillStyle = d === c ? '#33262c' : '#000'; for (const x of [18, w * 0.545, w * 0.755, w - 32]) d.fillRect(x, sy - 6, 13, sh + 14); d.fillRect(18, sy - 10, w - 36, 12);
    }
    c.fillStyle = '#4a3c40'; c.fillRect(0, H - 38, w, 38);
  });
  const em = new T.CanvasTexture(lit); em.colorSpace = T.SRGBColorSpace;
  return { h, map, em };
}
function buildings(g) {
  const F = SHOPS.map(facade), order = [];
  const roofM = phys({ color: '#3a3040', roughness: 0.9 }), trim = phys({ color: '#d8c9b0', roughness: 0.8 });
  // Low shops sit behind the last shot so the lettering has open sky
  const low = [2, 3, 4], tall = [0, 5, 7, 8, 1]; let lo = 0, ta = 0;
  for (let i = -4; i < 13; i++) { const x = i * W, isLow = x > 13 && x < 34; order.push([x, x === 21 ? 6 : isLow ? low[lo++ % 3] : tall[ta++ % 5]]); }
  const mats = F.map((f) => new T.MeshStandardMaterial({ map: f.map, emissiveMap: f.em, emissive: '#ffffff', emissiveIntensity: 1.15, roughness: 0.85 }));
  const awG = SHOPS.map((s) => { const t = tex(512, 128, (c) => { for (let k = 0; k < 16; k++) { c.fillStyle = s.aw[k % 2]; c.fillRect(k * 32, 0, 32, 128); } const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(0,0,0,.25)'); gr.addColorStop(1, 'rgba(255,255,255,.06)'); c.fillStyle = gr; c.fillRect(0, 0, 512, 128); }); return new T.MeshStandardMaterial({ map: t, roughness: 0.85, side: T.DoubleSide, emissive: '#ffb060', emissiveIntensity: 0.06 }); });
  const signs = SHOPS.map((s) => { const t = tex(1024, 176, (c) => { const gr = c.createLinearGradient(0, 0, 0, 176); gr.addColorStop(0, s.sign); gr.addColorStop(1, '#0c0810'); c.fillStyle = s.sign; c.fillRect(0, 0, 1024, 176); c.globalAlpha = 0.4; c.fillStyle = gr; c.fillRect(0, 0, 1024, 176); c.globalAlpha = 1; c.strokeStyle = s.ink; c.lineWidth = 5; c.strokeRect(14, 14, 996, 148); c.fillStyle = s.ink; c.shadowColor = s.ink; c.shadowBlur = 16; c.font = `118px ${FONT}`; c.textAlign = 'center'; c.fillText(s.n, s.a ? 330 : 512, 130); if (s.a) c.fillText(s.a, 790, 124); }); return new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: 0.75, roughness: 0.5 }); });
  for (const [x, k] of order) {
    const f = F[k], b = mesh(new T.PlaneGeometry(W, f.h), mats[k], x + W / 2, ROAD_Y + 0.2 + f.h / 2, FAR); b.castShadow = false; g.add(b);
    const box = mesh(new T.BoxGeometry(W, f.h, 6), roofM, x + W / 2, ROAD_Y + 0.18 + f.h / 2, FAR - 3.03); g.add(box);
    g.add(mesh(new T.BoxGeometry(W + 0.06, 0.34, 0.5), trim, x + W / 2, f.h - 0.06, FAR + 0.1), mesh(new T.BoxGeometry(W, 0.16, 0.34), trim, x + W / 2, f.h - 0.42, FAR + 0.1));
    if (f.h > GF + 1) g.add(mesh(new T.BoxGeometry(W, 0.2, 0.3), trim, x + W / 2, GF + 0.12, FAR + 0.1));
    g.add(mesh(new T.BoxGeometry(W - 0.5, 0.92, 0.2), signs[k], x + W / 2, GF - 0.62, FAR + 0.12));
    const aw = mesh(new T.PlaneGeometry(W - 0.6, 1.35), awG[k], x + W / 2, GF - 1.52, FAR + 0.6); aw.rotation.x = -0.92; g.add(aw); const val = mesh(new T.PlaneGeometry(W - 0.6, 0.26), awG[k], x + W / 2, GF - 2.05, FAR + 1.13); g.add(val);
    if (hash(k + x) > 0.55 && f.h > 8) { const t = new T.Group(); t.position.set(x + 4.6, f.h + 0.1, FAR - 3); const wd = phys({ color: '#6b4a3a', roughness: 0.9 }); add(t, mesh(new T.CylinderGeometry(0.85, 0.85, 1.7, 20), wd, 0, 2, 0), mesh(new T.ConeGeometry(0.98, 0.7, 20), wd, 0, 3.2, 0)); for (const [a, c] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) t.add(mesh(new T.BoxGeometry(0.09, 1.3, 0.09), roofM, a, 0.6, c)); g.add(t); }
  }
}

// ── Cars ────────────────────────────────────────────────────────────────────
function carGeo() {
  const s = new T.Shape(); s.moveTo(0.06, 0.3); s.lineTo(4.32, 0.3); s.quadraticCurveTo(4.42, 0.72, 4.3, 0.92); s.quadraticCurveTo(3.95, 1.08, 3.28, 1.12); s.lineTo(0.5, 1.16); s.quadraticCurveTo(0.06, 1.12, 0.02, 0.86); s.closePath();
  const c = new T.Shape(); c.moveTo(0.62, 1.1); c.quadraticCurveTo(0.95, 1.66, 1.42, 1.74); c.lineTo(2.22, 1.74); c.quadraticCurveTo(2.62, 1.68, 3.2, 1.1); c.closePath();
  const ex = (sh, d, b) => { const g = new T.ExtrudeGeometry(sh, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 8 }); g.translate(0, 0, -d / 2 + b); return g; };
  return { body: ex(s, 1.95, 0.16), cabin: ex(c, 1.62, 0.2) };
}
function makeCars() {
  const G = carGeo(), glass = phys({ color: '#141c2c', roughness: 0.05, clearcoat: 1, metalness: 0.4 }), ty = phys({ color: '#17141a', roughness: 0.9 }), hub = phys({ color: '#d4dbe2', metalness: 0.75, roughness: 0.28, side: T.DoubleSide }), tg = new T.TorusGeometry(0.25, 0.115, 9, 22), hg = new T.LatheGeometry([[0, 0.12], [0.05, 0.12], [0.06, 0.08], [0.13, 0.06], [0.17, 0.1], [0.2, 0.09], [0.2, -0.09], [0.17, -0.1], [0.13, -0.06], [0.06, -0.08], [0.05, -0.12], [0, -0.12]].map(([a, b]) => new T.Vector2(a, b)), 24);
  const red = new T.MeshBasicMaterial({ color: new T.Color(1.8, 0.12, 0.08) }), wht = new T.MeshBasicMaterial({ color: new T.Color(1.7, 1.6, 1.2) });
  return (color, taxi) => {
    const c = new T.Group(), m = phys({ color, roughness: 0.3, metalness: taxi ? 0 : 0.35, clearcoat: 1, clearcoatRoughness: 0.08 }); add(c, mesh(G.body, m), mesh(G.cabin, glass)); const roof = mesh(roundBox(1.0, 0.07, 1.36, 0.03), m, 1.8, 1.745, 0); c.add(roof);
    c.add(mesh(new T.BoxGeometry(0.08, 0.6, 1.5), m, 1.86, 1.42, 0));
    for (const z of [-0.976, 0.976]) { for (const x of [1.0, 1.92, 2.86]) c.add(mesh(new T.BoxGeometry(0.014, 0.62, 0.006), ty, x, 0.76, z)); c.add(mesh(new T.BoxGeometry(2.5, 0.045, 0.02), hub, 2.12, 0.44, z), mesh(new T.BoxGeometry(2.3, 0.022, 0.014), hub, 1.95, 1.115, z * 0.985)); for (const x of [1.72, 2.68]) c.add(mesh(roundBox(0.17, 0.035, 0.03, 0.012), hub, x - 0.06, 0.96, z)); c.add(mesh(roundBox(0.13, 0.12, 0.17, 0.04), m, 2.98, 1.2, z * 1.06)); } for (const x of [0.86, 3.42]) for (const z of [-0.88, 0.88]) { const w = mesh(tg, ty, x, 0.36, z), h = mesh(hg, hub, x, 0.36, z); h.rotation.x = Math.PI / 2; c.add(w, h); }
    for (const z of [-0.68, 0.68]) c.add(mesh(roundBox(0.1, 0.17, 0.36, 0.04), red, 0.06, 0.88, z), mesh(roundBox(0.12, 0.17, 0.4, 0.04), wht, 4.3, 0.76, z));
    if (taxi) { c.add(mesh(roundBox(0.62, 0.2, 0.26, 0.05), new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.5, 1.1) }), 1.8, 1.9, 0)); const t = new T.Mesh(new T.PlaneGeometry(1.3, 0.42), new T.MeshStandardMaterial({ transparent: true, map: tex(256, 84, (k) => { k.font = `80px ${FONT}`; k.textAlign = 'center'; k.fillStyle = '#15101a'; k.fillText('TAXI', 128, 68); }), roughness: 0.4 })); t.position.set(2.1, 0.76, 0.982); c.add(t); }
    c.scale.setScalar(1.35); return c;
  };
}

// ── Trees ───────────────────────────────────────────────────────────────────
function makeTree(seed) {
  const g = new T.Group(), bark = phys({ color: '#4a3533', roughness: 0.95 });
  const trunk = new T.TubeGeometry(new T.CatmullRomCurve3([new V3(0, 0, 0), new V3(0.05, 1, 0), new V3(-0.04, 2.1, -0.25), new V3(0.02, 3.2, -0.85)]), 14, 0.13, 9); g.add(mesh(trunk, bark));
  for (const [x, y] of [[-0.8, 3.7], [0.85, 3.8], [0.1, 4.3]]) g.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new V3(0, 2.2, -0.3), new V3(x * 0.45, 2.9, -0.7), new V3(x, y, -1.1)]), 8, 0.06, 6), bark));
  const blobs = [[-0.75, 3.75, -1.15, 0.95], [0.75, 3.7, -1.2, 0.98], [0, 4.45, -1.2, 1.08], [0.05, 3.5, -0.95, 0.85]], N = 900, lf = new T.PlaneGeometry(0.2, 0.15, 2, 2), p = lf.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.1, y = p.getY(i) / 0.075; p.setXYZ(i, p.getX(i) * (1 - 0.35 * Math.abs(y)), p.getY(i) * (1 - 0.45 * Math.abs(x)), 0.03 * (x * x + y * y)); } lf.computeVertexNormals();
  const m = new T.InstancedMesh(lf, phys({ side: T.DoubleSide, roughness: 0.6, sheen: 0.5, sheenColor: new T.Color('#ffd27a') }), N), D = new T.Object3D(), c = new T.Color(), cols = ['#e08a1e', '#f0a836', '#c8641a', '#d97b20', '#a8521a', '#f5c04e'];
  for (let i = 0; i < N; i++) { const b = blobs[i % 4], y = 1 - 2 * hash(i * 1.3 + seed), a = i * 2.39996 + seed, r = Math.sqrt(1 - y * y), k = b[3] * (0.78 + 0.32 * hash(i * 3.7)); D.position.set(b[0] + Math.cos(a) * r * k, b[1] + y * k * 0.86, b[2] + Math.sin(a) * r * k); D.lookAt(b[0] + Math.cos(a) * r * 3 + hash(i) - 0.5, b[1] + y * 3 + hash(i * 5), b[2] + Math.sin(a) * r * 3); D.rotateZ(hash(i * 7) * TAU); D.scale.setScalar(0.9 + 0.7 * hash(i * 9)); D.updateMatrix(); m.setMatrixAt(i, D.matrix); m.setColorAt(i, c.set(cols[Math.floor(hash(i * 11 + seed) * 6)]).multiplyScalar(0.72 + 0.4 * clamp((y + 1) / 2))); }
  m.receiveShadow = true; g.add(m); for (const b of blobs) { const s = mesh(new T.SphereGeometry(b[3] * 0.8, 14, 10), phys({ color: '#6d3210', roughness: 1 }), b[0], b[1], b[2]); g.add(s); }
  // Fairy lights round the trunk
  const fl = new T.InstancedMesh(new T.SphereGeometry(0.022, 6, 5), new T.MeshBasicMaterial({ color: new T.Color(3, 2.2, 1.1) }), 46); for (let i = 0; i < 46; i++) { const a = i * 0.72; D.rotation.set(0, 0, 0); D.scale.setScalar(1); D.position.set(Math.cos(a) * 0.155 + 0.02, 0.35 + i * 0.058, Math.sin(a) * 0.155); D.updateMatrix(); fl.setMatrixAt(i, D.matrix); } g.add(fl);
  const pit = mesh(roundBox(1.5, 0.05, 1.0, 0.02), phys({ color: '#3b2c2c', roughness: 1 }), 0, 0.01, 0.0); g.add(pit); return g;
}

// ── Fixed furniture ─────────────────────────────────────────────────────────
function props(g) {
  const steel = phys({ color: '#7f8b96', metalness: 0.7, roughness: 0.42 }), grey = phys({ color: '#5c6670', metalness: 0.5, roughness: 0.5 }), dk = phys({ color: '#20242c', roughness: 0.6 });
  [[6.1, 1], [18.6, 2], [24.4, 3], [-3.6, 4]].forEach(([x, s]) => { const t = makeTree(s * 3.3); t.position.set(x, 0, -0.42); t.scale.setScalar(s === 3 ? 0.86 : 1); t.rotation.y = (s - 2.5) * 0.12; g.add(t); });
  // Info kiosk
  const k = new T.Group(); k.position.set(11.3, 0, -0.42); add(k, mesh(roundBox(1.05, 3.5, 0.34, 0.06), phys({ color: '#d9dfe5', metalness: 0.6, roughness: 0.35 }), 0, 1.75, 0)); const scr = new T.Mesh(new T.PlaneGeometry(0.88, 1.9), new T.MeshBasicMaterial({ map: tex(352, 760, (c) => { const q = c.createLinearGradient(0, 0, 0, 760); q.addColorStop(0, '#1d3fa8'); q.addColorStop(1, '#0c1e5c'); c.fillStyle = q; c.fillRect(0, 0, 352, 760); c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = `92px ${FONT}`; c.fillText('Hungry?', 176, 210); c.fillStyle = '#6ff0b2'; c.font = `70px ${FONT}`; c.fillText('Follow', 176, 350); c.fillText('the ball', 176, 420); c.beginPath(); c.moveTo(96, 520); c.lineTo(196, 520); c.lineTo(196, 482); c.lineTo(264, 546); c.lineTo(196, 610); c.lineTo(196, 572); c.lineTo(96, 572); c.fill(); }), color: new T.Color(1.25, 1.25, 1.25) })); scr.position.set(0, 2.35, 0.18); k.add(scr); for (let i = 0; i < 10; i++) k.add(mesh(new T.BoxGeometry(0.86, 0.03, 0.02), grey, 0, 0.35 + i * 0.1, 0.175)); g.add(k);
  // Meter, bin, hydrant
  const mt = new T.Group(); mt.position.set(14.4, 0, -0.45); add(mt, mesh(new T.CylinderGeometry(0.05, 0.06, 1.3, 12), steel, 0, 0.65, 0), mesh(roundBox(0.3, 0.52, 0.24, 0.1), grey, 0, 1.5, 0)); const ms = new T.Mesh(new T.PlaneGeometry(0.17, 0.12), new T.MeshBasicMaterial({ color: '#bdf5d0' })); ms.position.set(0, 1.58, 0.125); mt.add(ms); g.add(mt);
  const bin = new T.Group(); bin.position.set(25.9, 0, -0.35); const bm = phys({ color: '#2f5c43', roughness: 0.5, metalness: 0.3 }); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, b = mesh(new T.BoxGeometry(0.05, 1.02, 0.016), bm, Math.cos(a) * 0.33, 0.56, Math.sin(a) * 0.33); b.rotation.y = -a + Math.PI / 2; bin.add(b); } for (const [y, r] of [[0.08, 0.32], [1.06, 0.36], [0.56, 0.335]]) { const t = mesh(new T.TorusGeometry(r, 0.03, 8, 32), bm, 0, y, 0); t.rotation.x = Math.PI / 2; bin.add(t); } bin.add(mesh(new T.CylinderGeometry(0.29, 0.27, 0.9, 20), dk, 0, 0.5, 0)); g.add(bin);
  const hy = new T.Group(); hy.position.set(HYDRANT_X * U, 0, 0.02); const hr = phys({ color: '#c0141f', roughness: 0.35, clearcoat: 0.8 }), hs = phys({ color: '#d5dbe0', metalness: 0.8, roughness: 0.35 }), LG = (a, m) => mesh(new T.LatheGeometry(a.map(([x, y]) => new T.Vector2(x, y)), 28), m);
  add(hy, LG([[0, 0], [0.3, 0], [0.3, 0.07], [0.23, 0.11], [0.215, 0.16], [0.2, 0.86], [0.26, 0.88], [0.26, 0.95], [0, 0.95]], hr), LG([[0.25, 0.95], [0.25, 1.0], [0.2, 1.14], [0.1, 1.23], [0.06, 1.25], [0.06, 1.34], [0, 1.34]], hs)); for (const s of [-1, 1]) { const c = mesh(new T.CylinderGeometry(0.095, 0.095, 0.2, 18), hs, 0.27 * s, 0.68, 0); c.rotation.z = Math.PI / 2; hy.add(c); } const fc = mesh(new T.CylinderGeometry(0.13, 0.13, 0.18, 20), hs, 0, 0.6, 0.24); fc.rotation.x = Math.PI / 2; hy.add(fc, mesh(new T.CylinderGeometry(0.045, 0.045, 0.1, 5), hs, 0, 0.6, 0.36)); hy.children[4].rotation.x = Math.PI / 2; g.add(hy);
  // Street sign: Steinway St & Broadway
  const sg = new T.Group(); sg.position.set(STOP * U - 5.0, 0, -0.45); add(sg, mesh(new T.CylinderGeometry(0.06, 0.075, 4.05, 14), steel, 0, 2.02, 0), mesh(new T.CylinderGeometry(0.15, 0.17, 0.3, 16), steel, 0, 0.15, 0), mesh(new T.SphereGeometry(0.09, 14, 10), steel, 0, 4.08, 0));
  const blade = (s, w, y, dx) => { const t = tex(Math.round(w * 220), 110, (c, a, b) => { c.fillStyle = '#0b6a40'; c.fillRect(0, 0, a, b); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.roundRect(7, 7, a - 14, b - 14, 8); c.stroke(); c.font = `78px ${FONT}`; c.textAlign = 'center'; c.fillStyle = '#fff'; c.fillText(s, a / 2, 81); }), e = phys({ color: '#0b6a40', roughness: 0.4 }), f = phys({ map: t, roughness: 0.35, clearcoat: 0.4, emissive: '#0b6a40', emissiveIntensity: 0.25 }); return mesh(new T.BoxGeometry(w, 0.5, 0.05), [e, e, e, e, f, f], dx, y, 0.09); };
  sg.add(blade('Steinway St', 2.15, 3.74, 0.3), blade('Broadway', 1.75, 3.18, 0.16)); g.add(sg);
  // Subway entrance with the green globes
  const sb = new T.Group(); sb.position.set(2.2, 0, -0.35); const rail = phys({ color: '#0d4d33', roughness: 0.45, metalness: 0.3 }); for (let i = 0; i <= 14; i++) sb.add(mesh(new T.BoxGeometry(0.04, 1.05, 0.04), rail, i * 0.2 - 1.4, 0.55, 0)); sb.add(mesh(new T.BoxGeometry(2.9, 0.08, 0.08), rail, 0, 1.1, 0), mesh(new T.BoxGeometry(2.9, 0.1, 0.08), rail, 0, 0.1, 0));
  for (const x of [-1.5, 1.5]) { sb.add(mesh(new T.CylinderGeometry(0.06, 0.08, 2.9, 12), rail, x, 1.45, 0)); const gl = new T.Mesh(new T.SphereGeometry(0.23, 24, 16), new T.MeshBasicMaterial({ color: new T.Color(0.5, 1.7, 0.75) })); gl.position.set(x, 3.08, 0); sb.add(gl); } const st = new T.Mesh(new T.PlaneGeometry(2.8, 0.5), new T.MeshStandardMaterial({ map: tex(616, 110, (c) => { c.fillStyle = '#0c0c10'; c.fillRect(0, 0, 616, 110); c.fillStyle = '#fff'; c.fillRect(0, 10, 616, 4); c.font = `66px ${FONT}`; c.textAlign = 'center'; c.fillText('Steinway St Station', 308, 80); }), roughness: 0.5, emissive: '#fff', emissiveIntensity: 0.02 })); st.position.set(0, 0.68, 0.05); sb.add(st); g.add(sb);
  // The lime bench
  const bn = new T.Group(), wd = phys({ color: '#9fce22', roughness: 0.42, clearcoat: 0.4 }), ir = phys({ color: '#4b5059', roughness: 0.5, metalness: 0.5 }); bn.name = 'bench'; bn.position.set(TRUCK_X * U + 5.6 + 4.2, 0, 1.3); bn.rotation.y = Math.PI; /* back to the truck, seat to the viewer */ for (const [y, z] of [[1.02, 0.36], [1.27, 0.42], [1.52, 0.48], [1.77, 0.54]]) { const s = mesh(roundBox(4.3, 0.2, 0.06, 0.03), wd, 2.1, y, z); s.rotation.x = 0.22; bn.add(s); } for (const z of [0.2, -0.04, -0.28, -0.52]) bn.add(mesh(roundBox(4.3, 0.06, 0.2, 0.02), wd, 2.1, 0.82, z)); for (const x of [0.1, 2.1, 4.1]) { bn.add(mesh(new T.BoxGeometry(0.09, 0.82, 0.09), ir, x, 0.41, 0.2), mesh(new T.BoxGeometry(0.09, 0.8, 0.09), ir, x, 0.4, -0.5), mesh(new T.BoxGeometry(0.09, 0.08, 0.95), ir, x, 0.76, -0.15)); const b = mesh(new T.BoxGeometry(0.09, 1.16, 0.07), ir, x, 1.31, 0.5); b.rotation.x = 0.22; bn.add(b); } g.add(bn);
}

// ── Lights over the road ────────────────────────────────────────────────────
function festoons(g, pts) {
  const D = new T.Object3D(), pole = phys({ color: '#39424d', roughness: 0.5, metalness: 0.6 }), list = [];
  for (let x = -18; x < 70; x += 12.5) { const p = new T.Group(); p.position.set(x, 0, FAR + 3.1); add(p, mesh(new T.CylinderGeometry(0.09, 0.14, 7.6, 12), pole, 0, 3.8, 0)); const a = mesh(new T.TorusGeometry(0.9, 0.055, 8, 20, Math.PI / 2), pole, 0.9, 7.55, 0); a.rotation.z = Math.PI / 2; p.add(a); const l = new T.Mesh(new T.SphereGeometry(0.2, 16, 10), new T.MeshBasicMaterial({ color: new T.Color(3, 2.5, 1.7) })); l.scale.y = 0.55; l.position.set(0.95, 8.4, 0); p.add(l); pts.push([x + 0.95, 8.4, FAR + 3.1, 2.6, '#ffcf92', 0.5]); g.add(p);
    for (let i = 0; i <= 26; i++) { const u = i / 26; list.push([x + u * 12.5, 6.9 - 1.15 * 4 * u * (1 - u), FAR + 3.15]); } }
  const m = new T.InstancedMesh(new T.SphereGeometry(0.075, 8, 6), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.3, 1.1) }), list.length); list.forEach((p, i) => { D.position.set(...p); D.updateMatrix(); m.setMatrixAt(i, D.matrix); pts.push([...p, 0.55, '#ffb252', 0.42]); }); g.add(m);
  // The concentric light arches that hang over Steinway
  const arcM = new T.MeshBasicMaterial({ color: new T.Color(1.9, 2.1, 2.9) }); for (const x of [3.4, 10.6, 17.6]) { const a = new T.Group(); a.position.set(x, 6.7, -7.4); for (const r of [0.75, 1.15, 1.55, 1.95]) { const t = new T.Mesh(new T.TorusGeometry(r, 0.032, 6, 48, Math.PI * 0.72), arcM); t.rotation.z = Math.PI * 0.14; a.add(t); } const w = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 7.2, 5), pole); w.rotation.z = Math.PI / 2; w.position.y = 2.0; a.add(w); g.add(a); pts.push([x, 7.8, -7.4, 5, '#8fabff', 0.2]); }
}

function ground(g) {
  const N = 512, col = canvas(N, N, () => {}), hgt = canvas(N, N, () => {}), rgh = canvas(N, N, () => {}), ci = col.getContext('2d').createImageData(N, N), hi = hgt.getContext('2d').createImageData(N, N), ri = rgh.getContext('2d').createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, u = x / N, v = y / N, a = fbm(u * 6, v * 6, 6, 4), b = fbm(u * 48, v * 48, 48, 2), cell = Math.floor(u * 3) + 3 * Math.floor(v * 3), jx = Math.min((u * 3) % 1, 1 - ((u * 3) % 1)), jy = Math.min((v * 3) % 1, 1 - ((v * 3) % 1)), j = Math.min(jx, jy), line = clamp(j / 0.014), k = (0.66 + 0.28 * a + 0.14 * (b - 0.5) + 0.05 * (hash(cell * 7) - 0.5)) * (0.5 + 0.5 * line);
    ci.data[i] = 176 * k * 1.06; ci.data[i + 1] = 170 * k * 1.04; ci.data[i + 2] = 178 * k * 1.08; hi.data[i] = hi.data[i + 1] = hi.data[i + 2] = 255 * (0.55 * clamp(j / 0.022) + 0.25 * b + 0.2 * a); const r = clamp(0.3 + 1.05 * (a - 0.32) + 0.12 * b); ri.data[i] = ri.data[i + 1] = ri.data[i + 2] = 255 * clamp(r, 0.26, 0.95); ci.data[i + 3] = hi.data[i + 3] = ri.data[i + 3] = 255;
  }
  col.getContext('2d').putImageData(ci, 0, 0); hgt.getContext('2d').putImageData(hi, 0, 0); rgh.getContext('2d').putImageData(ri, 0, 0);
  const cc = col.getContext('2d'); for (let i = 0; i < 70; i++) { cc.fillStyle = `rgba(50,42,60,${0.15 + 0.3 * hash(i)})`; cc.beginPath(); cc.ellipse(hash(i * 3) * N, hash(i * 5) * N, 1.5 + hash(i * 7) * 3.5, 1.2 + hash(i * 9) * 2, 0, 0, TAU); cc.fill(); }
  const rep = [15, 7.6], mk = (cv, data) => { const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (!data) t.colorSpace = T.SRGBColorSpace; return t; };
  const walk = mesh(new T.PlaneGeometry(90, 45.6), new T.MeshStandardMaterial({ map: mk(col), normalMap: normalFrom(hgt, 2.2, rep), roughnessMap: mk(rgh, true), roughness: 1, color: '#cfc6d6' }), 25, 0, KERB + 22.8); walk.rotation.x = -Math.PI / 2; walk.castShadow = false; g.add(walk);
  g.add(mesh(new T.BoxGeometry(90, 0.3, 0.26), phys({ color: '#aaa3b2', roughness: 0.8 }), 25, -0.142, KERB - 0.1));
  const asp = canvas(256, 256, (c) => { c.fillStyle = '#35343f'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 5000; i++) { c.fillStyle = hash(i) > 0.5 ? 'rgba(130,130,150,.2)' : 'rgba(8,8,16,.3)'; c.fillRect(hash(i * 3) * 256, hash(i * 7) * 256, 1.6, 1.6); } });
  const at = new T.CanvasTexture(asp); at.colorSpace = T.SRGBColorSpace; at.wrapS = at.wrapT = T.RepeatWrapping; at.repeat.set(28, 4); const road = mesh(new T.PlaneGeometry(90, 12.2), new T.MeshStandardMaterial({ map: at, roughness: 0.42, normalMap: normalFrom(asp, 1.2, [28, 4]) }), 25, ROAD_Y, KERB - 6.2); road.rotation.x = -Math.PI / 2; road.castShadow = false; g.add(road);
  for (const z of [-7.0, -7.35]) { const l = new T.Mesh(new T.PlaneGeometry(90, 0.12), new T.MeshStandardMaterial({ color: '#e0a92a', roughness: 0.6 })); l.rotation.x = -Math.PI / 2; l.position.set(25, ROAD_Y + 0.012, z); l.receiveShadow = true; g.add(l); }
  const fw = mesh(new T.BoxGeometry(90, 0.24, 4), phys({ color: '#8d8698', roughness: 0.8 }), 25, ROAD_Y + 0.08, FAR + 1.6); g.add(fw);
}

/** Soft dark patches where things meet the ground. */
let AO; const aoTex = () => AO || (AO = tex(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(14,6,26,.85)'); g.addColorStop(0.45, 'rgba(14,6,26,.42)'); g.addColorStop(1, 'rgba(14,6,26,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }));
export function contact(w, d, x, z, y = 0.012, o = 0.9) { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: aoTex(), transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; return m; }

const LW = TAU / LOOP.len;
export function makeStreet() {
  const g = new T.Group(), pts = []; ground(g); buildings(g); props(g); festoons(g, pts);
  const car = makeCars(); for (const [x, c, t] of [[-7, '#3d5a8a'], [-1.2, '#7b3f56'], [5.0, '#f2b90c', 1], [11.6, '#51606f'], [18.0, '#2f6b66'], [24.2, '#8a8f98']]) { const k = car(c, t); k.position.set(x, ROAD_Y, -2.35); g.add(k, contact(7.4, 4.6, x + 2.9, -2.4, ROAD_Y + 0.02)); }
  for (const [x, c] of [[1, '#6d6f78'], [9, '#7c2430'], [16.5, '#38507a'], [27, '#4a4d55'], [34, '#5d6f52']]) { const k = car(c); k.rotation.y = Math.PI; k.position.set(x + 6, ROAD_Y, -10.6); g.add(k, contact(7.4, 4, x + 3, -10.6, ROAD_Y + 0.02)); }
  const mover = car('#c9ccd2'); mover.rotation.y = Math.PI; g.add(mover);
  for (const [x, z, w, d] of [[6.1, -0.42, 1.8, 1.4], [18.6, -0.42, 1.8, 1.4], [24.4, -0.42, 1.6, 1.3], [11.3, -0.42, 1.9, 1.1], [25.9, -0.35, 1.3, 1.1], [HYDRANT_X * U, 0.02, 1.1, 0.9], [STOP * U - 5, -0.45, 0.8, 0.7], [TRUCK_X * U + 7.7, 1.45, 6, 2.2]]) g.add(contact(w, d, x, z));
  g.add(contact(17.5, 8, TRUCK_X * U + 6.9, -3, ROAD_Y + 0.03, 1));
  // Clouds catching the last of the sun
  const cl = tex(512, 160, (c) => { const im = c.createImageData(512, 160); for (let y = 0; y < 160; y++) for (let x = 0; x < 512; x++) { const n = fbm(x / 512 * 9, y / 160 * 7, 9, 5), e = Math.sin(Math.PI * x / 512) * Math.sin(Math.PI * y / 160), a = clamp((n - 0.5 + 0.12 * (e - 0.5)) * 3.4) * clamp(e * 2.2), i = (y * 512 + x) * 4, w = clamp(y / 160 * 1.3 + n * 0.5 - 0.35); im.data[i] = lerp(150, 255, w); im.data[i + 1] = lerp(168, 190, w); im.data[i + 2] = lerp(212, 158, w); im.data[i + 3] = 215 * a; } c.putImageData(im, 0, 0); });
  const clouds = [[2, 13, 40, 5.5], [45, 10.5, 44, 4.6], [24, 17.5, 46, 6], [80, 14, 44, 5], [-30, 11, 40, 5]].map(([x, y, w, h]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: cl, transparent: true, depthWrite: false, fog: false, opacity: 0.8 })); m.position.set(x, y, -78); g.add(m); return m; });
  // Dusk, painted on a far wall so it stays put as the camera moves
  const sky = new T.Mesh(new T.PlaneGeometry(420, 130), new T.MeshBasicMaterial({ fog: false, depthWrite: false, map: tex(8, 1024, (c) => { const q = c.createLinearGradient(0, 1024, 0, 0); [[0, '#ff9450'], [0.036, '#ffa868'], [0.05, '#f5bfa4'], [0.066, '#b7bfe0'], [0.09, '#6f9fdc'], [0.125, '#3d74c6'], [0.17, '#2453a6'], [0.25, '#173a80'], [1, '#0c2050']].forEach(([o, k]) => q.addColorStop(o, k)); c.fillStyle = q; c.fillRect(0, 0, 8, 1024); }) })); sky.position.set(25, 65, -92); sky.renderOrder = -2; g.add(sky);
  // Pigeons
  const body = sculpt((x, y, z) => { let d = ell(x, y, z, 0, 0.17, 0, 0.17, 0.095, 0.09); d = smin(d, cap(x, y, z, [-0.1, 0.17, 0], [-0.31, 0.13, 0], 0.055, 0.03), 0.06); d = smin(d, cap(x, y, z, [0.11, 0.2, 0], [0.17, 0.33, 0], 0.055, 0.045), 0.05); d = smin(d, ell(x, y, z, 0.18, 0.35, 0, 0.055, 0.05, 0.048), 0.02); return smin(d, cap(x, y, z, [0.22, 0.35, 0], [0.27, 0.335, 0], 0.014, 0.006), 0.01); }, [-0.4, 0, -0.14], [0.32, 0.44, 0.14], 0.014, (x, y) => { if (x > 0.232 && y > 0.3) return '#e0a13a'; let c = blend('#7c88a3', '#56617c', (0.2 - y) / 0.1); c = blend(c, '#3f8f7e', clamp((x - 0.09) / 0.04) * clamp((y - 0.2) / 0.05)); return blend(c, '#4c5a80', clamp((y - 0.33) / 0.03) * clamp((x - 0.1) / 0.03)); });
  const wg = new T.Shape(); wg.moveTo(0.1, 0); wg.quadraticCurveTo(0.08, 0.3, -0.06, 0.4); wg.quadraticCurveTo(-0.16, 0.24, -0.14, 0); const wing = new T.ShapeGeometry(wg, 8); wing.rotateX(-Math.PI / 2);
  const bm = phys({ vertexColors: true, roughness: 0.5, sheen: 0.8, sheenColor: new T.Color('#8fe0c8') }), wm = phys({ color: '#8f9bb5', roughness: 0.6, side: T.DoubleSide }), birds = Array.from({ length: 8 }, (_, i) => { const b = new T.Group(), a = mesh(wing, wm, 0, 0.23, -0.05), c = mesh(wing, wm, 0, 0.23, 0.05); c.scale.z = -1; b.add(mesh(body, bm), a, c); g.add(b); return { b, a, c, x: (PIGEON_X + i * 42 + hash(i) * 26) * U, z: 0.1 + hash(i * 3) * 1.5, d: hash(i * 5) > 0.5 ? 1 : -1, i }; });

  function update(t, camX) {
    mover.position.set(34 - t * 7.5 % 70, ROAD_Y, -8.6);
    clouds.forEach((c, i) => { c.position.x += (([2, 45, 24, 80, -30][i] + 0.25 * Math.min(t, LOOP.from) + (t > LOOP.from ? 0.25 / LW * Math.sin(LW * (t - LOOP.from)) : 0)) - c.position.x); });
    for (const { b, a, c, x, z, d, i } of birds) {
      const go = (x / U - 400 - X0) / SPEED + hash(i * 9) * 0.12, s = t - go; b.visible = s < 2.2; if (!b.visible) continue;
      if (s <= 0) { b.position.set(x, 0, z); const pk = Math.max(0, Math.sin(t * 7 + i * 2)); b.rotation.set(0, d > 0 ? 0.4 : 2.7, -0.5 * pk * d * d); a.rotation.set(-1.15, 0, 0.12); c.rotation.set(1.15, 0, 0.12); a.scale.z = 0.36; c.scale.z = -0.36; }
      else { const dir = i % 3 ? 1 : -1; b.position.set(x + dir * (1.4 * s + 2.4 * s * s), 3.9 * s + 1.5 * s * s, z - s * (1.1 + (i % 3) * 0.5)); a.scale.z = 1; c.scale.z = -1; b.rotation.set(0, dir > 0 ? 0.2 : 2.9, 0.55); const f = Math.sin(t * 40 + i); a.rotation.x = f * 1.05; c.rotation.x = -f * 1.05; }
    }
  }
  g.updateMatrixWorld(true); const wp = new V3(); g.traverse((o) => { if (o.isMesh && (o.getWorldPosition(wp).z < -5 || (o.geometry.index?.count || 0) < 40 && o.material.metalness > 0.7)) o.castShadow = false; }); // nothing across the road needs a shadow pass
  bake(g, [mover, ...birds.map((b) => b.b), ...clouds, sky]);
  return { root: g, update, pts };
}
