// Compound Cauldron: CHAIN REACTION — the game itself. One round, one
// hand of cards, one cauldron. No DOM here: state is plain data, render.js
// draws it, input.js drives it. That split is what keeps the rules
// testable and the screen readable.
//
// The v2 loop: every successful forge creates the next opportunity. After
// a forge the player picks one of the two ingredient words as the
// CATALYST; the next forge must include it, and each forge that does
// raises the chain multiplier (×1, ×1.5, ×2, ×2.5, ×3). A fizzle breaks
// the chain. A catalyst with no match in hand can be abandoned for free,
// so the player is never trapped in a dead end.
import { CONFIG } from './config.js';
import { INGREDIENTS, lookupPair, pairsInHand, randomIngredient, randomPair } from './words.js';
import { shuffle } from './random.js';

/** The multiplier for a chain of this length (chain 0 shows ×1). */
export function multiplierFor(chain) {
  const table = CONFIG.chainMultiplier;
  const capped = Math.min(Math.max(chain, 0), CONFIG.chainCap);
  return table[capped] ?? 1;
}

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
    bestMultiplier: 1,
    sparks: CONFIG.sparksStart,
    hintsLeft: CONFIG.hintsStart,
    timeLeft: CONFIG.roundSeconds,
    forged: [],
    lastForge: null,
    catalyst: null,
    awaitingCatalyst: null,
    order: newOrder(rng),
    message: null,
    endReason: null,
    hintGlow: null,
    forgedCount: 0,
    longestWord: '',
    tutorialStep: 0,
    fx: null,
    fxPop: null,
    fxKey: 0,
  };
  return state;
}

/** One random order per round: forge a compound that uses this word. */
function newOrder(rng) {
  const word = INGREDIENTS[Math.floor(rng() * INGREDIENTS.length)];
  return { word, bonus: CONFIG.orderBonus, done: false };
}

/** The tutorial round: a fixed hand, the clock stopped, four steps. */
export function newTutorialGame(rng) {
  const state = newGame(rng);
  state.hand = ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY'];
  state.order = null;
  state.tutorialStep = 1;
  state.message = {
    kind: 'info',
    title: 'Step 1 of 4 — pick two words',
    text: 'Click SUN, then FLOWER. Two words go into the cauldron.',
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

/** One fresh card after a catalyst pick. Prefers a partner of the chosen
 *  catalyst, so the chain usually has somewhere to go. */
function refillOne(state, partners) {
  const taken = new Set(state.hand);
  let dealt = false;
  if (partners.length > 0 && state.rng() < CONFIG.refillPartnerChance) {
    const options = [];
    for (const p of partners) {
      for (const w of INGREDIENTS) {
        // Never deal back a word that was just forged: the player picks one
        // of them as the catalyst, and it returns to the hand by itself.
        if (!taken.has(w) && !partners.includes(w) && lookupPair(p, w)) options.push(w);
      }
    }
    if (options.length > 0) {
      state.hand.push(options[Math.floor(state.rng() * options.length)]);
      dealt = true;
    }
  }
  if (!dealt) {
    state.hand.push(randomIngredient(state.rng, taken));
  }
  // The hand must always hold at least one real pair: a round with no
  // move is a round the player can only watch. If the refill left none,
  // swap it for a partner of a card already in hand.
  if (pairsInHand(state.hand).length === 0) {
    const options = [];
    // Partners only of the cards that STAY in hand: a partner of the
    // card being swapped out would lose its match the moment it lands.
    const keepers = state.hand.slice(0, -1);
    for (const card of keepers) {
      for (const w of INGREDIENTS) {
        // Same rule as the refill: never deal back a word that was just
        // forged, or the catalyst pick would find it already in hand.
        if (!taken.has(w) && w !== card && !partners.includes(w) && lookupPair(card, w)) options.push(w);
      }
    }
    if (options.length > 0) {
      state.hand[state.hand.length - 1] = options[Math.floor(state.rng() * options.length)];
    }
  }
}

/** Every real pair in the hand that uses this word. */
export function pairsWith(hand, word) {
  return pairsInHand(hand).filter((p) => p.a === word || p.b === word);
}

/** True when the catalyst is set but nothing in hand can forge with it. */
export function catalystDeadEnd(state) {
  return state.catalyst !== null && pairsWith(state.hand, state.catalyst).length === 0;
}

/** Click a card: select it, deselect it, or swap it for the oldest pick.
 *  Blocked while the player still has to pick a catalyst. */
export function selectCard(state, index) {
  if (state.phase !== 'play' || state.awaitingCatalyst) return 'idle';
  const at = state.selected.indexOf(index);
  if (at >= 0) {
    state.selected.splice(at, 1);
    return 'pick';
  }
  state.selected.push(index);
  if (state.selected.length > 2) state.selected.shift();
  return 'pick';
}

/** Forge the two selected cards.
 *  Returns 'forge' | 'link' | 'fizzle' | 'blocked' | 'idle'. */
export function forge(state) {
  if (state.phase !== 'play' || state.awaitingCatalyst || state.selected.length < 2) return 'idle';
  const [i, j] = state.selected;
  const a = state.hand[i];
  const b = state.hand[j];
  // The chain rule, enforced before anything is spent: when a catalyst is
  // set, the next forge must include it.
  if (state.catalyst !== null && a !== state.catalyst && b !== state.catalyst) {
    state.message = {
      kind: 'info',
      title: `The chain needs ${state.catalyst}`,
      text: 'Your next forge must use the gold catalyst card — or abandon it.',
    };
    return 'blocked';
  }
  const hit = lookupPair(a, b);
  state.selected = [];
  state.hintGlow = null;
  if (!hit) {
    // A fizzle: the chain breaks, the catalyst is gone, a spark goes out.
    state.chain = 0;
    state.catalyst = null;
    state.sparks -= 1;
    state.fx = 'smoke';
    state.message = {
      kind: 'fizzle',
      title: 'WRONG COMPOUND',
      text: `${a} + ${b} is no word — the cauldron smokes, one spark out.`,
    };
    if (state.sparks <= 0) endRound(state, 'sparks');
    return 'fizzle';
  }
  // A real compound: the chain grows only when the forge used the
  // catalyst; the first forge of a round starts it at 1.
  const linked = state.catalyst !== null;
  state.chain = linked ? state.chain + 1 : 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  const mult = multiplierFor(state.chain);
  state.bestMultiplier = Math.max(state.bestMultiplier, mult);
  const base = (a.length + b.length) * CONFIG.pointsPerLetter * CONFIG.tierMultiplier[hit.tier];
  let points = Math.round(base * mult);
  let orderHit = false;
  if (state.order && !state.order.done && (a === state.order.word || b === state.order.word)) {
    state.order.done = true;
    points += state.order.bonus;
    orderHit = true;
  }
  state.score += points;
  state.sparks = Math.min(CONFIG.sparksMax, state.sparks + 1);
  state.forged.push({ word: hit.word, a, b, tier: hit.tier, points, linked, mult });
  state.lastForge = { a, b, word: hit.word };
  state.forgedCount += 1;
  if (hit.word.length > state.longestWord.length) state.longestWord = hit.word;
  state.fx = linked ? 'link' : 'brew';
  state.fxKey += 1;
  state.fxPop = { key: state.fxKey, text: `+${points}` };
  state.message = {
    kind: 'forge',
    title: `${hit.word}!`,
    text: `+${points} PTS — ${tierName(hit.tier)} · CHAIN ×${mult}${linked ? ' · LINK!' : ''}${orderHit ? ` · ORDER +${state.order.bonus}!` : ''}`,
  };
  // Both ingredient cards leave the hand; then the player picks which
  // ingredient word comes back as the catalyst. The refill waits for the
  // pick, so it can deal a partner of the word the player actually chose.
  state.hand = state.hand.filter((_, idx) => idx !== i && idx !== j);
  state.catalyst = null;
  state.awaitingCatalyst = { a, b };
  return linked ? 'link' : 'forge';
}

/** Pick the next catalyst from the two words just forged. The chosen word
 *  returns to the hand; the next forge must use it. */
export function pickCatalyst(state, word) {
  if (!state.awaitingCatalyst) return 'idle';
  const { a, b } = state.awaitingCatalyst;
  if (word !== a && word !== b) return 'idle';
  state.awaitingCatalyst = null;
  state.catalyst = word;
  if (!state.hand.includes(word)) state.hand.push(word);
  // The refill comes now, after the pick, so it can deal a partner of the
  // catalyst the player actually chose — that is what keeps chains alive.
  refillOne(state, [word]);
  state.message = {
    kind: 'info',
    title: `NEXT CATALYST: ${word}`,
    text: 'Your next forge must use the gold card — keep the chain alive!',
  };
  return 'catalyst';
}

/** Abandon a catalyst that has no match in the hand. The chain resets,
 *  no spark is lost, and the catalyst card stays in hand as a normal card. */
export function abandonCatalyst(state) {
  if (state.phase !== 'play' || !catalystDeadEnd(state)) return 'idle';
  const word = state.catalyst;
  state.catalyst = null;
  state.chain = 0;
  state.message = {
    kind: 'info',
    title: `Catalyst ${word} abandoned`,
    text: 'No match in hand — chain reset. Forge any pair to start a new one.',
  };
  return 'abandoned';
}

function tierName(tier) {
  return tier === 3 ? 'RARE WORD' : tier === 2 ? 'fine word' : 'good word';
}

/** Spend a hint: two glowing cards in the hand that really do forge.
 *  With a catalyst set, the hint prefers a pair that keeps the chain alive. */
export function useHint(state) {
  if (state.phase !== 'play' || state.awaitingCatalyst) return 'idle';
  if (state.hintsLeft <= 0) {
    state.message = { kind: 'info', title: 'No hints left', text: 'Trust your eyes — the pairs are in there.' };
    return 'idle';
  }
  let pairs = pairsInHand(state.hand);
  if (state.catalyst !== null) {
    const keepers = pairs.filter((p) => p.a === state.catalyst || p.b === state.catalyst);
    if (keepers.length > 0) pairs = keepers;
  }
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

/** The clock. Called every animation frame while playing. The clock holds
 *  still during the tutorial — the lesson is not a race. */
export function tick(state, dt) {
  if (state.phase !== 'play' || state.tutorialStep > 0) return 'idle';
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
  state.awaitingCatalyst = null;
}
