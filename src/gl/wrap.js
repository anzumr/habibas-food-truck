/** The printed vinyl on the truck, painted to canvas. Units match the truck: x from the tail bumper, y up is negative. */
import { TAU, hash, lerp } from '../util.js';
const FONT = 'Lalezar', P = (d) => new Path2D(d);
const rr = (x, y, w, h, r = 4) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const circ = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; };
const text = (c, s, x, y, size, fill, align = 'center') => { c.font = `${size}px ${FONT}`; c.textAlign = align; c.fillStyle = fill; c.fillText(s, x, y); };
const lg = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const rg = (c, x, y, r0, r1, ...s) => { const g = c.createRadialGradient(x - r1 * 0.3, y - r1 * 0.35, r0, x, y, r1); s.forEach(([o, k]) => g.addColorStop(o, k)); return g; };
const shadow = (c, b, a = 0.45, dy = 5) => { c.shadowColor = `rgba(30,0,6,${a})`; c.shadowBlur = b; c.shadowOffsetY = dy; };
const noShadow = (c) => { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetY = 0; };

function doner(c, x, top, bot, wt, wb, cols, seed, n) {
  const p = P(`M${x - wt},${top + 20} Q${x - wt + 2},${top - 10} ${x},${top - 12} Q${x + wt - 2},${top - 10} ${x + wt},${top + 20} C${x + wt + 5},${lerp(top, bot, 0.4)} ${x + wb + 6},${bot - 40} ${x + wb},${bot} Q${x},${bot + 12} ${x - wb},${bot} C${x - wb - 6},${bot - 40} ${x - wt - 5},${lerp(top, bot, 0.4)} ${x - wt},${top + 20} Z`);
  c.fillStyle = lg(c, x - 5, 0, x + 5, 0, [0, '#6d7680'], [0.4, '#eef3f6'], [1, '#59626c']); c.fillRect(x - 4, top - 60, 8, bot - top + 90);
  c.save(); shadow(c, 26, 0.6, 8); c.fillStyle = cols[0]; c.fill(p); c.restore();
  c.save(); c.clip(p); c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const yy = lerp(top - 10, bot + 6, i / n) + (hash(i + seed) - 0.5) * 16, u = (hash(i * 3 + seed) - 0.5) * 2.1, xx = x + u * wt, l = 10 + hash(i * 5 + seed) * 26, h = 3 + hash(i * 7) * 6;
    c.fillStyle = 'rgba(50,14,6,.4)'; c.beginPath(); c.ellipse(xx, yy + 2.5, l / 2, h / 2 + 1, (hash(i) - 0.5) * 0.35, 0, TAU); c.fill();
    c.fillStyle = cols[1 + Math.floor(hash(i * 11) * (cols.length - 1))]; c.beginPath(); c.ellipse(xx, yy, l / 2, h / 2, (hash(i) - 0.5) * 0.35, 0, TAU); c.fill();
    if (i % 3 === 0) { c.fillStyle = 'rgba(255,240,200,.35)'; c.beginPath(); c.ellipse(xx - l * 0.1, yy - h * 0.25, l * 0.22, h * 0.16, 0, 0, TAU); c.fill(); }
  }
  c.fillStyle = lg(c, x - wt, 0, x + wt, 0, [0, 'rgba(60,8,4,.6)'], [0.25, 'rgba(255,220,160,.12)'], [0.4, 'rgba(255,235,190,.28)'], [0.65, 'rgba(120,30,10,.05)'], [1, 'rgba(40,2,2,.72)']); c.fillRect(x - wt - 10, top - 20, wt * 2 + 20, bot - top + 40);
  c.restore();
}
function tomato(c, x, y, r) {
  c.save(); shadow(c, 12); c.fillStyle = rg(c, x, y, 1, r, [0, '#ff6a48'], [0.7, '#dc2a20'], [1, '#a81414']); c.fill(circ(x, y, r)); noShadow(c);
  c.fillStyle = '#ff8a68'; c.fill(circ(x, y, r * 0.8)); c.fillStyle = '#e8402c'; c.fill(circ(x, y, r * 0.75));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + x; c.save(); c.translate(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42); c.rotate(a); c.fillStyle = '#ffb07a'; c.beginPath(); c.ellipse(0, 0, r * 0.24, r * 0.17, 0, 0, TAU); c.fill(); c.fillStyle = '#ffe2a8'; for (let q = 0; q < 3; q++) c.fillRect(-r * 0.12 + q * r * 0.1, -r * 0.05 + (q % 2) * r * 0.08, r * 0.05, r * 0.08); c.restore(); }
  c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.5, r * 0.26, r * 0.1, -0.6, 0, TAU); c.fill(); c.restore();
}
function leaf(c, x, y, s, a, i) {
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); shadow(c, 8, 0.35, 3);
  c.fillStyle = lg(c, 0, -20, 0, 20, [0, i % 2 ? '#b6e25c' : '#93cf3f'], [1, i % 3 ? '#4f9626' : '#6bb531']); c.beginPath(); for (let k = 0; k <= 40; k++) { const t = (k / 40) * TAU, r = 24 + 4 * Math.sin(t * 9 + i) + 3 * Math.sin(t * 5); c.lineTo(Math.cos(t) * r * 1.35, Math.sin(t) * r * 0.72); } c.fill(); noShadow(c);
  c.strokeStyle = 'rgba(235,255,200,.55)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-28, 0); c.quadraticCurveTo(0, -4, 28, 0); for (let k = -2; k < 3; k++) { c.moveTo(k * 9, 0); c.lineTo(k * 9 + 7, -11); c.moveTo(k * 9, 0); c.lineTo(k * 9 + 7, 10); } c.stroke(); c.restore();
}
function burger(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); shadow(c, 16, 0.5, 7);
  c.fillStyle = lg(c, 0, 22, 0, 48, [0, '#e8a552'], [1, '#a65a1c']); c.fill(P('M-60,24 L60,24 Q62,48 40,48 L-40,48 Q-62,48 -60,24 Z'));
  c.fillStyle = lg(c, 0, 6, 0, 30, [0, '#7a3a20'], [1, '#3a170c']); c.fill(rr(-64, 7, 128, 21, 10)); noShadow(c);
  for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? 'rgba(160,90,50,.6)' : 'rgba(30,8,4,.6)'; c.fill(circ(-60 + hash(i) * 120, 9 + hash(i * 3) * 17, 1 + hash(i * 5) * 2)); }
  c.fillStyle = lg(c, 0, 0, 0, 26, [0, '#ffcf3f'], [1, '#f09a10']); c.fill(P('M-68,2 L68,2 L54,11 L31,27 L10,10 L-68,11 Z'));
  for (let i = 0; i < 9; i++) leaf(c, -58 + i * 14.5, -3 + (i % 2) * 4, 0.42, hash(i), i);
  c.fillStyle = '#d5281e'; c.fill(rr(-54, -14, 108, 8, 4)); shadow(c, 10, 0.4, 4);
  c.fillStyle = rg(c, 0, -34, 4, 74, [0, '#ffd08a'], [0.45, '#e2943c'], [1, '#a2541a']); c.fill(P('M-62,-12 C-65,-62 -30,-72 0,-72 C30,-72 65,-62 62,-12 Q0,-3 -62,-12 Z')); noShadow(c);
  for (let i = 0; i < 26; i++) { const a = hash(i) * 2 - 1, b = hash(i * 3); c.save(); c.translate(a * 50, -26 - b * 38 * (1 - a * a * 0.6)); c.rotate(hash(i * 5) * 3); c.fillStyle = '#fff3d4'; c.beginPath(); c.ellipse(0, 0, 3.6, 2, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-22, -55, 22, 6, -0.25, 0, TAU); c.fill(); c.restore();
}
export function bowlPrint(c, x, y, r, kind) {
  c.save(); shadow(c, 10); c.fillStyle = '#fdfaf4'; c.fill(circ(x, y, r)); noShadow(c); c.clip(circ(x, y, r * 0.88));
  c.fillStyle = '#e9a51f'; c.fillRect(x - r, y - r, r * 2, r * 2);
  for (let i = 0; i < 160; i++) { c.save(); c.translate(x + (hash(i) - 0.5) * r * 2, y + (hash(i * 3) - 0.5) * r * 2); c.rotate(hash(i * 5) * 6); c.fillStyle = i % 3 ? '#ffd15c' : '#c97f12'; c.fillRect(-r * 0.09, -r * 0.018, r * 0.18, r * 0.04); c.restore(); }
  for (let i = 0; i < 5; i++) leaf(c, x - r * 0.5 + hash(i) * r * 0.4, y + r * (0.1 + 0.6 * hash(i * 3)), r / 52, i, i);
  const cols = { chicken: ['#e5a55a', '#c67a34', '#a85a22'], lamb: ['#8a4c2a', '#6b3319', '#a05c34'], mix: ['#e5a55a', '#7a3e20', '#c67a34'], falafel: ['#7d4722', '#64341a', '#96592c'] }[kind];
  for (let i = 0; i < (kind === 'falafel' ? 7 : 26); i++) { const px = x + (hash(i) - 0.35) * r * 1.1, py = y + (hash(i * 4) - 0.6) * r * 1.1, q = kind === 'falafel' ? r * 0.24 : r * 0.16; c.fillStyle = 'rgba(40,10,0,.4)'; c.beginPath(); c.ellipse(px, py + r * 0.04, q, q * 0.75, 0, 0, TAU); c.fill(); c.fillStyle = cols[i % 3]; c.beginPath(); c.ellipse(px, py, q, kind === 'falafel' ? q : q * 0.62, hash(i) * 3, 0, TAU); c.fill(); }
  for (const [col, w, d] of [['#fffaf0', 0.1, 0.2], ['#58d295', 0.1, 0]]) { c.strokeStyle = col; c.lineWidth = r * w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(x - r * 0.45 + i * r * 0.16, y - r * 0.2 + d * r + (i % 2 ? r * 0.3 : -r * 0.25)); c.stroke(); }
  c.restore();
}

/** @param poster optional canvas of the player for the big print */
export function paintSide(c, poster) {
  c.fillStyle = lg(c, 0, -562, 0, -82, [0, '#d5131f'], [0.5, '#c00d19'], [1, '#8f0711']); c.fillRect(-20, -600, 1440, 560);
  // Flame swooshes, tone on tone
  for (const [d, a, col] of [['M330,-80 C430,-240 380,-360 500,-560 L620,-560 C500,-380 560,-250 450,-80 Z', 0.32, '#ff3b3b'], ['M560,-80 C640,-260 600,-380 700,-560 L742,-560 C650,-380 700,-260 640,-80 Z', 0.2, '#ff5a48'], ['M760,-80 C820,-300 960,-330 950,-560 L1050,-560 C1060,-360 890,-260 860,-80 Z', 0.3, '#ff3b3b'], ['M0,-80 C90,-200 40,-420 150,-560 L0,-560 Z', 0.4, '#5f030b'], ['M1010,-80 C1100,-260 1180,-300 1150,-560 L1230,-560 C1230,-330 1130,-240 1100,-80 Z', 0.35, '#5f030b']]) { c.globalAlpha = a; c.fillStyle = col; c.fill(P(d)); } c.globalAlpha = 1;
  // Salad band
  c.save(); c.beginPath(); c.rect(424, -330, 548, 250); c.clip();
  for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) leaf(c, 424 + i * 23 + (r % 2) * 10, -178 + r * 30 - Math.sin(i * 0.33) * 20 - (i > 12 ? 16 : 0), 1.0, hash(i + r * 31) * 6, i + r);
  for (const [x, y, r] of [[468, -122, 27], [530, -142, 25], [588, -112, 26], [828, -156, 32], [898, -120, 28], [946, -176, 22]]) tomato(c, x, y, r);
  for (const [x, y, r] of [[742, -136, 40], [790, -108, 27]]) { c.save(); shadow(c, 8); c.lineWidth = 12; c.strokeStyle = '#f6ecf6'; c.stroke(circ(x, y, r)); noShadow(c); c.lineWidth = 3.4; c.strokeStyle = '#9b3f94'; c.stroke(circ(x, y, r + 5)); c.lineWidth = 1.4; c.strokeStyle = 'rgba(155,63,148,.5)'; c.stroke(circ(x, y, r - 1)); c.restore(); }
  c.restore();
  // The two spits
  doner(c, 556, -404, -156, 37, 29, ['#a52a36', '#c9414f', '#b03241', '#8c2130', '#dd7480'], 5, 420);
  for (let i = 0; i < 16; i++) { c.save(); c.translate(532 + i * 3.4, -416 - hash(i) * 13); c.rotate(hash(i) * 2 - 1); c.fillStyle = i % 2 ? '#ffc751' : '#eb9a28'; c.fill(rr(-10, -3, 20, 6, 3)); c.restore(); }
  doner(c, 650, -446, -146, 57, 42, ['#c57a38', '#e2a35c', '#cf8640', '#a55c24', '#f0c283', '#b86d2f'], 11, 620);
  for (let i = 0; i < 3; i++) { c.save(); shadow(c, 8); c.fillStyle = rg(c, 650, -466 - i * 26, 1, 16, [0, '#ff8a66'], [0.5, '#e8301f'], [1, '#97120c']); c.fill(circ(650, -466 - i * 26, 15)); c.restore(); }
  // Yellow sticker
  c.save(); shadow(c, 8); c.fillStyle = '#fff000'; c.fill(circ(500, -480, 50)); c.restore(); text(c, 'HABIBA', 500, -489, 25, '#c8141f'); text(c, 'TRUCK', 500, -469, 19, '#c8141f'); c.fillStyle = '#c8141f'; c.fill(rr(462, -463, 76, 17, 8)); text(c, 'OPEN 7 DAYS', 500, -449, 14, '#fff');
  // The poster
  const px = 736, py = -532, pw = 212, ph = 202;
  c.save(); shadow(c, 10); c.fillStyle = '#203a74'; c.fillRect(px, py, pw, ph); c.restore(); c.save(); c.beginPath(); c.rect(px, py, pw, ph); c.clip();
  c.fillStyle = lg(c, 0, py, 0, py + 140, [0, '#1d2f66'], [1, '#3d5fa8']); c.fillRect(px, py, pw, ph);
  for (let i = 0; i < 260; i++) { c.fillStyle = ['#8fa5d8', '#d0303a', '#eef0f8', '#5b78bd', '#ffd9a8'][i % 5]; c.globalAlpha = 0.16 + 0.3 * hash(i * 9); c.fill(circ(px + hash(i) * pw, py + hash(i * 2.7) * 128, 3 + hash(i * 4) * 8)); } c.globalAlpha = 1;
  c.fillStyle = lg(c, 0, py + 130, 0, py + ph, [0, '#57b03c'], [1, '#2c7a22']); c.fillRect(px, py + 132, pw, 80); c.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 4; i++) c.fillRect(px + i * 60, py + 132, 30, 80);
  if (poster) c.drawImage(poster, px + 34, py + 4, 190, 200);
  [['#ce1126', 0], ['#fff', 10], ['#111', 20]].forEach(([k, dy]) => { c.fillStyle = k; c.fillRect(px + 12, py + 12 + dy, 46, 10.4); }); c.fillStyle = '#c09300'; c.fill(circ(px + 35, py + 27, 3.6));
  c.lineJoin = 'round'; c.textAlign = 'left'; c.font = `25px ${FONT}`; c.lineWidth = 5; c.strokeStyle = '#14060a'; for (const [s, dy] of [['THE KING', 166], ['OF EGYPT', 190]]) { c.strokeText(s, px + 9, py + dy); c.fillStyle = '#fff000'; c.fillText(s, px + 9, py + dy); }
  c.restore();
  // B&B sign
  c.save(); shadow(c, 10); c.fillStyle = '#2a0c14'; c.fill(rr(744, -318, 196, 92, 4)); c.restore(); c.lineWidth = 3; c.strokeStyle = '#8d7a80'; c.stroke(rr(749, -313, 186, 82, 3));
  text(c, 'B&B', 842, -262, 58, lg(c, 0, -300, 0, -262, [0, '#ffd94a'], [1, '#f0a30c'])); text(c, 'Best of the Best', 842, -238, 25, '#fff');
  // Door
  c.lineWidth = 4; c.strokeStyle = 'rgba(50,0,6,.7)'; c.stroke(rr(980, -536, 172, 448, 8)); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,150,150,.4)'; c.stroke(rr(983, -533, 166, 442, 7));
  c.fillStyle = '#fff'; c.fill(circ(1014, -498, 25)); c.lineWidth = 2.4; c.strokeStyle = '#1c5fa8'; c.stroke(circ(1014, -498, 21)); text(c, 'حلال', 1014, -495, 21, '#1c5fa8'); text(c, 'HALAL', 1014, -483, 10, '#1c5fa8'); text(c, 'HALAL', 1047, -484, 38, '#fff', 'left');
  text(c, 'HABIBA B&B', 1066, -286, 28, '#fff000'); burger(c, 1066, -190, 1.02);
  // Rivets and seams
  c.fillStyle = 'rgba(255,190,190,.4)'; for (let x = 12; x < 1130; x += 26) for (const y of [-551, -96]) c.fill(circ(x, y, 1.8)); for (const x of [414, 722, 966]) { c.fillStyle = 'rgba(50,0,6,.4)'; c.fillRect(x, -560, 2, 480); c.fillStyle = 'rgba(255,160,160,.22)'; c.fillRect(x + 2, -560, 1.4, 480); }
}
export function paintSign(c) {
  c.fillStyle = lg(c, 0, 0, 0, 104, [0, '#b30f1a'], [1, '#6e0610']); c.fillRect(0, 0, 1130, 104); c.fillStyle = '#070307'; c.fill(rr(12, 8, 806, 88, 4));
  [['chicken', 'CHICKEN'], ['lamb', 'LAMB'], ['mix', 'MIX'], ['falafel', 'FALAFEL']].forEach(([k, s], i) => { bowlPrint(c, 868 + i * 72, 61, 31, k); text(c, s, 868 + i * 72, 23, 16, '#fff'); });
}
export { rr, circ, text, lg, rg };
