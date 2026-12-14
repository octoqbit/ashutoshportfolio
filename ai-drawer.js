// Minimalist floating "Ask AI" pill & warm-stone editorial slide-over drawer
// housing both the on-device Portfolio Neural Assistant and the Interactive Neural Vision Lab.

const QUICK_PROMPTS = [
  'What is Tivzo?',
  'Software & ECE skills',
  'Tell me about Attendly',
  'What is Qelzo?',
  'How to contact Ashutosh?',
];

const SAMPLE_DIGITS = [2, 3, 5, 7, 8];

export function setupAIDrawer({ onNavigate, onCopy, reduced = matchMedia('(prefers-reduced-motion: reduce)'), loadEngine = () => import('./ai-engine.js') } = {}) {
  const fab = document.getElementById('ai-fab');
  const dialog = document.getElementById('ai-drawer');
  if (!fab || !dialog) return () => {};

  const tabButtons = [...dialog.querySelectorAll('[data-ai-tab]')];
  const panels = [...dialog.querySelectorAll('[data-ai-panel]')];
  const messagesEl = dialog.querySelector('.ai-messages');
  const form = dialog.querySelector('#ai-chat-form');
  const input = dialog.querySelector('#ai-chat-input');
  const promptsEl = dialog.querySelector('.ai-prompts');

  // Neural Vision Lab elements
  const drawCanvas = dialog.querySelector('#ai-draw-pad');
  const netCanvas = dialog.querySelector('#ai-net-viz');
  const predValueEl = dialog.querySelector('[data-ai-pred-digit]');
  const predMetaEl = dialog.querySelector('[data-ai-pred-meta]');
  const barsContainer = dialog.querySelector('.ai-prob-bars');
  const clearBtn = dialog.querySelector('[data-ai-clear]');
  const samplesContainer = dialog.querySelector('.ai-sample-buttons');

  let engine = null;
  let loadingPromise = null;
  let disposed = false;
  let streamTimer = 0;

  async function ensureEngine() {
    if (engine) return engine;
    if (!loadingPromise) {
      loadingPromise = loadEngine().then(mod => {
        if (disposed) return null;
        engine = mod.createPortfolioAI();
        return engine;
      });
    }
    return loadingPromise;
  }

  function switchTab(tabName) {
    tabButtons.forEach(btn => {
      const active = btn.dataset.aiTab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    panels.forEach(panel => {
      const active = panel.dataset.aiPanel === tabName;
      panel.hidden = !active;
    });
    if (tabName === 'lab') {
      ensureEngine().then(ai => {
        if (ai && !hasInk) loadSampleDigit(8);
        else renderNetworkTelemetry(lastPrediction);
      });
    } else if (!reduced.matches) {
      input?.focus({ preventScroll: true });
    }
  }

  function openDrawer(initialTab = 'chat') {
    if (!dialog.open) {
      dialog.showModal();
      document.body.classList.add('modal-open');
    }
    switchTab(initialTab);
    ensureEngine();
  }

  function closeDrawer() {
    if (dialog.open) dialog.close();
  }

  function appendMessage(role, text, { actions = [], meta = null, animate = true } = {}) {
    clearInterval(streamTimer);
    const item = document.createElement('article');
    item.className = `ai-msg ai-msg-${role}`;

    const label = document.createElement('span');
    label.className = 'ai-msg-role';
    label.textContent = role === 'user' ? 'YOU' : 'QELZO · ON-DEVICE';
    item.append(label);

    const body = document.createElement('p');
    body.className = 'ai-msg-text';
    item.append(body);

    let actionsRow = null;
    if (actions.length) {
      actionsRow = document.createElement('div');
      actionsRow.className = 'ai-msg-actions';
      for (const act of actions) {
        if (act.href) {
          const link = document.createElement('a');
          link.className = 'ai-action-chip';
          link.href = act.href;
          link.textContent = act.label;
          if (act.external) {
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
          } else {
            link.addEventListener('click', event => {
              event.preventDefault();
              closeDrawer();
              onNavigate?.(new URL(act.href, location.href));
            });
          }
          actionsRow.append(link);
        } else if (act.copy) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ai-action-chip';
          btn.textContent = act.label;
          btn.addEventListener('click', () => onCopy?.(act.copy));
          actionsRow.append(btn);
        } else if (act.tab) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ai-action-chip';
          btn.textContent = act.label;
          btn.addEventListener('click', () => switchTab(act.tab));
          actionsRow.append(btn);
        }
      }
    }

    let metaRow = null;
    if (meta) {
      metaRow = document.createElement('div');
      metaRow.className = 'ai-msg-meta';
      const pct = Math.round((meta.confidence || 0) * 100);
      metaRow.textContent = `${meta.latencyMs.toFixed(2)} ms · Qelzo MLP-64 · ${pct}% confidence · ${meta.intent}`;
    }

    messagesEl.append(item);

    const finishAppend = () => {
      if (actionsRow) item.append(actionsRow);
      if (metaRow) item.append(metaRow);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    };

    if (!animate || reduced.matches || role === 'user') {
      body.textContent = text;
      finishAppend();
      return;
    }

    const tokens = text.split(/(\s+)/);
    let idx = 0;
    streamTimer = setInterval(() => {
      const chunk = tokens.slice(idx, idx + 3).join('');
      body.textContent += chunk;
      idx += 3;
      messagesEl.scrollTop = messagesEl.scrollHeight;
      if (idx >= tokens.length) {
        clearInterval(streamTimer);
        finishAppend();
      }
    }, 18);
  }

  async function submitQuestion(rawText) {
    const question = String(rawText || '').trim();
    if (!question) return;
    appendMessage('user', question, { animate: false });
    if (input) input.value = '';
    const ai = await ensureEngine();
    if (!ai || disposed) return;
    const result = ai.ask(question);
    appendMessage('assistant', result.answer, {
      actions: result.actions,
      meta: result.meta,
      animate: true,
    });
  }

  // Seed editorial welcome message & quick prompt chips
  appendMessage(
    'assistant',
    'Hello — I’m Qelzo, Ashutosh’s custom-trained neural model running directly inside your browser (0 servers, 0 API keys). Ask me about his projects, software & ECE skills, or test live digit classification in the Qelzo Vision Lab.',
    {
      actions: [{ label: 'Open Qelzo Vision Lab →', tab: 'lab' }],
      animate: false,
    },
  );

  if (promptsEl) {
    for (const promptText of QUICK_PROMPTS) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'ai-prompt-chip';
      chip.textContent = promptText;
      chip.addEventListener('click', () => submitQuestion(promptText));
      promptsEl.append(chip);
    }
  }

  // -------------------------------------------------------------------------
  // Neural Vision Lab (Interactive Drawing Pad + Live Neuron Firing Canvas)
  // -------------------------------------------------------------------------
  const PAD_SIZE = 196;
  const drawCtx = drawCanvas?.getContext('2d', { willReadFrequently: true });
  const netCtx = netCanvas?.getContext('2d');
  let drawing = false;
  let hasInk = false;
  let lastPt = null;
  let lastPrediction = null;
  const probBars = [];

  if (barsContainer) {
    for (let d = 0; d < 10; d++) {
      const row = document.createElement('div');
      row.className = 'ai-prob-col';
      row.innerHTML = `<div class="ai-prob-track"><i></i></div><span>${d}</span>`;
      barsContainer.append(row);
      probBars.push({ col: row, fill: row.querySelector('i') });
    }
  }

  if (samplesContainer) {
    for (const digit of SAMPLE_DIGITS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ai-sample-btn';
      btn.textContent = `Sample ${digit}`;
      btn.addEventListener('click', () => loadSampleDigit(digit));
      samplesContainer.append(btn);
    }
  }

  function resetPadCanvas() {
    if (!drawCtx) return;
    drawCtx.fillStyle = '#121816';
    drawCtx.fillRect(0, 0, PAD_SIZE, PAD_SIZE);
    // Subtle precision crosshair guides
    drawCtx.strokeStyle = 'rgba(214, 196, 164, 0.09)';
    drawCtx.lineWidth = 1;
    drawCtx.beginPath();
    drawCtx.moveTo(PAD_SIZE / 2, 16);
    drawCtx.lineTo(PAD_SIZE / 2, PAD_SIZE - 16);
    drawCtx.moveTo(16, PAD_SIZE / 2);
    drawCtx.lineTo(PAD_SIZE - 16, PAD_SIZE / 2);
    drawCtx.stroke();
  }

  function extractPadGray() {
    if (!drawCtx) return new Float32Array(PAD_SIZE * PAD_SIZE);
    const img = drawCtx.getImageData(0, 0, PAD_SIZE, PAD_SIZE).data;
    const gray = new Float32Array(PAD_SIZE * PAD_SIZE);
    // Background is #121816 (R=18, G=24, B=22), ink is #efe3cb (R=239)
    for (let i = 0; i < gray.length; i++) {
      const r = img[i * 4];
      gray[i] = Math.max(0, Math.min(1, (r - 28) / 205));
    }
    return gray;
  }

  function renderNetworkTelemetry(pred) {
    if (!netCtx) return;
    const w = netCanvas.width;
    const h = netCanvas.height;
    netCtx.clearRect(0, 0, w, h);

    // 1. Left: 28x28 normalized center-of-mass input tensor preview
    const cell = 3;
    const ox = 8;
    const oy = 20;
    netCtx.fillStyle = '#141a18';
    netCtx.fillRect(ox - 2, oy - 2, 28 * cell + 4, 28 * cell + 4);
    if (pred && pred.grid28) {
      for (let y = 0; y < 28; y++) {
        for (let x = 0; x < 28; x++) {
          const v = pred.grid28[y * 28 + x];
          if (v > 0.03) {
            netCtx.fillStyle = `rgba(232, 216, 184, ${Math.min(1, v * 1.05).toFixed(3)})`;
            netCtx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
          }
        }
      }
    }

    // 2. Middle: 96 Hidden Layer-1 neurons (12 x 8 grid)
    const h1x = 112;
    const h1y = 20;
    netCtx.fillStyle = '#656d64';
    netCtx.font = '500 9px Geist, sans-serif';
    netCtx.fillText('28×28 TENSOR', ox, 10);
    netCtx.fillText('HIDDEN L1 (96)', h1x, 10);
    for (let i = 0; i < 96; i++) {
      const col = i % 12;
      const row = Math.floor(i / 12);
      const val = pred && !pred.empty ? Math.max(0, Math.min(1, pred.h1[i] / 2.2)) : 0;
      netCtx.fillStyle = val > 0.05
        ? `rgba(212, 190, 144, ${(0.18 + val * 0.82).toFixed(3)})`
        : 'rgba(35, 38, 36, 0.14)';
      netCtx.beginPath();
      netCtx.arc(h1x + col * 9.5 + 4, h1y + row * 10 + 6, 3.1, 0, Math.PI * 2);
      netCtx.fill();
    }

    // 3. Right: 48 Hidden Layer-2 neurons (6 x 8 grid)
    const h2x = 246;
    netCtx.fillStyle = '#656d64';
    netCtx.fillText('HIDDEN L2 (48)', h2x, 10);
    for (let i = 0; i < 48; i++) {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const val = pred && !pred.empty ? Math.max(0, Math.min(1, pred.h2[i] / 2.4)) : 0;
      netCtx.fillStyle = val > 0.05
        ? `rgba(82, 112, 79, ${(0.2 + val * 0.8).toFixed(3)})`
        : 'rgba(35, 38, 36, 0.14)';
      netCtx.beginPath();
      netCtx.arc(h2x + col * 11 + 4, h1y + row * 10 + 6, 3.4, 0, Math.PI * 2);
      netCtx.fill();
    }

    // Update numeric readout & probability bars
    if (!pred || pred.empty) {
      if (predValueEl) predValueEl.textContent = '—';
      if (predMetaEl) predMetaEl.textContent = 'Draw a digit (0–9) or tap a sample';
      probBars.forEach(({ col, fill }) => {
        col.classList.remove('is-top');
        fill.style.transform = 'scaleY(0.03)';
      });
      return;
    }

    if (predValueEl) predValueEl.textContent = String(pred.digit);
    if (predMetaEl) {
      predMetaEl.textContent = `${(pred.confidence * 100).toFixed(1)}% confidence · ${pred.latencyMs.toFixed(2)} ms Qelzo MLP`;
    }
    probBars.forEach(({ col, fill }, d) => {
      const p = pred.probabilities[d] || 0;
      col.classList.toggle('is-top', d === pred.digit);
      fill.style.transform = `scaleY(${Math.max(0.04, p).toFixed(3)})`;
    });
  }

  async function runPadInference() {
    const ai = await ensureEngine();
    if (!ai || disposed) return;
    const gray = extractPadGray();
    lastPrediction = ai.predictCanvasPixels(gray, PAD_SIZE, PAD_SIZE);
    renderNetworkTelemetry(lastPrediction);
  }

  async function loadSampleDigit(digit) {
    const ai = await ensureEngine();
    if (!ai || !drawCtx || disposed) return;
    const grid = ai.getSampleTensor(digit);
    if (!grid) return;
    resetPadCanvas();
    hasInk = true;
    // Paint smooth upscaled sample onto the pad so user sees it clearly
    const margin = 26;
    const cell = (PAD_SIZE - margin * 2) / 28;
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 28; x++) {
        const v = grid[y * 28 + x];
        if (v > 0.06) {
          drawCtx.fillStyle = `rgba(239, 227, 203, ${Math.min(1, v * 1.1).toFixed(3)})`;
          drawCtx.beginPath();
          drawCtx.arc(margin + (x + 0.5) * cell, margin + (y + 0.5) * cell, cell * 0.72, 0, Math.PI * 2);
          drawCtx.fill();
        }
      }
    }
    lastPrediction = ai.predictGrid28(grid);
    renderNetworkTelemetry(lastPrediction);
  }

  function padCoords(event) {
    const rect = drawCanvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * PAD_SIZE,
      y: ((event.clientY - rect.top) / Math.max(1, rect.height)) * PAD_SIZE,
    };
  }

  function onPadDown(event) {
    if (!drawCtx) return;
    event.preventDefault();
    drawCanvas.setPointerCapture?.(event.pointerId);
    drawing = true;
    hasInk = true;
    lastPt = padCoords(event);
    drawCtx.fillStyle = '#efe3cb';
    drawCtx.beginPath();
    drawCtx.arc(lastPt.x, lastPt.y, 7.5, 0, Math.PI * 2);
    drawCtx.fill();
    runPadInference();
  }

  function onPadMove(event) {
    if (!drawing || !drawCtx || !lastPt) return;
    event.preventDefault();
    const pt = padCoords(event);
    drawCtx.strokeStyle = '#efe3cb';
    drawCtx.lineWidth = 15;
    drawCtx.lineCap = 'round';
    drawCtx.lineJoin = 'round';
    drawCtx.beginPath();
    drawCtx.moveTo(lastPt.x, lastPt.y);
    drawCtx.lineTo(pt.x, pt.y);
    drawCtx.stroke();
    lastPt = pt;
    runPadInference();
  }

  function onPadUp() {
    drawing = false;
    lastPt = null;
  }

  function clearPad() {
    hasInk = false;
    lastPrediction = null;
    resetPadCanvas();
    renderNetworkTelemetry(null);
  }

  resetPadCanvas();
  renderNetworkTelemetry(null);

  const onFabClick = () => openDrawer('chat');
  const onDocOpenClick = event => {
    const trigger = event.target.closest?.('[data-open-ai]');
    if (!trigger) return;
    event.preventDefault();
    openDrawer(trigger.dataset.openAi || 'chat');
  };
  const onFormSubmit = event => {
    event.preventDefault();
    submitQuestion(input?.value);
  };
  const onDialogClose = () => {
    clearInterval(streamTimer);
    document.body.classList.remove('modal-open');
  };

  fab.addEventListener('click', onFabClick);
  document.addEventListener('click', onDocOpenClick);
  form?.addEventListener('submit', onFormSubmit);
  dialog.addEventListener('close', onDialogClose);
  tabButtons.forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.aiTab)));
  clearBtn?.addEventListener('click', clearPad);
  drawCanvas?.addEventListener('pointerdown', onPadDown);
  drawCanvas?.addEventListener('pointermove', onPadMove);
  drawCanvas?.addEventListener('pointerup', onPadUp);
  drawCanvas?.addEventListener('pointercancel', onPadUp);

  return () => {
    disposed = true;
    clearInterval(streamTimer);
    fab.removeEventListener('click', onFabClick);
    document.removeEventListener('click', onDocOpenClick);
    form?.removeEventListener('submit', onFormSubmit);
    dialog.removeEventListener('close', onDialogClose);
    clearBtn?.removeEventListener('click', clearPad);
    drawCanvas?.removeEventListener('pointerdown', onPadDown);
    drawCanvas?.removeEventListener('pointermove', onPadMove);
    drawCanvas?.removeEventListener('pointerup', onPadUp);
    drawCanvas?.removeEventListener('pointercancel', onPadUp);
  };
}
