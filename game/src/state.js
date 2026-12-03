// Compound Cauldron — the game itself: one round, one hand of cards, one
// cauldron. No DOM here: state is plain data, render.js draws it, input.js
// drives it. That split is what keeps the rules testable and the screen
// readable.
import { CONFIG } from './config.js';
import { lookupPair, pairsInHand, randomIngredient, randomPair } from './words.js';
import { shuffle } from './random.js';

/** A fresh round, dealt from the given rng. */
export function newGame(rng) {
  const state = {
    phase: 'play',
    rng,
    hand: dealHand(rng),
    selected: [],
    score: 0,
    chain: 0,
    bestChain: 0,
    sparks: CONFIG.sparksStart,
    hintsLeft: CONFIG.hintsStart,
    timeLeft: CONFIG.roundSeconds,
    forged: [],
    lastForge: null,
    message: null,
    endReason: null,
    hintGlow: null,
    forgedCount: 0,
    longestWord: '',
  };
  return state;
}

/** Eight cards: three real pairs (six words) plus two fillers, shuffled. */
function dealHand(rng) {
  const taken = new Set();
  const cards = [];
  for (let i = 0; i < 3; i++) {
    const [a, b] = randomPair(rng, taken);
    cards.push(a, b);
    taken.add(a);
    taken.add(b);
  }
  for (let i = 0; i < 2; i++) {
    const w = randomIngredient(rng, taken);
    cards.push(w);
    taken.add(w);
  }
  return shuffle(rng, cards);
}

/** After a forge, two fresh cards: one new pair if one fits, else fillers. */
function refillHand(state) {
  const taken = new Set(state.hand);
  let dealt = 0;
  for (let tries = 0; tries < 8 && dealt === 0; tries++) {
    const [a, b] = randomPair(state.rng, taken);
    if (!taken.has(a) && !taken.has(b)) {
      state.hand.push(a, b);
      dealt = 2;
    }
  }
  while (dealt < 2) {
    const w = randomIngredient(state.rng, new Set(state.hand));
    state.hand.push(w);
    dealt++;
  }
}

/** Click a card: select it, deselect it, or swap it for the oldest pick. */
export function selectCard(state, index) {
  if (state.phase !== 'play') return 'idle';
  const at = state.selected.indexOf(index);
  if (at >= 0) {
    state.selected.splice(at, 1);
    return 'pick';
  }
  state.selected.push(index);
  if (state.selected.length > 2) state.selected.shift();
  return 'pick';
}

/** Forge the two selected cards. Returns 'forge' | 'fizzle' | 'idle'. */
export function forge(state) {
  if (state.phase !== 'play' || state.selected.length < 2) return 'idle';
  const [i, j] = state.selected;
  const a = state.hand[i];
  const b = state.hand[j];
  const hit = lookupPair(a, b);
  state.selected = [];
  state.hintGlow = null;
  if (!hit) {
    // A fizzle: the chain breaks and a spark goes out.
    state.chain = 0;
    state.sparks -= 1;
    state.message = {
      kind: 'fizzle',
      title: 'FIZZLE!',
      text: `${a} + ${b} is no word — the cauldron spits it back.`,
    };
    if (state.sparks <= 0) endRound(state, 'sparks');
    return 'fizzle';
  }
  // A real compound: chain up, link bonus when it shares a word with the
  // last forge, then points, then two fresh cards.
  const linked =
    state.lastForge !== null &&
    (state.lastForge.a === a || state.lastForge.a === b || state.lastForge.b === a || state.lastForge.b === b);
  state.chain += 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  const base = (a.length + b.length) * CONFIG.pointsPerLetter * CONFIG.tierMultiplier[hit.tier];
  const points = Math.round(base * state.chain * (linked ? CONFIG.linkBonus : 1));
  state.score += points;
  state.sparks = Math.min(CONFIG.sparksMax, state.sparks + 1);
  state.forged.push({ word: hit.word, a, b, tier: hit.tier, points, linked });
  state.lastForge = { a, b, word: hit.word };
  state.forgedCount += 1;
  if (hit.word.length > state.longestWord.length) state.longestWord = hit.word;
  state.message = {
    kind: 'forge',
    title: `${hit.word}!`,
    text: `+${points} points — ${tierName(hit.tier)}${state.chain > 1 ? ` · chain ×${state.chain}` : ''}${linked ? ' · LINKED!' : ''}`,
  };
  const keep = state.hand.filter((_, idx) => idx !== i && idx !== j);
  state.hand = keep;
  refillHand(state);
  return linked ? 'link' : 'forge';
}

function tierName(tier) {
  return tier === 3 ? 'RARE WORD' : tier === 2 ? 'fine word' : 'good word';
}

/** Spend a hint: two glowing cards in the hand that really do forge. */
export function useHint(state) {
  if (state.phase !== 'play') return 'idle';
  if (state.hintsLeft <= 0) {
    state.message = { kind: 'info', title: 'No hints left', text: 'Trust your eyes — the pairs are in there.' };
    return 'idle';
  }
  const pairs = pairsInHand(state.hand);
  if (pairs.length === 0) {
    state.message = { kind: 'info', title: 'No pair in hand', text: 'Forge something first and new cards arrive.' };
    return 'idle';
  }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - CONFIG.hintCost);
  const pick = pairs[Math.floor(state.rng() * pairs.length)];
  state.hintGlow = [pick.a, pick.b];
  state.message = {
    kind: 'info',
    title: 'Hint',
    text: `Two glowing cards forge a word (−${CONFIG.hintCost} points).`,
  };
  return 'hint';
}

/** The clock. Called every animation frame while playing. */
export function tick(state, dt) {
  if (state.phase !== 'play') return 'idle';
  const before = Math.ceil(state.timeLeft);
  state.timeLeft -= dt;
  const after = Math.ceil(state.timeLeft);
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    endRound(state, 'time');
    return 'end';
  }
  if (state.timeLeft <= 10 && after < before) return 'tick';
  return 'idle';
}

function endRound(state, reason) {
  state.phase = 'end';
  state.endReason = reason;
  state.selected = [];
  state.hintGlow = null;
}
