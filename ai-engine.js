import { AI_WEIGHTS } from './ai-weights.js';
import { profile, projects, practices, skills, highlights } from './content.js';

function decodeBase64Bytes(b64) {
  if (typeof atob === 'function') {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  return new Uint8Array(Buffer.from(b64, 'base64'));
}

export function decodeTensor({ shape, scale, data }) {
  const u8 = decodeBase64Bytes(data);
  const i8 = new Int8Array(u8.buffer, u8.byteOffset, u8.byteLength);
  const out = new Float32Array(i8.length);
  for (let i = 0; i < i8.length; i++) out[i] = i8[i] * scale;
  return { shape, values: out };
}

function gelu(x) {
  const inner = 0.7978845608 * (x + 0.044715 * x * x * x);
  return 0.5 * x * (1 + Math.tanh(inner));
}

function denseGelu(input, W, b, inDim, outDim) {
  const out = new Float32Array(outDim);
  for (let j = 0; j < outDim; j++) {
    let sum = b[j];
    for (let i = 0; i < inDim; i++) {
      sum += input[i] * W[i * outDim + j];
    }
    out[j] = gelu(sum);
  }
  return out;
}

function denseLinear(input, W, b, inDim, outDim) {
  const out = new Float32Array(outDim);
  for (let j = 0; j < outDim; j++) {
    let sum = b[j];
    for (let i = 0; i < inDim; i++) {
      sum += input[i] * W[i * outDim + j];
    }
    out[j] = sum;
  }
  return out;
}

function softmax1D(logits) {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > maxVal) maxVal = logits[i];
  const probs = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const e = Math.exp(logits[i] - maxVal);
    probs[i] = e;
    sum += e;
  }
  const inv = sum > 0 ? 1 / sum : 0;
  for (let i = 0; i < probs.length; i++) probs[i] *= inv;
  return probs;
}

// Exact unsigned 32-bit FNV-1a matching scripts/train-portfolio-ai.py
export function fnv1a32(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function encodeText(query, dim = 512) {
  const clean = String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const vec = new Float32Array(dim);
  if (!clean) return vec;

  const words = clean.split(' ');
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const idx = fnv1a32(`w:${w}`) % dim;
    const sign = (fnv1a32(`s:${w}`) & 1) === 0 ? 1 : -1;
    vec[idx] += 1.5 * sign;
    if (i + 1 < words.length) {
      const bg = `b:${w}_${words[i + 1]}`;
      const bidx = fnv1a32(bg) % dim;
      const bsign = (fnv1a32(`s:${bg}`) & 1) === 0 ? 1 : -1;
      vec[bidx] += 1.25 * bsign;
    }
  }

  const padded = `^${clean}$`;
  for (const n of [3, 4]) {
    const weight = n === 3 ? 0.75 : 0.6;
    for (let i = 0; i <= padded.length - n; i++) {
      const gram = `c${n}:${padded.slice(i, i + n)}`;
      const gidx = fnv1a32(gram) % dim;
      const gsign = (fnv1a32(`s:${gram}`) & 1) === 0 ? 1 : -1;
      vec[gidx] += weight * gsign;
    }
  }

  let normSq = 0;
  for (let i = 0; i < dim; i++) normSq += vec[i] * vec[i];
  if (normSq > 1e-12) {
    const inv = 1 / Math.sqrt(normSq);
    for (let i = 0; i < dim; i++) vec[i] *= inv;
  }
  return vec;
}

// Bounding-box crop -> 20x20 bilinear scale -> center-of-mass 28x28 tensor (matches training pipeline)
export function normalizeGrid28(gray, width, height) {
  let minX = width, minY = height, maxX = -1, maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (gray[y * width + x] > 0.08) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const out = new Float32Array(784);
  if (maxX < minX || maxY < minY) return out;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const scale = 20 / Math.max(cw, ch);
  const nw = Math.max(1, Math.round(cw * scale));
  const nh = Math.max(1, Math.round(ch * scale));

  // Bilinear resize of cropped ink into nw x nh
  const resized = new Float32Array(nw * nh);
  for (let ty = 0; ty < nh; ty++) {
    const sy = minY + ((ty + 0.5) / nh) * ch - 0.5;
    const y0 = Math.max(minY, Math.min(maxY, Math.floor(sy)));
    const y1 = Math.max(minY, Math.min(maxY, y0 + 1));
    const wy = Math.max(0, Math.min(1, sy - y0));
    for (let tx = 0; tx < nw; tx++) {
      const sx = minX + ((tx + 0.5) / nw) * cw - 0.5;
      const x0 = Math.max(minX, Math.min(maxX, Math.floor(sx)));
      const x1 = Math.max(minX, Math.min(maxX, x0 + 1));
      const wx = Math.max(0, Math.min(1, sx - x0));
      const v00 = gray[y0 * width + x0];
      const v10 = gray[y0 * width + x1];
      const v01 = gray[y1 * width + x0];
      const v11 = gray[y1 * width + x1];
      resized[ty * nw + tx] = (v00 * (1 - wx) + v10 * wx) * (1 - wy) + (v01 * (1 - wx) + v11 * wx) * wy;
    }
  }

  const temp = new Float32Array(784);
  const ox = Math.floor((28 - nw) / 2);
  const oy = Math.floor((28 - nh) / 2);
  for (let y = 0; y < nh; y++) {
    for (let x = 0; x < nw; x++) {
      temp[(oy + y) * 28 + (ox + x)] = resized[y * nw + x];
    }
  }

  let total = 0, sumX = 0, sumY = 0;
  for (let y = 0; y < 28; y++) {
    for (let x = 0; x < 28; x++) {
      const v = temp[y * 28 + x];
      total += v;
      sumX += v * x;
      sumY += v * y;
    }
  }
  if (total > 1e-5) {
    const shiftX = Math.max(-4, Math.min(4, Math.round(13.5 - sumX / total)));
    const shiftY = Math.max(-4, Math.min(4, Math.round(13.5 - sumY / total)));
    for (let y = 0; y < 28; y++) {
      const ny = y + shiftY;
      if (ny < 0 || ny >= 28) continue;
      for (let x = 0; x < 28; x++) {
        const nx = x + shiftX;
        if (nx < 0 || nx >= 28) continue;
        out[ny * 28 + nx] = temp[y * 28 + x];
      }
    }
  }

  let maxVal = 0;
  for (let i = 0; i < 784; i++) if (out[i] > maxVal) maxVal = out[i];
  if (maxVal > 1e-5) {
    for (let i = 0; i < 784; i++) out[i] /= maxVal;
  }
  return out;
}

function projectBySlug(slug) {
  return projects.find(p => p.slug === slug);
}

function buildIntentResponse(intent) {
  const attendly = projectBySlug('attendly');
  const tivzo = projectBySlug('tivzo');
  const cygnus = projectBySlug('cygnus');

  switch (intent) {
    case 'greeting':
      return {
        text: `Hi! I'm Qelzo — Ashutosh's on-device neural model running 100% locally in your browser with zero external API calls. Ask me about his projects (Attendly, Tivzo, CYGNUS), his ECE & software toolkit, or switch to the Qelzo Vision Lab tab to watch a live classifier fire in real time.`,
        actions: [
          { label: 'Explore Work', href: '/work/' },
          { label: 'Try Qelzo Vision Lab →', tab: 'lab' },
        ],
      };
    case 'identity':
      return {
        text: `${profile.name} is a ${profile.year.toLowerCase()} ${profile.course} student at ${profile.college} (BTKIT). He works across software interfaces and physical electronics — building web apps like Attendly and Tivzo, leading the CYGNUS technical club, and experimenting with ESP32, Arduino, and robotics.`,
        actions: [
          { label: 'About Ashutosh', href: '/about/' },
          { label: 'View Projects', href: '/work/' },
        ],
      };
    case 'education':
      return {
        text: `Ashutosh is currently in his ${profile.year.toLowerCase()} pursuing a ${profile.course} at ${profile.college} (BTKIT). His ECE coursework informs his hands-on interest in core electronics, microcontrollers (ESP32, Arduino), IoT, and robotics alongside full-stack software development.`,
        actions: [
          { label: 'Read Journey on About', href: '/about/' },
          { label: 'Skills & Toolkit', href: '/practice/' },
        ],
      };
    case 'projects_overview':
      return {
        text: `Ashutosh's featured work highlights four builds:\n• Attendly — role-based attendance management with student, faculty, and admin dashboards plus face-scanning workflows.\n• Tivzo — an event-management workspace for registrations, QR tickets, guest lists, and continuous scanning (live at tivzo.saclub-tech.workers.dev).\n• CYGNUS — the community platform and admin suite for the technical club he runs.\n• Qelzo (Under progress) — this custom in-browser neural engine and Vision Lab running locally on your device.`,
        actions: [
          { label: 'Attendly Case Study', href: '/work/attendly/' },
          { label: 'Tivzo Case Study', href: '/work/tivzo/' },
          { label: 'CYGNUS Case Study', href: '/work/cygnus/' },
          { label: 'Qelzo (Under Progress)', href: '/work/qelzo/' },
        ],
      };
    case 'attendly':
      return {
        text: `${attendly.title} is an attendance-management application featuring dedicated student, faculty, and administrator dashboards, class management, attendance logs, a face-scanning workflow, and Supabase authentication/records (built with React and JavaScript).`,
        actions: [
          { label: 'Visit Attendly Live ↗', href: attendly.href, external: true },
          { label: 'Attendly Case Study', href: '/work/attendly/' },
          { label: 'Source on GitHub ↗', href: attendly.repo, external: true },
        ],
      };
    case 'tivzo':
      return {
        text: `${tivzo.title} is an event-management workspace bringing together organiser dashboards, participant registration pages, QR ticket previews, CSV guest reports, and a continuous check-in scanner — built with React, TypeScript, and Supabase, and deployed live.`,
        actions: [
          { label: 'Visit Tivzo Live ↗', href: tivzo.href, external: true },
          { label: 'Tivzo Case Study', href: '/work/tivzo/' },
          { label: 'Source on GitHub ↗', href: tivzo.repo, external: true },
        ],
      };
    case 'cygnus':
      return {
        text: `CYGNUS is the technical club Ashutosh runs. He built its web platform to connect club projects, events, member applications, a public team directory, photo albums, and admin publishing workflows in one home for the student community.`,
        actions: [
          { label: 'Visit CYGNUS Live ↗', href: cygnus.href, external: true },
          { label: 'CYGNUS Case Study', href: '/work/cygnus/' },
          { label: 'Source on GitHub ↗', href: cygnus.repo, external: true },
        ],
      };
    case 'skills_software':
      return {
        text: `On the software side, Ashutosh works with C, C++, React, TypeScript/JavaScript, PostgreSQL, Supabase, and Git — focusing on turning complex multi-role workflows (like QR event check-ins in Tivzo and role dashboards in Attendly) into clean, intuitive interfaces.`,
        actions: [
          { label: 'Explore Skills', href: '/practice/' },
          { label: 'See Software Projects', href: '/work/' },
        ],
      };
    case 'skills_hardware':
      return {
        text: `As an ECE student, Ashutosh explores core electronics, ESP32, Arduino, sensors, and robotics — connecting code directly with physical hardware. He has also completed Cisco's Introduction to IoT certification.`,
        actions: [
          { label: 'Skills & Electronics', href: '/practice/' },
          { label: 'About & Certifications', href: '/about/' },
        ],
      };
    case 'achievements':
      return {
        text: `Key highlights from Ashutosh's journey:\n• Google Student Ambassador (May–September 2026) — hosted student meets and led community engagement.\n• Running CYGNUS — leads the technical club and built its web platform.\n• College Techfest — won two techfest contests.\n• Certification — completed Cisco's Introduction to IoT.`,
        actions: [
          { label: 'View Full Journey', href: '/about/' },
        ],
      };
    case 'creative_tools':
      return {
        text: `Alongside code and circuits (${skills.slice(0, 5).join(', ')}), Ashutosh uses Canva and CapCut for visual design and video storytelling. His working approach centers on three habits: start with a clear question, prototype the tangible interaction early, and refine small details across screens.`,
        actions: [
          { label: 'Skills Page', href: '/practice/' },
          { label: 'About Page', href: '/about/' },
        ],
      };
    case 'contact':
      return {
        text: `You can reach Ashutosh directly at ${profile.email} or by phone at ${profile.phone}. You can also use the interactive brief builder on the Contact page to compose and copy a structured note.`,
        actions: [
          { label: 'Copy Email', copy: profile.email },
          { label: `Email ${profile.email}`, href: `mailto:${profile.email}`, external: true },
          { label: 'Open Contact Page', href: '/contact/' },
        ],
      };
    case 'socials':
      return {
        text: `You can explore Ashutosh's open-source repositories on GitHub (@octoqbit) and connect with him on LinkedIn:`,
        actions: [
          { label: 'GitHub (@octoqbit) ↗', href: profile.github, external: true },
          { label: 'LinkedIn ↗', href: profile.linkedin, external: true },
        ],
      };
    case 'ai_architecture':
      return {
        text: `Qelzo (pronounced "KEL-zo") is Ashutosh's custom in-browser neural engine (currently under progress) — running two Int8-quantized neural networks directly on your device (0 backend servers, 0 API keys):\n1. Qelzo Intent MLP (512 hashed char/word n-grams → 64 GELU neurons → 15 intent heads) grounded on Ashutosh's portfolio data.\n2. Qelzo Vision MLP (28×28 center-of-mass tensor → 96 GELU → 48 GELU → 10 classes, ${((AI_WEIGHTS.vision.valAccuracy || 0.999) * 100).toFixed(1)}% val accuracy) in the Vision Lab tab.`,
        actions: [
          { label: 'Open Qelzo Vision Lab →', tab: 'lab' },
          { label: 'Qelzo Project Page', href: '/work/qelzo/' },
        ],
      };
    case 'navigation':
      return {
        text: `Where would you like to go? Use any shortcut below to jump right there:`,
        actions: [
          { label: 'Work', href: '/work/' },
          { label: 'Skills', href: '/practice/' },
          { label: 'About', href: '/about/' },
          { label: 'Contact', href: '/contact/' },
          { label: 'Neural Vision Lab →', tab: 'lab' },
        ],
      };
    default:
      return {
        text: `I'm Qelzo, tuned specifically to Ashutosh Yadav's portfolio — his projects (Attendly, Tivzo, CYGNUS), ECE & software skills (${skills.join(', ')}), BTKIT background, and contact details. Try asking about one of those, or test the real-time digit neural network in the Qelzo Vision Lab!`,
        actions: [
          { label: 'View Projects', href: '/work/' },
          { label: 'Contact Ashutosh', href: '/contact/' },
          { label: 'Try Qelzo Vision Lab →', tab: 'lab' },
        ],
      };
  }
}

const KEYWORD_ANCHORS = [
  ['tivzo', /\btivz/i],
  ['attendly', /\battend/i],
  ['cygnus', /\bcygn/i],
  ['contact', /\b(email|mail|phone|call|contact|hire|reach)\b/i],
  ['socials', /\b(github|linkedin|repo|octoqbit)\b/i],
  ['skills_hardware', /\b(esp32|arduino|robot|hardware|microcontroller|circuit|iot)\b/i],
  ['skills_software', /\b(react|postgres|supabase|typescript|c\+\+|programming|coding)\b/i],
  ['education', /\b(btkit|college|university|degree|b\.?tech)\b/i],
  ['achievements', /\b(ambassador|contest|techfest|cisco|award|certif)\b/i],
  ['ai_architecture', /\b(qelz|neural|model|chatgpt|llm|weights|how do you work)\b/i],
];

export function createPortfolioAI() {
  const t = AI_WEIGHTS.text;
  const textW1 = decodeTensor(t.W1);
  const textB1 = decodeTensor(t.b1);
  const textW2 = decodeTensor(t.W2);
  const textB2 = decodeTensor(t.b2);

  const v = AI_WEIGHTS.vision;
  const visW1 = decodeTensor(v.W1);
  const visB1 = decodeTensor(v.b1);
  const visW2 = decodeTensor(v.W2);
  const visB2 = decodeTensor(v.b2);
  const visW3 = decodeTensor(v.W3);
  const visB3 = decodeTensor(v.b3);

  function ask(query) {
    const t0 = performance.now();
    const trimmed = String(query || '').trim();
    if (!trimmed) {
      return {
        answer: 'Ask me anything about Ashutosh’s projects, software & electronics skills, or contact details.',
        actions: [{ label: 'Explore Work', href: '/work/' }],
        meta: { intent: 'greeting', confidence: 1, latencyMs: 0.1, hiddenActivations: new Float32Array(64) },
      };
    }

    const features = encodeText(trimmed, t.dim);
    const h1 = denseGelu(features, textW1.values, textB1.values, t.dim, textB1.shape[0]);
    const logits = denseLinear(h1, textW2.values, textB2.values, textB1.shape[0], textB2.shape[0]);
    const probs = softmax1D(logits);

    const ranked = t.intents
      .map((name, index) => ({ name, prob: probs[index], logit: logits[index] }))
      .sort((a, b) => b.prob - a.prob);

    const top = ranked[0];
    const latencyMs = Math.max(0.05, performance.now() - t0);

    // Check explicit multi-topic anchors in compound questions
    const matchedAnchors = [];
    for (const [intentName, regex] of KEYWORD_ANCHORS) {
      if (regex.test(trimmed) && !matchedAnchors.includes(intentName)) {
        matchedAnchors.push(intentName);
      }
    }

    let chosenIntents = [];
    if (top.prob < 0.26 && matchedAnchors.length === 0) {
      chosenIntents = ['fallback'];
    } else {
      chosenIntents.push(top.prob >= 0.26 ? top.name : matchedAnchors[0]);
      for (const anchor of matchedAnchors) {
        if (!chosenIntents.includes(anchor) && chosenIntents.length < 2) {
          chosenIntents.push(anchor);
        }
      }
      if (chosenIntents.length === 1 && ranked[1] && ranked[1].prob > 0.24 && ranked[1].name !== 'greeting') {
        chosenIntents.push(ranked[1].name);
      }
    }

    const parts = chosenIntents.map(buildIntentResponse);
    const seenLabels = new Set();
    const mergedActions = [];
    for (const part of parts) {
      for (const act of part.actions) {
        if (!seenLabels.has(act.label) && mergedActions.length < 4) {
          seenLabels.add(act.label);
          mergedActions.push(act);
        }
      }
    }

    return {
      answer: parts.map(p => p.text).join('\n\n'),
      actions: mergedActions,
      meta: {
        intent: chosenIntents.join(' + '),
        confidence: top.prob,
        latencyMs,
        hiddenActivations: h1,
      },
    };
  }

  function predictGrid28(grid28) {
    const t0 = performance.now();
    let inkSum = 0;
    for (let i = 0; i < 784; i++) inkSum += grid28[i];
    if (inkSum < 1.5) {
      return {
        empty: true,
        digit: null,
        confidence: 0,
        probabilities: new Float32Array(10),
        h1: new Float32Array(96),
        h2: new Float32Array(48),
        grid28,
        latencyMs: 0,
      };
    }

    const h1 = denseGelu(grid28, visW1.values, visB1.values, 784, 96);
    const h2 = denseGelu(h1, visW2.values, visB2.values, 96, 48);
    const logits = denseLinear(h2, visW3.values, visB3.values, 48, 10);
    const probabilities = softmax1D(logits);

    let bestDigit = 0;
    let bestProb = probabilities[0];
    for (let d = 1; d < 10; d++) {
      if (probabilities[d] > bestProb) {
        bestProb = probabilities[d];
        bestDigit = d;
      }
    }

    return {
      empty: false,
      digit: bestDigit,
      confidence: bestProb,
      probabilities,
      h1,
      h2,
      grid28,
      latencyMs: Math.max(0.05, performance.now() - t0),
    };
  }

  function predictCanvasPixels(gray, width, height) {
    const grid28 = normalizeGrid28(gray, width, height);
    return predictGrid28(grid28);
  }

  function getSampleTensor(digit) {
    const raw = v.samples?.[String(digit)];
    return raw ? Float32Array.from(raw) : null;
  }

  return {
    ask,
    predictGrid28,
    predictCanvasPixels,
    getSampleTensor,
    valAccuracy: v.valAccuracy || 0.999,
  };
}
