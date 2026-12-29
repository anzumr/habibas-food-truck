/**
 * The opening. It is pre-rendered from the 3D scene, so it starts with the page and costs a phone almost nothing.
 * The inline script in page.js has already picked the right framing and pressed play; this adds the loop, the
 * controls and the fallbacks. Two clips: the story (once), then a tail that loops.
 */
export function startHero(root) {
  const [story, tail] = root.querySelectorAll('video'), play = root.querySelector('[data-play]'), again = root.querySelector('[data-replay]'), H = window.__opening;
  let active = story, wanted = !H.calm, seen = true, plain = false;
  const paintBtn = (on) => { play.dataset.state = on ? 'playing' : 'paused'; play.setAttribute('aria-label', on ? 'Pause animation' : 'Play animation'); };
  const sync = () => {
    if (plain) return; const go = wanted && seen && !document.hidden; paintBtn(wanted);
    if (!go) { story.pause(); tail.pause(); return; }
    if (!story.src) H.load(); // reduced motion: nothing was fetched until asked for
    active.play().catch((e) => { if (e.name === 'NotAllowedError') { wanted = false; paintBtn(false); if (!story.currentTime) story.poster = H.still(); } }); // battery saver: show the finished picture and offer play
  };
  const toTail = () => { active = tail; tail.currentTime = 0; const show = () => root.classList.add('looping'); tail.requestVideoFrameCallback ? tail.requestVideoFrameCallback(show) : tail.addEventListener('playing', show, { once: true }); sync(); };
  const toStory = () => { active = story; story.currentTime = 0; root.classList.remove('looping'); tail.pause(); };
  const fetchTail = () => { if (!tail.src) { tail.src = H.url('tail'); tail.load(); } };
  story.addEventListener('ended', () => { fetchTail(); toTail(); });
  // The loop waits until the story has fully arrived, so the two never compete for a slow connection
  const ahead = () => { const b = story.buffered; if (b.length && b.end(b.length - 1) >= story.duration - 0.3) { story.removeEventListener('progress', ahead); story.removeEventListener('timeupdate', ahead); fetchTail(); } }; story.addEventListener('progress', ahead); story.addEventListener('timeupdate', ahead);
  play.addEventListener('click', () => { if (plain) return; wanted = !wanted; sync(); });
  again.addEventListener('click', () => { if (plain) return; toStory(); wanted = true; sync(); });
  document.addEventListener('visibilitychange', sync);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.05 }).observe(root);
  addEventListener('resize', () => { // phone turned on its side: same moment, other framing
    H.aim(); if (plain || H.kind === H.pick()) return; const t = story.currentTime, was = active; H.load(); tail.removeAttribute('src'); root.classList.remove('looping'); active = story; fetchTail();
    story.addEventListener('loadedmetadata', () => { story.currentTime = was === tail ? Math.max(0, story.duration - 0.05) : t; sync(); }, { once: true });
  });
  const giveUp = () => { if (plain) return; plain = true; story.removeAttribute('src'); story.load(); story.poster = H.still(); root.classList.add('plain'); }; // no video here: show the finished picture
  story.addEventListener('error', () => { if (story.getAttribute('src')) giveUp(); }); if (story.error) giveUp();
  window.__hero = { get mode() { return plain ? 'plain' : active === tail ? 'tail' : 'story'; }, get t() { return active.currentTime; }, get kind() { return H.kind; } };
  sync();
}
