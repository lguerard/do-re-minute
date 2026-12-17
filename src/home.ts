import { LESSONS } from './lessons';
import { mascot, myLook } from './mascot';
import { chestReady, pendingFreezes, dueReviews, currentStreak, DAILY_GOAL, hearts, levelOf, load, MAX_HEARTS, todayXp } from './store';
import { bindTabs, tabbar, type Go } from './nav';
import { CHALLENGE_XP, challengeProgress } from './challenge';
import { DUELS, duelUnlocked, startDuel } from './duel';
import { startSession } from './session';
import type { Lesson } from './types';
import { unlockAudio } from './audio';
import { renderPractice, TOPICS, topicUnlocked } from './practice';
import { renderMemo } from './memo';

const HELLO = [
  'Allez, 5 minutes top chrono !',
  'Je suis pressée… de jouer avec toi !',
  'Do, Ré, vite, une séance !',
  'Une croche par jour, la gamme toujours.',
];

export function renderHome(root: HTMLElement, go: Go): void {
  const s = load();
  const streak = currentStreak();
  const dayXp = todayXp();
  const goalPct = Math.min(100, Math.round((dayXp / DAILY_GOAL) * 100));
  const lvl = levelOf(s.xp);
  const ch = challengeProgress();
  // révision : exercices ratés les jours précédents, encore présents dans les leçons
  const due = dueReviews().filter(r => { const ex = LESSONS.find(l => l.id === r.lesson)?.exercises[r.idx]; return ex && ex.type !== 'drill' && ex.type !== 'info'; });
  const doneIds = new Set(Object.keys(s.done));
  let firstOpen = LESSONS.findIndex(l => !doneIds.has(l.id));
  if (firstOpen < 0) firstOpen = LESSONS.length;
  let lastUnit = '';
  const nodes = LESSONS.map((l, i) => {
    const unit = l.unit !== lastUnit ? `<h3 class="unit">${l.unit}</h3>` : '';
    lastUnit = l.unit;
    const state = doneIds.has(l.id) ? 'done' : i === firstOpen ? 'current' : i < firstOpen ? 'open' : 'locked';
    const locked = state === 'locked';
    return `${unit}<button class="node ${state}${l.boss ? ' boss' : ''}" style="--off:${Math.sin(i * 1.3) * 34}px" data-lesson="${l.id}" ${locked ? 'disabled' : ''} aria-label="${l.title}">
      <span class="ico">${locked ? '🔒' : l.emoji}</span><span class="lbl">${l.title}</span>${state === 'done' ? '<span class="check">✓</span>' : ''}</button>`;
  }).join('');
  root.innerHTML = `
  <section class="home">
    <header class="stats-bar">
      <span title="Série" class="pill">🔥 <b>${streak}</b></span>
      <span title="XP" class="pill">✨ <b>${s.xp}</b></span>
      <span title="Cœurs" class="pill">❤️ <b>${hearts()}/${MAX_HEARTS}</b></span>
      <span title="Croches" class="pill">♪ <b>${s.coins}</b></span>
    </header>
    <div class="hero">${mascot('happy', 110, { ...myLook(), shades: streak >= 7 })}<p class="bubble">${pendingFreezes() ? `🧊 Ouf ! Ton gel protège ta série de ${streak} jours. Joue aujourd'hui !` : streak >= 7 ? 'Série de feu, j\'ai sorti les lunettes ! 😎' : HELLO[new Date().getDate() % HELLO.length]}</p></div>
    <h1 class="title">Do Ré Minute</h1>
    <div class="goal${goalPct >= 100 ? ' ok' : ''}" aria-label="Objectif du jour">
      <span>${goalPct >= 100 ? '🎯 Objectif du jour atteint !' : '🎯 Objectif du jour'}</span>
      <div class="gbar"><i style="width:${goalPct}%"></i></div>
      <small>${Math.min(dayXp, DAILY_GOAL)}/${DAILY_GOAL} XP · niveau ${lvl.level}</small>
    </div>
    <div class="challenge${ch.won ? ' ok' : ''}" aria-label="Défi du jour">
      <span class="ce">${ch.won ? '✅' : ch.c.emoji}</span>
      <div><small>Défi du jour · +${CHALLENGE_XP} XP</small><b>${ch.c.title}</b>
      <div class="gbar"><i style="width:${(ch.value / ch.c.goal) * 100}%"></i></div></div>
      <em>${ch.value}/${ch.c.goal}</em>
    </div>
    ${chestReady() > 0 ? `<button class="reviewbtn chestbtn" data-act="chest"><span>🎁</span><b>Coffre de la semaine</b><small>Un palier est atteint : viens l'ouvrir !</small></button>` : ''}
    ${due.length ? `<button class="reviewbtn" data-act="review"><span>🧠</span><b>Révision du jour</b><small>${due.length} exercice${due.length > 1 ? 's' : ''} raté${due.length > 1 ? 's' : ''} à revoir</small></button>` : ''}
    <div class="quick-grid">
      <button class="reviewbtn memobtn" data-act="memo"><span>📖</span><b>Mémo</b><small>Les fiches pour réviser sans exercice : notes, durées, intervalles, gammes…</small></button>
      <button class="reviewbtn practicebtn" data-act="practice"><span>🏋️</span><b>Entraînement</b><small>${TOPICS.filter(topicUnlocked).length ? `${TOPICS.filter(topicUnlocked).length} notion${TOPICS.filter(topicUnlocked).length > 1 ? 's' : ''} à travailler sans limite, ciblé sur tes points faibles` : 'Termine « Les lignes » pour débloquer'}</small></button>
    </div>
    <div class="duels">${DUELS.map(d => {
      const open = duelUnlocked(d);
      return `<button class="duelbtn" data-duel="${d.id}" ${open ? '' : 'disabled'}><span>${open ? d.emoji : '🔒'}</span><b>${d.title}</b><small>${open ? `${d.count} ${d.kind ? 'réponses' : 'notes'} en ${d.seconds} s · record ${s.records[d.id] ?? 0}` : `Termine « ${LESSONS.find(l => l.id === d.unlockAfter)?.title ?? '…'} » pour débloquer`}</small></button>`;
    }).join('')}</div>
    <div class="path">${nodes}</div>
  </section>${tabbar('learn')}`;
  bindTabs(root, go);
  root.querySelector('[data-act=chest]')?.addEventListener('click', () => go('progress'));
  root.querySelector('[data-act=memo]')?.addEventListener('click', () => { window.scrollTo?.(0, 0); renderMemo(root, go); });
  root.querySelector('[data-act=practice]')?.addEventListener('click', () => { window.scrollTo?.(0, 0); renderPractice(root, go); });
  root.querySelector('[data-act=review]')?.addEventListener('click', () => {
    unlockAudio();
    if (hearts() <= 0) { alert('Plus de cœurs ! Un cœur revient toutes les 10 minutes. 💔'); return; }
    const review: Lesson = { id: 'revision', title: 'Révision du jour', emoji: '🧠', unit: 'Révision', exercises: due.map(r => LESSONS.find(l => l.id === r.lesson)!.exercises[r.idx]), mix: false };
    startSession(review, { root, onExit: () => go('learn'), review: due.map(r => ({ lesson: r.lesson, idx: r.idx })) });
  });
  root.querySelectorAll<HTMLButtonElement>('[data-duel]:not([disabled])').forEach(b => b.addEventListener('click', () => {
    unlockAudio();
    startDuel(DUELS.find(d => d.id === b.dataset.duel)!, root, () => go('learn'));
  }));
  root.querySelectorAll<HTMLButtonElement>('.node:not([disabled])').forEach(b => b.addEventListener('click', () => {
    unlockAudio();
    const lesson = LESSONS.find(l => l.id === b.dataset.lesson)!;
    if (hearts() <= 0) { alert('Plus de cœurs ! Un cœur revient toutes les 10 minutes. 💔'); return; }
    startSession(lesson, { root, onExit: () => go('learn') });
  }));
}
