// Duel de vitesse : un maximum de notes justes avant la fin du chrono.
import type { Duel } from './types';
import DUELS_JSON from '../data/duels.json';
import { staffSvg } from './staff';
import { FR_NAMES, parseNote, playNotes, sfx, unlockAudio } from './audio';
import { mascot } from './mascot';
import { addXp, load, recordDuel } from './store';
import { checkBadges } from './achievements';
import { buzz } from './native';
import { esc, setBack } from './nav';

export const DUELS = DUELS_JSON as Duel[];
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

export function duelUnlocked(d: Duel): boolean { return !d.unlockAfter || Boolean(load().done[d.unlockAfter]); }

export interface Rival { name: string; score: number }

export function startDuel(duel: Duel, root: HTMLElement, onExit: () => void, rival?: Rival): void {
  let score = 0, asked = 0, prev = '', ended = false;
  const t0 = performance.now();
  const ms = duel.seconds * 1000;
  let note = '';
  let raf = 0;
  const pick = () => {
    let n = prev;
    while (n === prev) n = duel.notes[Math.floor(Math.random() * duel.notes.length)];
    prev = n;
    return n;
  };
  root.innerHTML = `<section class="session duel">
    <header class="topbar"><button class="x" aria-label="Quitter" data-act="quit">✕</button>
      <div class="bar timer"><i style="width:100%"></i></div><div class="hearts" data-score>⚡ 0/${duel.count}</div></header>
    <main class="ex">${rival ? `<p class="rival">⚔️ À battre : <b>${esc(rival.name)}</b> · ${rival.score} notes</p>` : ''}<h2>Quelle est cette note ?</h2><div data-staff></div>
      <div class="choices letters">${LETTERS.map(l => `<button class="choice" data-l="${l}">${FR_NAMES[l]}</button>`).join('')}</div></main>
  </section>`;
  const staffEl = root.querySelector<HTMLElement>('[data-staff]')!;
  const bar = root.querySelector<HTMLElement>('.timer i')!;
  const scoreEl = root.querySelector<HTMLElement>('[data-score]')!;
  const show = () => { note = pick(); staffEl.dataset.note = note; staffEl.innerHTML = staffSvg([note], duel.clef); };
  const stop = () => { ended = true; cancelAnimationFrame(raf); };
  root.querySelector('[data-act=quit]')!.addEventListener('click', () => { stop(); onExit(); });
  setBack(() => { stop(); onExit(); return true; });
  root.querySelectorAll<HTMLButtonElement>('[data-l]').forEach(b => b.addEventListener('click', () => {
    if (ended) return;
    unlockAudio();
    asked++;
    const ok = b.dataset.l === parseNote(note).letter;
    if (ok) { score++; playNotes([note], 0.25); buzz('tap'); } else { sfx('ko'); buzz('ko'); }
    b.classList.add(ok ? 'right' : 'wrong');
    setTimeout(() => b.classList.remove('right', 'wrong'), 250);
    scoreEl.textContent = `⚡ ${score}/${duel.count}`;
    if (score >= duel.count) finish(); else show();
  }));
  const tick = () => {
    const left = Math.max(0, 1 - (performance.now() - t0) / ms);
    bar.style.width = `${left * 100}%`;
    bar.classList.toggle('hurry', left < 0.25);
    if (left <= 0) finish(); else raf = requestAnimationFrame(tick);
  };
  const finish = () => {
    if (ended) return;
    stop();
    const secs = Math.min(duel.seconds, (performance.now() - t0) / 1000);
    const best = load().records[duel.id] ?? 0;
    const isRecord = recordDuel(duel.id, score);
    const xp = score * 2;
    if (xp) addXp(xp);
    const badges = checkBadges();
    sfx(score > 0 ? 'win' : 'ko');
    const acc = asked ? Math.round((score / asked) * 100) : 0;
    root.innerHTML = `<section class="end">${mascot(score > 0 ? 'happy' : 'sad', 130)}
      <h1>${score >= duel.count ? 'Sans-faute chrono !' : 'Temps écoulé !'}</h1>
      <div class="stats"><div><b>${score}</b><span>notes ⚡</span></div><div><b>${secs.toFixed(1)} s</b><span>temps ⏱️</span></div><div><b>${acc}%</b><span>précision 🎯</span></div></div>
      <ul class="rewards">${rival ? `<li class="newbadge">${score > rival.score ? `🎉 Tu as battu ${esc(rival.name)} !` : score === rival.score ? `🤝 Égalité avec ${esc(rival.name)} !` : `😅 ${esc(rival.name)} garde l'avantage (${rival.score})`}</li>` : ''}<li>${isRecord ? `🏆 Nouveau record ! (avant : ${best})` : `Record à battre : ${best}`}</li>
      ${xp ? `<li>+${xp} XP ✨</li>` : ''}${badges.map(b => `<li class="newbadge">${b.emoji} Badge débloqué : <b>${b.title}</b></li>`).join('')}</ul>
      <div class="row"><button class="btn ghost" data-act="again">Rejouer</button><button class="btn" data-act="home">Continuer</button></div></section>`;
    root.querySelector('[data-act=home]')!.addEventListener('click', onExit);
    root.querySelector('[data-act=again]')!.addEventListener('click', () => startDuel(duel, root, onExit, rival));
  };
  show();
  raf = requestAnimationFrame(tick);
}
