// Compound Cauldron — deterministic scenes for the screenshots. Open the
// game with ?shot=start, ?shot=play, ?shot=forge or ?shot=end (and a seed)
// and it poses exactly that moment, frozen, then raises window.__shotReady
// for the screenshot driver. Nothing here is random: the same seed always
// shows the same hand.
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
    game.sparks = 2;
    game.timeLeft = 47;
    game.forged = [
      { word: 'SUNFLOWER', a: 'SUN', b: 'FLOWER', tier: 1, points: 90, linked: false },
      { word: 'RAINBOW', a: 'RAIN', b: 'BOW', tier: 1, points: 70, linked: false },
    ];
    game.forgedCount = 2;
    game.longestWord = 'SUNFLOWER';
    game.lastForge = { a: 'RAIN', b: 'BOW', word: 'RAINBOW' };
    game.selected = [0, 1];
    if (shot === 'play') {
      game.message = {
        kind: 'info',
        title: 'MOON + LIGHT…',
        text: 'Two cards in the cauldron — hit FORGE and see if it is a word.',
      };
    } else {
      game.message = {
        kind: 'forge',
        title: 'MOONLIGHT!',
        text: '+160 points — good word · chain ×3 · LINKED!',
      };
      game.score = 430;
      game.chain = 3;
      game.bestChain = 3;
      game.forged.push({ word: 'MOONLIGHT', a: 'MOON', b: 'LIGHT', tier: 1, points: 160, linked: true });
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
    game.sparks = 2;
    game.timeLeft = 0;
    game.forged = [
      { word: 'SUNFLOWER', a: 'SUN', b: 'FLOWER', tier: 1, points: 90, linked: false },
      { word: 'RAINBOW', a: 'RAIN', b: 'BOW', tier: 1, points: 70, linked: false },
      { word: 'MOONLIGHT', a: 'MOON', b: 'LIGHT', tier: 1, points: 160, linked: true },
      { word: 'THUNDERSTORM', a: 'THUNDER', b: 'STORM', tier: 1, points: 260, linked: false },
      { word: 'WATERFALL', a: 'WATER', b: 'FALL', tier: 1, points: 180, linked: false },
      { word: 'BUTTERFLY', a: 'BUTTER', b: 'FLY', tier: 1, points: 180, linked: true },
    ];
    game.forgedCount = 6;
    game.longestWord = 'THUNDERSTORM';
    Object.assign(state, game);
    state.phase = 'end';
    return true;
  }

  return false;
}
