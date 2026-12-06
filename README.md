# word-game-20261203

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1556301539-dot/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1556301539-dot/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Compound Cauldron: Chain Reaction** — a 90-second word-alchemy sprint. Two words go into the cauldron; one real word comes out, if the pair is real. Every forge creates the next one: you pick a catalyst word from the forge, your next forge must use it, and each linked forge raises the multiplier — ×1.5, ×2, ×2.5, up to ×3.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No install, no network, keyboard and mouse.

## How to play

1. **Pick two word cards** — click them, or press keys 1–8.
2. **Hit FORGE** (or press Enter). A real compound word scores; a fake pair fizzles and costs a spark.
3. **Choose your catalyst** — one word from the forge stays in your hand (keys 1 / 2). Your next forge MUST use the gold catalyst card.
4. **Keep the chain alive!** Each forge that uses the catalyst raises the multiplier. A fizzle breaks the chain and clears the catalyst. If your catalyst has no match in hand, abandon it for free (A) — the chain resets, no spark lost.

You have 3 sparks and 90 seconds. A forge restores a spark; a fizzle costs one. Run out of sparks or time and the round ends. Hints (H) highlight a real pair — and prefer one that keeps the chain alive — cost 25 points, three per round. Each round also has one **Cauldron Order** (forge a compound using one named word, +300 once).

A 15-second lesson plays the first time you light the cauldron, on the real board with real cards — or skip it with Esc.

## The twist

The cauldron only knows real English compounds: SUN + FLOWER = SUNFLOWER, but SUN + CAKE is just soup. 150+ recipes hide in the deck, and the clever play is not guessing — it is planning the chain: forge SUNFLOWER, keep FLOWER as your catalyst, then WILDFLOWER, and the multiplier climbs while the chain holds.

## Files

- `game/index.html` + `game/style.css` — the page and the alchemist's-workshop theme.
- `game/src/config.js` — every tuning number (clock, sparks, points, chain multiplier, order bonus).
- `game/src/words.js` — the recipe book: 150+ real compound words, with rarity tiers.
- `game/src/state.js` — the round: hand, cauldron, catalyst, chain, sparks, order, recipe book.
- `game/src/render.js` — everything the player sees, from one state.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — all sounds synthesized with WebAudio; no audio files.
- `game/src/random.js` — the seeded deal, so screenshot scenes are exact.
- `game/src/shots.js` — the four posed scenes (`?shot=start|play|forge|end`).
- `test-state.mjs` — headless rules tests for the catalyst, multiplier, order and abandon logic.
- `playtest.mjs` — headless-Chrome playtest: tutorial, forge, fizzle, hint, catalyst pick, abandon, and a full 90-second autoplay.
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=clever-heron-76&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
