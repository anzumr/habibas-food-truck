import { startHero } from '../hero.js';
import { status } from './hours.js';
const $ = (s, r = document) => r.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)');

const hero = $('.hero'); startHero(hero);

// The 3D sauce scene is the only heavy script, so it waits until it is nearly on screen.
const sauce = $('[data-sauce]');
new IntersectionObserver(([e], io) => {
  if (!e.isIntersecting) return; io.disconnect();
  import('../sauce-bar.js').then((m) => m.startSauceBar(sauce)).catch((err) => { console.warn('Sauce scene unavailable:', err); sauce.classList.add('flat'); $('.say p', sauce).textContent = 'White, red or green, you pick.'; });
}, { rootMargin: '700px 0px' }).observe(sauce);

// Open or closed, by the truck's clock rather than the visitor's
const h = $('[data-hours]'), tell = () => { h.textContent = status(JSON.parse(h.dataset.spec)).label; }; tell(); setInterval(tell, 60e3);

// Header appears after the opening; the ball rolls along it with the scroll
const bar = $('[data-bar]'), ball = $('[data-roll]'), led = $('[data-led]');
new IntersectionObserver(([e]) => bar.classList.toggle('on', !e.isIntersecting), { rootMargin: '-80px 0px 0px' }).observe(hero);
let queued = false;
const roll = () => {
  queued = false; const max = document.documentElement.scrollHeight - innerHeight, k = max > 0 ? Math.min(1, scrollY / max) : 0, x = k * (innerWidth - 26);
  ball.style.transform = `translateX(${x}px) rotate(${x / 13}rad)`; if (!calm.matches) led.style.backgroundPositionX = `${-Math.round(scrollY * 0.9 / 5) * 5}px`;
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(roll); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); roll();

// The light-up sign, drawn dot by dot from its text
document.fonts.load('20px Lalezar').catch(() => {}).then(() => {
  const text = led.dataset.text.toUpperCase(), rows = 18, d = 6, p = document.createElement('canvas').getContext('2d'), font = 'bold 19px Georgia, "Times New Roman", serif'; p.font = font;
  const cols = Math.ceil(p.measureText(text).width); p.canvas.width = cols; p.canvas.height = rows; p.font = font; p.textBaseline = 'middle'; p.fillStyle = '#fff'; p.fillText(text, 0, rows / 2 + 1);
  const px = p.getImageData(0, 0, cols, rows).data, c = document.createElement('canvas'); c.width = cols * d; c.height = rows * d; const o = c.getContext('2d');
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) { const on = px[(y * cols + x) * 4 + 3] > 105; o.fillStyle = on ? `hsl(${(x * 2.1 + y * 3) % 360} 100% 62%)` : '#21121b'; o.beginPath(); o.arc((x + .5) * d, (y + .5) * d, on ? d * .46 : d * .22, 0, 7); o.fill(); }
  c.toBlob((b) => { led.style.backgroundImage = `url(${URL.createObjectURL(b)})`; });
});
