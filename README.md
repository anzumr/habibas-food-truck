# Habiba's website

    npm install
    npm run build     # the hosted site
    npm run demo      # also the single offline file (needs ffmpeg)
    npm run serve     # preview the hosted build at http://127.0.0.1:8080
    npm test          # motion, looping, opening hours, menu data, structured data
    npm run audit     # real browser (needs Playwright): instant start, accessibility, sauce pouring, offline, fallbacks

**Outputs**
- `dist/site/`: upload this folder to any static host. File names carry a content hash, so everything in `a/` can be cached forever.
- `dist/habibas-demo.html`: the whole site in one file, works with no internet. Its video is lighter than the hosted one.

**Changing prices, hours, trucks, phone, links:** edit `content/site.json` and build. The menu, the open/closed line, the
light-up sign, search-engine data and buttons all come from that file. An ordering service with an empty `url` has no button.
Set `url` to the site's address; that switches on the sharing picture and canonical link.

**Publishing:** every push to `main` runs the tests, builds, and publishes to GitHub Pages (`.github/workflows/publish.yml`).
A price change is an edit to `content/site.json` on github.com, committed to `main`, and it is live a minute or two later.
If a test fails, nothing is published and the old version stays up.

**The opening** is made from the 3D scene in `src/gl/`, then saved as video so it starts with the page.
- `src/story.js`: the choreography, a pure function of time. `BEAT` retimes it; `LOOP` is the part that repeats afterwards.
- `npm run opening`: re-render after changing the scene (about 15 minutes). Three framings: wide, tall (phones), mid (tablets).
- `src/site/boot.js`: inlined in the page; picks the framing and presses play. `src/hero.js`: loop, controls, fallbacks.
- If video cannot play, the finished picture is shown. `src/hero-live.js` renders the scene live, for making the videos only.

**Other code**: `src/site/` page, styles, behaviour, opening hours, logo. `src/sauce-bar.js` pour-your-own-sauce: pre-rendered
pictures (`npm run sauce-art`) with the sauce drawn live in 2D. No 3D code is sent to visitors.
`tools/renders.mjs` re-renders the still artwork. `tools/shots.mjs`, `phone.mjs`, `frames.mjs`: look at it.

Fonts: Lalezar and Overpass, SIL Open Font License. 3D: three.js, MIT.
