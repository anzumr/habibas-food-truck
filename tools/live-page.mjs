// The live 3D opening on a bare page: what the videos and stills are captured from. Returns a file:// URL.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
export async function livePage() {
  const js = (await build({ stdin: { contents: `import { startLive } from './src/hero-live.js'; startLive(document.querySelector('.hero'));`, resolveDir: root }, bundle: true, minify: true, format: 'iife', target: 'es2020', write: false })).outputFiles[0].text, f = (n) => `data:font/woff2;base64,${readFileSync(`${root}assets/${n}.woff2`).toString('base64')}`;
  const css = readFileSync(root + 'src/site/site.css', 'utf8').replace('__LALEZAR__', f('lalezar-latin')).replace('__LALEZAR_AR__', f('lalezar-arabic')).replace('__OVERPASS__', 'data:,');
  mkdirSync(root + 'dist/dev', { recursive: true }); writeFileSync(root + 'dist/dev/live.html', `<!doctype html><meta charset="utf-8"><style>${css}</style><section class="hero"></section><script>${js.replaceAll('</script', '<\\/script')}</script>`); return `file://${root}dist/dev/live.html`;
}
if (process.argv[1]?.endsWith('live-page.mjs')) console.log(await livePage());
