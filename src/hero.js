/**
 * The opening. It is pre-rendered from the 3D scene, so it starts with the page and costs a phone almost nothing.
 * The inline script in page.js has already picked the right framing and pressed play; this adds the loop, the
 * controls and the fallbacks. Two clips: the story (once), then a tail that loops.
 */
export function startHero(root) {
  const [story, tail] = root.querySelectorAll('video'), play = root.querySelector('[data-play]'), again = root.querySelector('[data-replay]'), H = window.__opening;
  let active = story, wanted = !H.calm, seen = true, live = false;
  const paintBtn = (on) => { play.dataset.state = on ? 'playing' : 'paused'; play.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation'); };
  const sync = () => {
    if (live) return; const go = wanted && seen && !document.hidden; paintBtn(wanted);
    if (!go) { story.pause(); tail.pause(); return; }
    if (!story.src) H.load(); // reduced motion: nothing was fetched until asked for
    active.play().catch((e) => { if (e.name === 'NotAllowedError') { wanted = false; paintBtn(false); if (!story.currentTime) story.poster = H.still(); } }); // battery saver: show the finished picture and offer play
  };
  const toTail = () => { active = tail; tail.currentTime = 0; const show = () => root.classList.add('looping'); tail.requestVideoFrameCallback ? tail.requestVideoFrameCallback(show) : tail.addEventListener('playing', show, { once: true }); sync(); };
  const toStory = () => { active = story; story.currentTime = 0; root.classList.remove('looping'); tail.pause(); };
  const fetchTail = () => { if (!tail.src) { tail.src = H.url('tail'); tail.load(); } };
  story.addEventListener('ended', () => { fetchTail(); toTail(); });
  story.addEventListener('playing', () => setTimeout(fetchTail, 1500));
  play.addEventListener('click', () => { if (live) return; wanted = !wanted; sync(); });
  again.addEventListener('click', () => { if (live) return; toStory(); wanted = true; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe(root);
  addEventListener('resize', () => { // phone turned on its side: same moment, other framing
    H.aim(); if (live || H.kind === H.pick()) return; const t = story.currentTime, was = active; H.load(); tail.removeAttribute('src'); root.classList.remove('looping'); active = story; fetchTail();
    story.addEventListener('loadedmetadata', () => { story.currentTime = was === tail ? Math.max(0, story.duration - 0.05) : t; sync(); }, { once: true });
  });
  const goLive = () => { if (live) return; live = true; story.pause(); import('./hero-live.js').then((m) => m.startLive(root)).catch(() => { story.poster = H.still(); }); };
  root.addEventListener('nolive', () => { story.removeAttribute('src'); story.load(); story.poster = H.still(); root.classList.add('plain'); });
  story.addEventListener('error', () => { if (story.getAttribute('src')) goLive(); }); if (story.error) goLive();
  window.__hero = { get mode() { return live ? 'live' : active === tail ? 'tail' : 'story'; }, get t() { return active.currentTime; }, get kind() { return H.kind; } };
  sync();
}
