// Headless rules tests for Compound Cauldron: CHAIN REACTION. Runs the
// real state.js in Node (no DOM, no browser) and asserts the catalyst,
// multiplier, order, abandon and never-trapped rules. Run:
//   node test-state.mjs
// Exits non-zero on the first failed assertion.
import {
  abandonCatalyst, catalystDeadEnd, forge, multiplierFor, newGame,
  newTutorialGame, pairsWith, pickCatalyst, selectCard, tick, useHint,
} from './game/src/state.js';
import { lookupPair, pairsInHand } from './game/src/words.js';
import { mulberry32 } from './game/src/random.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

function setHand(state, hand) {
  state.hand = [...hand];
  state.selected = [];
}

/** Select two words by value, then forge. */
function forgeWords(state, a, b) {
  setHand(state, state.hand);
  const i = state.hand.indexOf(a);
  const j = state.hand.indexOf(b);
  selectCard(state, i);
  selectCard(state, j);
  return forge(state);
}

// ---- multiplier table ----
check('mult chain 0 is x1', multiplierFor(0) === 1);
check('mult chain 1 is x1', multiplierFor(1) === 1);
check('mult chain 2 is x1.5', multiplierFor(2) === 1.5);
check('mult chain 3 is x2', multiplierFor(3) === 2);
check('mult chain 4 is x2.5', multiplierFor(4) === 2.5);
check('mult chain 5 is x3', multiplierFor(5) === 3);
check('mult chain 9 caps at x3', multiplierFor(9) === 3);

// ---- fresh round ----
{
  const s = newGame(mulberry32(7));
  check('hand holds 8 unique cards', s.hand.length === 8 && new Set(s.hand).size === 8, s.hand.join(' '));
  check('fresh round has a real pair', pairsInHand(s.hand).length > 0);
  check('fresh round has no catalyst', s.catalyst === null);
  check('fresh round has an order', s.order !== null && s.order.bonus === 300, JSON.stringify(s.order));
  check('fresh round: 3 sparks, 3 hints, 90s', s.sparks === 3 && s.hintsLeft === 3 && s.timeLeft === 90);
}

// ---- first forge: points, chain 1, catalyst pick opens ----
{
  const s = newGame(mulberry32(7));
  setHand(s, ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  s.order = { word: 'TEA', bonus: 300, done: false };
  const r = forgeWords(s, 'SUN', 'FLOWER');
  check('first forge succeeds', r === 'forge', r);
  check('first forge scores base 90', s.score === 90, `score=${s.score}`);
  check('first forge chain is 1', s.chain === 1);
  check('first forge opens catalyst pick', s.awaitingCatalyst !== null && s.awaitingCatalyst.a === 'SUN' && s.awaitingCatalyst.b === 'FLOWER');
  check('hand is 6 cards while picking', s.hand.length === 6, s.hand.join(' '));
  check('cards cannot be picked while choosing', selectCard(s, 0) === 'idle');
  check('forge is blocked while choosing', forge(s) === 'idle');

  const p = pickCatalyst(s, 'FLOWER');
  check('picking FLOWER works', p === 'catalyst', p);
  check('catalyst is FLOWER', s.catalyst === 'FLOWER');
  check('hand back to 8 after pick', s.hand.length === 8);
  check('catalyst card is in hand once', s.hand.filter((w) => w === 'FLOWER').length === 1, s.hand.join(' '));
}

// ---- catalyst enforcement: a forge without the catalyst is blocked, free ----
{
  const s = newGame(mulberry32(7));
  setHand(s, ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  s.order = { word: 'TEA', bonus: 300, done: false };
  forgeWords(s, 'SUN', 'FLOWER');
  pickCatalyst(s, 'FLOWER');
  const scoreBefore = s.score;
  const sparksBefore = s.sparks;
  setHand(s, ['MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY', 'FLOWER', 'WILD']);
  const r = forgeWords(s, 'MOON', 'LIGHT');
  check('forge without catalyst is blocked', r === 'blocked', r);
  check('blocked forge costs nothing', s.score === scoreBefore && s.sparks === sparksBefore);
  check('blocked forge keeps the catalyst', s.catalyst === 'FLOWER');
  check('blocked forge keeps the chain', s.chain === 1);
}

// ---- linked forge: chain 2 pays x1.5 ----
{
  const s = newGame(mulberry32(7));
  setHand(s, ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  s.order = { word: 'TEA', bonus: 300, done: false };
  forgeWords(s, 'SUN', 'FLOWER');
  pickCatalyst(s, 'FLOWER');
  setHand(s, ['FLOWER', 'WILD', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  const r = forgeWords(s, 'FLOWER', 'WILD');
  check('linked forge returns link', r === 'link', r);
  // WILDFLOWER: (6+4) x 10 x 1 x 1.5 = 150; running total 90 + 150.
  check('linked forge pays x1.5', s.score === 240, `score=${s.score}`);
  check('chain is 2 after link', s.chain === 2);
  check('best multiplier is 1.5', s.bestMultiplier === 1.5);
}

// ---- fizzle: chain and catalyst break, one spark out ----
{
  const s = newGame(mulberry32(7));
  setHand(s, ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  s.order = { word: 'TEA', bonus: 300, done: false };
  forgeWords(s, 'SUN', 'FLOWER');
  pickCatalyst(s, 'FLOWER');
  setHand(s, ['FLOWER', 'CAKE', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  const r = forgeWords(s, 'FLOWER', 'CAKE');
  check('fake pair fizzles', r === 'fizzle', r);
  check('fizzle resets chain', s.chain === 0);
  check('fizzle clears catalyst', s.catalyst === null);
  check('fizzle costs one spark', s.sparks === 2, `sparks=${s.sparks}`);
}

// ---- order: forging with the order word pays +300 once ----
{
  const s = newGame(mulberry32(7));
  setHand(s, ['SUN', 'FLOWER', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  s.order = { word: 'FLOWER', bonus: 300, done: false };
  forgeWords(s, 'SUN', 'FLOWER');
  check('order pays +300 on top of 90', s.score === 390, `score=${s.score}`);
  check('order is done after one claim', s.order.done === true);
}

// ---- abandon: only on a dead end, free, chain resets ----
{
  const s = newGame(mulberry32(7));
  s.catalyst = 'FLOWER';
  s.chain = 3;
  setHand(s, ['FLOWER', 'CAKE', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  // FLOWER has no partner here: MOON+LIGHT is a pair, but no FLOWER pair.
  check('dead end is detected', catalystDeadEnd(s) === true, `pairs with FLOWER: ${JSON.stringify(pairsWith(s.hand, 'FLOWER'))}`);
  const r = abandonCatalyst(s);
  check('abandon works on a dead end', r === 'abandoned', r);
  check('abandon resets chain', s.chain === 0);
  check('abandon clears catalyst', s.catalyst === null);
  check('abandon costs no spark', s.sparks === 3);
  check('abandon keeps the card in hand', s.hand.includes('FLOWER'));

  const s2 = newGame(mulberry32(7));
  s2.catalyst = 'FLOWER';
  setHand(s2, ['FLOWER', 'WILD', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  check('no dead end while a match exists', catalystDeadEnd(s2) === false);
  check('abandon refused while a match exists', abandonCatalyst(s2) === 'idle');
  check('abandon keeps catalyst while a match exists', s2.catalyst === 'FLOWER');
}

// ---- hint prefers a catalyst pair ----
{
  const s = newGame(mulberry32(7));
  s.catalyst = 'FLOWER';
  setHand(s, ['FLOWER', 'WILD', 'MOON', 'LIGHT', 'SEA', 'SHELL', 'FIRE', 'FLY']);
  const r = useHint(s);
  check('hint works with catalyst set', r === 'hint', r);
  check('hint glows the catalyst pair', s.hintGlow.includes('FLOWER'), JSON.stringify(s.hintGlow));
}

// ---- tutorial: fixed hand, clock stopped ----
{
  const s = newTutorialGame(mulberry32(7));
  check('tutorial hand is fixed', s.hand.join(',') === 'SUN,FLOWER,MOON,LIGHT,SEA,SHELL,FIRE,FLY');
  check('tutorial starts at step 1', s.tutorialStep === 1);
  check('tutorial has no order', s.order === null);
  const t0 = s.timeLeft;
  tick(s, 5);
  check('clock holds still during tutorial', s.timeLeft === t0);
}

// ---- full autoplay: greedy chain play over many seeds never traps ----
{
  let trapped = 0;
  let chains3 = 0;
  let totalScore = 0;
  let rounds = 0;
  let picks = 0;
  let deadEnds = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const s = newGame(mulberry32(seed));
    let guard = 0;
    while (s.phase === 'play' && guard++ < 500) {
      if (s.awaitingCatalyst) {
        pickCatalyst(s, s.awaitingCatalyst.a);
        picks++;
        continue;
      }
      let pairs = pairsInHand(s.hand);
      if (pairs.length === 0) { trapped++; break; }
      if (s.catalyst !== null) {
        const keepers = pairs.filter((p) => p.a === s.catalyst || p.b === s.catalyst);
        if (keepers.length === 0) {
          deadEnds++;
          if (abandonCatalyst(s) !== 'abandoned') { trapped++; break; }
          continue;
        }
        pairs = keepers;
      }
      const p = pairs[0];
      const r = forgeWords(s, p.a, p.b);
      if (r !== 'forge' && r !== 'link') { trapped++; break; }
      if (s.chain >= 3) chains3++;
      // Simulate the clock: each move costs ~4 seconds of play.
      if (tick(s, 4) === 'end') break;
    }
    if (s.phase === 'end') {
      rounds++;
      totalScore += s.score;
      if (s.bestChain >= 3) chains3++;
    }
  }
  check('autoplay never traps (200 seeds)', trapped === 0, `trapped=${trapped}`);
  check('autoplay rounds end on time', rounds === 200, `rounds=${rounds}`);
  check('autoplay scores (avg)', totalScore / 200 > 500, `avg=${Math.round(totalScore / 200)}`);
  check('autoplay reaches chain 3+ often', chains3 > 100, `chain3+ rounds=${chains3}`);
  check('chains usually survive the pick (dead ends under 35%)', deadEnds / picks < 0.35, `dead ends ${deadEnds}/${picks} = ${Math.round((100 * deadEnds) / picks)}%`);
}

// ---- long chains: multiplier math over a scripted run ----
{
  const s = newGame(mulberry32(7));
  s.order = { word: 'TEA', bonus: 300, done: true }; // order out of the way
  const script = [
    [['SUN', 'FLOWER'], 'FLOWER'],
    [['FLOWER', 'WILD'], 'WILD'],
    [['WILD', 'FIRE'], 'FIRE'],
    [['FIRE', 'FLY'], 'FLY'],
  ];
  let ok = true;
  const seen = [];
  for (const [[a, b], cat] of script) {
    // Put the pair in hand (keep the catalyst already there).
    setHand(s, [a, b, 'MOON', 'LIGHT', 'SEA', 'SHELL', 'TEA', 'CAKE']);
    if (s.catalyst !== null && !s.hand.includes(s.catalyst)) ok = false;
    const r = forgeWords(s, a, b);
    if (r !== 'forge' && r !== 'link') ok = false;
    seen.push(s.chain);
    if (s.awaitingCatalyst) pickCatalyst(s, cat);
  }
  check('scripted chain climbs 1-2-3-4', seen.join(',') === '1,2,3,4', `chains=${seen.join(',')}`);
  check('scripted chain hits x2.5', s.bestMultiplier === 2.5, `best=${s.bestMultiplier}`);
  // SUNFLOWER 90 + WILDFLOWER 150 + WILDFIRE (4+4)*10*1*2=160 + FIREFLY (4+3)*10*1*2.5=175.
  check('scripted chain scores 90+150+160+175', s.score === 575, `score=${s.score}`);
}

if (failures > 0) {
  console.log(`${failures} assertion(s) failed`);
  process.exit(1);
}
console.log('test-state: all assertions passed');
