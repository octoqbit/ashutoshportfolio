import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortfolioAI, encodeText, normalizeGrid28 } from '../ai-engine.js';

test('custom-trained portfolio neural assistant accurately answers project, skill, bio, and contact queries', () => {
  const ai = createPortfolioAI();

  const tivzo = ai.ask('What is Tivzo and where is the live website?');
  assert.match(tivzo.answer, /Tivzo/);
  assert.ok(tivzo.actions.some(a => a.href === 'https://tivzo.saclub-tech.workers.dev/'));
  assert.ok(tivzo.meta.confidence > 0.4);

  const attendly = ai.ask('Tell me about Attendly');
  assert.match(attendly.answer, /Attendly/);
  assert.ok(attendly.actions.some(a => a.href === 'https://attendlytrack.vercel.app'));

  const hardware = ai.ask('Does he work with ESP32, Arduino, and robotics?');
  assert.match(hardware.answer, /ESP32/);
  assert.match(hardware.answer, /Arduino/);

  const edu = ai.ask('Which college does Ashutosh study in?');
  assert.match(edu.answer, /Bipin Tripathi Kumaon Institute of Technology/);

  const contact = ai.ask('How can I contact Ashutosh by email?');
  assert.match(contact.answer, /aymail247@gmail\.com/);
  assert.ok(contact.actions.some(a => a.copy === 'aymail247@gmail.com'));

  const arch = ai.ask('What is Qelzo and how does it work locally in browser?');
  assert.match(arch.answer, /Qelzo/);
  assert.match(arch.answer, /Int8-quantized neural networks/);
});

test('portfolio neural assistant handles compound multi-topic questions and typos', () => {
  const ai = createPortfolioAI();

  const compound = ai.ask('Tell me about Tivzo and how to email Ashutosh');
  assert.match(compound.answer, /Tivzo/);
  assert.match(compound.answer, /aymail247@gmail\.com/);

  const typo = ai.ask('wat is cygnus clb?');
  assert.match(typo.answer, /CYGNUS/);

  const vec = encodeText('React C++ ESP32');
  let norm = 0;
  for (const v of vec) norm += v * v;
  assert.ok(Math.abs(norm - 1) < 1e-5);
});

test('custom-trained 28x28 vision neural network classifies digit tensors and exposes layer activations', () => {
  const ai = createPortfolioAI();
  assert.ok(ai.valAccuracy > 0.98);

  const empty = ai.predictGrid28(new Float32Array(784));
  assert.equal(empty.empty, true);
  assert.equal(empty.digit, null);

  for (const digit of [2, 3, 5, 7, 8]) {
    const sample = ai.getSampleTensor(digit);
    assert.ok(sample && sample.length === 784);
    const pred = ai.predictGrid28(sample);
    assert.equal(pred.empty, false);
    assert.equal(pred.digit, digit, `Expected digit ${digit}, got ${pred.digit}`);
    assert.ok(pred.confidence > 0.85);
    assert.equal(pred.h1.length, 96);
    assert.equal(pred.h2.length, 48);
    assert.equal(pred.probabilities.length, 10);
  }

  // Verify raw canvas pixel normalization centers drawn ink into a 28x28 grid
  const raw = new Float32Array(64 * 64);
  for (let y = 10; y < 52; y++) raw[y * 64 + 30] = 1;
  const normGrid = normalizeGrid28(raw, 64, 64);
  assert.equal(normGrid.length, 784);
  assert.ok(Math.max(...normGrid) > 0.99);
});
