// Compound Cauldron — the recipe book: every compound word the cauldron
// knows, as [first word, second word, rarity tier]. A pair counts in either
// order, so SUN + FLOWER and FLOWER + SUN both forge SUNFLOWER. Every pair
// here is a real English compound word; anything else fizzles. Tier 1 is
// everyday, tier 2 is familiar, tier 3 is the one you have to think about.
export const COMPOUNDS = [
  // Nature and weather.
  ['SUN', 'FLOWER', 1], ['RAIN', 'BOW', 1], ['MOON', 'LIGHT', 1],
  ['STAR', 'FISH', 1], ['SEA', 'SHELL', 1], ['SNOW', 'MAN', 1],
  ['FIRE', 'FLY', 1], ['BUTTER', 'FLY', 1], ['DRAGON', 'FLY', 1],
  ['LADY', 'BUG', 1], ['RAIN', 'FALL', 1], ['SUN', 'SHINE', 1],
  ['SUN', 'SET', 1], ['SUN', 'RISE', 1], ['STAR', 'LIGHT', 1],
  ['DAY', 'LIGHT', 1], ['WILD', 'FLOWER', 1], ['HONEY', 'MOON', 1],
  ['THUNDER', 'STORM', 1], ['SNOW', 'FLAKE', 1], ['RAIN', 'DROP', 1],
  ['WATER', 'FALL', 1], ['SEA', 'SHORE', 1], ['SEA', 'SIDE', 1],
  ['MOON', 'BEAM', 1], ['SUN', 'BEAM', 1], ['FIRE', 'WORK', 1],
  ['CAMP', 'FIRE', 1], ['WILD', 'FIRE', 1], ['EARTH', 'QUAKE', 1],
  ['SAND', 'CASTLE', 1], ['SEA', 'HORSE', 1], ['JELLY', 'FISH', 1],
  ['GOLD', 'FISH', 1], ['CAT', 'FISH', 1], ['BULL', 'FROG', 1],
  ['HONEY', 'BEE', 1], ['BUMBLE', 'BEE', 1], ['GRASS', 'HOPPER', 1],
  // Food and the kitchen.
  ['CUP', 'CAKE', 1], ['PAN', 'CAKE', 1], ['CHEESE', 'CAKE', 1],
  ['POP', 'CORN', 1], ['MOON', 'CAKE', 2], ['HONEY', 'DEW', 2],
  ['SHORT', 'CAKE', 2], ['JELLY', 'BEAN', 3], ['BEAN', 'BAG', 3],
  ['SAND', 'BAG', 3], ['TEA', 'BAG', 3], ['WIND', 'BAG', 3],
  ['GAS', 'BAG', 3], ['RAG', 'BAG', 3], ['MAIL', 'BAG', 3],
  ['TOOL', 'BAG', 3], ['BUTTER', 'CUP', 3], ['BUTTER', 'MILK', 3],
  ['BUTTER', 'NUT', 3], ['BUTTER', 'SCOTCH', 3], ['WATER', 'MELON', 3],
  ['WATER', 'PROOF', 3], ['WATER', 'COLOR', 3], ['WATER', 'FRONT', 3],
  ['WATER', 'WORKS', 3], ['WATER', 'WAY', 3], ['WATER', 'SIDE', 3],
  ['WATER', 'LINE', 3], ['WATER', 'MARK', 3], ['WATER', 'BED', 3],
  ['WATER', 'MAN', 3], ['WATER', 'DOG', 3],
  // Home and the street.
  ['BED', 'ROOM', 1], ['BATH', 'ROOM', 1], ['KEY', 'BOARD', 1],
  ['TOOTH', 'BRUSH', 1], ['TOOTH', 'PASTE', 1], ['BOOK', 'SHELF', 1],
  ['BOOK', 'CASE', 1], ['BOOK', 'MARK', 1], ['NOTE', 'BOOK', 1],
  ['HAND', 'BAG', 1], ['BACK', 'PACK', 1], ['BACK', 'YARD', 1],
  ['DOOR', 'BELL', 1], ['DOOR', 'MAT', 1], ['WINDOW', 'SILL', 1],
  ['FIRE', 'PLACE', 1], ['ARM', 'CHAIR', 1], ['WHEEL', 'CHAIR', 1],
  ['PLAY', 'GROUND', 1], ['PLAY', 'HOUSE', 1], ['TREE', 'HOUSE', 1],
  ['GREEN', 'HOUSE', 1], ['LIGHT', 'HOUSE', 1], ['WARE', 'HOUSE', 1],
  ['CLUB', 'HOUSE', 1], ['BIRD', 'HOUSE', 1], ['DOG', 'HOUSE', 1],
  ['FARM', 'HOUSE', 1], ['WORK', 'SHOP', 1], ['BOOK', 'SHOP', 1],
  ['WORK', 'PLACE', 1], ['BIRTH', 'PLACE', 1], ['MARKET', 'PLACE', 1],
  ['SWEET', 'SHOP', 2], ['BARBER', 'SHOP', 2], ['PAWN', 'SHOP', 2],
  ['TEA', 'HOUSE', 2], ['STEAK', 'HOUSE', 2], ['COURT', 'HOUSE', 2],
  ['PENT', 'HOUSE', 2], ['BOAT', 'HOUSE', 2], ['COFFEE', 'HOUSE', 2],
  ['HIGH', 'CHAIR', 2],
  // Time.
  ['PLAY', 'TIME', 1], ['DAY', 'TIME', 1], ['NIGHT', 'TIME', 1],
  ['LIFE', 'TIME', 1], ['OVER', 'TIME', 1], ['SOME', 'TIME', 1],
  ['ANY', 'TIME', 1], ['SPRING', 'TIME', 1], ['WINTER', 'TIME', 1],
  ['SUMMER', 'TIME', 1], ['BED', 'TIME', 1], ['LUNCH', 'TIME', 1],
  ['SHOW', 'TIME', 1], ['HALF', 'TIME', 1], ['DOWN', 'TIME', 1],
  ['MEAN', 'TIME', 2], ['TEA', 'TIME', 2], ['BREAK', 'TIME', 2],
  ['PRIME', 'TIME', 2], ['PEACE', 'TIME', 2], ['WAR', 'TIME', 2],
  // Lines.
  ['LIFE', 'LINE', 1], ['DEAD', 'LINE', 1], ['GUIDE', 'LINE', 1],
  ['PIPE', 'LINE', 1], ['CLOTHES', 'LINE', 1], ['ON', 'LINE', 1],
  ['OFF', 'LINE', 1], ['HOT', 'LINE', 1], ['LAND', 'LINE', 1],
  ['AIR', 'LINE', 1], ['SHORE', 'LINE', 1], ['COAST', 'LINE', 1],
  ['HEAD', 'LINE', 1], ['TIME', 'LINE', 1], ['STORY', 'LINE', 1],
  ['PUNCH', 'LINE', 1], ['OUT', 'LINE', 1], ['FISH', 'LINE', 2],
  ['MAIN', 'LINE', 2], ['SIDE', 'LINE', 2], ['BASE', 'LINE', 2],
  ['DATE', 'LINE', 2], ['IN', 'LINE', 2], ['BY', 'LINE', 2],
  ['STREAM', 'LINE', 2], ['BORDER', 'LINE', 2],
  // Ports and holes.
  ['AIR', 'PORT', 3], ['SEA', 'PORT', 3], ['PASS', 'PORT', 3],
  ['TRANS', 'PORT', 3], ['HELI', 'PORT', 3], ['SPACE', 'PORT', 3],
  ['CAR', 'PORT', 3], ['KEY', 'HOLE', 3], ['MOUSE', 'HOLE', 3],
  ['FOX', 'HOLE', 3], ['BLACK', 'HOLE', 3], ['WORM', 'HOLE', 3],
  ['RABBIT', 'HOLE', 3],
];

// The cauldron answers one question: do these two words make a word?
// The key is order-free, so the lookup is the same either way round.
function pairKey(a, b) {
  return [a, b].sort().join('+');
}

const BY_PAIR = new Map();
for (const [a, b, tier] of COMPOUNDS) {
  BY_PAIR.set(pairKey(a, b), { word: a + b, tier });
}

/** The forged word for two cards, or null when the pair is no word. */
export function lookupPair(a, b) {
  return BY_PAIR.get(pairKey(a, b)) ?? null;
}

/** Every single word that appears in any compound: the card pool. */
export const INGREDIENTS = [...new Set(COMPOUNDS.flatMap(([a, b]) => [a, b]))];

/** A random compound whose two words are both outside `taken`. */
export function randomPair(rng, taken) {
  const pool = COMPOUNDS.filter(([a, b]) => !taken.has(a) && !taken.has(b));
  const source = pool.length > 0 ? pool : COMPOUNDS;
  return source[Math.floor(rng() * source.length)];
}

/** A random ingredient word outside `taken`, for filler cards. */
export function randomIngredient(rng, taken) {
  const pool = INGREDIENTS.filter((w) => !taken.has(w));
  const source = pool.length > 0 ? pool : INGREDIENTS;
  return source[Math.floor(rng() * source.length)];
}

/** Every real pair hiding in a hand, for the hint button. */
export function pairsInHand(hand) {
  const found = [];
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      const hit = lookupPair(hand[i], hand[j]);
      if (hit) found.push({ a: hand[i], b: hand[j], ...hit });
    }
  }
  return found;
}
