// Playtest for Compound Cauldron: CHAIN REACTION. Drives the real game in
// headless Chrome over CDP (Node standard library only): the tutorial, a
// forge, the catalyst pick, a linked forge at x1.5, a blocked forge, a
// fizzle, a hint, an abandon on a dead end, and a full 90-second autoplay
// to the end screen — while recording every network request to prove the
// game makes none of its own. Run with the game server on 8090 and
// chrome-headless-shell on 9222:
//   node serve.ts --port 8090 &
//   chrome-headless-shell --remote-debugging-port=9222 about:blank &
//   node playtest.mjs
// Exits non-zero on the first failed assertion.
import { pairsInHand, lookupPair } from './game/src/words.js';

const GAME = 'http://127.0.0.1:8090/';

class Cdp {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.nextId = 1;
    this.pending = new Map();
    this.exceptions = [];
    this.requests = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.exceptionThrown') {
        this.exceptions.push(JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
      }
      if (msg.method === 'Network.requestWillBeSent') {
        this.requests.push(msg.params.request.url);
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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function handWords(cdp) {
  return cdp.eval(`[...document.querySelectorAll('#hand .card')].map((c) => c.firstChild.textContent)`);
}

async function clickCard(cdp, word) {
  const hand = await handWords(cdp);
  const i = hand.indexOf(word);
  if (i < 0) throw new Error(`card ${word} not in hand: ${hand.join(' ')}`);
  await cdp.eval(`document.querySelector('.card[data-index="${i}"]').click()`);
  return i;
}

async function main() {
  const list = await (await fetch('http://127.0.0.1:9222/json/list')).json();
  const page = list.find((t) => t.type === 'page');
  if (!page) throw new Error('no page target found');
  const cdp = new Cdp(page.webSocketDebuggerUrl);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: GAME });
  await sleep(1200);

  check('start screen visible', await cdp.eval(`!document.getElementById('screen-start').classList.contains('hidden')`));
  check('start screen names Chain Reaction', await cdp.eval(`document.getElementById('screen-start').textContent.includes('CHAIN REACTION')`));
  await cdp.eval(`document.getElementById('btn-start').click()`);
  await sleep(400);

  // ---- the lesson: four steps on the real board ----
  check('tutorial strip shows step 1', await cdp.eval(`!document.getElementById('tutorial').classList.contains('hidden') && document.getElementById('tut-text').textContent.includes('Step 1 of 4')`));
  check('tutorial highlights SUN and FLOWER', await cdp.eval(`[...document.querySelectorAll('#hand .card.tut')].map((c) => c.firstChild.textContent).sort().join(',') === 'FLOWER,SUN'`));
  check('tutorial clock holds at 90', await cdp.eval(`document.getElementById('hud-time').textContent === '90'`));
  await clickCard(cdp, 'SUN');
  await clickCard(cdp, 'FLOWER');
  await sleep(200);
  check('tutorial advances to step 2', await cdp.eval(`document.getElementById('tut-text').textContent.includes('Step 2 of 4')`));
  await cdp.eval(`document.getElementById('btn-forge').click()`);
  await sleep(300);
  check('tutorial forge scores 90', await cdp.eval(`document.getElementById('hud-score').textContent === '90'`));
  check('tutorial advances to step 3 with picker', await cdp.eval(`document.getElementById('tut-text').textContent.includes('Step 3 of 4') && !document.getElementById('catalyst-picker').classList.contains('hidden')`));
  check('picker offers SUN and FLOWER', await cdp.eval(`document.getElementById('pick-a').textContent === 'SUN' && document.getElementById('pick-b').textContent === 'FLOWER'`));
  await cdp.eval(`document.getElementById('pick-b').click()`);
  await sleep(200);
  check('tutorial advances to step 4', await cdp.eval(`document.getElementById('tut-text').textContent.includes('Step 4 of 4')`));
  check('catalyst card is gold in hand', await cdp.eval(`[...document.querySelectorAll('#hand .card.catalyst')].map((c) => c.firstChild.textContent).join(',') === 'FLOWER'`));
  check('HUD names the catalyst', await cdp.eval(`document.getElementById('hud-catalyst').textContent === 'FLOWER'`));
  await cdp.eval(`document.getElementById('btn-tut-next').click()`);
  await sleep(300);
  check('lesson ends, real round starts', await cdp.eval(`document.getElementById('tutorial').classList.contains('hidden')`));
  check('real round deals 8 cards', (await handWords(cdp)).length === 8);
  check('real round shows an order', await cdp.eval(`document.getElementById('hud-order').textContent.length > 1`));

  // ---- a forge in the real round: picker opens, catalyst set ----
  let hand = await handWords(cdp);
  let pairs = pairsInHand(hand);
  check('hand hides at least one real pair', pairs.length > 0, pairs.map((p) => p.word).join(', '));
  const pair = pairs[0];
  await clickCard(cdp, pair.a);
  await clickCard(cdp, pair.b);
  await cdp.eval(`document.getElementById('btn-forge').click()`);
  await sleep(300);
  const score = Number(await cdp.eval(`document.getElementById('hud-score').textContent`));
  check('forge scores points', score > 0, `score=${score}`);
  check('catalyst picker opens after forge', await cdp.eval(`!document.getElementById('catalyst-picker').classList.contains('hidden')`));
  check('HUD says pick one below', await cdp.eval(`document.getElementById('hud-catalyst-sub').textContent.includes('pick one below')`));
  const pickA = await cdp.eval(`document.getElementById('pick-a').textContent`);
  await cdp.eval(`document.getElementById('pick-a').click()`);
  await sleep(200);
  check('catalyst is set from the picker', await cdp.eval(`document.getElementById('hud-catalyst').textContent === '${pickA}'`));
  check('chain multiplier shows x1 after first forge', await cdp.eval(`document.getElementById('hud-chain').textContent === '×1'`));
  const catalyst = pickA;

  // ---- a blocked forge: two cards without the catalyst ----
  hand = await handWords(cdp);
  const others = hand.filter((w) => w !== catalyst);
  let fake = null;
  outer: for (let a = 0; a < others.length; a++) {
    for (let b = a + 1; b < others.length; b++) {
      if (!lookupPair(others[a], others[b])) { fake = [others[a], others[b]]; break outer; }
    }
  }
  if (fake) {
    await clickCard(cdp, fake[0]);
    await clickCard(cdp, fake[1]);
    await cdp.eval(`document.getElementById('btn-forge').click()`);
    await sleep(200);
    const msg = await cdp.eval(`document.getElementById('message').textContent`);
    check('forge without catalyst is blocked with a lesson', msg.includes(`The chain needs ${catalyst}`), msg.slice(0, 90));
    check('blocked forge keeps the chain', await cdp.eval(`document.getElementById('hud-chain').textContent === '×1'`));
  } else {
    console.log('SKIP blocked-forge check: no fake pair without the catalyst');
  }

  // ---- a linked forge: the catalyst pair pays x1.5 ----
  hand = await handWords(cdp);
  pairs = pairsInHand(hand).filter((p) => p.a === catalyst || p.b === catalyst);
  if (pairs.length > 0) {
    const lp = pairs[0];
    await clickCard(cdp, lp.a);
    await clickCard(cdp, lp.b);
    await cdp.eval(`document.getElementById('btn-forge').click()`);
    await sleep(300);
    check('linked forge shows LINK in the banner', await cdp.eval(`document.getElementById('message').textContent.includes('LINK!')`));
    check('linked forge raises the multiplier to x1.5', await cdp.eval(`document.getElementById('hud-chain').textContent === '×1.5'`));
    check('chain box goes hot on a link', await cdp.eval(`document.querySelector('.chain-box').classList.contains('hot')`));
    await cdp.eval(`document.getElementById('pick-a').click()`);
    await sleep(200);
  } else {
    console.log('SKIP linked-forge check: no catalyst pair in this hand');
  }

  // ---- a fizzle: catalyst pair + a word that does not fit ----
  hand = await handWords(cdp);
  const cat = await cdp.eval(`document.getElementById('hud-catalyst').textContent`);
  let fizzlePair = null;
  if (cat !== '—') {
    for (const w of hand) {
      if (w !== cat && !lookupPair(cat, w)) { fizzlePair = [cat, w]; break; }
    }
  }
  if (fizzlePair) {
    const sparksBefore = await cdp.eval(`document.getElementById('hud-sparks').textContent`);
    await clickCard(cdp, fizzlePair[0]);
    await clickCard(cdp, fizzlePair[1]);
    await cdp.eval(`document.getElementById('btn-forge').click()`);
    await sleep(300);
    const msg = await cdp.eval(`document.getElementById('message').textContent`);
    const sparksAfter = await cdp.eval(`document.getElementById('hud-sparks').textContent`);
    check('fizzle banner says WRONG COMPOUND', msg.includes('WRONG COMPOUND'), msg.slice(0, 90));
    check('fizzle costs one spark', sparksAfter !== sparksBefore, `${sparksBefore} -> ${sparksAfter}`);
    check('fizzle resets the chain', await cdp.eval(`document.getElementById('hud-chain').textContent === '×1'`));
    check('fizzle clears the catalyst', await cdp.eval(`document.getElementById('hud-catalyst').textContent === '—'`));
  } else {
    console.log('SKIP fizzle check: no non-pair for the catalyst in this hand');
  }

  // ---- a hint: count drops, two cards glow ----
  const hintsBefore = await cdp.eval(`document.getElementById('hint-count').textContent`);
  await cdp.eval(`document.getElementById('btn-hint').click()`);
  await sleep(200);
  const hintsAfter = await cdp.eval(`document.getElementById('hint-count').textContent`);
  const glowing = await cdp.eval(`document.querySelectorAll('#hand .card.glow').length`);
  check('hint spends one hint', hintsAfter !== hintsBefore, `${hintsBefore} -> ${hintsAfter}`);
  check('hint glows two cards', glowing === 2, `glowing=${glowing}`);

  // ---- autoplay to the end: greedy chain play, watching for abandon ----
  let abandoned = 0;
  let forged = 0;
  const started = Date.now();
  while (Date.now() - started < 150000) {
    const ended = await cdp.eval(`!document.getElementById('screen-end').classList.contains('hidden')`);
    if (ended) break;
    const picking = await cdp.eval(`!document.getElementById('catalyst-picker').classList.contains('hidden')`);
    if (picking) {
      await cdp.eval(`document.getElementById('pick-a').click()`);
      await sleep(120);
      continue;
    }
    const abandonVisible = await cdp.eval(`!document.getElementById('btn-abandon').classList.contains('hidden')`);
    if (abandonVisible) {
      await cdp.eval(`document.getElementById('btn-abandon').click()`);
      await sleep(150);
      abandoned++;
      const catAfter = await cdp.eval(`document.getElementById('hud-catalyst').textContent`);
      const chainAfter = await cdp.eval(`document.getElementById('hud-chain').textContent`);
      check('abandon clears catalyst and resets chain', catAfter === '—' && chainAfter === '×1', `catalyst=${catAfter} chain=${chainAfter}`);
      continue;
    }
    hand = await handWords(cdp);
    const catNow = await cdp.eval(`document.getElementById('hud-catalyst').textContent`);
    let ps = pairsInHand(hand);
    if (catNow !== '—') ps = ps.filter((p) => p.a === catNow || p.b === catNow);
    if (ps.length === 0) {
      // No move right now (should not happen: the refill guarantees a
      // pair); wait a beat rather than clicking at random.
      await sleep(300);
      continue;
    }
    const p = ps[0];
    await clickCard(cdp, p.a);
    await clickCard(cdp, p.b);
    await cdp.eval(`document.getElementById('btn-forge').click()`);
    forged++;
    await sleep(150);
  }
  check('autoplay reaches the end screen', await cdp.eval(`!document.getElementById('screen-end').classList.contains('hidden')`));
  check('autoplay forged words', forged > 0, `forged=${forged}`);
  check('autoplay met a dead end and abandoned it', abandoned > 0, `abandoned=${abandoned}`);
  check('end screen shows best multiplier', await cdp.eval(`document.getElementById('stat-mult').textContent.startsWith('×')`));

  // ---- the shot scenes load clean ----
  for (const shot of ['start', 'play', 'forge', 'end']) {
    await cdp.send('Page.navigate', { url: `${GAME}?shot=${shot}&seed=7` });
    await sleep(900);
    const ready = await cdp.eval(`window.__shotReady === true`);
    check(`shot scene ${shot} is ready`, ready === true);
  }

  // ---- zero network requests of the game's own ----
  const external = cdp.requests.filter((u) => !u.startsWith('http://127.0.0.1:8090/') && !u.startsWith('data:'));
  check('no page exceptions', cdp.exceptions.length === 0, cdp.exceptions.join(' | ').slice(0, 300));
  check('zero external requests', external.length === 0, `${cdp.requests.length} total, external: ${external.join(', ').slice(0, 200)}`);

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
