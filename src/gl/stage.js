/** Scene, light and camera. draw(t) renders the story at any moment. */
import * as T from 'three';
import { clamp, lerp, ss, track } from '../util.js';
import * as S from '../story.js';
import { BOX } from '../sauce.js';
import { U, makeHero } from './hero.js';
import { COUNTER_Z, FACE_Z, makeTruck } from './truck3d.js';
import { makePlatter } from './food3d.js';
import { ROAD_Y, contact, makeStreet } from './street3d.js';
import { makeLogo } from './logo3d.js';
import { makeFx } from './fx.js';
import { makeBall } from './ball3d.js';
import { canvas, glow, tex } from './tex.js';

const FOV = 24, TAN = Math.tan((FOV / 2) * Math.PI / 180), DEG = Math.PI / 180;

export function environment(r) {
  const s = new T.Scene(), dome = new T.SphereGeometry(20, 32, 20), p = dome.attributes.position, c = new Float32Array(p.count * 3), k = new T.Color(), a = new T.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; if (y > 0) k.set('#ffc08a').lerp(a.set('#7fb2ea'), clamp(y * 3.2)).lerp(a.set('#2a58a8'), clamp((y - 0.3) * 1.5)); else k.set('#6a5872').lerp(a.set('#2a2234'), clamp(-y * 2)); k.multiplyScalar(y > 0 ? 1.25 : 0.9); c.set([k.r, k.g, k.b], i * 3); }
  dome.setAttribute('color', new T.BufferAttribute(c, 3)); s.add(new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const panel = (w, h, x, y, z, col) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(12, 3.4, -5, 11, 9, new T.Color(8, 7.4, 6.6)); panel(3, 8, 14, 5, 4, new T.Color(5, 3.4, 2.2)); panel(18, 1, 0, 3.4, 14, new T.Color(3.2, 3, 3.2)); panel(3, 6, -14, 4, -3, new T.Color(2, 3, 5.4));
  const g = new T.PMREMGenerator(r), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}

export class Stage {
  constructor(cv) {
    this.r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); const r = this.r;
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.autoClear = false;
    const s = this.scene = new T.Scene(), env = environment(r); s.environment = env; s.environmentIntensity = 0.62; s.fog = new T.Fog('#8aa3cb', 30, 105);
    s.background = new T.Color('#ff9450');
    s.add(new T.HemisphereLight('#a9c6ff', '#6b5168', 0.95));
    const key = this.key = new T.DirectionalLight('#ffe9d2', 2.35); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.normalBias = 0.035; key.shadow.bias = -0.0004; s.add(key, key.target);
    const front = this.front = new T.DirectionalLight('#dfe8ff', 0.7); s.add(front, front.target);
    const rim = this.rim = new T.DirectionalLight('#ff9c58', 2.6); s.add(rim, rim.target);
    const poster = this.poster(env);
    this.street = makeStreet(); this.truck = makeTruck(poster); this.truck.root.position.set(S.TRUCK_X * U, ROAD_Y, 0); this.hero = makeHero(); this.plate = makePlatter(); this.ball = makeBall(); this.fx = makeFx(); this.logo = makeLogo(env);
    s.add(this.street.root, this.truck.root, this.hero.root, this.plate.root, this.ball, this.fx.root);
    const tx = S.TRUCK_X * U, win = this.win = new T.PointLight('#ffc182', 20, 9, 1.7); win.position.set(tx + 1.9, 3.7, 0.55); s.add(win); const kitchen = new T.PointLight('#fff1e0', 5, 6, 1.5); kitchen.position.set(tx + 2.1, 4.1, FACE_Z - 0.55); s.add(kitchen);
    const pool = new T.Mesh(new T.PlaneGeometry(11, 5.4), new T.MeshBasicMaterial({ map: glow('255,170,84'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0.5 })); pool.rotation.x = -Math.PI / 2; pool.position.set(tx + 2.2, 0.016, 1.1); s.add(pool);
    this.shade = contact(2.3, 1.5, 0, 0, 0.014, 0.9); this.bshade = contact(0.95, 0.75, 0, 0, 0.015, 0.95); s.add(this.shade, this.bshade);
    this.cam = new T.PerspectiveCamera(FOV, 1, 1, 160);
  }
  /** The print on the truck is the same character in the same pose. */
  poster(env) {
    const r = this.r, s = new T.Scene(), h = makeHero(), t = new T.WebGLRenderTarget(380, 400, { samples: 4, colorSpace: T.SRGBColorSpace }), c = new T.PerspectiveCamera(20, 0.95, 0.1, 50); s.environment = env; s.add(h.root, new T.HemisphereLight('#fff', '#668', 1.4)); const k = new T.DirectionalLight('#fff', 2.6); k.position.set(-2, 5, 6); s.add(k);
    h.update(S.pose(9), { ...S.face(8), look: { x: 0, y: 0 }, open: 1 }); const b = makeBall(); b.position.set((S.ballAt(9).x - S.playerX(9)) * U, 0.27, 0); s.add(b); c.position.set(0, 2.35, 14.6); c.lookAt(0.05, 2.25, 0); r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(s, c);
    const px = new Uint8Array(380 * 400 * 4); r.readRenderTargetPixels(t, 0, 0, 380, 400, px); r.setRenderTarget(null); t.dispose();
    return canvas(380, 400, (x) => { const im = x.createImageData(380, 400); for (let y = 0; y < 400; y++) im.data.set(px.subarray((399 - y) * 1520, (400 - y) * 1520), y * 1520); for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3] / 255 || 1; for (let q = 0; q < 3; q++) im.data[i + q] = Math.min(255, im.data[i + q] / a); } x.putImageData(im, 0, 0); });
  }

  /** Compile shaders and upload textures before the curtain goes up, so the first run-through does not hitch. */
  async warm(step = () => {}) { await this.r.compileAsync(this.scene, this.cam); await this.r.compileAsync(this.logo.scene, this.logo.cam); for (const t of [0, 3, 6, 9.5, 11]) { this.draw(t); step(); await new Promise((f) => setTimeout(f)); } }

  resize(w, h, dpr) { this.w = w; this.h = h; this.r.setPixelRatio(dpr); const sm = Math.min(w, h) < 600 ? 1024 : 2048; if (this.key.shadow.mapSize.x !== sm) { this.key.shadow.mapSize.set(sm, sm); this.key.shadow.map?.dispose(); this.key.shadow.map = null; } this.r.setSize(w, h, false); this.portrait = w / h < 0.85; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.logo.frame(this.titleBox(), w, h, BOX); }

  view(t) {
    const c = S.camera(t, this.portrait), gy = this.h * c.g; let s = Math.min(this.w / c.w, this.h / c.h);
    if (this.portrait) { const tb = this.titleBox(), room = (gy - tb.y - tb.w * 0.76) / 690; s = lerp(s, Math.min(s, room), ss(S.BEAT.chest, S.BEAT.write + 0.35, t)); }
    return { x: c.x * U, H: (this.h / s) * U, g: c.g };
  }
  titleBox() {
    const { w, h } = this; if (this.portrait) { const tw = Math.min(w * 0.82, h * 0.5); return { x: (w - tw) / 2, y: h * 0.06, w: tw, k: tw / BOX.w }; }
    const tw = Math.min(w * 0.38, h * 0.66); return { x: w * 0.085, y: h * 0.065, w: tw, k: tw / BOX.w };
  }

  aim(t, v) {
    const cy = v.H * (v.g - 0.5), d = v.H / 2 / TAN;
    const el = track([[0, 2], [0.9, 3], [1.8, 6], [2.7, 2.2], [3.25, 1.6], [3.9, 5], [5.4, 9], [6.6, 10], [7.6, 6.5], [8.6, 5]], t) * DEG;
    const az = track([[0, -20], [1.5, -9], [2.6, 7], [3.3, 12], [4.3, 2], [5.4, -12], [6.7, -9], [7.7, 5], [8.8, 0]], t) * DEG + (t > S.BEAT.settled ? Math.sin(S.lin(t, 0.35) - S.BEAT.settled * 0.35) * 1.4 * DEG : 0);
    const c = this.cam; c.position.set(v.x + Math.sin(az) * Math.cos(el) * d, cy + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); c.lookAt(v.x, cy, 0); return d;
  }

  draw(t) {
    const { r, fx } = this, p = S.pose(t), f = S.face(t), px = S.playerX(t), b = S.ballAt(t), v = this.view(t), d = this.aim(t, v), B = S.BEAT;
    const pl = S.platterAt(t), vd = S.vendorAt(t);
    // Depth for hands that work at the counter or hold the plate
    const reach = ss(B.reach, B.grab - 0.06, t) * (1 - ss(B.grab + 0.04, B.chest, t)), chest = ss(B.grab + 0.04, B.chest, t) * (1 - ss(B.chest + 0.08, B.pose - 0.25, t));
    if (reach > 0 || chest > 0) { p.farHand = { ...p.farHand, z: lerp(lerp(-0.3, COUNTER_Z + 0.14, reach), 0.42, chest), open: 1 }; p.nearHand = { ...p.nearHand, z: lerp(0.3, 0.44, chest), open: 1 }; }
    const holdN = t > B.chest - 0.02, holdF = t > B.grab - 0.35 && t < B.chest + 0.05;
    const q = S.pose(t - 0.07), lag = { x: clamp((q.hip.x + q.lean * 90 - p.hip.x - p.lean * 90) * 0.7, -9, 9) - (S.playerX(t) - S.playerX(t - 0.07)) * 0.09, y: clamp((q.hip.y - p.hip.y) * 0.75, -11, 11) };
    this.hero.root.position.x = px * U; this.hero.update(p, f, { lag, grip: { near: holdN, far: holdF } });
    this.ball.position.set(b.x * U, -b.y * U, 0.02); this.ball.rotation.z = -b.a;
    const lift = Math.max(0, -Math.max(p.near.y, p.far.y) - 18) * U; this.shade.position.x = (px + p.hip.x * 0.5) * U; this.shade.material.opacity = 0.9 / (1 + lift * 1.6); this.shade.scale.setScalar(1 + lift * 0.25);
    const bl = (-b.y - S.BALL_R) * U; this.bshade.position.x = b.x * U; this.bshade.material.opacity = 0.95 / (1 + bl * 2.2); this.bshade.scale.setScalar(1 + bl * 0.4);
    // Plate
    const P = this.plate, held = ss(B.grab - 0.06, B.grab + 0.06, t), out = ss(B.chest, B.chest + 0.28, t), hz = this.hero.near.hand.position.z; P.root.visible = pl.show > 0;
    P.root.position.set(pl.x * U, lerp(2.355 + ROAD_Y, -pl.y * U + 0.05, held) + (1 - held) * 0.0, lerp(lerp(COUNTER_Z + 0.02, 0.5, ss(B.grab, B.chest, t)), hz + 0.12, out)); P.root.rotation.set(lerp(0, lerp(0.16, 0.4, out), held), 0, -pl.tilt); P.setSauce(pl.sauce);
    this.truck.update(t, vd, pl, S.TRUCK_X); this.street.update(t, v.x);
    // Light follows the action
    const k = this.key, R = Math.min(13, v.H * (this.w / this.h) * 0.6 + 2.5); k.target.position.set(v.x, 1.5, -1.5); k.position.set(v.x - 7, 13, 12); const sc = k.shadow.camera; if (Math.abs(sc.right - R) > 0.4) { sc.left = -R; sc.right = R; sc.top = 9; sc.bottom = -6; sc.near = 1; sc.far = 40; sc.updateProjectionMatrix(); }
    this.front.target.position.set(v.x, 2.5, 0); this.front.position.set(v.x + 3, 4, 20); this.rim.target.position.set(v.x, 2, 0); this.rim.position.set(v.x + 9, 7, -12);
    // Particles
    fx.begin(); for (const [x, y, z, s, c, a] of this.street.pts) if (Math.abs(x - v.x) < 26) fx.put(x, y, z, s, c, a, 1); const tx = S.TRUCK_X * U;
    if (tx - v.x < 14) { fx.put(tx + 2.2, 3.9, FACE_Z + 1.7, 5.2, '#ffb868', 0.2, 1); fx.put(tx + 2.2, 5.05, FACE_Z + 0.4, 2.2, '#fff1d8', 0.38, 1); for (let i = 0; i < 9; i++) fx.put(tx + 0.7 + i * 0.95, 6.04, FACE_Z + 0.4, 2.0, `hsl(${(i * 46 - S.lin(t, 90, 360)) % 360},100%,60%)`, 0.16, 1); }
    fx.dust(t); fx.aroma(t, S.aroma(t), px * U + 0.7); if (pl.show) fx.steam(P.root.position.x, P.root.position.y + 0.42, P.root.position.z, t, 1 - 0.75 * ss(B.grab, B.grab + 0.2, t) * (1 - ss(B.pose - 0.2, B.pose + 0.3, t)));
    fx.end((this.h * r.getPixelRatio()) / (2 * TAN));
    r.clear(); r.render(this.scene, this.cam);
    if (t > B.write - 0.45) { this.logo.update(t); r.clearDepth(); r.render(this.logo.scene, this.logo.cam); }
  }
}
export { BOX };
