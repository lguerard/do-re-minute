import { LESSONS } from './lessons';
import { mascot } from './mascot';
import { currentStreak, hearts, load, MAX_HEARTS } from './store';
import { startSession } from './session';
import { unlockAudio } from './audio';

const HELLO = [
  'Allez, 5 minutes top chrono !',
  'Je suis pressée… de jouer avec toi !',
  'Do, Ré, vite, une séance !',
  'Une croche par jour, la gamme toujours.',
];

export function renderHome(root: HTMLElement): void {
  const s = load();
  const streak = currentStreak();
  const doneIds = new Set(Object.keys(s.done));
  let firstOpen = LESSONS.findIndex(l => !doneIds.has(l.id));
  if (firstOpen < 0) firstOpen = LESSONS.length;
  let lastUnit = '';
  const nodes = LESSONS.map((l, i) => {
    const unit = l.unit !== lastUnit ? `<h3 class="unit">${l.unit}</h3>` : '';
    lastUnit = l.unit;
    const state = doneIds.has(l.id) ? 'done' : i === firstOpen ? 'current' : i < firstOpen ? 'open' : 'locked';
    const locked = state === 'locked';
    return `${unit}<button class="node ${state}" style="--off:${Math.sin(i * 1.3) * 34}px" data-lesson="${l.id}" ${locked ? 'disabled' : ''} aria-label="${l.title}">
      <span class="ico">${locked ? '🔒' : l.emoji}</span><span class="lbl">${l.title}</span>${state === 'done' ? '<span class="check">✓</span>' : ''}</button>`;
  }).join('');
  root.innerHTML = `
  <section class="home">
    <header class="stats-bar">
      <span title="Série" class="pill">🔥 <b>${streak}</b></span>
      <span title="XP" class="pill">✨ <b>${s.xp}</b></span>
      <span title="Cœurs" class="pill">❤️ <b>${hearts()}/${MAX_HEARTS}</b></span>
    </header>
    <div class="hero">${mascot('happy', 110)}<p class="bubble">${HELLO[new Date().getDate() % HELLO.length]}</p></div>
    <h1 class="title">Do Ré Minute</h1>
    <div class="path">${nodes}</div>
  </section>`;
  root.querySelectorAll<HTMLButtonElement>('.node:not([disabled])').forEach(b => b.addEventListener('click', () => {
    unlockAudio();
    const lesson = LESSONS.find(l => l.id === b.dataset.lesson)!;
    if (hearts() <= 0) { alert('Plus de cœurs ! Un cœur revient toutes les 10 minutes. 💔'); return; }
    startSession(lesson, { root, onExit: () => renderHome(root) });
  }));
}
