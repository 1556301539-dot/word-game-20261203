// Compound Cauldron: CHAIN REACTION — everything the player sees. render()
// is called after every state change and every animation frame, so the
// screen never lies about the game: score, clock, sparks, the chain
// multiplier, the next catalyst, the cauldron order, the two cauldron
// slots, the hand, the message banner and the recipe book all come from
// one state. The chain, the catalyst and the order are always visible.
import { CONFIG } from './config.js';
import { catalystDeadEnd, multiplierFor } from './state.js';

const $ = (id) => document.getElementById(id);

let cardEls = [];
let lastPopKey = 0;

export function showScreen(phase) {
  $('screen-start').classList.toggle('hidden', phase !== 'start');
  $('screen-play').classList.toggle('hidden', phase !== 'play');
  $('screen-end').classList.toggle('hidden', phase !== 'end');
}

export function render(state) {
  showScreen(state.phase);
  if (state.phase === 'play') renderPlay(state);
  if (state.phase === 'end') renderEnd(state);
}

function fmtMult(m) {
  return `×${m}`;
}

function renderPlay(state) {
  $('hud-score').textContent = state.score;
  const seconds = Math.ceil(state.timeLeft);
  $('hud-time').textContent = seconds;
  $('hud-time').parentElement.classList.toggle('low', state.timeLeft <= 10 && state.tutorialStep === 0);
  $('hud-sparks').textContent = '●'.repeat(state.sparks) + '○'.repeat(CONFIG.sparksMax - state.sparks);

  // The chain multiplier: loud, gold, and hot while a chain runs.
  const mult = multiplierFor(state.chain);
  const chainBox = document.querySelector('.chain-box');
  $('hud-chain').textContent = fmtMult(mult);
  $('hud-chain-n').textContent = state.chain > 0 ? `chain ${state.chain} · next ×${multiplierFor(state.chain + 1)}` : 'chain 0';
  chainBox.classList.toggle('hot', state.chain >= 2);

  // The next catalyst: always visible, never a mystery.
  const catBox = document.querySelector('.catalyst-box');
  const dead = catalystDeadEnd(state);
  $('hud-catalyst').textContent = state.catalyst ?? '—';
  $('hud-catalyst-sub').textContent = state.awaitingCatalyst
    ? 'pick one below'
    : state.catalyst === null
      ? 'forge any pair'
      : dead
        ? 'no match — abandon it'
        : 'must be in next forge';
  catBox.classList.toggle('dead', dead);

  // The cauldron order: one per round, done once, visible throughout.
  const orderBox = document.querySelector('.order-box');
  if (state.order === null) {
    $('hud-order').textContent = '—';
    $('hud-order-sub').textContent = 'no order';
    orderBox.classList.remove('done');
  } else if (state.order.done) {
    $('hud-order').textContent = `${state.order.word} ✓`;
    $('hud-order-sub').textContent = `+${state.order.bonus} claimed`;
    orderBox.classList.add('done');
  } else {
    $('hud-order').textContent = state.order.word;
    $('hud-order-sub').textContent = `forge with it +${state.order.bonus}`;
    orderBox.classList.remove('done');
  }

  $('hint-count').textContent = `${state.hintsLeft} hint${state.hintsLeft === 1 ? '' : 's'} left`;
  $('btn-hint').disabled = state.hintsLeft <= 0 || state.awaitingCatalyst !== null;

  // The cauldron slots show the two picked cards, or a waiting '?'.
  const [a, b] = state.selected;
  setSlot($('slot-a'), a === undefined ? null : state.hand[a]);
  setSlot($('slot-b'), b === undefined ? null : state.hand[b]);
  const cauldron = $('cauldron');
  cauldron.className = `cauldron${state.fx ? ` fx-${state.fx}` : ''}`;
  // FORGE stays clickable with two cards picked even when the catalyst is
  // missing from the pair: the click itself teaches the chain rule, with
  // the "The chain needs FLOWER" message, instead of a dead button.
  $('btn-forge').disabled = state.selected.length < 2 || state.awaitingCatalyst !== null;

  // The floating score pop: a fresh key re-runs the rise-and-fade.
  const pop = $('score-pop');
  if (state.fxPop && state.fxPop.key !== lastPopKey) {
    lastPopKey = state.fxPop.key;
    pop.textContent = state.fxPop.text;
    pop.classList.remove('show');
    void pop.offsetWidth;
    pop.classList.add('show');
  } else if (!state.fxPop) {
    pop.classList.remove('show');
  }

  // The catalyst picker: two big buttons, the choice after every forge.
  const picker = $('catalyst-picker');
  if (state.awaitingCatalyst) {
    picker.classList.remove('hidden');
    $('pick-a').textContent = state.awaitingCatalyst.a;
    $('pick-b').textContent = state.awaitingCatalyst.b;
  } else {
    picker.classList.add('hidden');
  }

  // The abandon button: only when the catalyst truly has nowhere to go.
  $('btn-abandon').classList.toggle('hidden', !dead);

  // The message banner: the game's voice, one line at a time.
  const msg = $('message');
  if (state.message) {
    msg.className = `message ${state.message.kind}`;
    msg.innerHTML = '';
    const title = document.createElement('span');
    title.className = 'msg-title';
    title.textContent = state.message.title;
    const text = document.createElement('span');
    text.className = 'msg-text';
    text.textContent = state.message.text;
    msg.append(title, text);
  }

  // The hand: one card per word, rebuilt when the hand changes size.
  const hand = $('hand');
  if (cardEls.length !== state.hand.length) {
    hand.innerHTML = '';
    cardEls = state.hand.map((word, i) => {
      const btn = document.createElement('button');
      btn.className = 'card';
      btn.dataset.index = String(i);
      const wordSpan = document.createElement('span');
      wordSpan.textContent = word;
      const keySpan = document.createElement('span');
      keySpan.className = 'key';
      keySpan.textContent = `KEY ${i + 1}`;
      btn.append(wordSpan, keySpan);
      hand.appendChild(btn);
      return btn;
    });
  }
  const tutPair = state.tutorialStep === 1 ? ['SUN', 'FLOWER'] : null;
  cardEls.forEach((el, i) => {
    el.firstChild.textContent = state.hand[i];
    el.classList.toggle('selected', state.selected.includes(i));
    el.classList.toggle('glow', state.hintGlow !== null && state.hintGlow.includes(state.hand[i]));
    el.classList.toggle('catalyst', state.catalyst !== null && state.hand[i] === state.catalyst);
    el.classList.toggle('tut', tutPair !== null && tutPair.includes(state.hand[i]));
  });

  // The tutorial strip: the lesson, in the player's own words.
  const tut = $('tutorial');
  if (state.tutorialStep > 0) {
    tut.classList.remove('hidden');
    $('tut-text').innerHTML = tutorialText(state);
    $('btn-tut-next').classList.toggle('hidden', state.tutorialStep !== 4);
  } else {
    tut.classList.add('hidden');
  }

  // The recipe book lists every compound forged this round.
  const list = $('recipe-list');
  $('recipe-empty').style.display = state.forged.length === 0 ? '' : 'none';
  if (list.children.length !== state.forged.length) {
    list.innerHTML = '';
    for (const f of state.forged) {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = f.word;
      const span = document.createElement('span');
      span.textContent = ` ${f.a} + ${f.b} `;
      const pts = document.createElement('span');
      pts.className = 'pts';
      pts.textContent = `+${f.points}${f.linked ? ` LINK ×${f.mult}` : ''}`;
      li.append(b, span, pts);
      list.appendChild(li);
    }
  }
}

function tutorialText(state) {
  switch (state.tutorialStep) {
    case 1:
      return '<b>Step 1 of 4 — pick two words.</b> Click <b>SUN</b>, then <b>FLOWER</b>. Two words go into the cauldron.';
    case 2:
      return '<b>Step 2 of 4 — brew a real compound.</b> Hit <b>FORGE</b> and watch SUN + FLOWER become SUNFLOWER!';
    case 3:
      return '<b>Step 3 of 4 — choose your next catalyst.</b> Pick <b>FLOWER</b> below: it stays in your hand, and your next forge must use it.';
    case 4:
      return '<b>Step 4 of 4 — keep the chain alive!</b> Every forge that uses the catalyst raises the multiplier: ×1.5, ×2, ×2.5, up to ×3. A fizzle breaks it. Ready?';
    default:
      return '';
  }
}

function setSlot(el, word) {
  if (word === null) {
    el.textContent = '?';
    el.classList.add('empty');
  } else {
    el.textContent = word;
    el.classList.remove('empty');
  }
}

function renderEnd(state) {
  $('end-title').textContent = state.endReason === 'sparks' ? 'OUT OF SPARKS!' : "TIME'S UP!";
  $('end-score').textContent = state.score;
  $('stat-forged').textContent = state.forgedCount;
  $('stat-chain').textContent = `×${state.bestChain}`;
  $('stat-mult').textContent = fmtMult(state.bestMultiplier);
  $('stat-longest').textContent = state.longestWord || '—';
  $('end-order').textContent =
    state.order === null ? '' : state.order.done ? `Cauldron order complete: ${state.order.word} +${state.order.bonus}!` : `Cauldron order missed: ${state.order.word} (+${state.order.bonus} unclaimed).`;
  const list = $('end-recipe-list');
  list.innerHTML = '';
  for (const f of state.forged) {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = f.word;
    const span = document.createElement('span');
    span.textContent = ` ${f.a} + ${f.b} `;
    const pts = document.createElement('span');
    pts.className = 'pts';
    pts.textContent = `+${f.points}${f.linked ? ` LINK ×${f.mult}` : ''}`;
    li.append(b, span, pts);
    list.appendChild(li);
  }
  if (state.forged.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No words forged — the cauldron stays hungry.';
    list.appendChild(li);
  }
}
