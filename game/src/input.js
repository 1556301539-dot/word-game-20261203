// Compound Cauldron — mouse and keyboard. Every control is a plain click
// or a single key, and every key has a visible twin on screen, so a player
// never has to guess how to play: 1–8 pick a card, Enter forges, H hints,
// M mutes, R restarts.
import { selectCard } from './state.js';

export function attachInput(hooks) {
  const { getState, sound, onStart, onRestart, onForge, onHint, onMute, markDirty } = hooks;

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
      else if (state.phase === 'play') onForge();
      else onRestart();
      return;
    }
    if (key === 'h' || key === 'H') {
      sound.unlock();
      onHint();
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
