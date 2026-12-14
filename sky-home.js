import { clamp, damp } from './motion.js';

const smoothstep = (edge0, edge1, x) => {
  if (Math.abs(edge1 - edge0) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const lerp = (a, b, t) => a + (b - a) * t;

// Pure state helper exported for deterministic unit tests as well as live scroll rendering.
// Note: At the bottom ("Let's build something."), there is NO knee/crouch pose —
// the character drifts out cleanly over the twilight horizon while the Pixel Dino game plays on the rail.
export function computeSkyFrame({
  scrollY = 0,
  viewportW = 1280,
  viewportH = 720,
  chairRect = { left: 560, top: 240, width: 220, height: 390 },
  expRect = { top: 2100, height: 1200 },
  landingTop = 3400,
  curvePoint = null,
  scrollSpeed = 0,
  time = 0,
  reduced = false,
} = {}) {
  const mobile = viewportW <= 760;

  // 1. Front-facing seated anchor (uploaded sitting sprite already includes his chair at rest;
  // empty chair behind fades in only as he detaches so there is zero double-chair at scrollY = 0!)
  const sitScale = mobile ? 0.80 : 1;
  const chairCenterX = chairRect.left + chairRect.width * 0.5;
  const sitX = chairCenterX + (mobile ? 2 : 4);
  const sitY = chairRect.top + chairRect.height * 0.50;

  // 2. Detach progress as the user leaves the chair
  const detachDist = Math.max(230, viewportH * 0.54);
  const detach = reduced ? (scrollY > 40 ? 1 : 0) : smoothstep(0, detachDist, scrollY);

  // Cruise position in the upper-right sky lane during About & above Card 3 in Selected Work (like 0:10 of Reel!)
  const bobX = reduced ? 0 : Math.sin(time * 1.25) * 6;
  const bobY = reduced ? 0 : Math.cos(time * 1.55) * 8;
  const cruiseX = viewportW * (mobile ? 0.78 : 0.855) + bobX;
  const cruiseY = viewportH * (mobile ? 0.28 : 0.25) + bobY;
  const cruiseScale = mobile ? 0.44 : 0.54;

  let x = lerp(sitX, cruiseX, detach);
  let y = lerp(sitY, cruiseY, detach);
  let scale = lerp(sitScale, cruiseScale, detach);
  let rotation = lerp(0, -12, detach);

  // 3. Experience S-curve flight & 360-degree mid-air backflip
  const anchorScreenY = viewportH * 0.44;
  const expRaw = clamp((anchorScreenY - expRect.top) / Math.max(1, expRect.height), 0, 1);
  const inExp = smoothstep(0.02, 0.16, expRaw) * (1 - smoothstep(0.88, 1.0, expRaw));

  if (curvePoint && inExp > 0.001) {
    x = lerp(x, curvePoint.x + bobX * 0.5, inExp);
    y = lerp(y, curvePoint.y + bobY * 0.5, inExp);
  }

  // Full -360 deg backflip across the middle of the S-curve
  const flipT = reduced ? 0 : smoothstep(0.16, 0.76, expRaw);
  rotation -= flipT * 360;

  // 4. Horizon exit as the midnight Dino section fills the screen (no knee pose!)
  const horizonExit = smoothstep(viewportH * 0.86, viewportH * 0.24, landingTop);
  y = lerp(y, -viewportH * 0.18, horizonExit);
  scale = lerp(scale, cruiseScale * 0.84, horizonExit);

  const sitAlpha = 1 - smoothstep(0.05, 0.26, detach);
  const fallAlpha = clamp((1 - sitAlpha) * (1 - horizonExit), 0, 1);
  const airIntensity = clamp(fallAlpha * (0.62 + Math.min(0.38, Math.abs(scrollSpeed) * 0.004)), 0, 1);

  return {
    x,
    y,
    scale,
    rotation,
    detach,
    expProgress: expRaw,
    horizonExit,
    sitAlpha,
    fallAlpha,
    airIntensity,
  };
}

// Crisp 20x21 classic pixel T-Rex Dino bitmaps (body + 2 alternating leg frames)
const DINO_BODY = [
  '..........########..',
  '.........##########.',
  '.........##.#######.',
  '.........##########.',
  '.........#####......',
  '.........########...',
  '#.......#####.......',
  '##.....#######......',
  '###...##########....',
  '####.#########..#...',
  '##############......',
  '.#############......',
  '..###########.......',
  '...#########........',
  '....#######.........',
];
const DINO_LEGS_JUMP = [
  '....###..##.........',
  '....##....##........',
  '....##....##........',
  '....###...###.......',
];
const DINO_LEGS_A = [
  '....###..##.........',
  '....##..............',
  '....###.............',
  '....................',
];
const DINO_LEGS_B = [
  '....##...##.........',
  '.........##.........',
  '.........###........',
  '....................',
];

const OBSTACLE_TOKENS = ['[]', '()', '{}', '||', '</>'];
const DINO_PIXEL_SCALE = 2;
const DINO_GROUND_PAD = 4;
export const DINO_JUMP_VY = -388;
export const DINO_GRAVITY = 1280;

// Pure helper verifying topY headroom (in CSS px from top of canvas) at the exact apex of a jump.
export function computeDinoApexTopY(stageHeight = 132) {
  const spriteHeight = (DINO_BODY.length + DINO_LEGS_JUMP.length) * DINO_PIXEL_SCALE;
  const groundY = stageHeight - DINO_GROUND_PAD;
  const peakOffset = -(DINO_JUMP_VY * DINO_JUMP_VY) / (2 * DINO_GRAVITY);
  return groundY - spriteHeight + peakOffset;
}

function setupSkyDino(stage, reduced) {
  if (!stage) return () => {};
  const canvas = stage.querySelector('.sky-dino-canvas');
  const ctx = canvas?.getContext?.('2d');
  if (!canvas || !ctx) return () => {};

  let width = 960;
  let height = 132;
  let dpr = 1;
  let frame = 0;
  let visible = false;
  let dead = false;
  let lastTime = 0;

  const dino = {
    x: 56,
    y: 0,
    vy: 0,
    legTimer: 0,
    legFrame: 0,
  };
  let manualUntil = 0;
  let score = 0;
  let distanceAcc = 0;
  const dust = [];
  const obstacles = [
    { x: 370, token: '[]', passed: false },
    { x: 660, token: '()', passed: false },
    { x: 960, token: '{}', passed: false },
  ];
  let tokenIdx = 3;

  function resize() {
    const rect = stage.getBoundingClientRect();
    width = Math.max(300, Math.round(rect.width || 960));
    height = Math.max(114, Math.round(rect.height || 132));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    draw();
  }

  function triggerJump(isManual = false) {
    if (isManual) manualUntil = performance.now() + 8000;
    if (dino.y >= -0.5) {
      dino.vy = DINO_JUMP_VY;
      for (let i = 0; i < 4; i++) {
        dust.push({
          x: dino.x + 8 + i * 4,
          y: 0,
          vx: -40 - i * 16,
          vy: -25 - (i % 2) * 18,
          life: 1,
        });
      }
    }
  }

  function spawnNextObstacle() {
    const rightmost = obstacles.reduce((m, o) => Math.max(m, o.x), 0);
    const gap = 250 + ((tokenIdx * 67) % 130);
    obstacles.push({
      x: Math.max(width + 40, rightmost + gap),
      token: OBSTACLE_TOKENS[tokenIdx % OBSTACLE_TOKENS.length],
      passed: false,
    });
    tokenIdx++;
  }

  function drawDinoSprite(px, groundY) {
    const scale = DINO_PIXEL_SCALE;
    const rows = [
      ...DINO_BODY,
      ...(dino.y < -2 ? DINO_LEGS_JUMP : dino.legFrame === 0 ? DINO_LEGS_A : DINO_LEGS_B),
    ];
    const topY = Math.max(2, Math.round(groundY - rows.length * scale + dino.y));
    ctx.fillStyle = '#f4f7fc';
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        if (line[c] === '#') {
          ctx.fillRect(px + c * scale, topY + r * scale, scale, scale);
        }
      }
    }
  }

  function draw() {
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const groundY = height - DINO_GROUND_PAD;

    // Subtle pixel ground ticks drifting left
    ctx.fillStyle = 'rgba(242, 246, 251, 0.22)';
    const tickShift = Math.floor(distanceAcc) % 36;
    for (let tx = -tickShift; tx < width; tx += 36) {
      ctx.fillRect(tx, groundY + 1, 5, 1.5);
      ctx.fillRect(tx + 17, groundY + 2, 2, 1.5);
    }

    // Landing / takeoff dust particles
    for (const p of dust) {
      ctx.fillStyle = `rgba(244, 247, 252, ${(p.life * 0.65).toFixed(2)})`;
      ctx.fillRect(Math.round(p.x), Math.round(groundY - 2 + p.y), 2.5, 2.5);
    }

    // Code-syntax obstacles ([]  ()  {}  </>) matching the Reel
    ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'bottom';
    for (const obs of obstacles) {
      if (obs.x < -40 || obs.x > width + 40) continue;
      ctx.fillStyle = 'rgba(242, 246, 251, 0.86)';
      ctx.fillText(obs.token, Math.round(obs.x), groundY - 1);
    }

    // White pixel T-Rex Dino
    drawDinoSprite(dino.x, groundY);

    // Subtle score & jump hint on far right
    ctx.font = '500 10px Geist, sans-serif';
    ctx.fillStyle = 'rgba(184, 199, 216, 0.45)';
    ctx.textAlign = 'right';
    const label = manualUntil > performance.now()
      ? `HI ${String(score).padStart(4, '0')} · SPACE / TAP`
      : `${String(score).padStart(4, '0')}`;
    ctx.fillText(label, width - 4, groundY - 6);

    ctx.restore();
  }

  function step(now) {
    frame = 0;
    if (dead || !visible || document.hidden || document.body.classList.contains('modal-open')) return;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = now;

    if (!reduced.matches) {
      const speed = 188;
      distanceAcc += speed * dt;

      dino.legTimer += dt;
      if (dino.legTimer >= 0.095) {
        dino.legTimer = 0;
        dino.legFrame = 1 - dino.legFrame;
      }

      // Smart autopilot jump when user hasn't taken manual control recently
      if (now >= manualUntil && dino.y >= -0.5) {
        for (const obs of obstacles) {
          const dist = obs.x - (dino.x + 34);
          if (dist > 34 && dist < 74) {
            triggerJump(false);
            break;
          }
        }
      }

      // Vertical jump physics
      const wasAirborne = dino.y < -1;
      dino.y += dino.vy * dt;
      if (dino.y < 0) {
        dino.vy += DINO_GRAVITY * dt;
      }
      if (dino.y >= 0) {
        if (wasAirborne) {
          for (let i = 0; i < 3; i++) {
            dust.push({ x: dino.x + 12 + i * 5, y: 0, vx: -30 + i * 18, vy: -18, life: 0.9 });
          }
        }
        dino.y = 0;
        dino.vy = 0;
      }

      for (const obs of obstacles) {
        obs.x -= speed * dt;
        if (!obs.passed && obs.x < dino.x) {
          obs.passed = true;
          score = (score + 1) % 10000;
        }
        // If manual play clips an obstacle, gently reset score with a tiny hop feedback
        if (
          now < manualUntil &&
          obs.x < dino.x + 30 &&
          obs.x + 18 > dino.x + 8 &&
          dino.y > -16
        ) {
          score = 0;
          obs.passed = true;
        }
      }

      while (obstacles.length && obstacles[0].x < -60) {
        obstacles.shift();
        spawnNextObstacle();
      }

      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt * 2.6;
        if (p.life <= 0) dust.splice(i, 1);
      }
    }

    draw();
    if (!reduced.matches) {
      frame = requestAnimationFrame(step);
    }
  }

  function wake() {
    if (!dead && visible && !document.hidden && !reduced.matches && !frame) {
      lastTime = 0;
      frame = requestAnimationFrame(step);
    }
  }

  const observer = new IntersectionObserver(
    entries => {
      visible = entries[0]?.isIntersecting ?? false;
      if (visible) {
        draw();
        wake();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    { threshold: 0.05 },
  );
  observer.observe(stage);

  const onStageClick = () => {
    visible = true;
    triggerJump(true);
    wake();
  };
  const onKeyDown = event => {
    if (!visible || document.body.classList.contains('modal-open')) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (event.code === 'Space' || event.code === 'ArrowUp') {
      event.preventDefault();
      if (event.repeat) return;
      triggerJump(true);
      wake();
    }
  };

  stage.addEventListener('click', onStageClick);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('resize', resize);
  resize();

  return () => {
    dead = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    stage.removeEventListener('click', onStageClick);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('resize', resize);
  };
}

export function setupSkyHome(root, header, reduced = matchMedia('(prefers-reduced-motion: reduce)')) {
  if (!root) return () => {};

  const traveller = root.querySelector('.sky-traveller');
  const poseSit = root.querySelector('.sky-pose-sit');
  const poseFall = root.querySelector('.sky-pose-fall');
  const airAura = root.querySelector('.sky-air-aura');
  const chairAnchor = root.querySelector('.sky-chair-anchor');
  const expSection = root.querySelector('#sky-experience');
  const flightSvg = root.querySelector('.sky-flight-svg');
  const flightPath = root.querySelector('#sky-flight-path');
  const flightTrail = root.querySelector('#sky-flight-trail');
  const landingSection = root.querySelector('#sky-landing');
  const dinoStage = root.querySelector('.sky-dino-stage');
  const yoyo = root.querySelector('.sky-yoyo');
  const yoyoString = root.querySelector('.sky-yoyo-string');
  const yoyoDisc = root.querySelector('.sky-yoyo-disc');

  const disposeDino = setupSkyDino(dinoStage, reduced);

  if (!traveller || !chairAnchor || !expSection || !landingSection) {
    return disposeDino;
  }

  let frame = 0;
  let dead = false;
  let lastTime = 0;
  let elapsed = 0;
  let smoothScroll = window.scrollY || 0;
  let targetScroll = smoothScroll;
  let pathLength = 0;

  try {
    if (flightPath?.getTotalLength) {
      pathLength = flightPath.getTotalLength();
      if (flightTrail && pathLength > 0) {
        flightTrail.style.strokeDasharray = '9 11';
      }
    }
  } catch {
    pathLength = 0;
  }

  function sampleCurveScreenPoint(expProgress) {
    if (!flightPath || !flightSvg || pathLength <= 0) return null;
    const svgRect = flightSvg.getBoundingClientRect();
    if (svgRect.width < 1 || svgRect.height < 1) return null;
    const pt = flightPath.getPointAtLength(clamp(expProgress, 0, 1) * pathLength);
    return {
      x: svgRect.left + (pt.x / 1200) * svgRect.width,
      y: svgRect.top + (pt.y / 1040) * svgRect.height,
    };
  }

  function applyState(delta) {
    if (!reduced.matches) elapsed += delta;
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    targetScroll = window.scrollY || 0;
    const prevSmooth = smoothScroll;
    if (reduced.matches || Math.abs(targetScroll - smoothScroll) > vh * 0.85) {
      smoothScroll = targetScroll;
    } else {
      smoothScroll = damp(smoothScroll, targetScroll, delta, 14);
    }
    const scrollVelocity = (smoothScroll - prevSmooth) / Math.max(0.008, delta);

    const shiftRect = rect => ({
      left: rect.left,
      top: rect.top + (targetScroll - smoothScroll),
      width: rect.width,
      height: rect.height,
    });

    const chairRect = shiftRect(chairAnchor.getBoundingClientRect());
    const expRect = shiftRect(expSection.getBoundingClientRect());
    const landRect = shiftRect(landingSection.getBoundingClientRect());

    const expRaw = clamp((vh * 0.44 - expRect.top) / Math.max(1, expRect.height), 0, 1);
    const curvePt = sampleCurveScreenPoint(expRaw);
    if (curvePt) curvePt.y += targetScroll - smoothScroll;

    const state = computeSkyFrame({
      scrollY: smoothScroll,
      viewportW: vw,
      viewportH: vh,
      chairRect,
      expRect,
      landingTop: landRect.top,
      curvePoint: curvePt,
      scrollSpeed: scrollVelocity,
      time: elapsed,
      reduced: reduced.matches,
    });

    traveller.style.transform = `translate3d(${state.x.toFixed(2)}px, ${state.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${state.rotation.toFixed(2)}deg) scale(${state.scale.toFixed(4)})`;

    // Hide empty chair behind uploaded sitting character at rest; reveal empty chair seamlessly as he detaches!
    chairAnchor.style.opacity = smoothstep(0.03, 0.22, state.detach).toFixed(3);

    if (poseSit) {
      poseSit.style.opacity = state.sitAlpha.toFixed(3);
      poseSit.style.visibility = state.sitAlpha > 0.01 ? 'visible' : 'hidden';
    }
    if (poseFall) {
      poseFall.style.opacity = state.fallAlpha.toFixed(3);
      poseFall.style.visibility = state.fallAlpha > 0.01 ? 'visible' : 'hidden';
    }
    if (airAura) {
      airAura.style.opacity = state.airIntensity.toFixed(3);
    }

    if (yoyo && !reduced.matches) {
      // Realistic vertical yo-yo throw -> bottom spin sleep -> snap return!
      const cycle = (elapsed % 2.7) / 2.7;
      let drop;
      if (cycle < 0.30) {
        drop = smoothstep(0, 0.30, cycle);
      } else if (cycle < 0.56) {
        drop = 1 + Math.sin(((cycle - 0.30) / 0.26) * Math.PI * 2) * 0.025;
      } else if (cycle < 0.86) {
        drop = 1 - smoothstep(0.56, 0.86, cycle);
      } else {
        drop = 0;
      }
      const discY = 36 + drop * 98;
      const spinDeg = (elapsed * 540) % 360;
      if (yoyoString) yoyoString.setAttribute('y2', (discY - 10).toFixed(1));
      if (yoyoDisc) yoyoDisc.setAttribute('transform', `translate(16 ${discY.toFixed(1)}) rotate(${spinDeg.toFixed(1)})`);
      const subtleTrail = clamp((smoothScroll - targetScroll) * 0.03, -4, 4);
      yoyo.style.transform = `rotate(${subtleTrail.toFixed(2)}deg)`;
    }

    if (flightTrail) {
      const revealPct = clamp(expRaw * 1.08, 0, 1);
      flightTrail.style.opacity = (0.28 + revealPct * 0.65).toFixed(3);
    }

    if (header) {
      const liveLand = landingSection.getBoundingClientRect();
      const onDark = liveLand.top < 64 && liveLand.bottom > 40;
      header.classList.toggle('on-scene', onDark);
      header.classList.toggle('scrolled', !onDark && targetScroll > 36);
    }

    const settling = Math.abs(targetScroll - smoothScroll) > 0.35;
    const idleAnimating = !reduced.matches && (state.sitAlpha > 0.05 || state.fallAlpha > 0.05);
    return settling || idleAnimating;
  }

  function tick(now) {
    frame = 0;
    if (dead || document.hidden || document.body.classList.contains('modal-open')) return;
    const delta = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
    lastTime = now;
    if (applyState(delta)) {
      frame = requestAnimationFrame(tick);
    }
  }

  function wake() {
    if (!dead && !document.hidden && !document.body.classList.contains('modal-open') && !frame) {
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    }
  }

  function onVisibility() {
    if (document.hidden || document.body.classList.contains('modal-open')) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    } else {
      wake();
    }
  }

  const modalObserver = new MutationObserver(onVisibility);
  modalObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', wake);
  document.addEventListener('visibilitychange', onVisibility);
  reduced.addEventListener('change', wake);

  applyState(1 / 60);
  wake();

  return () => {
    dead = true;
    disposeDino();
    cancelAnimationFrame(frame);
    modalObserver.disconnect();
    window.removeEventListener('scroll', wake);
    window.removeEventListener('resize', wake);
    document.removeEventListener('visibilitychange', onVisibility);
    reduced.removeEventListener('change', wake);
  };
}
