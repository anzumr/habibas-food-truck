// Section screenshots of the hosted build: node tools/shots.mjs <outdir> <WxH> [scale]
import { chromium } from './browser.mjs';
import { serve } from './serve.mjs';
const [dir, size, scale = 1] = process.argv.slice(2), [w, h] = size.split('x').map(Number), s = await serve();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: +scale, hasTouch: w < 800 }), p = await c.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GPU stall/.test(m.text()) && console.log(m.type(), m.text().slice(0, 200))); p.on('requestfailed', (r) => console.log('FAILED', r.url()));
await p.goto(s.url); await p.waitForLoadState('load'); await p.evaluate(() => { document.querySelector('video').currentTime = 12.6; }); await p.waitForTimeout(1500); await p.screenshot({ path: `${dir}/s_${w}_hero.png` });
for (const [n, sel] of [['menu', '.led'], ['sauce', '#sauce'], ['find', '#find']]) {
  await p.evaluate((q) => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector(q).scrollIntoView(); }, sel); await p.waitForTimeout(500);
  if (n === 'sauce') { await p.waitForSelector('.sauce.ready', { timeout: 60000 }); await p.click('[data-pour]'); await p.waitForTimeout(6500); await p.evaluate(() => document.querySelector('#sauce').scrollIntoView()); await p.waitForTimeout(400); console.log('beads', await p.evaluate(() => __sauce.beads)); await p.screenshot({ path: `${dir}/s_${w}_${n}.png` }); continue; }
  await p.waitForTimeout(500); const el = await p.$(n === 'menu' ? '#menu' : '#find'), bx = await el.boundingBox(); await p.screenshot({ path: `${dir}/s_${w}_${n}.png`, clip: { x: 0, y: bx.y + await p.evaluate(() => scrollY) - (n === 'menu' ? 90 : 0), width: w, height: Math.min(bx.height + (n === 'menu' ? 90 : 130), 4200) }, fullPage: true });
}
console.log(w, 'overflow-x', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)); await b.close(); s.close();
