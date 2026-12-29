// Renders the opening to video, one framing at a time: node tools/opening.mjs wide|tall|mid [workers] [from-to | patch:from-to]
// from-to renders a trial clip of those seconds; patch:from-to re-renders only them and splices them into the existing story.
// Writes assets/video/<framing>-story.mp4 (60 fps, once), -tail.mp4 (30 fps, loops), -start.webp and -end.webp.
import { chromium } from './browser.mjs';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { livePage } from './live-page.mjs';
import { BEAT, LOOP } from '../src/story.js';
const root = new URL('..', import.meta.url).pathname;
export const SIZES = { wide: [1920, 1010], tall: [810, 1500], mid: [1080, 1296] };
const [kind, workers = 4, span = ''] = process.argv.slice(2), patch = span.startsWith('patch:') && span.slice(6), trial = !patch && span, [w, h] = SIZES[kind], url = await livePage(), dir = mkdtempSync(tmpdir() + '/op'), out = `${root}assets/video/${kind}`;
mkdirSync(dir + '/story'); mkdirSync(dir + '/tail');
let jobs = [...Array.from({ length: Math.round(LOOP.from * 60) }, (_, i) => ['story', i, i / 60]), ...Array.from({ length: LOOP.len * 30 }, (_, i) => ['tail', i, LOOP.from + i / 30])];
if (trial) { const [a, b] = trial.split('-').map(Number); jobs = jobs.filter((j) => j[0] === 'story' && j[2] >= a && j[2] < b).map((j, i) => ['story', i, j[2]]); }
if (patch) { const [a, b] = patch.split('-').map(Number); jobs = jobs.filter((j) => j[0] === 'story' && j[2] >= a && j[2] < b); execFileSync('ffmpeg', ['-loglevel', 'error', '-i', `${out}-story.mp4`, '-vf', 'scale=in_color_matrix=bt709:in_range=tv:out_color_matrix=bt601:out_range=full,format=yuvj444p', '-q:v', '1', '-start_number', '0', `${dir}/story/%05d.jpg`]); }
const total = jobs.length; let done = 0; const t0 = Date.now();
await Promise.all(Array.from({ length: +workers }, async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: w, height: h } });
  await p.goto(url + '?t=0'); await p.waitForSelector('.hero.ready', { timeout: 180000 });
  // Drive the tagline's entrance from story time so it lands on exact frames
  await p.addStyleTag({ content: '.hero-copy{transition:none!important}.told .hero-copy *{animation-play-state:paused!important;animation-delay:calc(var(--d,0s) - var(--at,0s))!important}.told .hero-copy span{--d:.16s}' });
  for (let j; (j = jobs.shift());) { const [part, i, t] = j; await p.evaluate(([t, a]) => { document.querySelector('.hero').style.setProperty('--at', Math.max(0, t - a) + 's'); __hero.seek(t); }, [t, BEAT.writeEnd - 0.15]); await p.screenshot({ path: `${dir}/${part}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 95 }); if (++done % 100 === 0) console.log(kind, done, '/', total, Math.round((Date.now() - t0) / 1000) + 's'); }
  await b.close();
}));
// Capped bitrate: the run at the start is the busiest part, and it plays while the page is still loading
const CAP = { wide: [1600, 3400, 1800], tall: [810, 2100, 900], mid: [960, 2300, 1000] }[kind];
const enc = (part, fps, crf) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/${part}/%05d.jpg`, '-vf', 'scale=in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p,scale=' + CAP[0] + ':-2', '-maxrate', CAP[part === 'story' ? 1 : 2] + 'k', '-bufsize', CAP[part === 'story' ? 1 : 2] * 1.35 + 'k', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', String(crf), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', '-an', trial ? `${dir}-trial.mp4` : `${out}-${part}.mp4`]);
enc('story', 60, 27); if (trial) console.log(`${dir}-trial.mp4`); else if (patch) console.log('patched', total, 'frames');
else { enc('tail', 30, 27); execFileSync('convert', [`${dir}/story/00000.jpg`, '-resize', CAP[0] + 'x', '-quality', '70', `${out}-start.webp`]); execFileSync('convert', [`${dir}/tail/00000.jpg`, '-resize', CAP[0] + 'x', '-quality', '70', `${out}-end.webp`]); }
rmSync(dir, { recursive: true }); console.log(kind, 'done in', Math.round((Date.now() - t0) / 1000) + 's');
