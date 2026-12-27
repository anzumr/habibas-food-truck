// Records a scroll through the phone version: node tools/phone.mjs out.mp4 [WxH]
import { chromium } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { serve } from './serve.mjs';
const [out, size = '390x760'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), s = await serve(), dir = mkdtempSync(tmpdir() + '/ph'), FPS = 30;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); let n = 0;
const snap = async () => p.screenshot({ path: `${dir}/${String(n++).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 }), ease = (t) => t * t * (3 - 2 * t);
await p.goto(s.url); await p.waitForLoadState('load'); await p.click('[data-play]');
const seek = (t) => p.evaluate((t) => new Promise((f) => { const v = document.querySelector('video'); v.onseeked = () => requestAnimationFrame(f); v.currentTime = t; }), t);
for (let i = 0; i < 12.6 * FPS; i += 1) { await seek(i / FPS + 0.001); await snap(); }
await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); });
const y = () => p.evaluate(() => scrollY), top = (q) => p.evaluate((q) => document.querySelector(q).getBoundingClientRect().top + scrollY - 61, q);
const go = async (to, secs) => { const a = await y(); for (let i = 1; i <= secs * FPS; i++) { await p.evaluate((v) => scrollTo(0, v), a + (to - a) * ease(i / (secs * FPS))); await snap(); } }, hold = async (secs) => { for (let i = 0; i < secs * FPS; i++) await snap(); };
await go(await top('.led'), 1.1); await hold(1); await go(await top('.g-gyros') - 40, 1.6); await hold(0.8); await go(await top('#sauce'), 1.8); await p.waitForSelector('.sauce.ready', { timeout: 60000 });
await p.evaluate(() => __sauce.manual()); await p.evaluate(() => document.querySelector('[data-pour]').click()); for (let i = 0; i < 3.6 * FPS; i++) { await p.evaluate((d) => __sauce.step(d), 1 / FPS); await snap(); }
await go(await top('#find') + 60, 1.6); await hold(0.9); await go(await top('#order') - 40, 1.6); await hold(1); await go(1e5, 1.4); await hold(1);
await b.close(); s.close(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%05d.jpg`, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-crf', '22', '-preset', 'fast', '-movflags', '+faststart', out]); rmSync(dir, { recursive: true }); console.log(n, 'frames');
