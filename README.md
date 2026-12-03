# word-game-20261203

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1556301539-dot/word-game-20261203/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/1556301539-dot/word-game-20261203/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Compound Cauldron** — a 90-second word-forging sprint. Two words go into the cauldron; one real word comes out, if the pair is real.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No install, no network, keyboard and mouse.

## How to play

1. **Pick two word cards** — click them, or press keys 1–8.
2. **Hit FORGE** (or press Enter). A real compound word scores; a fake pair fizzles and costs a spark.
3. **Chain forges** to multiply points. Forge a word that shares a word with your last forge for a LINK bonus.

You have 3 sparks and 90 seconds. A forge restores a spark; a fizzle costs one. Run out of sparks or time and the round ends. Hints (H) highlight a real pair, cost 25 points, three per round.

## The twist

The cauldron only knows real English compounds: SUN + FLOWER = SUNFLOWER, but SUN + CAKE is just soup. 150+ recipes hide in the deck, and the clever play is not guessing — it is planning links: forge SUNFLOWER, then SUNLIGHT, and the shared SUN pays a bonus.

## Files

- `game/index.html` + `game/style.css` — the page and the alchemist's-workshop theme.
- `game/src/config.js` — every tuning number (clock, sparks, points).
- `game/src/words.js` — the recipe book: 150+ real compound words, with rarity tiers.
- `game/src/state.js` — the round: hand, cauldron, chain, sparks, recipe book.
- `game/src/render.js` — everything the player sees, from one state.
- `game/src/input.js` — mouse and keyboard.
- `game/src/audio.js` — all sounds synthesized with WebAudio; no audio files.
- `game/src/random.js` — the seeded deal, so screenshot scenes are exact.
- `game/src/shots.js` — the four posed scenes (`?shot=start|play|forge|end`).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=clever-heron-76&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
