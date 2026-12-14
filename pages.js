import { projects, practices, profile, skills, highlights } from './content.js';

export function footer() {
  return `<footer class="site-footer"><div class="footer-top"><div><p class="eyebrow">${profile.name.toUpperCase()} / PERSONAL PORTFOLIO</p><h2>Have something in mind?<br><em>Let’s talk.</em></h2></div><div class="footer-links"><p class="eyebrow">EXPLORE</p><a href="/work/">Work</a><a href="/practice/">Skills</a><a href="/about/">About me</a><a href="/contact/">Contact</a></div><div class="footer-note"><p class="eyebrow">GET IN TOUCH</p><a href="mailto:${profile.email}">${profile.email}</a><a href="tel:${profile.phoneHref}">${profile.phone}</a><div class="profile-socials"><a href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub</a><a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a></div></div></div><div class="footer-signature"><a class="footer-wordmark" href="/" aria-label="Ashutosh Yadav homepage">ASHUTOSH</a></div><div class="footer-bottom"><span>© ${new Date().getFullYear()} ${profile.name}</span><span>ECE · SOFTWARE · ELECTRONICS</span><button data-top>Back to top</button></div></footer>`;
}
export function invitation(compact = false) {
  if (compact) return `<section class="home-contact section-pad" aria-labelledby="home-contact-title"><div data-reveal><p class="eyebrow">GET IN TOUCH</p><h2 id="home-contact-title">Have an idea?<br><em>I’d love to hear it.</em></h2></div><a class="button-dark" href="/contact/">Let’s talk</a></section>`;
  return `<section class="contact-invitation section-pad"><div class="contact-copy" data-reveal><p class="eyebrow">LET’S CONNECT</p><h2>Start with<br><em>a hello.</em></h2><p>Ask me about a project, share an idea,<br>or tell me what you’re working on.</p><a class="button-dark" href="/contact/">Get in touch</a></div><div class="contact-character contact-personal" data-reveal><span class="hello-word">hello.</span><img src="/media/ashutosh-cutout.png" alt="Ashutosh Yadav" draggable="false" loading="lazy"><span class="character-caption">ASHUTOSH YADAV<br>IDEAS IN PROGRESS.</span></div></section>`;
}
export function projectCard(p, i) {
  return `<article class="project project-${i}" data-reveal><a href="/work/${p.slug}/" aria-label="Explore ${p.title}"><div class="project-image" style="background:${p.color}"><img src="/media/${p.image}" alt="${p.caption}" loading="lazy"><span class="project-tag">${p.label}</span></div><div class="project-caption"><div><p class="eyebrow">0${i + 1} / ${p.type.toUpperCase()}</p><h3>${p.title}</h3></div><p>${p.description}</p></div></a></article>`;
}
export function workSection(full = false) {
  return `<section class="work-section section-pad" id="work"><div class="section-rail"><span>${full ? 'MY PORTFOLIO' : '01 / MY WORK'}</span><span>SOFTWARE, AI & COMMUNITY</span></div><div class="work-heading" data-reveal><h${full ? '1' : '2'}>${full ? 'My work.<br><em>My ideas.</em>' : 'Ideas I’m<br><em>bringing to life.</em>'}</h${full ? '1' : '2'}><div><p class="eyebrow">A CLOSER LOOK</p><p>Projects I’ve been building: Attendly, Tivzo, the CYGNUS technical club website, and Qelzo — my on-device AI model currently under progress.</p>${full ? `<span class="text-link">${String(projects.length).padStart(2, '0')} / SELECTED PROJECTS</span>` : `<a class="text-link" href="/work/">Explore my work</a>`}</div></div><div class="project-grid">${projects.map(projectCard).join('')}</div></section>`;
}
function practiceRows() {
  return practices.map(p => `<article class="practice-row" data-reveal><div><p class="eyebrow">${p.number} / SKILLS</p><h3>${p.title}</h3><p>${p.text}</p><span class="practice-tags">${p.tags}</span><a href="/work/" class="text-link">See my work</a></div><div class="practice-visual"><span>${p.subtitle}</span><img src="/media/${p.image}" alt="${p.alt}" width="1536" height="1024" loading="lazy" decoding="async"><span>${p.number} / THINKING + MAKING</span></div></article>`).join('');
}
function skyWorkCards() {
  const featuredSlugs = ['tivzo', 'attendly', 'qelzo'];
  const featured = featuredSlugs.map(slug => projects.find(p => p.slug === slug)).filter(Boolean);
  const tilts = ['-3.6deg', '1.1deg', '-2.4deg'];
  const shifts = ['20px', '-22px', '36px'];
  const accents = ['#f4c542', '#cbd5fb', '#cbe4f9'];
  return featured.map((p, i) => `<article class="sky-card sky-card-${i} project" style="--card-tilt:${tilts[i]};--card-shift:${shifts[i]};--card-accent:${accents[i]}" data-reveal>
    <a href="/work/${p.slug}/" aria-label="Explore ${p.title}">
      <div class="sky-card-frame project-image" style="background:${p.color}">
        <img src="/media/${p.image}" alt="${p.caption}" loading="lazy">
        ${p.status === 'Under progress' ? '<span class="sky-card-badge">UNDER PROGRESS</span>' : ''}
      </div>
      <div class="sky-card-meta">
        <div>
          <span class="sky-card-type">${(p.status === 'Under progress' ? `${p.type} · Under progress` : p.type).toUpperCase()}</span>
          <h3>${p.title}</h3>
        </div>
        <span class="sky-card-arrow" aria-hidden="true">→</span>
      </div>
    </a>
  </article>`).join('');
}

export function home() {
  return `<div class="home-page sky-home">
    <div class="sky-traveller" aria-hidden="true">
      <div class="sky-pose sky-pose-sit">
        <img src="/media/sky-sit.webp" alt="" width="572" height="760" fetchpriority="high">
        <svg class="sky-yoyo" viewBox="0 0 32 164" fill="none">
          <line class="sky-yoyo-string" x1="16" y1="0" x2="16" y2="118" stroke="#1b222a" stroke-width="1.65" stroke-linecap="round"/>
          <g class="sky-yoyo-disc" transform="translate(16 128)">
            <circle r="11" fill="#1b222a" stroke="#f3f7fb" stroke-width="1.8"/>
            <path d="M-6.5 0H6.5M0 -6.5V6.5" stroke="#f0b42988" stroke-width="1.3" stroke-linecap="round"/>
            <circle r="4.1" fill="#f0b429"/>
          </g>
        </svg>
      </div>
      <div class="sky-pose sky-pose-fall">
        <svg class="sky-air-aura" viewBox="0 0 420 440" fill="none">
          <path class="sky-air-line l1" d="M56 360 C 42 275, 48 180, 72 88"/>
          <path class="sky-air-line l2" d="M28 300 C 18 230, 26 150, 44 96"/>
          <path class="sky-air-line l3" d="M364 374 C 382 288, 376 196, 348 102"/>
          <path class="sky-air-line l4" d="M394 316 C 404 244, 396 168, 376 112"/>
          <path class="sky-air-line l5" d="M126 418 C 116 368, 120 322, 134 278"/>
          <path class="sky-air-line l6" d="M294 410 C 310 356, 308 304, 292 256"/>
          <path class="sky-air-swirl s1" d="M74 152 C 52 136, 58 106, 84 114 C 102 120, 96 144, 78 138"/>
          <path class="sky-air-swirl s2" d="M344 204 C 368 188, 362 158, 336 166 C 318 172, 324 196, 340 190"/>
        </svg>
        <img src="/media/sky-fall.webp" alt="" width="682" height="700" fetchpriority="high">
      </div>
    </div>

    <section class="sky-hero" id="sky-hero" aria-labelledby="hero-title">
      <img class="sky-cloud sky-cloud-h1" src="/media/sky-cloud-wide.webp" alt="" width="960" height="420">
      <h1 class="sky-giant-word" id="hero-title">ASHUTOSH</h1>
      <img class="sky-cloud sky-cloud-h2" src="/media/sky-cloud-puff.webp" alt="" width="680" height="340">
      <img class="sky-cloud sky-cloud-h3" src="/media/sky-cloud-wide.webp" alt="" width="960" height="420">
      <div class="sky-chair-anchor" aria-hidden="true">
        <img src="/media/sky-chair.webp" alt="" width="405" height="720" fetchpriority="high">
      </div>
      <div class="sky-hero-bar section-pad">
        <p class="sky-hero-role"><span>&lt;/&gt;</span> SOFTWARE DEVELOPER</p>
      </div>
    </section>

    <section class="sky-about section-pad" id="sky-about" aria-labelledby="sky-about-title">
      <img class="sky-cloud sky-cloud-a1" src="/media/sky-cloud-puff.webp" alt="" width="680" height="340" loading="lazy">
      <div class="sky-sticker sky-sticker-chip" aria-hidden="true">
        <svg viewBox="0 0 64 64" fill="none">
          <rect x="14" y="14" width="36" height="36" rx="7" fill="#1d242c" stroke="#0f1419" stroke-width="2"/>
          <rect x="22" y="22" width="20" height="20" rx="3" fill="#2b3540" stroke="#f0b429" stroke-width="1.6"/>
          <path d="M22 6v8M32 6v8M42 6v8M22 50v8M32 50v8M42 50v8M6 22h8M6 32h8M6 42h8M50 22h8M50 32h8M50 42h8" stroke="#1d242c" stroke-width="2.6" stroke-linecap="round"/>
          <circle cx="32" cy="32" r="3.2" fill="#f0b429"/>
        </svg>
      </div>
      <div class="sky-about-inner" data-reveal>
        <p class="sky-eyebrow">ABOUT ME</p>
        <h2 id="sky-about-title">A life behind<br>code &amp; circuits.</h2>
        <p class="sky-about-lead">I’m Ashutosh, a second-year ECE student at BTKIT working across full-stack development, microcontrollers, and on-device AI. I build tools that take friction out of campus and event workflows, and hardware experiments where code meets the physical world.</p>
        <a href="#work" class="sky-inline-link">See what I’ve built <span aria-hidden="true">↓</span></a>
      </div>
      <div class="sky-sticker sky-sticker-term" aria-hidden="true">
        <div class="sky-term-top"><i></i><i></i><i></i></div>
        <div class="sky-term-body"><span>&gt;_</span><b>esp32 · react</b></div>
      </div>
    </section>

    <section class="sky-work section-pad" id="work" aria-labelledby="sky-work-title">
      <img class="sky-cloud sky-cloud-w1" src="/media/sky-cloud-wide.webp" alt="" width="960" height="420" loading="lazy">
      <img class="sky-cloud sky-cloud-w2" src="/media/sky-cloud-puff.webp" alt="" width="680" height="340" loading="lazy">
      <div class="sky-work-head" data-reveal>
        <h2 id="sky-work-title">Selected work.</h2>
        <p>From live event QR workspaces and campus attendance to an in-browser neural model.</p>
      </div>
      <div class="sky-card-grid">${skyWorkCards()}</div>
    </section>

    <section class="sky-experience section-pad" id="sky-experience" aria-labelledby="sky-exp-title">
      <img class="sky-cloud sky-cloud-e1" src="/media/sky-cloud-puff.webp" alt="" width="680" height="340" loading="lazy">
      <img class="sky-cloud sky-cloud-e2" src="/media/sky-cloud-wide.webp" alt="" width="960" height="420" loading="lazy">
      <div class="sky-exp-head" data-reveal>
        <p class="sky-eyebrow">HOW I GROW</p>
        <h2 id="sky-exp-title">Experience.</h2>
      </div>
      <div class="sky-exp-stage">
        <svg class="sky-flight-svg" viewBox="0 0 1200 1040" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path id="sky-flight-path" d="M 935 40 C 955 240, 235 280, 245 505 C 255 725, 885 755, 845 995" stroke="#1e283522" stroke-width="2" stroke-dasharray="8 11" stroke-linecap="round"/>
          <path id="sky-flight-trail" d="M 935 40 C 955 240, 235 280, 245 505 C 255 725, 885 755, 845 995" stroke="#1e283578" stroke-width="2.2" stroke-dasharray="9 11" stroke-linecap="round"/>
          <g transform="translate(805 180) rotate(-25)" stroke="#1e283599" stroke-width="1.6" stroke-linejoin="round">
            <path d="M0 10 L22 0 L13 20 L10 12 Z"/><path d="M22 0 L10 12"/>
          </g>
          <circle cx="935" cy="40" r="5" fill="#eef6fc" stroke="#1e2835" stroke-width="2"/>
          <circle cx="245" cy="505" r="5" fill="#eef6fc" stroke="#1e2835" stroke-width="2"/>
          <circle cx="845" cy="995" r="5" fill="#eef6fc" stroke="#1e2835" stroke-width="2"/>
        </svg>

        <article class="sky-milestone sky-ms-right" data-reveal>
          <span class="sky-ms-date">MAY — SEP 2026</span>
          <h3>Google Student Ambassador</h3>
          <p class="sky-ms-org">Campus Community &amp; Technical Meets</p>
          <p class="sky-ms-desc">Hosted student meets and hands-on sessions, building communication and technical leadership across campus.</p>
          <div class="sky-ms-tags"><span>Community</span><span>Workshops</span></div>
        </article>

        <article class="sky-milestone sky-ms-left" data-reveal>
          <span class="sky-ms-date">LEADERSHIP · PRESENT</span>
          <h3>Club Lead &amp; Web Architect</h3>
          <p class="sky-ms-org">CYGNUS Technical Club</p>
          <p class="sky-ms-desc">Running BTKIT’s technical club and engineering its web platform for projects, events, member directory, and applications.</p>
          <div class="sky-ms-tags"><span>React</span><span>PostgreSQL</span><span>Leadership</span></div>
        </article>

        <article class="sky-milestone sky-ms-center" data-reveal>
          <span class="sky-ms-date">${profile.year.toUpperCase()} · B.TECH</span>
          <h3>Electronics &amp; Communication Engineering</h3>
          <p class="sky-ms-org">${profile.college}</p>
          <p class="sky-ms-desc">Combining core electronics and robotics coursework with full-stack software and in-browser AI experiments like Qelzo.</p>
          <div class="sky-ms-tags"><span>C / C++</span><span>ESP32 &amp; Robotics</span><span>Qelzo AI</span></div>
        </article>
      </div>
    </section>

    <div class="sky-horizon-bridge" aria-hidden="true"></div>

    <section class="sky-landing section-pad" id="sky-landing" aria-labelledby="sky-land-title">
      <img class="sky-cloud sky-cloud-night1" src="/media/sky-cloud-wide.webp" alt="" width="960" height="420" loading="lazy">
      <img class="sky-cloud sky-cloud-night2" src="/media/sky-cloud-puff.webp" alt="" width="680" height="340" loading="lazy">
      <div class="sky-landing-main">
        <div class="sky-landing-copy">
          <p class="sky-eyebrow">GET IN TOUCH</p>
          <h2 id="sky-land-title">Let’s build<br>something<span>.</span></h2>
        </div>
      </div>
      <div class="sky-dino-wrap">
        <div class="sky-dino-stage" role="button" tabindex="0" aria-label="Pixel Dino runner game — press Space or click to jump">
          <canvas class="sky-dino-canvas" width="1120" height="132"></canvas>
        </div>
        <div class="sky-ground-line" aria-hidden="true"></div>
        <footer class="sky-footer-bar">
          <a href="mailto:${profile.email}">${profile.email}</a>
          <div class="sky-footer-links">
            <a href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
            <a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
            <a href="/practice/">Skills →</a>
            <a href="/about/">About →</a>
            <a href="/contact/">Contact →</a>
          </div>
          <button type="button" class="sky-top-btn" data-top>Back to chair ↑</button>
        </footer>
      </div>
    </section>
  </div>`;
}
export function workPage() { return `<div class="inner-page">${workSection(true)}${invitation()}${footer()}</div>`; }
export function aboutPage() {
  return `<div class="inner-page about-page"><div class="about-portrait-hold"><section class="about-portrait-hero" aria-labelledby="about-name"><div class="about-architecture" aria-hidden="true"><img src="/media/about-stone-gallery.png" alt="" width="1672" height="941" fetchpriority="high"></div><div class="about-portrait"><img src="/media/ashutosh-cutout.png" alt="Portrait of Ashutosh Yadav" draggable="false" width="1086" height="1448" fetchpriority="high"></div><div class="about-identity"><p class="about-discipline">ECE student · Software & electronics</p><h1 id="about-name"><span>Ashutosh</span> <span class="about-surname">Yadav</span></h1><p class="about-signature">Curious by nature. Always exploring.</p></div></section></div>  <section class="about-story section-pad" id="story"><p class="eyebrow">THE WAY I THINK</p><h2>Imagination meets<br><em>implementation.</em></h2><div class="story-columns"><p>I’m Ashutosh Yadav, a second-year B.Tech student in Electronics and Communication Engineering at Bipin Tripathi Kumaon Institute of Technology. I enjoy working across software and electronics—from React and PostgreSQL to ESP32, Arduino, and robotics.</p><p>For me, learning works best when I can make something with it. I like turning an idea into a project, testing it, and refining the details. That curiosity connects my software work, electronics interests, and the technical club I run, CYGNUS.</p></div></section><section class="profile-experience section-pad"><div class="section-rail"><span>02 / MY JOURNEY</span><span>LEARNING & LEADERSHIP</span></div><h2>Beyond<br><em>the projects.</em></h2><p class="profile-education">${profile.year} · ${profile.course}<br>${profile.college}</p><div class="profile-highlights">${highlights.map(item => `<article data-reveal><p class="eyebrow">${item.label}</p><h3>${item.title}</h3><p>${item.text}</p></article>`).join('')}</div></section><section class="values section-pad"><div class="section-rail"><span>03 / THE APPROACH</span><span>CURIOSITY, WITH PURPOSE</span></div>${['Start with a question.','Make the idea tangible.','Care about the details.'].map((title,i)=>`<article data-reveal><span>0${i+1}</span><h3>${title}</h3><p>${['Understand what matters before choosing how to build it.','Prototype the important interaction early. Learn by making.','Refine the experience across screens, states, and small moments.'][i]}</p></article>`).join('')}</section><section class="toolkit section-pad"><p class="eyebrow">04 / MY TOOLKIT</p><h2>Code, circuits,<br><em>and creative tools.</em></h2><p>The skills and tools I’m working with across software, electronics, and creative projects.</p><div class="toolkit-track personal-toolkit">${skills.map((x,i)=>`<div class="toolkit-card" data-reveal style="--card-index:${i}"><small>${String(i+1).padStart(2, '0')} / MY TOOLKIT</small><span>${x}</span></div>`).join('')}</div></section>${invitation()}${footer()}</div>`;
}
export function practicePage() {
  return `<div class="inner-page skills-page"><section class="practice-page-hero section-pad"><p class="eyebrow">MY SKILLS / EXPLORING + REFINING</p><h1>Software. Circuits.<br><em>People.</em></h1><p>I’m an ECE student with interests across technology.<br>Here’s where I’m putting my curiosity to work.</p></section><section class="practice-section section-pad">${practiceRows()}</section><section class="working-note section-pad"><p class="eyebrow">WHERE IT BEGINS</p><h2>One idea.<br><em>Room to grow.</em></h2><p>From software projects to microcontrollers,<br>I’m learning by building and sharing what I discover.</p><a class="text-link" href="/work/">Explore my work</a></section>${invitation()}${footer()}</div>`;
}
export function contactPage() {
  return `<div class="inner-page"><section class="contact-page section-pad"><div class="contact-sheet" aria-hidden="true"><svg viewBox="0 0 520 560" role="presentation"><defs><linearGradient id="contact-metal" x1="10%" y1="5%" x2="90%" y2="95%"><stop offset="0" stop-color="#5c665f"/><stop offset=".18" stop-color="#dfe4dc"/><stop offset=".38" stop-color="#7b877f"/><stop offset=".56" stop-color="#39443f"/><stop offset=".76" stop-color="#bfc8be"/><stop offset="1" stop-color="#69756c"/></linearGradient><linearGradient id="contact-glint" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><path class="contact-loop" d="M113 438C45 376 63 250 125 142 190 29 326 4 408 79c83 76 93 220 44 333-32 74-91 111-157 104l-15-70c44-10 67-38 72-81 11-98 2-202-41-237-43-35-106-12-155 48-47 58-68 131-43 178z" fill="url(#contact-metal)" fill-rule="evenodd"/><path class="contact-glint" d="M110 393C77 293 130 111 293 52c-82 47-143 111-171 188-22 61-20 112-12 153z"/></svg></div><p class="eyebrow">CONTACT ASHUTOSH</p><h1>Good things<br>start with<br><em>hello.</em></h1><div class="contact-page-intro"><p>Want to know more about my work?<br>Send me an idea, a question, or a hello.</p><div class="contact-details"><a href="mailto:${profile.email}">${profile.email}</a><a href="tel:${profile.phoneHref}">${profile.phone}</a></div><div class="profile-socials"><a href="${profile.github}" target="_blank" rel="noopener noreferrer">GitHub</a><a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn</a></div><a href="#brief" class="text-link">Write me a note</a></div></section><section class="brief-section section-pad" id="brief"><div><p class="eyebrow">01 / A PLACE TO BEGIN</p><h2>What’s on<br><em>your mind?</em></h2><p>Write a few thoughts for me.<br>Copy your note, then send it by email.</p><p class="disclosure">This form copies your note. Send it to me using the email address above.</p></div><form id="brief-form"><fieldset><legend><span>01</span>What’s on your mind?</legend><div class="topic-options">${['A project','An opportunity','A collaboration','Just saying hello'].map((v,i)=>`<label><input type="checkbox" name="topic" value="${v}"${i===0?' checked':''}><span>${v}</span></label>`).join('')}</div></fieldset><fieldset><legend><span>02</span>A little about you</legend><div class="field-row"><label>Your name<input name="name" autocomplete="name" required placeholder="Alex Morgan"></label><label>Your email<input type="email" name="email" autocomplete="email" required placeholder="alex@example.com"></label></div></fieldset><fieldset><legend><span>03</span>What are you thinking?</legend><label class="message-label" for="message">Your idea</label><textarea id="message" name="message" required rows="4" placeholder="A little context is a good place to start…"></textarea></fieldset><button class="button-dark" type="submit">Copy your note</button><p id="brief-status" role="status"></p></form></section>${footer()}</div>`;
}
export function projectPage(slug) {
  const p = projects.find(x => x.slug === slug); if (!p) return notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return `<div class="inner-page project-page"><section class="case-heading section-pad"><a href="/work/" class="text-link">Back to work</a><h1>${p.title}</h1><div><p>${p.description}</p><span class="eyebrow">${p.label} / ASHUTOSH YADAV</span></div></section><figure class="case-cover"><img src="/media/${p.image}" alt="${p.caption}"><figcaption>${p.caption}</figcaption></figure><section class="case-overview section-pad"><div class="case-meta"><div><small>COLLECTION</small><span>${p.collection}</span></div><div><small>FOCUS</small><span>${p.type}</span></div><div><small>STATUS</small><span>${p.status}</span></div></div><div class="case-story"><p class="eyebrow">01 / THE IDEA</p><h2>What I wanted<br><em>to explore.</em></h2><p>${p.idea}</p><div class="case-project-links">${p.openAI ? `<button type="button" class="text-link" data-open-ai>${p.linkLabel}</button><a href="${p.repo}" target="_blank" rel="noopener noreferrer" class="text-link">Source on GitHub</a>` : `<a href="${p.href}" target="_blank" rel="noopener noreferrer" class="text-link">${p.linkLabel}</a>${p.repo !== p.href ? `<a href="${p.repo}" target="_blank" rel="noopener noreferrer" class="text-link">Source on GitHub</a>` : ''}`}</div></div></section><section class="case-detail section-pad"><div class="section-rail"><span>02 / A CLOSER LOOK</span><span>THE DETAILS</span></div><div class="case-detail-grid"><div class="detail-image"><img src="/media/${p.image}" alt="${p.caption}" loading="lazy"></div><div><h3>${p.detailTitle}</h3><p>${p.detail}</p><ol>${p.points.map(point => `<li>${point}</li>`).join('')}</ol><p class="disclosure">${p.note}</p></div></div></section><a class="next-project section-pad" href="/work/${next.slug}/"><span class="eyebrow">KEEP EXPLORING</span><h2>${next.title}</h2></a>${footer()}</div>`;
}
export function notFound() { return `<section class="not-found section-pad"><p class="eyebrow">404 / A SMALL DETOUR</p><h1>Something else<br>is waiting.</h1><a class="button-dark" href="/">Back to the beginning</a></section>${footer()}`; }
