// Compound Cauldron — tuning knobs for the whole game.
// One place holds every number a player feels: the clock, the sparks, the
// points and the hand size, so balancing is a one-file change.
export const CONFIG = {
  // A round lasts 90 seconds: short enough to finish in one sitting, long
  // enough to forge a dozen compounds.
  roundSeconds: 90,
  // The hand always holds 8 word cards.
  handSize: 8,
  // A fizzle costs one spark; three sparks is one forgiving mistake per
  // ~30 seconds. A forge restores one spark, up to the cap.
  sparksStart: 3,
  sparksMax: 3,
  // A hint highlights one real pair in the hand. Three hints per round,
  // each costing 25 points, so hints are a tool, not a crutch.
  hintsStart: 3,
  hintCost: 25,
  // Points: (letters in both words) x 10 x tier. A 9-letter tier-1 word
  // is 90 points; a rare 12-letter word with a chain behind it is the
  // round's jackpot.
  pointsPerLetter: 10,
  tierMultiplier: { 1: 1, 2: 1.5, 3: 2 },
  // Forging a compound that shares a word with the last forged compound
  // pays a 50% link bonus: planning beats guessing.
  linkBonus: 1.5,
  // The cauldron shows this many fresh cards after every forge.
  refillPair: true,
};
