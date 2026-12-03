// Compound Cauldron — bootstrap. One round starts on the start screen; the
// loop ticks the clock only while playing, and renders only when something
// changed, so the page stays still and readable between moves. A ?shot=
// scene poses one frozen moment for the screenshots instead of playing.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { SoundBank } from './audio.js';
import { forge, newGame, tick, useHint } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647) || 7;

let state = newGame(mulberry32(seed));
state.phase = 'start';
const sound = new SoundBank();
let dirty = true;
let lastSecond = CONFIG.roundSeconds;

function freshSeed() {
  return (Date.now() % 2147483647) || 7;
}

function startRound() {
  state = newGame(mulberry32(freshSeed()));
  state.message = {
    kind: 'info',
    title: 'Welcome, Wordsmith.',
    text: 'Pick two cards and forge your first word.',
  };
  lastSecond = CONFIG.roundSeconds;
  dirty = true;
  render(state);
}

function doForge() {
  if (state.phase !== 'play') return;
  const result = forge(state);
  if (result === 'forge') sound.forge();
  else if (result === 'link') {
    sound.forge();
    sound.link();
  } else if (result === 'fizzle') sound.fizzle();
  if (state.phase === 'end') sound.fanfare();
  dirty = true;
  render(state);
}

function doHint() {
  if (state.phase !== 'play') return;
  const result = useHint(state);
  if (result === 'hint') sound.hint();
  dirty = true;
  render(state);
}

function doMute() {
  const muted = sound.toggleMute();
  document.getElementById('btn-mute').textContent = muted ? 'SOUND OFF' : 'SOUND ON';
}

attachInput({
  getState: () => state,
  sound,
  onStart: startRound,
  onRestart: startRound,
  onForge: doForge,
  onHint: doHint,
  onMute: doMute,
  markDirty: () => {
    dirty = true;
    render(state);
  },
});

const shotMode = applyShot(state);
render(state);
if (shotMode) {
  // A posed screenshot: the scene is already drawn, the clock stays put.
  window.__shotReady = true;
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.phase === 'play') {
      const result = tick(state, dt);
      if (result === 'tick') sound.tick();
      if (result === 'end') sound.fanfare();
      const second = Math.ceil(state.timeLeft);
      if (second !== lastSecond || result !== 'idle') {
        lastSecond = second;
        dirty = true;
      }
    }
    if (dirty) {
      dirty = false;
      render(state);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
