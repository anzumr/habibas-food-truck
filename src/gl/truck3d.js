import * as T from 'three';
import { TAU, clamp, hash, lerp } from '../util.js';
import { Limb, SKIN, U, handGeo, headParts, phys, prof, skinMat } from './hero.js';
import { paintSide, paintSign, rr } from './wrap.js';
import { GREEN, REDS, WHITE, makeBottle, makeSpit } from './food3d.js';
import { canvas, normalFrom, tex } from './tex.js';
import { bake } from './bake.js';

const V3 = T.Vector3, W = { x: 46, y: 228, w: 352, h: 196 }; // service window
export const FACE_Z = -0.95, COUNTER_Z = -0.62, DEPTH = 4.3;
const box = (w, h, d, m, x, y, z, r) => { const g = r ? roundBox(w, h, d, r) : new T.BoxGeometry(w, h, d), o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export function roundBox(w, h, d, r) {
  const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, a = w - 2 * r, b = h - 2 * r; s.moveTo(x, y - r); s.lineTo(x + a, y - r); s.absarc(x + a, y, r, -Math.PI / 2, 0); s.lineTo(x + a + r, y + b); s.absarc(x + a, y + b, r, 0, Math.PI / 2); s.lineTo(x, y + b + r); s.absarc(x, y + b, r, Math.PI / 2, Math.PI); s.lineTo(x - r, y); s.absarc(x, y, r, Math.PI, Math.PI * 1.5);
  const e = Math.min(r * 0.6, d * 0.3), g = new T.ExtrudeGeometry(s, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelOffset: -e, bevelSegments: 3, curveSegments: 6 }); g.translate(0, 0, -d / 2 + e); return g;
}

import { LOOP, lin } from '../story.js';
const MSG = 'THE BEST CHICKEN OVER RICE  ★  LAMB GYRO  ★  FALAFEL  ★  ';
function ledTexture() {
  const ROWS = 18, C = 8, pc = canvas(10, 10, () => {}).getContext('2d'), font = 'bold 19px Georgia, "Times New Roman", serif'; pc.font = font; const cols = Math.ceil(pc.measureText(MSG).width);
  const src = canvas(cols, ROWS, (c) => { c.font = font; c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(MSG, 0, ROWS / 2 + 1); }).getContext('2d').getImageData(0, 0, cols, ROWS).data;
  const t = tex(cols * C, ROWS * C, (o) => { o.fillStyle = '#050205'; o.fillRect(0, 0, cols * C, ROWS * C); for (let x = 0; x < cols; x++) for (let y = 0; y < ROWS; y++) { const on = src[(y * cols + x) * 4 + 3] > 105; o.fillStyle = on ? `hsl(${(x * 2.1 + y * 3) % 360} 100% 62%)` : '#1a0d16'; o.beginPath(); o.arc((x + 0.5) * C, (y + 0.5) * C, on ? C * 0.45 : C * 0.22, 0, TAU); o.fill(); } });
  t.wrapS = T.RepeatWrapping; t.repeat.set(794 / 80 * ROWS / cols, 1); return { t, cols };
}

export function makeTruck(poster) {
  const g = new T.Group();
  const paint = (o) => phys({ roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.12, ...o }), steel = phys({ color: '#c9d1d9', metalness: 0.95, roughness: 0.28 }), brushed = phys({ color: '#aeb8c2', metalness: 0.9, roughness: 0.42 }), dark = phys({ color: '#17131a', roughness: 0.75 }), red = paint({ color: '#b80e1a', envMapIntensity: 0.7 });
  // Body: side profile with the window cut through the wall, extruded and bevelled
  const k = 2.2, map = tex(3072, 1080, (c) => { c.scale(k, k); c.translate(3, 566); paintSide(c, poster); });
  const S = new T.Shape(), u = (x, y) => [x * U, y * U], M = (...a) => S.lineTo(...u(...a)); S.moveTo(...u(8, 82)); M(1350, 82); S.quadraticCurveTo(...u(1366, 84), ...u(1366, 104)); M(1364, 246); S.quadraticCurveTo(...u(1362, 270), ...u(1340, 278)); M(1230, 306); S.quadraticCurveTo(...u(1212, 312), ...u(1206, 332)); M(1160, 540); S.quadraticCurveTo(...u(1154, 560), ...u(1130, 562)); M(14, 562); S.quadraticCurveTo(...u(0, 562), ...u(0, 548)); M(0, 92); S.quadraticCurveTo(...u(0, 82), ...u(8, 82));
  const hole = new T.Path(); hole.moveTo(...u(W.x, W.y)); hole.lineTo(...u(W.x, W.y + W.h)); hole.lineTo(...u(W.x + W.w, W.y + W.h)); hole.lineTo(...u(W.x + W.w, W.y)); hole.closePath(); S.holes.push(hole);
  const cab = new T.Path(); cab.moveTo(...u(1004, 316)); cab.lineTo(...u(1004, 444)); cab.lineTo(...u(1128, 444)); cab.lineTo(...u(1128, 316)); cab.closePath(); S.holes.push(cab);
  const wallG = new T.ExtrudeGeometry(S, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 4, curveSegments: 10 }), uv = wallG.attributes.uv, wp = wallG.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (wp.getX(i) / U + 3) * k / 3072, 1 - (566 - wp.getY(i) / U) * k / 1080);
  const wall = new T.Mesh(wallG, [paint({ map, envMapIntensity: 0.5, clearcoat: 0.6 }), red]); wall.position.z = FACE_Z - 0.15; wall.castShadow = wall.receiveShadow = true; g.add(wall);
  const S2 = S.clone(); S2.holes = []; const bodyG = new T.ExtrudeGeometry(S2, { depth: DEPTH - 2.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelOffset: -0.05, bevelSegments: 2 }), back = new T.Mesh(bodyG, red); back.position.z = FACE_Z - DEPTH; back.castShadow = true; g.add(back);
  // Shell between wall and back half: roof, tail, floor, nose
  const sh = (a, b, c, d) => { const len = Math.hypot(c - a, d - b) * U, o = box(len, 0.08, 2.4, red, (a + c) / 2 * U, (b + d) / 2 * U, FACE_Z - 1.25); o.rotation.z = Math.atan2(d - b, c - a); g.add(o); };
  sh(4, 558, 1134, 558); sh(4, 86, 4, 558); sh(4, 90, 1360, 90); sh(1158, 540, 1208, 316); sh(1208, 308, 1350, 272); sh(1362, 100, 1360, 256);
  const shield = box(2.05, 0.05, 2.3, phys({ color: '#9fc4dd', roughness: 0.05, metalness: 0.2, clearcoat: 1 }), 11.86, 4.38, FACE_Z - 1.25); shield.rotation.z = Math.atan2(316 - 540, 50); g.add(shield);
  // Kitchen
  const quilt = canvas(128, 128, (c) => { const im = c.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const a = Math.abs((((x + y) / 64) % 1) - 0.5), b = Math.abs((((x - y + 256) / 64) % 1) - 0.5), h = Math.min(1, Math.pow(Math.min(0.5 - a, 0.5 - b) * 4, 0.5)) * 255, i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = h; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); });
  const inside = phys({ color: '#d3cfc8', metalness: 0.6, roughness: 0.4, normalMap: normalFrom(quilt, 3, [9, 5]), emissive: '#ffcf8a', emissiveIntensity: 0.1 });
  const bw = box(4.4, 3.4, 0.05, inside, 2.2, 3.9, FACE_Z - 2.35); g.add(bw); for (const x of [0.18, 4.4]) { const s = box(0.05, 3.4, 2.3, inside, x, 3.9, FACE_Z - 1.25); g.add(s); } g.add(box(4.4, 0.05, 2.3, phys({ color: '#8b939c', metalness: 0.8, roughness: 0.4 }), 2.2, 2.2, FACE_Z - 1.25));
  const tube = new T.Mesh(new T.CapsuleGeometry(0.05, 2.6, 4, 10), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.9, 2.3) })); tube.rotation.z = Math.PI / 2; tube.position.set(2.2, 4.62, FACE_Z - 0.75); g.add(tube);
  g.add(box(2.1, 0.62, 0.9, brushed, 3.35, 4.32, FACE_Z - 1.9, 0.05)); for (let i = 0; i < 9; i++) g.add(box(0.12, 0.34, 0.02, dark, 2.5 + i * 0.21, 4.3, FACE_Z - 1.44));
  g.add(box(1.3, 0.05, 0.42, steel, 0.95, 3.5, FACE_Z - 2.05)); [WHITE, REDS, GREEN, WHITE].forEach((c, i) => { const j = new T.Mesh(new T.CylinderGeometry(0.115, 0.105, 0.32, 20), phys({ color: c, roughness: 0.3, clearcoat: 0.7 })); j.position.set(0.52 + i * 0.29, 3.69, FACE_Z - 2.02); g.add(j); });
  const spit = makeSpit(); spit.position.set(3.55, 3.12, FACE_Z - 1.55); spit.scale.setScalar(0.92); g.add(spit); const ember = box(0.05, 1.3, 0.5, new T.MeshBasicMaterial({ color: new T.Color(3, 0.75, 0.15) }), 4.28, 3.1, FACE_Z - 1.6); g.add(ember);
  // Frames, counter, awning
  const fr = (x, y, w, h) => g.add(box(w * U, h * U, 0.14, steel, x * U, y * U, FACE_Z + 0.03, 0.02)); fr(W.x + W.w / 2, W.y + W.h + 4, W.w + 24, 12); fr(W.x - 6, W.y + W.h / 2, 12, W.h + 16); fr(W.x + W.w + 6, W.y + W.h / 2, 12, W.h + 16);
  g.add(box(4.36, 0.085, 0.92, steel, 2.22, 2.31, FACE_Z + 0.36, 0.03)); g.add(box(4.36, 0.14, 0.05, brushed, 2.22, 2.23, FACE_Z + 0.8)); for (const x of [1.8, 3.94]) { const b = box(0.06, 0.06, 0.95, steel, x, 1.98, FACE_Z + 0.32); b.rotation.x = 0.72; g.add(b); }
  const aw = new T.Group(); aw.position.set(2.22, 4.36, FACE_Z + 0.06); aw.rotation.x = -0.42; g.add(aw); aw.add(box(4.1, 0.07, 1.5, red, 0, 0, 0.75, 0.03)); aw.add(box(4.16, 0.12, 0.07, steel, 0, 0, 1.5, 0.02)); const under = box(3.9, 0.02, 1.36, phys({ color: '#d9dfe4', metalness: 0.6, roughness: 0.4 }), 0, -0.05, 0.74); aw.add(under);
  const led = new T.Mesh(new T.CapsuleGeometry(0.035, 3.4, 4, 8), new T.MeshBasicMaterial({ color: new T.Color(4, 3.8, 3.2) })); led.rotation.z = Math.PI / 2; led.position.set(0, -0.1, 1.2); aw.add(led);
  for (const x of [-1.95, 1.95]) { const s = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 1.45, 8), steel); s.position.set(2.22 + x, 4.36, FACE_Z + 0.62); s.rotation.x = 1.05; g.add(s); }
  // Cold case with drinks
  const cs = new T.Group(); cs.position.set(0.98, 1.62, FACE_Z); g.add(cs); cs.add(box(1.36, 0.8, 0.12, steel, 0, 0, 0.03, 0.04)); const lit = new T.Mesh(new T.PlaneGeometry(1.16, 0.62), new T.MeshBasicMaterial({ color: new T.Color(0.95, 1.25, 1.4) })); lit.position.z = 0.1; cs.add(lit);
  const bot = new T.LatheGeometry([[0, 0], [0.062, 0], [0.066, 0.02], [0.066, 0.24], [0.05, 0.31], [0.027, 0.36], [0.027, 0.42], [0, 0.42]].map(([x, y]) => new T.Vector2(x, y)), 16), can = new T.CylinderGeometry(0.06, 0.06, 0.25, 16);
  ['#f07818', '#9fd4ef', '#c01927', '#1f56b3', '#2f9d57', '#f3a51e', '#9fd4ef', '#d8262b'].forEach((c, i) => { const isCan = i === 2 || i === 3, m = new T.Mesh(isCan ? can : bot, phys({ color: c, roughness: 0.12, clearcoat: 1, metalness: isCan ? 0.4 : 0 })); m.position.set(-0.5 + i * 0.143, isCan ? -0.16 : -0.29, 0.16); m.castShadow = true; cs.add(m); const l = new T.Mesh(new T.CylinderGeometry(0.0675, 0.0675, 0.09, 16), phys({ color: '#fff', roughness: 0.5 })); l.position.copy(m.position); l.position.y = -0.17; cs.add(l); });
  // Grade card, trims, lights
  const card = new T.Mesh(new T.PlaneGeometry(0.5, 0.64), new T.MeshStandardMaterial({ map: tex(200, 256, (c) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 200, 256); c.fillStyle = '#7a86a8'; c.fillRect(22, 18, 156, 8); c.fillRect(40, 34, 120, 5); c.font = '190px Lalezar'; c.textAlign = 'center'; c.fillStyle = '#1b3c9b'; c.fillText('A', 100, 196); c.fillStyle = '#7a86a8'; c.fillRect(30, 216, 140, 6); c.fillRect(30, 230, 100, 6); }), roughness: 0.4 })); card.position.set(4.52, 3.5, FACE_Z + 0.075); g.add(box(0.64, 0.78, 0.07, steel, 4.52, 3.5, FACE_Z + 0.03, 0.03), card);
  g.add(box(11.4, 0.09, 0.1, steel, 5.66, 5.66, FACE_Z + 0.04, 0.02)); g.add(box(9.6, 0.07, 0.07, steel, 4.9, 0.98, FACE_Z + 0.05, 0.02)); g.add(box(0.32, 0.18, 4.1, steel, -0.16, 0.78, FACE_Z - 2.1, 0.05)); g.add(box(0.3, 0.34, 4.2, dark, 13.76, 0.92, FACE_Z - 2.1, 0.06)); g.add(box(13, 0.4, 3.9, dark, 6.8, 0.72, FACE_Z - 2.1));
  for (const z of [0.0, -DEPTH + 0.5]) { const h = new T.Mesh(new T.SphereGeometry(0.2, 20, 12), new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.7, 1.25) })); h.scale.set(0.45, 1, 1); h.position.set(13.66, 1.95, FACE_Z - 0.32 + z); g.add(h); }
  g.add(box(0.1, 0.62, 0.08, steel, 11.38, 2.72, FACE_Z + 0.06, 0.03)); const glass = new T.Mesh(new T.PlaneGeometry(1.24, 1.28), phys({ color: '#22324a', roughness: 0.04, clearcoat: 1, metalness: 0.5 })); glass.position.set(10.66, 3.8, FACE_Z - 0.04); g.add(glass);
  const mir = new T.Group(); mir.position.set(11.9, 4.2, FACE_Z + 0.3); mir.add(box(0.34, 0.68, 0.12, dark, 0, 0, 0.1, 0.05)); const arm = new T.Mesh(new T.TorusGeometry(0.42, 0.025, 8, 24, Math.PI), steel); arm.rotation.z = Math.PI / 2; arm.position.set(-0.1, 0, -0.1); mir.add(arm); g.add(mir);
  const flood = box(0.9, 0.24, 0.16, dark, 2.2, 5.28, FACE_Z + 0.14, 0.04); g.add(flood); const fl = new T.Mesh(new T.PlaneGeometry(0.8, 0.17), new T.MeshBasicMaterial({ color: new T.Color(4, 4, 3.8) })); fl.position.set(2.2, 5.27, FACE_Z + 0.23); g.add(fl);
  // Roof sign
  const sf = new T.Mesh(new T.PlaneGeometry(11.3, 1.04), phys({ map: tex(2486, 229, (c) => { c.scale(2.2, 2.2); paintSign(c); }), roughness: 0.4, clearcoat: 0.7 })); sf.position.set(5.72, 6.26, FACE_Z + 0.105); g.add(box(11.4, 1.1, 0.5, red, 5.72, 6.26, FACE_Z - 0.16, 0.05), sf);
  const { t: ledT, cols } = ledTexture(), panel = new T.Mesh(new T.PlaneGeometry(7.94, 0.8), new T.MeshBasicMaterial({ map: ledT, color: new T.Color(1.7, 1.7, 1.7) })); panel.position.set(0.07 + 0.12 + 3.97 + 0.02, 6.26, FACE_Z + 0.12); g.add(panel);
  const bulbs = []; for (let x = 0; x <= 60; x++) for (const y of [-0.45, 0.45]) bulbs.push([panel.position.x - 4.0 + x * 8 / 60, 6.26 + y]); for (let y = 1; y < 7; y++) for (const x of [-4, 4]) bulbs.push([panel.position.x + x, 5.81 + y * 0.9 / 7]);
  const bm = new T.InstancedMesh(new T.SphereGeometry(0.024, 8, 6), new T.MeshBasicMaterial(), bulbs.length), D = new T.Object3D(), col = new T.Color(); bulbs.forEach(([x, y], i) => { D.position.set(x, y, FACE_Z + 0.13); D.updateMatrix(); bm.setMatrixAt(i, D.matrix); bm.setColorAt(i, col.set('#fff')); }); g.add(bm);
  // Wheels
  const wheel = (x, z) => { const w = new T.Group(); w.position.set(x, 0.66, z); const ty = new T.Mesh(new T.TorusGeometry(0.47, 0.2, 18, 44), phys({ color: '#1b181d', roughness: 0.85 })); ty.scale.z = 1.25; const hub = new T.Mesh(new T.LatheGeometry([[0, 0.2], [0.13, 0.2], [0.15, 0.13], [0.24, 0.1], [0.33, 0.12], [0.37, 0.19], [0.4, 0.17], [0.4, -0.1]].map(([a, b]) => new T.Vector2(a, b)), 40), phys({ color: '#d5dce3', metalness: 0.75, roughness: 0.3, side: T.DoubleSide })); hub.rotation.x = Math.PI / 2; w.add(ty, hub); for (let i = 0; i < 8; i++) { const n = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.06, 6), brushed); n.rotation.x = Math.PI / 2; n.position.set(Math.cos(i / 8 * TAU) * 0.25, Math.sin(i / 8 * TAU) * 0.25, 0.13); w.add(n); } w.traverse((o) => { o.castShadow = true; }); g.add(w); };
  const arch = (x) => { const a = new T.Mesh(new T.CylinderGeometry(0.87, 0.87, 0.05, 40, 1, false, -Math.PI / 2, Math.PI), phys({ color: '#0d0a0f', roughness: 0.95 })); a.rotation.x = Math.PI / 2; a.position.set(x, 0.7, FACE_Z + 0.032); g.add(a); const rim = new T.Mesh(new T.TorusGeometry(0.88, 0.045, 10, 40, Math.PI), red); rim.position.set(x, 0.7, FACE_Z + 0.06); rim.castShadow = true; g.add(rim); };
  for (const x of [2.62, 11.96]) { arch(x); wheel(x, FACE_Z + 0.02); wheel(x, FACE_Z - DEPTH + 0.3); }

  // The man at the window
  const V = new T.Group(); g.add(V); const VZ = FACE_Z - 1.0, shirtM = phys({ color: '#232b38', roughness: 0.85, sheen: 0.4 }), torso = new T.Mesh(new T.LatheGeometry([[0, -0.6], [0.46, -0.6], [0.5, 0.1], [0.5, 0.55], [0.4, 0.82], [0.2, 0.92], [0, 0.93]].map(([a, b]) => new T.Vector2(a, b)), 32), shirtM); torso.scale.z = 0.62; V.add(torso);
  const apron = new T.Mesh(new T.LatheGeometry([[0.49, -0.6], [0.53, 0.1], [0.51, 0.42]].map(([a, b]) => new T.Vector2(a, b)), 24, -0.75, 1.5), phys({ color: '#c8141f', roughness: 0.7, side: T.DoubleSide })); apron.scale.z = 0.64; V.add(apron); for (const s of [-1, 1]) { const st = box(0.09, 0.6, 0.02, phys({ color: '#c8141f', roughness: 0.7 }), 0.22 * s, 0.66, 0.29); st.rotation.set(-0.42, 0, s * 0.1); V.add(st); }
  const vh = headParts({ hair: '#2a2320', skin: '#e6dcd8', tash: true }), hd = new T.Group(); hd.add(vh.g); hd.position.y = 1.36; vh.g.scale.set(1.02, 0.94, 1); V.add(hd);
  const cap = new T.Mesh(new T.LatheGeometry([[0, 0.47], [0.36, 0.46], [0.42, 0.43], [0.465, 0.05], [0.47, 0], [0.45, -0.01]].map(([a, b]) => new T.Vector2(a, b)), 36), phys({ color: '#fdfbf6', roughness: 0.8, side: T.DoubleSide })), capb = new T.Mesh(new T.CylinderGeometry(0.468, 0.475, 0.11, 36, 1, true), phys({ color: '#c8141f', roughness: 0.7, side: T.DoubleSide })); cap.position.set(0, 0.24, -0.05); capb.position.set(0, 0.32, -0.055); cap.rotation.x = capb.rotation.x = -0.12; const side = new T.Mesh(new T.SphereGeometry(0.44, 28, 16), phys({ color: '#2a2320', roughness: 0.9 })); side.scale.set(0.99, 0.75, 0.9); side.position.set(0, 0.13, -0.1); vh.g.add(cap, capb, side);
  vh.g.traverse((o) => { o.castShadow = true; });
  const HG = { open: handGeo('open'), fist: handGeo('fist') }, arms = ['left', 'right'].map((n) => { const a = { sleeve: new Limb(12, 14, prof([0, 0.18], [1, 0.155]), shirtM), fore: new Limb(20, 14, prof([0, 0.12], [0.5, 0.115], [1, 0.082]), skinMat({ vertexColors: false, color: '#b98a68' })), hand: new T.Mesh(HG.fist, skinMat({ color: '#e6dcd8' })), n }; g.add(a.sleeve.mesh, a.fore.mesh, a.hand); return a; });
  const bottle = makeBottle(GREEN, 0.46); g.add(bottle); const row = [REDS, WHITE, GREEN].map((c, i) => { const b = makeBottle(c, 0.4); b.rotation.z = Math.PI; b.position.set(3.32 + i * 0.3, 3.18, FACE_Z + 0.42); g.add(b); return b; });
  const stream = new Limb(10, 8, () => 0.022, phys({ color: GREEN, roughness: 0.2, clearcoat: 1 })); g.add(stream.mesh);

  const q = new T.Quaternion(), X = new V3(1, 0, 0);
  function update(t, v, plate, x0) {
    const lx = (x) => (x - x0) * U;
    ledT.offset.x = Math.floor((t / LOOP.len) * cols) / cols; spit.rotation.y = lin(t, 0.9);
    for (let i = 0; i < bulbs.length; i++) bm.setColorAt(i, col.setHSL(((i * 0.03 - lin(t, 0.6, 1)) % 1 + 1) % 1, 1, 0.55).multiplyScalar((i + Math.floor(lin(t, 9, 3) + 1e-6)) % 3 ? 1.8 : 0.35)); bm.instanceColor.needsUpdate = true;
    const vx = lx(v.x), vy = -v.y * U; V.position.set(vx, vy - 0.27, VZ); V.rotation.set(0.04, v.look * 0.25, v.lean * -1); hd.rotation.set(0.06, v.look * 0.55, 0.02 * Math.sin(lin(t, 2))); vh.paintMouth(0.4 + 0.6 * v.smile);
    vh.eyes.forEach((e) => { e.ball.rotation.set(0.12, v.look * 0.35, 0); const bl = (t > LOOP.from ? (t - LOOP.from + 2.4) % 3.5 : (t + 1.1) % 3.1) < 0.12 ? 0 : 1; e.up.rotation.x = lerp(0.3, -0.5, bl); e.lo.rotation.x = 0.6; });
    arms.forEach((a, i) => {
      const h = i ? v.right : v.left, s = i ? 1 : -1, up = clamp((-h.y - 300) / 80) * (1 - i), grip = i && v.bottle > 0.4, S0 = new V3(vx + 0.42 * s, vy + 0.36, VZ + 0.02), H = new V3(lx(h.x), -h.y * U, lerp(COUNTER_Z + 0.02, FACE_Z - 0.35, up)); if (!i && !up) H.y = Math.max(H.y, 2.46);
      const E = S0.clone().lerp(H, 0.5).add(new V3(0.22 * s, -0.3 + 0.1 * up, 0.05)); a.sleeve.set(S0, S0.clone().lerp(E, 0.5), E, 0, 0.92); a.fore.set(S0, E, H, 0.42, 1); a.hand.position.copy(H); const d = H.clone().sub(E).normalize(); a.hand.quaternion.setFromUnitVectors(X, d); if (up > 0.5) { a.hand.rotateX(Math.PI * 0.95); } const kind = up > 0.4 ? HG.open : HG.fist; if (a.hand.geometry !== kind) a.hand.geometry = kind;
    });
    const R = arms[1].hand.position; bottle.visible = v.bottle > 0.25; row[2].visible = !bottle.visible; bottle.position.set(R.x - 0.02, R.y - 0.56, R.z + 0.1); bottle.rotation.z = Math.sin(t * 21) * 0.08; bottle.userData.squeeze(v.squirting);
    stream.mesh.visible = !!v.squirting; if (v.squirting) { const a = bottle.position.clone(), b = new V3(lx(plate.x + (v.nozzle.x - plate.x) * 0.9), -plate.y * U + 0.36, COUNTER_Z + 0.1 * Math.sin(t * 33)); stream.set(a, a.clone().lerp(b, 0.5).add(new V3(0.03, 0.02, 0)), b); }
  }
  g.traverse((o) => { if (o.isMesh && !(o.material instanceof T.MeshBasicMaterial)) o.receiveShadow = true; });
  bake(g, [V, spit, bottle, ...row, stream.mesh, ...arms.flatMap((a) => [a.sleeve.mesh, a.fore.mesh, a.hand])]);
  return { root: g, update };
}
