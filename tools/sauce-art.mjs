// Pre-renders the sauce scene: him, the plate, his looks and the bottles, plus the camera numbers the page needs.
// Writes assets/sauce/*.webp and src/sauce-view.js. Run: node tools/sauce-art.mjs
import { build } from 'esbuild';
import { chromium } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
const root = new URL('..', import.meta.url).pathname, dir = mkdtempSync(tmpdir() + '/sa'), W = 1400, H = 1200;
const entry = `
import * as T from 'three'; import { clamp } from './src/util.js'; import { makeHero, phys } from './src/gl/hero.js'; import { GREEN, REDS, WHITE, makeBottle, makePlatter } from './src/gl/food3d.js'; import { environment } from './src/gl/stage.js'; import { roundBox } from './src/gl/truck3d.js';
window.go = () => { const W=${W}, H=${H}, out = {}, r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.toneMapping = T.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.setClearColor(0, 0);
 const s = new T.Scene(); s.environment = environment(r); s.environmentIntensity = .7; s.add(new T.HemisphereLight('#eafff4', '#5f8f78', 1.15));
 const key = new T.DirectionalLight('#fff3e2', 2.5); key.position.set(-4, 9, 7); key.castShadow = true; key.shadow.mapSize.set(4096, 4096); key.shadow.normalBias = .025; key.shadow.radius = 5; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 24 }); key.target.position.set(0, 2.6, .6); const rim = new T.DirectionalLight('#d8fff0', 1.8); rim.position.set(5, 6, -6); const low = new T.DirectionalLight('#fff', 1.1); low.position.set(.5, 1.5, 9); low.target.position.set(0, 3.4, 0); s.add(key, key.target, rim, low, low.target);
 const top = new T.Mesh(roundBox(40, .16, 9, .05), phys({ color: '#e6e9ea', metalness: .25, roughness: .32, envMapIntensity: .55 })); top.position.set(0, 2.26, 4.62); top.receiveShadow = true; s.add(top);
 const hero = makeHero(); s.add(hero.root); const plate = makePlatter(); plate.setSauce(0); plate.root.position.set(0, 2.35, 1.72); plate.root.scale.multiplyScalar(1.32); s.add(plate.root);
 const cam = new T.PerspectiveCamera(27, W / H, .1, 60), d = 9.4; cam.position.set(0, 3.1 + d * .33, d); cam.lookAt(0, 3.12, .5); cam.updateMatrixWorld();
 const pose = (look, mood) => { const joy = [.4, 1.12, .12][mood]; hero.update({ hip: { x: 0, y: -176 }, lean: 0, yaw: .02, near: { x: -24, y: -18, r: 0 }, far: { x: 24, y: -18, r: 0 }, nearHand: { x: -104, y: -243, k: -1, z: .62 }, farHand: { x: 104, y: -243, k: 1, z: .62 }, head: { yaw: look * .42, tilt: look * .05 } }, { open: 1 + .15 * clamp(joy), look: { x: look * .9, y: [.6, .42, .5][mood] }, brow: [.45, .95, -.4][mood], mouth: joy }); hero.head.rotation.x = .1 + .05 * clamp(joy); };
 const snap = (n) => { r.render(s, cam); out[n] = r.domElement.toDataURL('image/png'); };
 pose(0, 0); snap('base'); for (let m = 0; m < 3; m++) for (let i = 0; i < 7; i++) { pose((i - 3) / 3 * .8, m); snap('look-' + m + '-' + i); }
 pose(0, 0); const mats = new Map(); s.traverse((o) => { if (o.isMesh && o.name !== 'falafel') { mats.set(o, o.material); o.material = (Array.isArray(o.material) ? o.material[0] : o.material).clone(); o.material.colorWrite = false; } }); snap('front'); mats.forEach((m, o) => (o.material = m));
 hero.root.visible = plate.root.visible = top.visible = false; const tip = new T.Vector3(0, 3.1, 1.72); for (const [n, c] of [['green', GREEN], ['white', WHITE], ['red', REDS]]) { const b = makeBottle(c, .62); b.position.copy(tip); b.rotation.set(.24, 0, -.42); s.add(b); snap('bottle-' + n); s.remove(b); }
 plate.root.visible = true; s.updateMatrixWorld(true); const M = new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(plate.food.matrixWorld).elements, t = tip.clone().project(cam), edge = new T.Vector3(0, 2.34, .12).project(cam), eye = plate.food.worldToLocal(cam.position.clone());
 return { out, M: Array.from(M), tip: [(t.x * .5 + .5) * W, (.5 - t.y * .5) * H], edge: (.5 - edge.y * .5) * H, eye: eye.toArray() }; };`;
const b = await build({ stdin: { contents: entry, resolveDir: root }, bundle: true, write: false, format: 'iife' }), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.setContent('<body>'); await p.addScriptTag({ content: b.outputFiles[0].text }); const r = await p.evaluate(() => go()); await br.close();
for (const [n, u] of Object.entries(r.out)) writeFileSync(`${dir}/${n}.png`, Buffer.from(u.split(',')[1], 'base64')); mkdirSync(root + 'assets/sauce', { recursive: true });
writeFileSync(dir + '/view.json', JSON.stringify({ M: r.M, tip: r.tip, edge: r.edge, eye: r.eye }));
execFileSync('python3', ['-I', root + 'tools/sauce_pack.py', dir, root], { stdio: 'inherit' }); if (!process.env.KEEP) rmSync(dir, { recursive: true }); else console.log(dir);
