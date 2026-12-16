import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { computeSkyFrame, computeDinoApexTopY } from '../sky-home.js';
import { setupIntro } from '../intro.js';
import { home } from '../pages.js';

test('homepage renders the Sky, Chair, vertical Yo-Yo, 3-card Selected Work row, cleaned Experience, and static Pixel Dino footer', () => {
  const html = home();
  assert.ok(html.includes('class="home-page sky-home"'));
  assert.ok(html.includes('ASHUTOSH</h1>'));
  assert.ok(html.includes('SOFTWARE DEVELOPER</p>'));
  assert.ok(!html.includes('SOFTWARE &amp; ECE DEVELOPER'));
  assert.ok(html.includes('class="sky-yoyo-string"'));
  assert.ok(html.includes('class="sky-yoyo-disc"'));
  assert.ok(html.includes('sky-chair.webp'));
  assert.ok(html.includes('sky-sit.webp'));
  assert.ok(html.includes('sky-fall.webp'));
  assert.ok(html.includes('class="sky-air-aura"'));
  assert.ok(html.includes('class="sky-dino-canvas"'));

  // Selected Work on front page shows only Tivzo, Attendly, and Qelzo (not CYGNUS)
  const workSlice = html.slice(html.indexOf('id="work"'), html.indexOf('id="sky-experience"'));
  assert.ok(workSlice.includes('<h3>Tivzo</h3>'));
  assert.ok(workSlice.includes('<h3>Attendly</h3>'));
  assert.ok(workSlice.includes('<h3>Qelzo</h3>'));
  assert.ok(!workSlice.includes('<h3>CYGNUS</h3>'));

  // Experience omits the Two Techfest block
  const expSlice = html.slice(html.indexOf('id="sky-experience"'), html.indexOf('id="sky-landing"'));
  assert.ok(expSlice.includes('Google Student Ambassador'));
  assert.ok(expSlice.includes('Club Lead &amp; Web Architect'));
  assert.ok(!expSlice.includes('Two Techfest Wins'));

  // Footer keeps clean static layout without entry mask animation
  const landSlice = html.slice(html.indexOf('id="sky-landing"'));
  assert.ok(landSlice.includes('Let’s build<br>something'));
  assert.ok(!landSlice.includes('sky-line-mask'));
  assert.ok(!landSlice.includes('sky-landing-cta'));
});

test('header pill, favicon, and intro overlay all share the geometric A logo mark', async () => {
  const indexHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(indexHtml.includes('id="site-intro"'));
  assert.ok(indexHtml.includes('gradientUnits="userSpaceOnUse"'));
  assert.ok(indexHtml.includes('class="intro-stroke s1"'));
  assert.ok(indexHtml.includes('M17 3 4 28h5.6L19.8 8.38'));
  assert.ok(indexHtml.includes('M7.02 22.2 21.48 22.2'));

  const headerMatch = indexHtml.match(/<header[^>]*>([\s\S]*?)<\/header>/)?.[1] || '';
  assert.ok(headerMatch.includes('class="brand"'));
  assert.ok(!headerMatch.includes('<span>ASHUTOSH</span>'));

  // Browser tab title must strictly be "Ashutosh" with cache-busted multi-format A-logo favicons
  assert.ok(indexHtml.includes('<title>Ashutosh Yadav</title>'), 'HTML shell title is strictly Ashutosh Yadav');
  assert.ok(indexHtml.includes('href="/ashutosh-icon.svg?v=4"'), 'Uses cache-busted SVG tab icon URL');
  assert.ok(indexHtml.includes('href="/favicon-32.png?v=4"'), 'Includes PNG tab icon fallback');
  assert.ok(indexHtml.includes('href="/favicon.ico?v=4"'), 'Includes ICO tab icon fallback');

  const mainJs = await readFile(new URL('../main.js', import.meta.url), 'utf8');
  assert.ok(mainJs.includes("document.title = 'Ashutosh Yadav'"), 'Router keeps browser tab text strictly as Ashutosh Yadav');
  assert.ok(!mainJs.includes('— Ashutosh Yadav'), 'Router does not append extra text to tab title');

  const favicon = await readFile(new URL('../public/ashutosh-icon.svg', import.meta.url), 'utf8');
  assert.ok(favicon.includes('M20 5.6 6.6 31.4'), 'Tab icon SVG uses the new geometric A mark');
});

test('A-logo formation intro plays, docks into header brand, and finishes cleanly (or skips on reduced motion)', () => {
  const origDoc = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const origWin = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const rootClasses = new Set();
  globalThis.document = { documentElement: { classList: { add: c => rootClasses.add(c), remove: c => rootClasses.delete(c) } } };
  globalThis.window = new EventTarget();

  try {
    const makeNode = rect => {
      const classes = new Set();
      return Object.assign(new EventTarget(), {
        hidden: false,
        style: { transform: '', removeProperty() { this.transform = ''; } },
        classList: {
          add: (...cs) => cs.forEach(c => classes.add(c)),
          remove: (...cs) => cs.forEach(c => classes.delete(c)),
          contains: c => classes.has(c),
        },
        getBoundingClientRect: () => rect,
      });
    };

    const markWrap = makeNode({ left: 594, top: 317, width: 92, height: 86 });
    const intro = makeNode({ left: 0, top: 0, width: 1280, height: 720 });
    intro.querySelector = sel => (sel === '.intro-mark-wrap' ? markWrap : null);
    const brandSvg = makeNode({ left: 512, top: 28, width: 20, height: 19 });
    const brand = { getBoundingClientRect: () => ({ left: 512, top: 28, width: 20, height: 19 }), querySelector: () => brandSvg };

    const timers = [];
    setupIntro(intro, brand, {
      reduced: { matches: false },
      setTimer: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
      clearTimer: () => {},
    });

    assert.ok(intro.classList.contains('is-playing'));
    assert.ok(rootClasses.has('intro-active'));
    assert.equal(timers.length, 2);
    assert.ok(timers[0].ms >= 1800, 'Intro holds long enough to watch full A formation');
    assert.ok(timers[1].ms >= 2600, 'Intro docks smoothly before finishing');

    // Fire dock phase (860ms) -> markWrap translates & scales toward header [A]
    timers[0].fn();
    assert.ok(intro.classList.contains('is-docking'));
    assert.ok(markWrap.style.transform.includes('translate3d('));

    // Fire finish phase (1520ms) -> overlay hides completely
    timers[1].fn();
    assert.ok(intro.classList.contains('is-done'));
    assert.equal(intro.hidden, true);
    assert.equal(rootClasses.has('intro-active'), false);

    // Reduced motion skips immediately
    const reducedIntro = makeNode({ left: 0, top: 0, width: 1280, height: 720 });
    setupIntro(reducedIntro, brand, { reduced: { matches: true } });
    assert.equal(reducedIntro.hidden, true);
    assert.ok(reducedIntro.classList.contains('is-done'));
  } finally {
    if (origDoc) Object.defineProperty(globalThis, 'document', origDoc); else delete globalThis.document;
    if (origWin) Object.defineProperty(globalThis, 'window', origWin); else delete globalThis.window;
  }
});

test('sky scroll choreography transitions cleanly from seated chair to freefall with air rush, 360 flip, and horizon exit', () => {
  const start = computeSkyFrame({
    scrollY: 0,
    viewportW: 1280,
    viewportH: 720,
    chairRect: { left: 540, top: 210, width: 220, height: 390 },
    expRect: { top: 2200, height: 1040 },
    landingTop: 3400,
  });
  assert.equal(start.sitAlpha, 1);
  assert.equal(start.fallAlpha, 0);

  const midFlip = computeSkyFrame({
    scrollY: 1950,
    viewportW: 1280,
    viewportH: 720,
    chairRect: { left: 540, top: -1740, width: 220, height: 390 },
    expRect: { top: -220, height: 1040 },
    landingTop: 1200,
    curvePoint: { x: 580, y: 320 },
    scrollSpeed: 120,
  });
  assert.equal(midFlip.fallAlpha, 1);
  assert.ok(midFlip.airIntensity > 0.6);
  assert.ok(midFlip.rotation < -120 && midFlip.rotation > -320, 'Mid-backflip rotation');

  const dinoFooter = computeSkyFrame({
    scrollY: 3200,
    viewportW: 1280,
    viewportH: 720,
    chairRect: { left: 540, top: -2990, width: 220, height: 390 },
    expRect: { top: -1400, height: 1040 },
    landingTop: 0,
  });
  assert.equal(dinoFooter.sitAlpha, 0);
  assert.equal(dinoFooter.fallAlpha, 0);
  assert.equal(dinoFooter.horizonExit, 1);
});

test('Pixel Dino canvas keeps full body unclipped at peak jump height on desktop and mobile', async () => {
  const desktopTopY = computeDinoApexTopY(132);
  const mobileTopY = computeDinoApexTopY(118);
  assert.ok(desktopTopY >= 24, `Expected >=24px headroom above Dino head on desktop, got ${desktopTopY}`);
  assert.ok(mobileTopY >= 12, `Expected >=12px headroom above Dino head on mobile, got ${mobileTopY}`);

  const css = await readFile(new URL('../style.css', import.meta.url), 'utf8');
  assert.ok(css.includes('height:132px'), 'Desktop Dino stage & canvas allocate 132px jump headroom');
  assert.ok(css.includes('height:118px'), 'Mobile Dino stage & canvas allocate 118px jump headroom');
});
