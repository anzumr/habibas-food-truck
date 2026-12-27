// Renders the transparent artwork the page uses outside the 3D scenes. node tools/renders.mjs
import { build } from 'esbuild';
import { chromium } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const entry = `
import * as T from 'three'; import { makeHero } from './src/gl/hero.js'; import { makeBall } from './src/gl/ball3d.js'; import { makePlatter } from './src/gl/food3d.js'; import { makeTruck, FACE_Z } from './src/gl/truck3d.js'; import { environment } from './src/gl/stage.js'; import * as S from './src/story.js';
window.shot = async (kind, W, H) => {
  await Promise.all([document.fonts.load('20px Lalezar', 'A'), document.fonts.load('20px Lalezar', 'حلال')]);
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
  const s = new T.Scene(), env = environment(r); s.environment = env; s.environmentIntensity = .65; s.add(new T.HemisphereLight('#c9dcff', '#7a5a60', 1));
  const k = new T.DirectionalLight('#fff0dd', 2.4); k.castShadow = true; k.shadow.mapSize.set(4096, 4096); k.shadow.normalBias = .03; k.shadow.radius = 4; const rim = new T.DirectionalLight('#ffa564', 2.6), front = new T.DirectionalLight('#e6ecff', .7); s.add(k, k.target, rim, rim.target, front, front.target);
  const cam = new T.PerspectiveCamera(20, W / H, .1, 200); let cx = 0, cy = 2.3, span = 5.2, el = 4, az = 0;
  if (kind === 'ball') { const b = makeBall(); s.add(b); cx = cy = 0; span = .6; el = 0; }
  else if (kind !== 'truck') {
    const t = kind === 'run' ? 1.32 : 9, h = makeHero(), p = S.pose(t), f = S.face(t), b = S.ballAt(t), ball = makeBall(); if (kind === 'run') { f.mouth = 1; f.look = { x: .5, y: 0 }; } else f.look = { x: -.55, y: .1 }; f.open = 1.05;
    h.update(p, f, { grip: { near: kind === 'stand' ? 1 : 0 } }); ball.position.set((b.x - S.playerX(t)) * .01, -b.y * .01, .02); ball.rotation.z = -b.a; s.add(h.root, ball);
    if (kind === 'stand') { const pl = makePlatter(), q = S.platterAt(t); pl.setSauce(1); pl.root.position.set((q.x - S.playerX(t)) * .01, -q.y * .01 + .05, h.near.hand.position.z + .12); pl.root.rotation.set(.42, 0, -q.tilt); s.add(pl.root); cx = -.42; cy = 2.42; }
    else { cx = .3; cy = 2.32; az = 10; }
  } else {
    let q = 0; const poster = document.createElement('canvas'); poster.width = 380; poster.height = 400; { const h = makeHero(), t = 9, ps = new T.Scene(); ps.environment = env; ps.add(h.root, new T.HemisphereLight('#fff', '#668', 1.4)); const kk = new T.DirectionalLight('#fff', 2.6); kk.position.set(-2, 5, 6); ps.add(kk); h.update(S.pose(t), { ...S.face(8), look: { x: 0, y: 0 }, open: 1 }); const c = new T.PerspectiveCamera(20, .95, .1, 50); c.position.set(0, 2.35, 14.6); c.lookAt(.05, 2.25, 0); r.setSize(380, 400); r.render(ps, c); poster.getContext('2d').drawImage(r.domElement, 0, 0); r.setSize(W, H); }
    const tr = makeTruck(poster), t = 9.6; tr.update(1.05, { ...S.vendorAt(t) }, S.platterAt(t), S.TRUCK_X); s.add(tr.root); const L = new T.PointLight('#ffc182', 18, 9, 1.7); L.position.set(1.9, 3.9, .55); const K = new T.PointLight('#fff1e0', 5, 6, 1.5); K.position.set(2.1, 4.3, FACE_Z - .55); s.add(L, K); cx = 6.75; cy = 3.42; span = 7.25; el = 3; az = -4;
  }
  const d = span / 2 / Math.tan(10 * Math.PI / 180), A = az * Math.PI / 180, E = el * Math.PI / 180; cam.position.set(cx + Math.sin(A) * d, cy + Math.sin(E) * d, Math.cos(A) * d); cam.lookAt(cx, cy, 0);
  k.position.set(cx - 5, 12, 11); k.target.position.set(cx, 1.5, 0); Object.assign(k.shadow.camera, { left: -10, right: 10, top: 9, bottom: -7, far: 40 }); rim.position.set(cx + 8, 7, -11); rim.target.position.set(cx, 2, 0); front.position.set(cx + 2, 4, 20); front.target.position.set(cx, 2.4, 0);
  r.render(s, cam); const u = r.domElement.toDataURL('image/png'); r.dispose(); r.forceContextLoss(); return u;
};`;
const b = await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, format: 'iife' }), font = (n) => `data:font/woff2;base64,${readFileSync(`${root}assets/${n}.woff2`).toString('base64')}`;
const want = process.argv.slice(2), all = [['stand', 1120, 1120], ['run', 1100, 1040], ['truck', 2200, 1120], ['ball', 160, 160]].filter(([k]) => !want.length || want.includes(k));
await Promise.all(all.map(async ([kind, w, h]) => {
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage(); p.on('pageerror', (e) => console.log('ERR', kind, e.message));
  await p.setContent(`<style>@font-face{font-family:Lalezar;src:url(${font('lalezar-latin')});unicode-range:U+0-2FF,U+2000-2BFF}@font-face{font-family:Lalezar;src:url(${font('lalezar-arabic')});unicode-range:U+600-6FF}</style>`); await p.addScriptTag({ content: b.outputFiles[0].text });
  const u = await p.evaluate((a) => shot(...a), [kind, w, h]); await br.close(); const f = `${root}assets/img/${kind}`; writeFileSync(f + '.png', Buffer.from(u.split(',')[1], 'base64'));
  execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;im=Image.open(sys.argv[1]);b=im.getbbox();im=im.crop(b);im.save(sys.argv[2],quality=84,method=6);print(sys.argv[2].split("/")[-1],im.size)', f + '.png', f + '.webp'], { stdio: 'inherit' }); rmSync(f + '.png');
}));
