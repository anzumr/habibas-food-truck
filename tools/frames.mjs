// Filmstrip of the built page: node tools/frames.mjs <out.png> <WxH> <cols> <thumbW> t1 t2 ...
import { chromium } from './browser.mjs';
import { livePage } from './live-page.mjs';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
const root = new URL('..', import.meta.url).pathname;
const [out, size, cols, tw, ...ts] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const dir = mkdtempSync(tmpdir() + '/f'), br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), pg = await br.newPage({ viewport: { width: w, height: h } });
pg.on('pageerror', (e) => console.log('PAGE ERROR', e.message)); pg.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
await pg.goto((await livePage()) + '?t=0'); await pg.waitForSelector('.hero.ready', { timeout: 120000 });
const files = [];
for (const [i, t] of ts.entries()) { await pg.evaluate((v) => __hero.seek(v), +t); if (+t > 10.4) await pg.waitForTimeout(1500); const p = `${dir}/${String(i).padStart(3, '0')}.png`; await pg.screenshot({ path: p }); files.push(p); }
await br.close();
execFileSync('montage', [...files.flatMap((f, i) => ['-label', ts[i], f]), '-tile', `${cols}x`, '-geometry', `${tw}x+4+4`, out]); rmSync(dir, { recursive: true });
