// Architectural [A] Logo Formation Intro:
// 1. Draws all 4 faceted structural strokes of the [A] logo inside a precision drafting ring (0 -> 1560ms),
//    then holds the completed emblem cleanly in view (1560 -> 2050ms).
// 2. Smoothly flies & scales the formed [A] mark directly into the centered header pill brand icon while
//    lifting the dark studio curtain (2050 -> 2850ms), then releases completely.

export function setupIntro(
  introEl,
  headerBrandEl,
  {
    reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    setTimer = (fn, ms) => setTimeout(fn, ms),
    clearTimer = id => clearTimeout(id),
  } = {},
) {
  if (!introEl) return () => {};

  if (reduced.matches) {
    introEl.classList.add('is-done');
    introEl.hidden = true;
    return () => {};
  }

  const markWrap = introEl.querySelector('.intro-mark-wrap');
  let dockTimer = 0;
  let finishTimer = 0;
  let finished = false;

  introEl.hidden = false;
  introEl.classList.remove('is-done', 'is-docking');
  introEl.classList.add('is-playing');
  document.documentElement.classList.add('intro-active');

  function finish() {
    if (finished) return;
    finished = true;
    clearTimer(dockTimer);
    clearTimer(finishTimer);
    introEl.classList.remove('is-playing', 'is-docking');
    introEl.classList.add('is-done');
    introEl.hidden = true;
    document.documentElement.classList.remove('intro-active');
    if (markWrap) markWrap.style.removeProperty('transform');
    window.removeEventListener('keydown', onKeySkip);
    introEl.removeEventListener('click', finish);
  }

  function beginDock() {
    if (finished) return;
    if (markWrap && headerBrandEl?.getBoundingClientRect) {
      const from = markWrap.getBoundingClientRect();
      const targetSvg = headerBrandEl.querySelector?.('svg') || headerBrandEl;
      const to = targetSvg.getBoundingClientRect();
      if (from.width > 0 && to.width > 0) {
        const dx = to.left + to.width * 0.5 - (from.left + from.width * 0.5);
        const dy = to.top + to.height * 0.5 - (from.top + from.height * 0.5);
        const scale = Math.max(0.16, Math.min(1, to.width / from.width));
        markWrap.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
      }
    }
    introEl.classList.add('is-docking');
  }

  function onKeySkip(event) {
    if (event.key === 'Escape' || event.key === ' ' || event.key === 'Enter') {
      finish();
    }
  }

  dockTimer = setTimer(beginDock, 2050);
  finishTimer = setTimer(finish, 2850);

  introEl.addEventListener('click', finish);
  window.addEventListener('keydown', onKeySkip);

  return finish;
}
