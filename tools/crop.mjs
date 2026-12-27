// One frame, any crop, at 2x: node tools/crop.mjs out.png t WxH x,y,w,h
import { chromium } from './browser.mjs';
import { livePage } from './live-page.mjs';
const [out, t, size, crop, scale = 2] = process.argv.slice(2), [w, h] = size.split('x').map(Number), [x, y, cw, ch] = crop.split(',').map(Number);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +scale }), p = await c.newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() !== 'log' && !/GPU stall/.test(m.text()) && console.log(m.text().slice(0, 400)));
const a = Date.now(); await p.goto((await livePage()) + '?t=' + t); await p.waitForSelector('.hero.ready', { timeout: 120000 }); console.log('ready', Date.now() - a, 'ms', JSON.stringify(await p.evaluate(() => { const i = __hero.stage.r.info; __hero.stage.r.info.autoReset = false; i.reset(); __hero.stage.draw(__hero.t); return { calls: i.render.calls, tris: i.render.triangles, tex: i.memory.textures }; })));
await p.waitForTimeout(1500); await p.screenshot({ path: out, clip: { x, y, width: cw, height: ch } }); await b.close();
