// Compound Cauldron: CHAIN REACTION — deterministic scenes for the
// screenshots. Open the game with ?shot=start, ?shot=play, ?shot=forge or
// ?shot=end (and a seed) and it poses exactly that moment, frozen, then
// raises window.__shotReady for the screenshot driver. Nothing here is
// random: the same seed always shows the same hand. The cover scene is
// the forge: a LINK at chain ×2, the gold catalyst picker open, the
// order on the board.
import { newGame } from './state.js';
import { mulberry32 } from './random.js';

export function applyShot(state) {
  const params = new URLSearchParams(location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') ?? 7);
  const rng = mulberry32(seed);

  if (shot === 'start') {
    state.phase = 'start';
    return true;
  }

  if (shot === 'play' || shot === 'forge') {
    const game = newGame(rng);
    // A round already warm: two words forged, a chain running, the clock
    // halfway down, and a promising hand with MOON + LIGHT picked.
    game.hand = ['MOON', 'LIGHT', 'STAR', 'FISH', 'SEA', 'SHELL', 'FIRE', 'FLY'];
    game.score = 270;
    game.chain = 2;
    game.bestChain = 2;
    game.bestMultiplier = 1.5;
    game.sparks = 2;
    game.timeLeft = 47;
    game.catalyst = 'LIGHT';
    game.order = { word: 'FLOWER', bonus: 300, done: false };
    game.forged = [
      { word: 'SUNFLOWER', a: 'SUN', b: 'FLOWER', tier: 1, points: 90, linked: false, mult: 1 },
      { word: 'RAINBOW', a: 'RAIN', b: 'BOW', tier: 1, points: 105, linked: true, mult: 1.5 },
    ];
    game.forgedCount = 2;
    game.longestWord = 'SUNFLOWER';
    game.lastForge = { a: 'RAIN', b: 'BOW', word: 'RAINBOW' };
    game.selected = [0, 1];
    if (shot === 'play') {
      game.message = {
        kind: 'info',
        title: 'MOON + LIGHT…',
        text: 'The chain needs LIGHT — the gold card must go in. Hit FORGE!',
      };
    } else {
      // The forge just landed: MOONLIGHT at chain ×2, LINK!, and the
      // catalyst picker is open for the next link of the chain.
      game.message = {
        kind: 'forge',
        title: 'MOONLIGHT!',
        text: '+160 PTS — good word · CHAIN ×2 · LINK!',
      };
      game.score = 430;
      game.chain = 3;
      game.bestChain = 3;
      game.bestMultiplier = 2;
      game.catalyst = null;
      game.awaitingCatalyst = { a: 'MOON', b: 'LIGHT' };
      game.hand = ['STAR', 'FISH', 'SEA', 'SHELL', 'FIRE', 'FLY', 'RAIN'];
      game.selected = [];
      game.fx = 'link';
      game.fxKey = 1;
      game.fxPop = { key: 1, text: '+160' };
      game.forged.push({ word: 'MOONLIGHT', a: 'MOON', b: 'LIGHT', tier: 1, points: 160, linked: true, mult: 2 });
      game.forgedCount = 3;
      game.longestWord = 'MOONLIGHT';
    }
    Object.assign(state, game);
    state.phase = 'play';
    return true;
  }

  if (shot === 'end') {
    const game = newGame(rng);
    game.phase = 'end';
    game.endReason = 'time';
    game.score = 1240;
    game.chain = 0;
    game.bestChain = 4;
    game.bestMultiplier = 2.5;
    game.sparks = 2;
    game.timeLeft = 0;
    game.order = { word: 'FLOWER', bonus: 300, done: true };
    game.forged = [
      { word: 'SUNFLOWER', a: 'SUN', b: 'FLOWER', tier: 1, points: 90, linked: false, mult: 1 },
      { word: 'RAINBOW', a: 'RAIN', b: 'BOW', tier: 1, points: 105, linked: true, mult: 1.5 },
      { word: 'MOONLIGHT', a: 'MOON', b: 'LIGHT', tier: 1, points: 160, linked: true, mult: 2 },
      { word: 'THUNDERSTORM', a: 'THUNDER', b: 'STORM', tier: 1, points: 260, linked: false, mult: 1 },
      { word: 'WATERFALL', a: 'WATER', b: 'FALL', tier: 1, points: 180, linked: false, mult: 1 },
      { word: 'BUTTERFLY', a: 'BUTTER', b: 'FLY', tier: 1, points: 360, linked: true, mult: 2 },
    ];
    game.forgedCount = 6;
    game.longestWord = 'THUNDERSTORM';
    Object.assign(state, game);
    state.phase = 'end';
    return true;
  }

  return false;
}
