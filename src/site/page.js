/** Turns content/site.json into the page. The only place that knows the markup. */
import { pretty } from './hours.js';
import { logo } from './logo.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const money = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const mapsUrl = (l) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${l.street}, ${l.city}, ${l.state} ${l.zip}`)}`;
export const phonePretty = (p) => p.replace(/^\+1(\d{3})(\d{3})(\d{4})$/, '$1-$2-$3');
/** Only services with a real link get a button. */
export const ordering = (c) => c.order.filter((o) => o.url);

export function jsonLd(c) {
  const menu = { '@type': 'Menu', '@id': '#menu', hasMenuSection: c.menu.map((s) => ({ '@type': 'MenuSection', name: s.title, hasMenuItem: s.items.map(([n, p]) => ({ '@type': 'MenuItem', name: n, offers: { '@type': 'Offer', price: p.toFixed(2), priceCurrency: 'USD' } })) })) };
  return { '@context': 'https://schema.org', '@graph': c.locations.map((l, i) => ({ '@type': 'FoodEstablishment', '@id': `#${l.id}`, name: c.name, description: c.description, ...(c.url ? { url: c.url } : {}), telephone: c.phone, servesCuisine: ['Halal', 'Egyptian', 'Middle Eastern'], priceRange: '$', paymentAccepted: c.payment.join(', '),
    address: { '@type': 'PostalAddress', streetAddress: l.street, addressLocality: l.city, addressRegion: l.state, postalCode: l.zip, addressCountry: 'US' },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: c.hours.open, closes: c.hours.close }],
    sameAs: [...Object.values(c.social), ...ordering(c).map((o) => o.url)], hasMenu: i ? { '@id': '#menu' } : menu })) };
}
const group = (g, a) => `<section class="group g-${g.id}" aria-labelledby="m-${g.id}">${g.photo ? `<img class="bowl" src="${a(`photos/${g.photo}.webp`)}" alt="${esc(g.alt)}" width="480" height="480" loading="lazy" decoding="async">` : ''}<h3 id="m-${g.id}">${esc(g.title)}</h3><ul>${g.items.map(([n, p]) => `<li><span>${esc(n)}</span><i aria-hidden="true"></i><b>${money(p)}</b></li>`).join('')}</ul></section>`;

/** a(path) resolves an asset to a URL (or a data URI in the single-file build). */
export function page(c, a, { head = '', script = '', css = '', boot = '' }) {
  const hrs = `${pretty(c.hours.open)} to ${pretty(c.hours.close)}`, tel = `tel:${c.phone}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(c.name)} | Halal food trucks in Astoria and Sunnyside, Queens</title>
<meta name="description" content="${esc(c.description)}">
<meta name="theme-color" content="#173a80">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(c.name)}"><meta property="og:description" content="${esc(c.description)}">${c.url ? `<meta property="og:url" content="${esc(c.url)}"><meta property="og:image" content="${esc(c.url.replace(/\/$/, ''))}/og.jpg"><link rel="canonical" href="${esc(c.url)}">` : ''}
<link rel="icon" href="${a('favicon.svg')}" type="image/svg+xml">
${head}
<style>${css}</style>
<script type="application/ld+json">${JSON.stringify(jsonLd(c)).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#menu">Skip to the menu</a>
<header class="bar" data-bar>
  <a class="home" href="#top" aria-label="${esc(c.shortName)}, back to top">${logo()}</a>
  <nav aria-label="Main"><a href="#menu">Menu</a><a href="#sauce">Green sauce</a><a href="#find">Find us</a></nav>
  <a class="btn small" href="#order">Order</a>
  <span class="roll" data-roll aria-hidden="true"><img src="${a('img/ball.webp')}" alt="" width="60" height="60"></span>
</header>
<main id="top">
<section class="hero" aria-label="Welcome">
  <h1 class="sr">Habiba's Best of the Best halal food truck</h1>
  <video muted playsinline preload="auto" aria-label="3D cartoon: a curly-haired, bearded footballer in a red number 11 kit dribbles down Steinway Street, leaps a fire hydrant, pulls up at the big red Habiba's truck, collects a platter of chicken over rice, and spreads his arms wide while Habiba's is written across the evening sky in red."></video><video muted playsinline loop preload="none" aria-hidden="true" tabindex="-1"></video>
  ${boot}
  <div class="hero-go"><a class="btn" href="#menu">See the menu</a><a class="btn ghost" href="#find">Find a truck</a></div>
  <div class="controls">
    <button type="button" data-replay aria-label="Replay animation"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3a7 7 0 1 0 7 7h-2.6A4.4 4.4 0 1 1 10 5.6V9l6-4.6L10 0z"/></svg></button>
    <button type="button" data-play data-state="playing" aria-label="Pause animation"><svg class="i-play" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5v15l13-7.5z"/></svg><svg class="i-pause" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3h4.4v14H4zM11.6 3H16v14h-4.4z"/></svg></button>
  </div>
</section>
<div class="led" data-led data-text="${esc(c.ticker.join('  ★  ') + '  ★  ')}" aria-hidden="true"></div>
<section class="menu" id="menu" aria-labelledby="menu-h">
  <div class="wrap">
    <h2 class="sr" id="menu-h">Menu</h2>
    ${group(c.menu[0], a)}
    <img class="him" src="${a('img/stand.webp')}" alt="" width="975" height="991" loading="lazy" decoding="async">
    <div class="rest">${group(c.menu[1], a)}${group(c.menu[2], a)}${group(c.menu[3], a)}${group(c.menu[4], a)}</div>
    <p class="note">These are the prices at the truck. Delivery apps charge more.</p>
  </div>
</section>
<section class="sauce" id="sauce" aria-labelledby="sauce-h" data-sauce>
  <div class="say">
    <h2 id="sauce-h">Get the green sauce</h2>
    <p>White, red or green, you pick. Press and hold on the plate to pour your own.</p>
    <fieldset><legend class="sr">Sauce</legend>
      <label class="s-green"><input type="radio" name="sauce" value="green" checked><span>Green</span></label>
      <label class="s-white"><input type="radio" name="sauce" value="white"><span>White</span></label>
      <label class="s-red"><input type="radio" name="sauce" value="red"><span>Red</span></label>
    </fieldset>
    <div class="acts"><button type="button" class="btn" data-pour>Pour it for me</button><button type="button" class="btn ghost" data-clean>New plate</button></div>
  </div>
  <div class="plate"><div class="stage"><img src="${a('sauce/base.webp')}" alt="He leans over a platter of chicken over rice on the truck's counter, waiting for the sauce." width="1400" height="1030" loading="lazy" decoding="async"><canvas aria-hidden="true" data-base="${a('sauce/base.webp')}" data-looks="${a('sauce/looks.webp')}" data-front="${a('sauce/front.webp')}" data-bottles="${a('sauce/bottles.webp')}"></canvas></div></div>
  <svg class="drips" viewBox="0 0 1440 150" preserveAspectRatio="none" aria-hidden="true"><path d="${dripPath()}"/></svg>
</section>
<section class="find" id="find" aria-labelledby="find-h">
  <div class="wrap">
    <h2 id="find-h">Two trucks. Open till ${pretty(c.hours.close)}.</h2>
    <div class="spots">${c.locations.map((l) => `
      <article class="spot"><h3 class="sign">${l.signs.map((x) => `<span>${esc(x)}</span>`).join(' ')}</h3>
        <div><p class="addr">${esc(l.street)}<br>${esc(l.city)}, ${esc(l.state)} ${esc(l.zip)}</p><p>Subway: ${esc(l.subway)}</p><a class="btn" href="${esc(mapsUrl(l))}">Directions to ${esc(l.city)}</a></div></article>`).join('')}
    </div>
    <div class="deal" id="order">
      <div class="hours"><p><strong data-hours data-spec="${esc(JSON.stringify(c.hours))}">Open every day</strong></p><p>Every day, ${hrs}.<br>Cash and card.</p><a class="btn ghost" href="${tel}">Call ${phonePretty(c.phone)}</a></div>
      <div class="order"><h3>Delivery and pickup</h3><p class="acts">${ordering(c).map((o) => `<a class="btn" href="${esc(o.url)}">${esc(o.name)}</a>`).join('')}</p><p class="score"><b>${c.rating.score}</b> <span>stars from ${esc(c.rating.count)} ratings on ${esc(c.rating.source)}</span></p></div>
    </div>
  </div>
  <div class="kerb" aria-hidden="true"><img class="runner" src="${a('img/run.webp')}" alt="" width="687" height="902" loading="lazy" decoding="async"><img class="truck" src="${a('img/truck.webp')}" alt="" width="2080" height="1048" loading="lazy" decoding="async"></div>
</section>
</main>
<footer><div class="wrap">${logo()}<p class="arabic" lang="ar" dir="rtl">حبيبة</p><p>${Object.entries(c.social).map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join(' ')} <a href="${tel}">${phonePretty(c.phone)}</a></p></div></footer>
${script}
</body>
</html>`;
}
/** Green sauce running down into the next section. */
function dripPath() {
  const n = 15, w = 1440 / n; let d = 'M0 0H1440V26';
  for (let i = n - 1; i >= 0; i--) { const x = i * w, q = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, l = 30 + q * 74, a = x + w * 0.8, b = x + w * 0.2; d += `C${(x + w * 0.9).toFixed(0)} 24 ${a.toFixed(0)} 32 ${a.toFixed(0)} 50V${(l + 6).toFixed(0)}C${a.toFixed(0)} ${(l + 40 > 148 ? 148 : l + 40).toFixed(0)} ${b.toFixed(0)} ${(l + 40 > 148 ? 148 : l + 40).toFixed(0)} ${b.toFixed(0)} ${(l + 6).toFixed(0)}V50C${b.toFixed(0)} 32 ${(x + w * 0.1).toFixed(0)} 24 ${x.toFixed(0)} 26`; }
  return d + 'Z';
}
