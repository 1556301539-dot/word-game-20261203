// Compound Cauldron: CHAIN REACTION — mouse and keyboard. Every control
// is a plain click or a single key, and every key has a visible twin on
// screen, so a player never has to guess how to play: 1–8 pick a card,
// Enter forges, H hints, A abandons a dead-end catalyst, M mutes, R
// restarts, Esc skips the lesson. While the catalyst picker is open,
// keys 1 and 2 pick the catalyst instead of cards.
import { selectCard } from './state.js';

export function attachInput(hooks) {
  const {
    getState, sound, onStart, onRestart, onForge, onHint, onMute,
    onPickCatalyst, onAbandon, onTutSkip, onTutNext, markDirty,
  } = hooks;

  document.getElementById('btn-start').addEventListener('click', () => {
    sound.unlock();
    sound.click();
    onStart();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    sound.unlock();
    sound.click();
    onRestart();
  });
  document.getElementById('btn-forge').addEventListener('click', () => {
    sound.unlock();
    onForge();
  });
  document.getElementById('btn-hint').addEventListener('click', () => {
    sound.unlock();
    onHint();
  });
  document.getElementById('btn-mute').addEventListener('click', () => {
    sound.unlock();
    onMute();
  });
  document.getElementById('btn-abandon').addEventListener('click', () => {
    sound.unlock();
    onAbandon();
  });
  document.getElementById('pick-a').addEventListener('click', () => {
    sound.unlock();
    onPickCatalyst('a');
  });
  document.getElementById('pick-b').addEventListener('click', () => {
    sound.unlock();
    onPickCatalyst('b');
  });
  document.getElementById('btn-tut-skip').addEventListener('click', () => {
    sound.unlock();
    onTutSkip();
  });
  document.getElementById('btn-tut-next').addEventListener('click', () => {
    sound.unlock();
    onTutNext();
  });

  document.getElementById('hand').addEventListener('click', (event) => {
    const card = event.target.closest('.card');
    if (!card) return;
    sound.unlock();
    const state = getState();
    if (state.phase !== 'play') return;
    const result = selectCard(state, Number(card.dataset.index));
    if (result === 'pick') sound.pick();
    markDirty();
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const state = getState();
    const key = event.key;
    if (key === 'Escape' && state.tutorialStep > 0) {
      sound.unlock();
      onTutSkip();
      return;
    }
    // The catalyst picker owns keys 1 and 2 while it is open.
    if (state.awaitingCatalyst) {
      if (key === '1') {
        sound.unlock();
        onPickCatalyst('a');
      } else if (key === '2') {
        sound.unlock();
        onPickCatalyst('b');
      }
      return;
    }
    if (key >= '1' && key <= '8') {
      const index = Number(key) - 1;
      if (state.phase !== 'play' || index >= state.hand.length) return;
      sound.unlock();
      const result = selectCard(state, index);
      if (result === 'pick') sound.pick();
      markDirty();
      return;
    }
    if (key === 'Enter') {
      sound.unlock();
      if (state.phase === 'start') onStart();
      else if (state.phase === 'play') {
        if (state.tutorialStep === 4) onTutNext();
        else onForge();
      } else onRestart();
      return;
    }
    if (key === 'h' || key === 'H') {
      sound.unlock();
      onHint();
      return;
    }
    if (key === 'a' || key === 'A') {
      sound.unlock();
      onAbandon();
      return;
    }
    if (key === 'm' || key === 'M') {
      sound.unlock();
      onMute();
      return;
    }
    if (key === 'r' || key === 'R') {
      sound.unlock();
      onRestart();
    }
  });
}
