<div align="center">

<img src="public/apple-touch-icon.png" width="84" alt="Ashutosh Yadav logo">

# Ashutosh Yadav

**Software · Electronics · On-device AI**

Second-year B.Tech ECE student at Bipin Tripathi Kumaon Institute of Technology,<br>
building web apps, microcontroller projects, and small neural models that run right in the browser.

[**Live site → ashutoshyadav.dev**](https://ashutoshyadav.dev) &nbsp;·&nbsp;
[GitHub](https://github.com/octoqbit) &nbsp;·&nbsp;
[LinkedIn](https://www.linkedin.com/in/ashutosh-yadav-btkit) &nbsp;·&nbsp;
[Email](mailto:aymail247@gmail.com)

</div>

---

![Portfolio hero — Ashutosh seated in a chair among the clouds](docs/screenshots/hero.png)

## ✦ About this portfolio

This is my personal portfolio, designed and built from scratch. Instead of a static page, the homepage tells a short scroll story:

1. **Logo intro:** my `[A]` mark draws itself stroke by stroke, then flies into the header.
2. **The chair:** I'm sitting in the sky, spinning a yo-yo.
3. **The fall:** as you scroll, I leave the chair and fall through the clouds while air rushes past.
4. **The flight:** I backflip along a dashed S-curve past my experience milestones.
5. **The landing:** the sky turns to midnight, and a pixel dino you can play runs over code-bracket obstacles.

It's written in vanilla JavaScript (no framework), with Three.js only where WebGL is needed.

## ✦ Highlights

| | |
|---|---|
| 🎬 **Scroll-driven storytelling** | Character, chair, yo-yo, and flight path are all driven by scroll position and frame-rate-independent damping. |
| 🧠 **Qelzo: on-device AI** | My own small neural studio inside the site: an Int8-quantized intent model that answers questions about my work, plus a 28×28 digit "Vision Lab" that shows neuron activations as you draw. No server, no API keys. |
| 🦖 **Playable pixel dino** | Runs on autopilot, or take over with `Space`, `↑`, or a tap. |
| 🌊 **WebGL details** | Flexible project "sheets" on `/work/` and fluid smoke trails in the footers. |
| ♿ **Accessible by default** | Respects `prefers-reduced-motion`, has a skip link, supports the keyboard, and every image has alt text. |
| ⚡ **Lightweight** | Static build, routes load directly, and heavy modules load only when needed. |

## ✦ Selected work

![Selected work — Tivzo, Attendly, and Qelzo](docs/screenshots/work.png)

| Project | What it is | Stack | Links |
|---|---|---|---|
| **Tivzo** | Event workspace for registration, QR tickets, guest lists, and check-in | React · TypeScript · Supabase | [Live](https://tivzo.saclub-tech.workers.dev/) · [Code](https://github.com/octoqbit/tivzo) |
| **Attendly** | Attendance management with student, faculty, and admin views | React · JavaScript · Supabase | [Live](https://attendlytrack.vercel.app) · [Code](https://github.com/octoqbit/attendly) |
| **CYGNUS** | Website for the technical club I run: projects, events, members | React · PostgreSQL | [Live](https://cygnusclub.vercel.app) · [Code](https://github.com/octoqbit/cygnus.club) |
| **Qelzo** 🚧 | In-browser neural engine and Vision Lab, still in progress | JavaScript · Python (training) | Try it with the **Ask Qelzo** button on the site |

## ✦ Experience

- **Google Student Ambassador** (May – Sep 2026): hosted student meets and hands-on sessions on campus.
- **Club Lead & Web Architect, CYGNUS**: running BTKIT's technical club and building its web platform.
- **Cisco: Introduction to IoT** certification.
- **B.Tech, Electronics & Communication Engineering**, BTKIT (second year).

**Toolkit:** C · C++ · React · PostgreSQL · Git · ESP32 · Arduino · Robotics · Canva · CapCut

## ✦ Built with

![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![JavaScript](https://img.shields.io/badge/Vanilla_JS-ES_Modules-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-0.180-000000?logo=threedotjs&logoColor=white)
![Node test](https://img.shields.io/badge/Tests-node%3Atest-339933?logo=nodedotjs&logoColor=white)

## ✦ Run it locally

```sh
git clone https://github.com/octoqbit/ashutoshportfolio.git
cd ashutoshportfolio
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the local dev server |
| `npm run build` | Production build into `dist/`, with a directly loadable page for every route |
| `npm test` | Run the unit tests |
| `npm run validate` | Syntax check → tests → build → check routes, links, images, and CSS assets |

**Deploying:** publish `dist/` at the domain root and serve `404.html` for unknown routes.

## ✦ Project structure

```
├── index.html          App shell: logo intro, pill header, Qelzo drawer
├── main.js             Router, page lifecycle, dialogs
├── pages.js            Page templates
├── content.js          Profile, projects, skills (edit this to update content)
├── intro.js            [A] logo formation and header dock
├── sky-home.js         Homepage scroll story and pixel dino game
├── ai-*.js             Qelzo engine, weights, and drawer UI
├── work-*.js           WebGL project sheets on /work/
├── style.css           All styles and responsive and reduced-motion rules
├── public/media/       Illustrations, covers, fonts
├── scripts/            Build, route, and validation helpers + Qelzo training script
└── tests/              node:test suites
```

---

<div align="center">

![Let's build something.](docs/screenshots/footer.png)

**Have an idea or opportunity? Let's build something.**<br>
📧 [aymail247@gmail.com](mailto:aymail247@gmail.com)

<sub>Designed and built by Ashutosh Yadav · © 2026</sub>

</div>
