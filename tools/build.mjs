// Two outputs from one source:
//   dist/site/               multi-file, hashed names, for hosting
//   dist/habibas-demo.html   everything in one file, works offline
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { page } from '../src/site/page.js';
import { favicon } from '../src/site/logo.js';
import { bootScript } from '../src/site/boot.js';
const root = new URL('..', import.meta.url).pathname, site = root + 'dist/site/', content = JSON.parse(readFileSync(root + 'content/site.json', 'utf8'));
const FILES = { 'favicon.svg': null, 'img/stand.webp': 1, 'img/run.webp': 1, 'img/truck.webp': 1, 'img/ball.webp': 1, 'sauce/base.webp': 1, 'sauce/looks.webp': 1, 'sauce/front.webp': 1, 'sauce/bottles.webp': 1, 'photos/rice.webp': 1, 'photos/gyro.webp': 1, 'photos/salad.webp': 1, 'lalezar-latin.woff2': 1, 'lalezar-arabic.woff2': 1, 'overpass-latin.woff2': 1 };
const KINDS = ['wide', 'mid', 'tall'].filter((k) => existsSync(`${root}assets/video/${k}-end.webp`)); if (!KINDS.length) throw new Error('No opening videos. Run: node tools/opening.mjs wide (and tall, mid)');
for (const k of KINDS) for (const f of ['story.mp4', 'tail.mp4', 'start.webp', 'end.webp']) FILES[`video/${k}-${f}`] = 1;
const TYPE = { '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' };
const bytes = (f) => (f === 'favicon.svg' ? Buffer.from(favicon()) : readFileSync(`${root}assets/${f}`));
const cssFor = (a) => readFileSync(root + 'src/site/site.css', 'utf8').replace('__LALEZAR__', () => a('lalezar-latin.woff2')).replace('__LALEZAR_AR__', () => a('lalezar-arabic.woff2')).replace('__OVERPASS__', () => a('overpass-latin.woff2'));
const opts = { entryPoints: [root + 'src/site/site.js'], bundle: true, minify: true, target: 'es2020', legalComments: 'none' };
const small = async (css) => (await build({ stdin: { contents: css, loader: 'css' }, minify: true, write: false })).outputFiles[0].text;

// Hosted site
rmSync(site, { recursive: true, force: true }); mkdirSync(site + 'a', { recursive: true });
const url = {}; for (const f of Object.keys(FILES)) { const b = bytes(f), e = extname(f), n = `a/${f.split('/').pop().replace(e, '')}.${createHash('sha256').update(b).digest('hex').slice(0, 8)}${e}`; writeFileSync(site + n, b); url[f] = n; }
const js = await build({ ...opts, format: 'esm', splitting: true, outdir: site + 'a', entryNames: '[name].[hash]', chunkNames: '[name].[hash]', metafile: true });
const entry = Object.entries(js.metafile.outputs).find(([, o]) => o.entryPoint?.endsWith('site.js'))[0].split('/').pop();
const abs = (f) => url[f] ?? (() => { throw new Error('Unknown asset ' + f); })();
const RATIO = { tall: '(max-aspect-ratio: 65/100)', mid: '(min-aspect-ratio: 66/100) and (max-aspect-ratio: 101/100)', wide: '(min-aspect-ratio: 102/100)' }, map = Object.fromEntries(KINDS.map((k) => [k, { story: abs(`video/${k}-story.mp4`), tail: abs(`video/${k}-tail.mp4`), start: abs(`video/${k}-start.webp`), end: abs(`video/${k}-end.webp`) }]));
writeFileSync(site + 'index.html', page(content, abs, { boot: bootScript(map), css: await small(cssFor(abs)), head: ['lalezar-latin.woff2', 'overpass-latin.woff2'].map((f) => `<link rel="preload" href="${abs(f)}" as="font" type="font/woff2" crossorigin>`).join('') + KINDS.map((k) => `<link rel="preload" as="image" href="${map[k].start}" media="${RATIO[k]}" fetchpriority="high">`).join(''), script: `<script type="module" src="a/${entry}"></script>` }));
if (existsSync(root + 'assets/og.jpg')) copyFileSync(root + 'assets/og.jpg', site + 'og.jpg');

if (process.argv.includes('--site')) { console.log('dist/site built,', Object.keys(url).length, 'assets'); process.exit(0); }

// Single file. The clips are re-encoded lighter here, because the whole thing is read in one go.
const lite = root + 'dist/dev/lite/'; mkdirSync(lite, { recursive: true });
const SMALL = { wide: '1440:-2', tall: '640:-2', mid: '864:-2' }, clip = (k, p) => { const src = `${root}assets/video/${k}-${p}.mp4`, out = `${lite}${k}-${p}.mp4`; if (!existsSync(out) || statSync(out).mtimeMs < statSync(src).mtimeMs) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-vf', `scale=${SMALL[k]},fps=30`, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out]); return readFileSync(out).toString('base64'); };
const data = (f) => `data:${TYPE[extname(f)]};base64,${bytes(f).toString('base64')}`, one = await build({ ...opts, format: 'iife', write: false });
const packed = KINDS.flatMap((k) => ['story', 'tail'].map((p) => `<script type="text/plain" data-clip="${k}-${p}">${clip(k, p)}</script>`)).join('') + `<script>__opening.media=function(k,p){var e=document.querySelector('[data-clip="'+k+'-'+p+'"]');if(!e.u){var s=atob(e.textContent),n=s.length,b=new Uint8Array(n);while(n--)b[n]=s.charCodeAt(n);e.u=URL.createObjectURL(new Blob([b],{type:'video/mp4'}))}return e.u};__opening.go()</script>`;
writeFileSync(root + 'dist/habibas-demo.html', page(content, data, { boot: bootScript(Object.fromEntries(KINDS.map((k) => [k, { start: data(`video/${k}-start.webp`), end: data(`video/${k}-end.webp`) }])), false) + packed, css: await small(cssFor(data)), script: `<script>${one.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script>` }));
const kb = (f) => (readFileSync(f).length / 1024).toFixed(0) + ' kB';
console.log('site/index.html', kb(site + 'index.html'), '| scripts', Object.entries(js.metafile.outputs).map(([k, o]) => `${k.split('/').pop().split('.')[0]} ${(o.bytes / 1024).toFixed(0)}`).join(', '), '| demo', kb(root + 'dist/habibas-demo.html'));
