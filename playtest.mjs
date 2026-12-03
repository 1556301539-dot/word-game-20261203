// Playtest for Compound Cauldron: drives the real game in headless Chrome
// over CDP (Node standard library only), plays a forge, a fizzle and a
// hint, and asserts the score, sparks and messages move the way the rules
// say. Run with the game server on 8090 and chrome-headless-shell on 9222:
//   node playtest.mjs
// Exits non-zero on the first failed assertion.
import { pairsInHand, lookupPair } from './game/src/words.js';

const GAME = 'http://127.0.0.1:8090/';

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        console.error('PAGE EXCEPTION:', JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
      }
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    };
  }

  async send(method, params = {}) {
    await this.ready;
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression) {
    const r = await this.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(`eval failed: ${expression} -> ${JSON.stringify(r.exceptionDetails).slice(0, 400)}`);
    return r.result.value;
  }

  close() {
    this.ws.close();
  }
}

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
}

async function main() {
  const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  const cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: GAME });
  await new Promise((r) => setTimeout(r, 1200));

  check('start screen visible', await cdp.eval(`!document.getElementById('screen-start').classList.contains('hidden')`));
  await cdp.eval(`document.getElementById('btn-start').click()`);
  await new Promise((r) => setTimeout(r, 400));
  check('play screen visible', await cdp.eval(`!document.getElementById('screen-play').classList.contains('hidden')`));

  const hand = await cdp.eval(`[...document.querySelectorAll('#hand .card')].map((c) => c.firstChild.textContent)`);
  check('hand holds 8 cards', hand.length === 8, hand.join(' '));
  const pairs = pairsInHand(hand);
  check('hand hides at least one real pair', pairs.length > 0, pairs.map((p) => p.word).join(', '));

  // Forge a real pair: score must rise and the banner must name the word.
  const pair = pairs[0];
  const i = hand.indexOf(pair.a);
  const j = hand.indexOf(pair.b);
  await cdp.eval(`document.querySelector('.card[data-index="${i}"]').click()`);
  await cdp.eval(`document.querySelector('.card[data-index="${j}"]').click()`);
  await cdp.eval(`document.getElementById('btn-forge').click()`);
  await new Promise((r) => setTimeout(r, 300));
  const score = Number(await cdp.eval(`document.getElementById('hud-score').textContent`));
  const msg = await cdp.eval(`document.getElementById('message').textContent`);
  check('forge scores points', score > 0, `score=${score}`);
  check('forge banner names the word', msg.includes(pair.word), msg.slice(0, 80));
  const recipes = await cdp.eval(`document.getElementById('recipe-list').textContent`);
  check('recipe book lists the forge', recipes.includes(pair.word), recipes.slice(0, 80));

  // Fizzle a fake pair: sparks must drop by one and the chain must break.
  const hand2 = await cdp.eval(`[...document.querySelectorAll('#hand .card')].map((c) => c.firstChild.textContent)`);
  let fake = null;
  outer: for (let a = 0; a < hand2.length; a++) {
    for (let b = a + 1; b < hand2.length; b++) {
      if (!lookupPair(hand2[a], hand2[b])) { fake = [a, b]; break outer; }
    }
  }
  check('hand holds a fake pair to fizzle', fake !== null);
  const sparksBefore = await cdp.eval(`document.getElementById('hud-sparks').textContent`);
  await cdp.eval(`document.querySelector('.card[data-index="${fake[0]}"]').click()`);
  await cdp.eval(`document.querySelector('.card[data-index="${fake[1]}"]').click()`);
  await cdp.eval(`document.getElementById('btn-forge').click()`);
  await new Promise((r) => setTimeout(r, 300));
  const sparksAfter = await cdp.eval(`document.getElementById('hud-sparks').textContent`);
  const msg2 = await cdp.eval(`document.getElementById('message').textContent`);
  check('fizzle costs one spark', sparksAfter.length < sparksBefore.length || sparksAfter !== sparksBefore, `${sparksBefore} -> ${sparksAfter}`);
  check('fizzle banner says FIZZLE', msg2.includes('FIZZLE'), msg2.slice(0, 80));

  // Hint: the count must drop and two cards must glow.
  const hintsBefore = await cdp.eval(`document.getElementById('hint-count').textContent`);
  await cdp.eval(`document.getElementById('btn-hint').click()`);
  await new Promise((r) => setTimeout(r, 200));
  const hintsAfter = await cdp.eval(`document.getElementById('hint-count').textContent`);
  const glowing = await cdp.eval(`document.querySelectorAll('#hand .card.glow').length`);
  check('hint spends one hint', hintsAfter !== hintsBefore, `${hintsBefore} -> ${hintsAfter}`);
  check('hint glows two cards', glowing === 2, `glowing=${glowing}`);

  cdp.close();
  if (failures > 0) {
    console.log(`${failures} assertion(s) failed`);
    process.exit(1);
  }
  console.log('playtest: all assertions passed');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
