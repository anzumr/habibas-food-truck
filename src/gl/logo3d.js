/** Glossy red lettering with a cream edge, lit and drawn in its own orthographic pass. Units match sauce.js, y flipped. */
import * as T from 'three';
import { clamp, easeOut, lerp, ss } from '../util.js';
import { BEAT } from '../story.js';
import { DRIPS, STROKES, SWOOSH, TOTAL, nozzle } from '../sauce.js';
import { GREEN, REDS, makeBottle } from './food3d.js';
import { phys } from './hero.js';

const V3 = T.Vector3;
class Tube {
  constructor(pts, r, mat, z, rad = 9) {
    const v = pts.map(([x, y], i) => new V3(x, -y, z)); this.v = v; this.r = r; this.n = Math.max(6, v.length); const curve = new T.CatmullRomCurve3(v, false, 'centripetal');
    this.geo = new T.TubeGeometry(curve, this.n, r, rad); this.stride = rad * 6; this.curve = curve; this.g = new T.Group();
    const b = new T.SphereGeometry(r, 20, 14); this.tube = new T.Mesh(this.geo, mat); this.a = new T.Mesh(b, mat); this.b = new T.Mesh(b, mat); this.a.position.copy(v[0]); this.g.add(this.tube, this.a, this.b);
  }
  set(k) { this.g.visible = k > 0; if (k <= 0) return; const n = Math.max(1, Math.round(k * this.n)); this.geo.setDrawRange(0, n * this.stride); this.curve.getPointAt(n / this.n, this.b.position); }
}
export function makeLogo(env) {
  const scene = new T.Scene(); scene.environment = env; scene.environmentIntensity = 0.75; const root = new T.Group(); scene.add(root);
  const key = new T.DirectionalLight('#fff4e4', 2.6); key.position.set(-300, 500, 600); const fill = new T.DirectionalLight('#ffb08a', 1.0); fill.position.set(500, -200, 400); scene.add(key, fill, new T.AmbientLight('#ffffff', 0.55));
  const red = phys({ color: '#d30a18', roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.2, sheenColor: new T.Color('#ff6a50') }), cream = new T.MeshStandardMaterial({ color: '#fff3dd', roughness: 0.55 }), ink = new T.MeshBasicMaterial({ color: '#2b0610' }), green = phys({ color: GREEN, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 }), gink = new T.MeshBasicMaterial({ color: '#0b3a2a' });
  const L = STROKES.map((s, i) => [new Tube(s.pts, 17.5, red, 0, 18), new Tube(s.pts, 25, cream, -40), new Tube(s.pts, 30, ink, -90)]); L.flat().forEach((t) => root.add(t.g));
  const sw = [new Tube(SWOOSH, 8.5, green, 46, 14), new Tube(SWOOSH, 12.5, gink, 20)]; sw.forEach((t) => root.add(t.g));
  const dr = DRIPS.map(([x, y, l], i) => { const g = new T.Group(), mk = (m, r, z) => { const c = new T.Mesh(new T.CylinderGeometry(r * 0.62, r * 0.7, 1, 12), m), b = new T.Mesh(new T.SphereGeometry(r, 16, 12), m); c.position.z = b.position.z = z; g.add(c, b); return [c, b]; }; const parts = [mk(green, 6.4, 47), mk(gink, 10, 21)]; g.position.set(x, -y, 0); root.add(g); return { g, parts, l, i }; });
  const bot = { red: makeBottle(REDS, 78), green: makeBottle(GREEN, 78) }; root.add(bot.red, bot.green);
  const cam = new T.OrthographicCamera(0, 1, 1, 0, -900, 1500); cam.position.z = 0;
  const place = (b, x, y, enter, out, tilt, sq) => { b.visible = enter > 0 && out < 1; if (!b.visible) return; b.position.set(x + out * 230, -y + 4 + (1 - enter) * 640 + out * 760, 190); b.rotation.set(0.12, 0, -tilt); b.userData.squeeze(sq); };

  return {
    scene, cam,
    /** box: where the lettering sits in CSS px; w,h: canvas size in CSS px. */
    frame(box, w, h, B) { cam.left = B.x - box.x / box.k; cam.right = cam.left + w / box.k; cam.top = -(B.y - box.y / box.k); cam.bottom = cam.top - h / box.k; cam.updateProjectionMatrix(); },
    update(t) {
      const k = clamp((t - BEAT.write) / (BEAT.lettersEnd - BEAT.write)), d = k * TOTAL;
      STROKES.forEach((s, i) => { const p = t < BEAT.write ? 0 : clamp((d - s.at) / s.len); L[i].forEach((q) => q.set(p)); });
      const sk = easeOut(clamp((t - BEAT.swoosh) / (BEAT.writeEnd - BEAT.swoosh)), 1.6), after = Math.max(0, t - BEAT.writeEnd); sw.forEach((q) => q.set(t < BEAT.swoosh ? 0 : sk));
      dr.forEach(({ g, parts, l, i }) => { const p = easeOut(clamp((t - BEAT.swoosh - 0.3 - i * 0.08) / 1.7), 2.4), len = l * p; g.visible = p > 0; for (const [c, b] of parts) { c.scale.y = Math.max(0.01, len); c.position.y = -len / 2; b.position.y = -len; } });
      const n = nozzle(k); place(bot.red, n.x, n.y, ss(BEAT.write - 0.4, BEAT.write, t), ss(BEAT.lettersEnd + 0.02, BEAT.lettersEnd + 0.5, t), 0.42 + Math.sin(k * 46) * 0.03, n.on && t < BEAT.lettersEnd ? 1 : 0);
      const q = SWOOSH[Math.min(SWOOSH.length - 1, Math.round(sk * (SWOOSH.length - 1)))]; place(bot.green, q[0], q[1], ss(BEAT.swoosh - 0.4, BEAT.swoosh, t), ss(0.05, 0.55, after), 0.5, sk > 0 && sk < 1 ? 1 : 0);
    },
  };
}
