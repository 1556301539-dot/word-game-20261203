// Compound Cauldron: CHAIN REACTION — bootstrap. One round starts on the
// start screen; the first round of a session opens with the 15-second
// lesson, taught on the real board with real cards. The loop ticks the
// clock only while playing, and renders only when something changed, so
// the page stays still and readable between moves. A ?shot= scene poses
// one frozen moment for the screenshots instead of playing.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';
import { SoundBank } from './audio.js';
import {
  abandonCatalyst, forge, newGame, newTutorialGame, pickCatalyst, tick, useHint,
} from './state.js';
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
let seenTutorial = false;

function freshSeed() {
  return (Date.now() % 2147483647) || 7;
}

/** Start a round: the lesson first, then the real thing. */
function startRound() {
  if (!seenTutorial) {
    state = newTutorialGame(mulberry32(freshSeed()));
    state.phase = 'play';
  } else {
    state = newGame(mulberry32(freshSeed()));
    state.message = {
      kind: 'info',
      title: 'Welcome, Wordsmith.',
      text: 'Pick two cards and forge your first word.',
    };
  }
  lastSecond = CONFIG.roundSeconds;
  dirty = true;
  render(state);
}

/** Skip the lesson (or finish it) and start a real round. */
function endTutorial() {
  seenTutorial = true;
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

/** Advance the lesson after a card pick or a forge, when the step's
 *  action is done. Step 1: SUN + FLOWER both picked. */
function advanceTutorial() {
  if (state.tutorialStep === 1) {
    const picked = state.selected.map((i) => state.hand[i]).sort();
    if (picked.length === 2 && picked[0] === 'FLOWER' && picked[1] === 'SUN') {
      state.tutorialStep = 2;
      state.message = {
        kind: 'info',
        title: 'Step 2 of 4 — brew a real compound',
        text: 'Hit FORGE and watch SUN + FLOWER become SUNFLOWER!',
      };
      dirty = true;
      render(state);
    }
  }
}

function clearFx() {
  if (state.fx === null && state.fxPop === null) return;
  state.fx = null;
  state.fxPop = null;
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
    pulseChain();
  } else if (result === 'fizzle') sound.fizzle();
  else if (result === 'blocked') sound.click();
  if (state.phase === 'end') sound.fanfare();
  if (state.tutorialStep === 2 && (result === 'forge' || result === 'link')) {
    state.tutorialStep = 3;
    state.message = {
      kind: 'info',
      title: 'Step 3 of 4 — choose your next catalyst',
      text: 'Pick FLOWER below: it stays in your hand, and your next forge must use it.',
    };
  }
  if (result === 'forge' || result === 'link' || result === 'fizzle') {
    setTimeout(clearFx, 900);
  }
  dirty = true;
  render(state);
}

function doPickCatalyst(which) {
  if (state.phase !== 'play' || !state.awaitingCatalyst) return;
  const word = which === 'a' ? state.awaitingCatalyst.a : state.awaitingCatalyst.b;
  const result = pickCatalyst(state, word);
  if (result !== 'catalyst') return;
  sound.link();
  if (state.tutorialStep === 3) {
    state.tutorialStep = 4;
    state.message = {
      kind: 'info',
      title: 'Step 4 of 4 — keep the chain alive!',
      text: 'Every forge that uses the catalyst raises the multiplier: ×1.5, ×2, ×2.5, up to ×3. A fizzle breaks it.',
    };
  }
  dirty = true;
  render(state);
}

function doAbandon() {
  if (state.phase !== 'play') return;
  const result = abandonCatalyst(state);
  if (result === 'abandoned') sound.click();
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

/** The chain box pops hard when the multiplier rises. */
function pulseChain() {
  const box = document.querySelector('.chain-box');
  if (!box) return;
  box.classList.remove('pulse');
  void box.offsetWidth;
  box.classList.add('pulse');
}

attachInput({
  getState: () => state,
  sound,
  onStart: startRound,
  onRestart: startRound,
  onForge: doForge,
  onHint: doHint,
  onMute: doMute,
  onPickCatalyst: doPickCatalyst,
  onAbandon: doAbandon,
  onTutSkip: endTutorial,
  onTutNext: endTutorial,
  markDirty: () => {
    advanceTutorial();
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
