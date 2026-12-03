// Compound Cauldron — everything the player sees. render() is called after
// every state change and every animation frame, so the screen never lies
// about the game: score, clock, sparks, chain, the two cauldron slots, the
// hand, the message banner and the recipe book all come from one state.
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);

let cardEls = [];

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

function renderPlay(state) {
  $('hud-score').textContent = state.score;
  const seconds = Math.ceil(state.timeLeft);
  $('hud-time').textContent = seconds;
  $('hud-time').parentElement.classList.toggle('low', state.timeLeft <= 10);
  $('hud-sparks').textContent = '●'.repeat(state.sparks) + '○'.repeat(CONFIG.sparksMax - state.sparks);
  $('hud-chain').textContent = `×${Math.max(1, state.chain)}`;
  $('hint-count').textContent = `${state.hintsLeft} hint${state.hintsLeft === 1 ? '' : 's'} left`;
  $('btn-hint').disabled = state.hintsLeft <= 0;

  // The cauldron slots show the two picked cards, or a waiting '?'.
  const [a, b] = state.selected;
  setSlot($('slot-a'), a === undefined ? null : state.hand[a]);
  setSlot($('slot-b'), b === undefined ? null : state.hand[b]);
  $('btn-forge').disabled = state.selected.length < 2;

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
  cardEls.forEach((el, i) => {
    el.firstChild.textContent = state.hand[i];
    el.classList.toggle('selected', state.selected.includes(i));
    el.classList.toggle('glow', state.hintGlow !== null && state.hintGlow.includes(state.hand[i]));
  });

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
      pts.textContent = `+${f.points}${f.linked ? ' LINKED' : ''}`;
      li.append(b, span, pts);
      list.appendChild(li);
    }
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
  $('stat-longest').textContent = state.longestWord || '—';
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
    pts.textContent = `+${f.points}${f.linked ? ' LINKED' : ''}`;
    li.append(b, span, pts);
    list.appendChild(li);
  }
  if (state.forged.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'No words forged — the cauldron stays hungry.';
    list.appendChild(li);
  }
}
