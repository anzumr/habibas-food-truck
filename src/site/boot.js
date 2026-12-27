/**
 * Inlined straight after the <video> tags, so the opening starts while the rest of the page is still arriving.
 * Chooses the framing for this screen, shows its first frame, and presses play. No dependencies, old-browser safe.
 */
const boot = function (M, now) {
  const h = document.currentScript.parentNode, v = h.querySelector('video'), both = h.querySelectorAll('video'), A = { wide: 1920 / 1010, mid: 1080 / 1296, tall: 0.54 };
  const O = window.__opening = {
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches, kind: '',
    pick() { const r = innerWidth / innerHeight, k = r < 0.66 ? 'tall' : r < 1.02 ? 'mid' : 'wide'; return M[k] ? k : M.wide ? 'wide' : Object.keys(M)[0]; },
    // Crop from the side or edge that can spare it: the lettering is top left, the pavement is at the bottom
    aim() { const r = innerWidth / innerHeight, a = A[O.kind], c = r < a ? 1 - r / a : 1 - a / r, x = O.kind === 'wide' && r < a ? Math.min(28, 5 / c) : 50; both.forEach((e) => { e.style.objectPosition = `${x}% ${r > a ? 18 : 50}%`; }); },
    url(part) { return O.media ? O.media(O.kind, part) : M[O.kind][part]; },
    still() { return M[O.kind].end; },
    load() { O.kind = O.pick(); O.aim(); v.poster = O.calm && !v.src ? O.still() : M[O.kind].start; v.src = O.url('story'); },
    go() { if (!O.calm) { O.load(); const p = v.play(); if (p) p.catch(() => {}); } },
  };
  v.muted = true; O.kind = O.pick(); O.aim(); v.poster = O.calm ? O.still() : M[O.kind].start; if (now) O.go();
};
export const bootScript = (map, now = true) => `<script>(${boot.toString()})(${JSON.stringify(map)},${now})</script>`;
