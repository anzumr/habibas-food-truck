/** "Pour your own": he watches from behind the counter while you dress the plate. */
import * as T from 'three';
import { clamp, easeOut, hash, lerp, ss } from './util.js';
import { makeHero, Limb, phys } from './gl/hero.js';
import { GREEN, REDS, WHITE, foodHeight, makeBottle, makePlatter } from './gl/food3d.js';
import { environment } from './gl/stage.js';
import { roundBox } from './gl/truck3d.js';

const COLORS = { green: GREEN, white: WHITE, red: REDS }, MAX = 4200, V3 = T.Vector3;

export function startSauceBar(root) {
  const cv = root.querySelector('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), s = new T.Scene(); s.environment = environment(r); s.environmentIntensity = 0.7; s.add(new T.HemisphereLight('#eafff4', '#5f8f78', 1.15));
  const key = new T.DirectionalLight('#fff3e2', 2.5); key.position.set(-4, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.025; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 }); key.target.position.set(0, 2.6, 0.6); const rim = new T.DirectionalLight('#d8fff0', 1.8); rim.position.set(5, 6, -6); const low = new T.DirectionalLight('#fff', 1.1); low.position.set(0.5, 1.5, 9); low.target.position.set(0, 3.4, 0); s.add(key, key.target, rim, low, low.target);

  const steel = phys({ color: '#e6e9ea', metalness: 0.25, roughness: 0.32, envMapIntensity: 0.55 }), top = new T.Mesh(roundBox(40, 0.16, 9, 0.05), steel); top.position.set(0, 2.26, 4.62); top.receiveShadow = true; s.add(top);
  const hero = makeHero(); s.add(hero.root);
  const plate = makePlatter(); plate.setSauce(0); plate.root.position.set(0, 2.35, 1.72); plate.root.scale.multiplyScalar(1.32); s.add(plate.root);
  // Sauce is laid as overlapping beads: they read as one glossy ribbon and never need re-meshing
  const beads = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), phys({ roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.06 }), MAX); beads.count = 0; beads.castShadow = beads.receiveShadow = true; beads.frustumCulled = false; plate.food.add(beads);
  const bottles = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => { const b = makeBottle(c, 0.62); s.add(b); return [k, b]; })), stream = Object.fromEntries(Object.entries(COLORS).map(([k, c]) => { const l = new Limb(8, 8, (t) => lerp(0.03, 0.022, t), phys({ color: c, roughness: 0.15, clearcoat: 1 })); s.add(l.mesh); return [k, l]; }));
  const cam = new T.PerspectiveCamera(27, 1, 0.1, 60), ray = new T.Raycaster(), plane = new T.Plane(), hit = new V3(), ndc = new T.Vector2(), D = new T.Object3D(), col = new T.Color();

  let sauce = 'green', pouring = false, auto = 0, t = 0, last = 0, on = false, total = 0, greenShare = 0, joy = 0, aim = { x: 0.35, z: 0.1 }, tip = { x: 0.9, z: 0.35 }, lastBead = null, lookX = 0, held = false, frame = 0;
  const api = { get beads() { return beads.count; }, get sauce() { return sauce; }, manual() { run(false); held = true; }, step(dt) { draw(dt); } }; window.__sauce = api;

  function resize() { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setSize(w, h, false); cam.aspect = w / h; const wide = w / h, d = wide > 1 ? 9.4 : lerp(12.6, 9.4, clamp((wide - 0.6) / 0.4)); cam.position.set(0, 3.1 + d * 0.33, d); cam.lookAt(0, 3.12, 0.5); wide > 1.15 ? cam.setViewOffset(w, h, -w * 0.16, 0, w, h) : cam.setViewOffset(w, h, 0, Math.min(75, h * 0.13), w, h); cam.updateProjectionMatrix(); }
  function point(e) {
    const b = cv.getBoundingClientRect(); ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); ray.setFromCamera(ndc, cam);
    plane.setFromNormalAndCoplanarPoint(new V3(0, 1, 0), new V3(0, 2.72, 0)); if (!ray.ray.intersectPlane(plane, hit)) return; plate.food.worldToLocal(hit); aim.x = clamp(hit.x, -1.3, 1.3); aim.z = clamp(hit.z, -1, 1.1);
  }
  const inside = (p) => (p.x / 0.68) ** 2 + (p.z / 0.66) ** 2 < 1;
  function bead(x, z) {
    if (beads.count >= MAX) return; const n = beads.count, q = hash(n), rr = 0.029 + 0.0015 * q; D.position.set(x, foodHeight(x, z) + 0.017, z); D.scale.set(rr, rr * 0.82, rr); D.rotation.set(0, 0, 0); D.updateMatrix(); beads.setMatrixAt(n, D.matrix); beads.setColorAt(n, col.set(COLORS[sauce])); beads.count = n + 1; beads.instanceMatrix.needsUpdate = true; if (beads.instanceColor) beads.instanceColor.needsUpdate = true; total++; if (sauce === 'green') greenShare++;
  }
  function pour(dt) {
    if (!inside(tip)) { lastBead = null; return; } if (!lastBead) { lastBead = { ...tip }; bead(tip.x, tip.z); return; }
    const dx = tip.x - lastBead.x, dz = tip.z - lastBead.z, L = Math.hypot(dx, dz, foodHeight(tip.x, tip.z) - foodHeight(lastBead.x, lastBead.z)), n = Math.min(90, Math.floor(L / 0.0085));
    if (n) { for (let i = 1; i <= n; i++) { const p = { x: lastBead.x + (dx * i) / n, z: lastBead.z + (dz * i) / n }; if (inside(p)) bead(p.x, p.z); } lastBead = { ...tip }; }
    else for (let i = 0; i < 2; i++) { const a = hash(total * 1.7 + i) * 6.28, q = 0.055 * Math.sqrt(hash(total * 2.3 + i)) * Math.min(2.4, 1 + dt * 8); const p = { x: tip.x + Math.cos(a) * q, z: tip.z + Math.sin(a) * q }; if (inside(p)) bead(p.x, p.z); }
  }
  function draw(dt) {
    t += dt; if (auto > 0) { auto = Math.max(0, auto - dt / 3); const u = 1 - auto; aim.x = lerp(-0.5, 0.52, u); aim.z = Math.sin(u * 30) * 0.4; if (!auto) release(); }
    const k = 1 - Math.exp(-dt * (auto ? 40 : 18)); tip.x += (aim.x - tip.x) * k; tip.z += (aim.z - tip.z) * k; const flow = pouring || auto > 0; if (flow) pour(dt);
    const g = total ? greenShare / total : 1, full = clamp(total / 1300); joy += ((flow ? (sauce === 'green' ? 1.15 : 0.15) : 0.35 + 0.75 * full * g) - joy) * (1 - Math.exp(-dt * 5));
    const breath = calm.matches ? 0 : Math.sin(t * 2.4), nod = flow && sauce === 'green' ? Math.sin(t * 9) * 0.03 : 0;
    lookX += (clamp(tip.x * 1.1, -0.8, 0.8) - lookX) * (1 - Math.exp(-dt * 8));
    hero.update({ hip: { x: 0, y: -176 + breath * 1.4 }, lean: lookX * 0.05, yaw: 0.02, near: { x: -24, y: -18, r: 0 }, far: { x: 24, y: -18, r: 0 }, nearHand: { x: -104, y: -243, k: -1, z: 0.62 }, farHand: { x: 104, y: -243, k: 1, z: 0.62 }, head: { yaw: lookX * 0.42, tilt: lookX * 0.05 + nod } },
      { open: (t % 3.7 < 0.11 && !calm.matches ? 0.05 : 1) * (1 + 0.15 * clamp(joy)), look: { x: lookX * 0.9, y: 0.62 - 0.25 * full }, brow: sauce === 'green' ? 0.3 + 0.6 * joy : flow ? -0.35 : 0.1, mouth: clamp(joy, 0.08, 1.25) }, { lag: { x: 0, y: breath * 0.8 } });
    hero.head.rotation.x = 0.1 + 0.05 * clamp(joy);
    // Bottle hovers over the aim point, dips when squeezing
    const w = plate.food.localToWorld(new V3(tip.x, 0, tip.z)), surf = plate.food.localToWorld(new V3(tip.x, foodHeight(tip.x, tip.z) + 0.02, tip.z));
    for (const c in bottles) { const b = bottles[c], q = c === sauce; b.visible = q; stream[c].mesh.visible = q && flow && inside(tip); if (!q) continue; b.position.set(w.x + 0.05, surf.y + (flow ? 0.42 : 0.62) + breath * 0.012, w.z + 0.02); b.rotation.set(0.24, 0, -0.42 - (aim.x - tip.x) * 0.5); b.userData.squeeze(flow ? 1 : 0); if (stream[c].mesh.visible) { const a = b.position.clone(); stream[c].set(a, a.clone().lerp(surf, 0.5).add(new V3(0.012 * Math.sin(t * 30), 0, 0)), surf); } }
    r.render(s, cam);
  }
  function loop(now) { if (!on) return; const dt = clamp((now - last) / 1000, 0, 0.05); last = now; draw(dt); frame = requestAnimationFrame(loop); }
  const wake = () => { if (!on) draw(0.016); };
  function release() { pouring = false; lastBead = null; root.classList.remove('pouring'); }

  cv.addEventListener('pointermove', (e) => { if (auto) return; if (e.pointerType === 'mouse' || pouring) { point(e); wake(); } });
  cv.addEventListener('pointerdown', (e) => { if (e.button) return; auto = 0; point(e); tip.x = lerp(tip.x, aim.x, 0.7); tip.z = lerp(tip.z, aim.z, 0.7); lastBead = null; pouring = true; root.classList.add('pouring', 'touched'); if (e.pointerType === 'mouse') cv.setPointerCapture(e.pointerId); wake(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, release);
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  root.querySelectorAll('[name=sauce]').forEach((i) => i.addEventListener('change', () => { sauce = i.value; lastBead = null; wake(); }));
  root.querySelector('[data-pour]').addEventListener('click', () => { lastBead = null; auto = 1; root.classList.add('touched'); if (calm.matches) { while (auto > 0) draw(0.016); } });
  root.querySelector('[data-clean]').addEventListener('click', () => { beads.count = 0; total = greenShare = 0; auto = 0; release(); wake(); });
  new ResizeObserver(() => { resize(); wake(); }).observe(cv);
  const run = (v) => { v = v && !held && !document.hidden && !calm.matches; if (v === on) return; on = v; if (on) { last = performance.now(); frame = requestAnimationFrame(loop); } else cancelAnimationFrame(frame); };
  let vis = false; new IntersectionObserver(([e]) => { vis = e.isIntersecting; run(vis); }).observe(cv); document.addEventListener('visibilitychange', () => run(vis));
  resize(); for (let i = 0; i < 30; i++) draw(0.03); root.classList.add('ready');
}
