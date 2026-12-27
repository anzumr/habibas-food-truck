import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pretty, status } from '../src/site/hours.js';
import { jsonLd, mapsUrl, money, ordering, page, phonePretty } from '../src/site/page.js';

const c = JSON.parse(readFileSync(new URL('../content/site.json', import.meta.url), 'utf8')), at = (iso) => new Date(iso), H = c.hours;

test('open and closed follow New York time, past midnight and across the clock change', () => {
  assert.equal(status(H, at('2026-12-27T17:00:00Z')).open, true);   // noon EST
  assert.equal(status(H, at('2026-12-27T08:59:00Z')).label, 'Open now, until 4 am'); // 3:59 am
  assert.equal(status(H, at('2026-12-27T09:00:00Z')).open, false);  // 4:00 am, closed
  assert.equal(status(H, at('2026-12-27T15:59:00Z')).open, false);  // 10:59 am
  assert.equal(status(H, at('2026-07-01T15:00:00Z')).open, true);   // 11:00 am EDT
  assert.equal(status(H, at('2026-07-01T08:00:00Z')).label, 'Closed now, opens at 11 am');
  assert.equal(status({ ...H, open: '09:00', close: '17:00' }, at('2026-12-27T23:00:00Z')).open, false);
  assert.equal(pretty('00:15'), '12:15 am'); assert.equal(pretty('12:00'), '12 pm');
});
test('menu data is sane: real prices, no duplicates', () => {
  const names = c.menu.flatMap((s) => s.items.map(([n]) => n)); assert.equal(new Set(names).size, names.length);
  for (const [n, p] of c.menu.flatMap((s) => s.items)) assert.ok(typeof p === 'number' && p > 0 && p < 100, `${n}: ${p}`);
  assert.equal(money(1.5), '$1.50'); assert.equal(money(11), '$11');
});
test('contact details are usable', () => {
  assert.match(c.phone, /^\+1\d{10}$/); assert.equal(phonePretty(c.phone), '917-391-4145');
  for (const u of [...Object.values(c.social), ...ordering(c).map((o) => o.url)]) assert.equal(new URL(u).protocol, 'https:');
  assert.deepEqual(c.locations.map((l) => decodeURIComponent(mapsUrl(l).split('destination=')[1])), ['31-80 Steinway St, Astoria, NY 11103', '46-01 Queens Blvd, Sunnyside, NY 11104']);
});
test('page: one h1, every item and price present, valid structured data, no leftovers', () => {
  const h = page(c, (f) => f, {}); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h, /undefined|NaN|__[A-Z]+__|\[object/);
  for (const [n, p] of c.menu.flatMap((s) => s.items)) assert.ok(h.includes(`<span>${n.replace('&', '&amp;')}</span>`) && h.includes(`<b>${money(p)}</b>`), n);
  const ld = JSON.parse(h.match(/ld\+json">(.*?)<\/script>/s)[1]); assert.deepEqual(ld, JSON.parse(JSON.stringify(jsonLd(c)))); assert.equal(ld['@graph'].length, c.locations.length); assert.equal(ld['@graph'][0].hasMenu.hasMenuSection.length, c.menu.length);
  for (const id of h.matchAll(/href="#([\w-]+)"/g)) assert.ok(h.includes(`id="${id[1]}"`), `broken anchor #${id[1]}`);
});
test('content cannot inject markup', () => { const h = page({ ...c, name: '<img src=x onerror=1>' }, (f) => f, {}); assert.ok(!h.includes('<img src=x')); });
test('an ordering service without a link gets no button, and with one it does', () => {
  const mk = (url) => page({ ...c, order: [{ name: 'Toast', url }] }, (f) => f, {}); assert.ok(!mk('').includes('>Toast</a>')); assert.ok(mk('https://example.com/t').includes('href="https://example.com/t">Toast</a>'));
});
test('links carry no tracking or session tokens', () => {
  for (const u of [...Object.values(c.social), ...c.order.map((o) => o.url).filter(Boolean)]) assert.deepEqual([...new URL(u).searchParams.keys()].filter((k) => /token|utm_|gclid|fbclid|rwg/i.test(k)), [], u);
});
