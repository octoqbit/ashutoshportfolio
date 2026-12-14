# Ashutosh Yadav — Personal Portfolio (`ashutoshyadav.dev`)

Ashutosh Yadav’s personal portfolio: second-year B.Tech ECE student at BTKIT working across full-stack software, microcontrollers, robotics, and on-device AI. Includes an architectural `[A]` logo formation intro, a scroll-choreographed Sky Freefall & playable Pixel Dino front page, an in-browser neural model (**Qelzo Neural Studio**), and dedicated routes for Work (`/work/`), Skills (`/practice/`), About (`/about/`), and Contact (`/contact/`).

## Development

```sh
npm install
npm run dev
```

## Validation & Build

```sh
npm run validate
```

`npm run validate` runs:
1. `npm run check` — syntax check across all JavaScript modules
2. `npm test` — Node unit test suite (`tests/*.test.js`)
3. `npm run build` — Vite production bundle + static route entry points (`scripts/routes.mjs`)
4. `npm run check:build` — verifies all generated routes, `404.html`, local references, anchors, image `alt` text, and CSS assets

Publish the `dist/` directory at the domain root and serve `404.html` for unknown routes.

## Architecture & Source Map

- `index.html`: App shell, architectural `[A]` logo formation intro (`#site-intro`), centered pill header, and Qelzo Neural Studio drawer (`#ai-drawer`).
- `intro.js`: `[A]` logo 4-stroke drafting animation and live bounding-box flight dock into the header brand icon.
- `sky-home.js`: Front-page scroll choreography (seated chair with vertical yo-yo, freefall detach with animated air-rush lines, 3-card staggered Selected Work row, S-curve `-360°` backflip, and 60fps playable/autopilot Pixel T-Rex Dino runner).
- `ai-drawer.js`, `ai-engine.js`, `ai-weights.js`: **Qelzo** — 100% client-side Int8-quantized portfolio intent MLP and `28×28` handwritten digit Vision Lab (`scripts/train-portfolio-ai.py`).
- `content.js` & `pages.js`: Structured project/profile data (Tivzo, Attendly, CYGNUS, Qelzo) and route templates.
- `style.css`: Responsive layouts, typography, intro & sky choreography styles, and `prefers-reduced-motion` safeguards.
- `work-motion.js`, `work-sheets.js`, `project-transition.js`: WebGL flexible project sheets and card-to-cover transitions on `/work/`.
- `footer-smoke.js` & `src/components/lightswind/footer-fluid.ts`: Local WebGL fluid trails on inner-page footers and About/Contact sections.
