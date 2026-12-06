// Compound Cauldron: CHAIN REACTION — tuning knobs for the whole game.
// One place holds every number a player feels: the clock, the sparks, the
// points, the chain multiplier and the hand size, so balancing is a
// one-file change.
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
  // each costing 25 points, so hints are a tool, not a crutch. When a
  // catalyst is set, the hint prefers a pair that keeps the chain alive.
  hintsStart: 3,
  hintCost: 25,
  // Points: (letters in both words) x 10 x tier, then x the chain
  // multiplier. A 9-letter tier-1 word is 90 points at ×1; the same word
  // at the top of a chain is 270.
  pointsPerLetter: 10,
  tierMultiplier: { 1: 1, 2: 1.5, 3: 2 },
  // Chain multiplier by chain length, index = chain, capped at chain 5:
  // 1st forge ×1, 2nd ×1.5, 3rd ×2, 4th ×2.5, 5th and on ×3.
  chainMultiplier: [1, 1, 1.5, 2, 2.5, 3],
  chainCap: 5,
  // One cauldron order per round: forge a compound that uses this word,
  // once, for a flat bonus on top of the forge points.
  orderBonus: 300,
  // After a catalyst pick, the refill card is a partner of the chosen
  // catalyst this often, so a chain usually has somewhere to go — but not
  // always, which is what makes the abandon button matter.
  refillPartnerChance: 0.8,
};
