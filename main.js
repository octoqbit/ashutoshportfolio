import './style.css';
import { setupAboutDepth } from './about-depth.js';
import { setupStoryMotion } from './about-story.js';
import { setupContactMotion } from './contact-motion.js';
import { setupWorkMotion, beginProjectFlight } from './work-motion.js';
import { createProjectTransition } from './project-transition.js';
import { createPageTransition } from './page-transition.js';
import { home, workPage, aboutPage, practicePage, contactPage, projectPage, notFound } from './pages.js';
import { projects } from './content.js';
import { normalizePath } from './motion.js';
import { setupFooterSmoke } from './footer-smoke.js';
import { setupAIDrawer } from './ai-drawer.js';
import { setupSkyHome } from './sky-home.js';
import { setupIntro } from './intro.js';

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const main = $('#main'), header = $('#header');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pageTransition = createPageTransition($('#page-transition'), reduced);
const projectTransition = createProjectTransition(beginProjectFlight, reduced);
let teardown = () => {}, transitionBusy = false, queuedNavigation = null, toastTimer;
history.scrollRestoration = 'manual';

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3500);
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return; }
  const area = document.createElement('textarea');
  area.value = text;
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.append(area);
  area.select();
  const success = document.execCommand('copy');
  area.remove();
  if (!success) throw new Error('Clipboard unavailable');
}

function revealElements() {
  if (reduced.matches) return () => {};
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    }
  }), { rootMargin: '0px 0px -30px 0px', threshold: .06 });
  $$('[data-reveal]', main)
    .filter(element => !element.matches('.work-section .project, .work-section .work-heading'))
    .forEach(element => {
      element.classList.add('reveal-ready');
      observer.observe(element);
    });
  return () => observer.disconnect();
}

function setupFooterCurve(footer) {
  if (!footer) return () => {};
  let frame = 0;
  function update() {
    frame = 0;
    const progress = Math.max(0, Math.min(1,
      (innerHeight - footer.getBoundingClientRect().top) / Math.min(260, innerHeight * .4)));
    const curve = reduced.matches ? 1 : progress * progress * (3 - 2 * progress);
    footer.style.setProperty('--footer-curve', curve.toFixed(4));
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  reduced.addEventListener('change', schedule);
  update();
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    reduced.removeEventListener('change', schedule);
    footer.style.removeProperty('--footer-curve');
  };
}

function setupToolkitEffects(track) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  if (!pointer.matches || reducedMotion.matches) return () => {};
  const move = event => {
    const bounds = track.getBoundingClientRect();
    track.style.setProperty('--pointer-x', `${((event.clientX - bounds.left) / Math.max(1, bounds.width) * 100).toFixed(2)}%`);
    track.style.setProperty('--pointer-y', `${((event.clientY - bounds.top) / Math.max(1, bounds.height) * 100).toFixed(2)}%`);
  };
  const leave = () => {
    track.style.setProperty('--pointer-x', '50%');
    track.style.setProperty('--pointer-y', '50%');
  };
  const preferenceChanged = () => { if (!pointer.matches || reducedMotion.matches) leave(); };
  track.addEventListener('pointermove', move, { passive: true });
  track.addEventListener('pointerleave', leave);
  pointer.addEventListener('change', preferenceChanged);
  reducedMotion.addEventListener('change', preferenceChanged);
  return () => {
    track.removeEventListener('pointermove', move);
    track.removeEventListener('pointerleave', leave);
    pointer.removeEventListener('change', preferenceChanged);
    reducedMotion.removeEventListener('change', preferenceChanged);
  };
}

function setupPage() {
  const footer = $('.site-footer', main);
  const cleanups = [revealElements(), setupFooterSmoke(footer), setupFooterCurve(footer)];
  cleanups.push(setupWorkMotion($('.work-section', main), reduced));
  const contactPageEl = $('.contact-page', main);
  if (contactPageEl) {
    cleanups.push(setupFooterSmoke(contactPageEl), setupContactMotion(contactPageEl));
  }
  const skyHome = $('.sky-home', main);
  if (skyHome) cleanups.push(setupSkyHome(skyHome, header, reduced));

  const portraitHero = $('.about-portrait-hero', main);
  const story = $('.about-story', main);
  const toolkit = $('.toolkit-track', main);
  if (toolkit) cleanups.push(setupToolkitEffects(toolkit));
  if (story) cleanups.push(setupStoryMotion(story), setupFooterSmoke(story));
  if (portraitHero) cleanups.push(setupAboutDepth(portraitHero));

  for (const portrait of $$('.about-portrait, .contact-personal', main)) {
    const preventImageAction = event => event.preventDefault();
    portrait.addEventListener('contextmenu', preventImageAction);
    portrait.addEventListener('dragstart', preventImageAction);
    cleanups.push(() => {
      portrait.removeEventListener('contextmenu', preventImageAction);
      portrait.removeEventListener('dragstart', preventImageAction);
    });
  }

  function updateHeader() {
    if (skyHome) return;
    const onPortrait = portraitHero && portraitHero.getBoundingClientRect().bottom > 95;
    const storyRect = story?.getBoundingClientRect();
    const onStory = storyRect && storyRect.top < 95 && storyRect.bottom > 95;
    const footerRect = footer?.getBoundingClientRect();
    const onFooter = footerRect && footerRect.top < 64 && footerRect.bottom > 40;
    header.classList.toggle('on-scene', !!onPortrait || !!onStory || !!onFooter);
    header.classList.toggle('scrolled', scrollY > 40);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  cleanups.push(() => window.removeEventListener('scroll', updateHeader));

  const form = $('#brief-form');
  if (form) form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const brief = `Hello Ashutosh,\n\n${data.get('message').trim()}\n\nInterested in: ${data.getAll('topic').join(', ') || 'A conversation'}\n\n${data.get('name').trim()}\n${data.get('email').trim()}`;
    try {
      await copyText(brief);
      $('#brief-status').textContent = 'Your brief is copied. Nothing has been sent.';
      toast('Brief copied to clipboard.');
    } catch {
      $('#brief-status').textContent = 'Clipboard access is unavailable. Select and copy your message from the fields above.';
    }
  });
  return () => cleanups.forEach(fn => fn());
}

function render(path) {
  teardown();
  const route = normalizePath(path);
  const pages = { '/': home, '/work/': workPage, '/about/': aboutPage, '/practice/': practicePage, '/contact/': contactPage };
  const projectMatch = route.match(/^\/work\/([^/]+)\/$/);
  main.innerHTML = pages[route] ? pages[route]() : projectMatch ? projectPage(projectMatch[1]) : notFound();
  const titles = { '/': 'Personal Portfolio', '/work/': 'My Work', '/about/': 'About Me', '/practice/': 'Skills', '/contact/': 'Contact' };
  document.title = `${titles[route] || projects.find(project => project.slug === projectMatch?.[1])?.title || 'Page Not Found'} — Ashutosh Yadav`;
  $$('.desktop-nav a').forEach(link => {
    if (route.startsWith(link.pathname)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  header.classList.remove('on-scene');
  teardown = setupPage();
}

async function navigate(url, push = true, projectImage = null) {
  if (transitionBusy) { queuedNavigation = { url, push }; return; }
  transitionBusy = true;
  $('#menu').close();
  const wasMainInert = main.inert, wasHeaderInert = header.inert;
  main.inert = header.inert = true;
  main.setAttribute('aria-busy', 'true');
  try {
    const commit = () => {
      const destination = queuedNavigation || { url, push };
      queuedNavigation = null;
      if (destination.push) history.pushState({}, '', destination.url.pathname + destination.url.hash);
      render(destination.url.pathname);
      window.scrollTo({ top: 0, behavior: 'instant' });
      if (destination.url.hash) document.getElementById(destination.url.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    };
    if (projectImage) await projectTransition.run(projectImage, commit);
    else await pageTransition.run(commit);
  } finally {
    main.inert = wasMainInert;
    header.inert = wasHeaderInert;
    main.removeAttribute('aria-busy');
    transitionBusy = false;
    main.focus({ preventScroll: true });
    if (queuedNavigation) {
      const next = queuedNavigation;
      queuedNavigation = null;
      navigate(next.url, next.push);
    }
  }
}

document.addEventListener('click', event => {
  const close = event.target.closest('[data-close]');
  if (close) { document.getElementById(close.dataset.close).close(); return; }
  if (event.target.closest('.menu-toggle')) { $('#menu').showModal(); document.body.classList.add('modal-open'); return; }
  if (event.target.closest('[data-top]')) { window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' }); return; }
  const link = event.target.closest('a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0 || link.target || link.hasAttribute('download')) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return;
  if (url.pathname === location.pathname && url.hash) {
    const target = document.getElementById(url.hash.slice(1));
    if (target) { event.preventDefault(); target.scrollIntoView({ behavior: reduced.matches ? 'instant' : 'smooth' }); }
    return;
  }
  if (url.pathname === location.pathname && !url.hash) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
    return;
  }
  event.preventDefault();
  navigate(url, true, link.closest('.project')?.querySelector('.project-image'));
});

window.addEventListener('popstate', () => navigate(new URL(location.href), false));
$('#menu').addEventListener('close', () => document.body.classList.remove('modal-open'));
for (const dialog of $$('dialog')) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
}

render(location.pathname);
const disposeIntro = setupIntro($('#site-intro'), $('.brand', header), { reduced });
const disposeAIDrawer = setupAIDrawer({
  reduced,
  onNavigate: url => navigate(url, true),
  onCopy: async text => {
    try { await copyText(text); toast(`Copied ${text}`); }
    catch { toast('Clipboard unavailable'); }
  },
});
if (import.meta.hot) import.meta.hot.dispose(() => { disposeIntro(); disposeAIDrawer(); });
requestAnimationFrame(() => {
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
});
