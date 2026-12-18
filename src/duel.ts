// Duel de vitesse : un maximum de notes justes avant la fin du chrono.
import type { Duel } from './types';
import DUELS_JSON from '../data/duels.json';
import { staffSvg } from './staff';
import { FR_NAMES, freq, parseNote, playGlock, playNotes, pluck, sfx, unlockAudio } from './audio';
import { XYLO_SCALE } from './xylo';
import { fretboardSvg, posLetter, posMidi } from './guitar';
import type { FretPos } from './types';
import { mascot } from './mascot';
import { INTERVALS, intervalNotes, keyName } from './theory';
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
  // une « question » : une note sur la portée ou une position sur le manche
  // duel de théorie : questions « code|note » (intervalle) ou « k » (armure)
  const ivLabel = (c: string) => INTERVALS[c][2].split(' ')[0];
  const pool: (string | FretPos)[] = duel.kind === 'interval' ? (duel.intervals ?? []).flatMap(c => (duel.notes ?? []).map(n => `${c}|${n}`))
    : duel.kind === 'key' ? (duel.keys ?? []).map(String)
    : duel.positions ?? duel.notes ?? [];
  const answers = duel.kind === 'interval' ? [...new Set((duel.intervals ?? []).map(ivLabel))]
    : duel.kind === 'key' ? (duel.keys ?? []).map(k => keyName(k))
    : null;
  let cur: string | FretPos = '';
  let note = '';
  let raf = 0;
  const key = (q: string | FretPos) => (typeof q === 'string' ? q : `${q.string}/${q.fret}`);
  const rand = () => pool[Math.floor(Math.random() * pool.length)];
  const pick = () => {
    let q = rand();
    while (pool.length > 1 && key(q) === prev) q = rand();
    prev = key(q);
    return q;
  };
  const choiceHtml = answers
    ? answers.map(a => `<button class="choice" data-l="${a}">${a}</button>`).join('')
    : LETTERS.map((l, i) => {
        const bar = XYLO_SCALE[i];
        return `<button class="choice" data-l="${l}" style="--bar-col:${bar.color};--bar-h:${bar.height}px"><span class="rivet" aria-hidden="true"></span><span class="clbl">${FR_NAMES[l]}</span><span class="rivet" aria-hidden="true"></span></button>`;
      }).join('');
  root.innerHTML = `<section class="session duel">
    <header class="topbar"><button class="x" aria-label="Quitter" data-act="quit">✕</button>
      <div class="bar timer"><i style="width:100%"></i></div><div class="hearts" data-score>⚡ 0/${duel.count}</div></header>
    <main class="ex">${rival ? `<p class="rival">⚔️ À battre : <b>${esc(rival.name)}</b> · ${rival.score} notes</p>` : ''}<h2>${duel.kind === 'interval' ? 'Quel est cet intervalle ?' : duel.kind === 'key' ? 'Quelle tonalité majeure ?' : 'Quelle est cette note ?'}</h2><div class="sheet-clip"><div data-staff></div></div>
      <div class="choices letters${answers ? ' words' : ' xylo-bars'}" style="--cols:${answers ? answers.length : 7}">${choiceHtml}</div></main>
  </section>`;
  const staffEl = root.querySelector<HTMLElement>('[data-staff]')!;
  const bar = root.querySelector<HTMLElement>('.timer i')!;
  const scoreEl = root.querySelector<HTMLElement>('[data-score]')!;
  let shown: string[] = [];
  const show = () => {
    cur = pick();
    if (duel.kind === 'interval' && typeof cur === 'string') {
      const [code, low] = cur.split('|');
      shown = intervalNotes(low, code);
      note = ivLabel(code);
      staffEl.innerHTML = staffSvg(shown, duel.clef);
    } else if (duel.kind === 'key' && typeof cur === 'string') {
      shown = [];
      note = keyName(Number(cur));
      staffEl.innerHTML = staffSvg([], duel.clef, { key: Number(cur) });
    } else {
      shown = typeof cur === 'string' ? [cur] : [];
      note = typeof cur === 'string' ? parseNote(cur).letter : posLetter(cur);
      staffEl.innerHTML = typeof cur === 'string' ? staffSvg([cur], duel.clef) : fretboardSvg([cur]);
    }
    staffEl.dataset.note = note;
  };
  const sound = () => {
    if (typeof cur !== 'string') pluck([posMidi(cur)]);
    else if (!duel.kind) playGlock(freq(cur), 0, 0.36, 0.18);
    else if (shown.length) playNotes(shown, 0.25);
  };
  const stop = () => { ended = true; cancelAnimationFrame(raf); };
  root.querySelector('[data-act=quit]')!.addEventListener('click', () => { stop(); onExit(); });
  setBack(() => { stop(); onExit(); return true; });
  root.querySelectorAll<HTMLButtonElement>('[data-l]').forEach(b => b.addEventListener('click', () => {
    if (ended) return;
    unlockAudio();
    asked++;
    const ok = b.dataset.l === note;
    if (ok) { score++; sound(); buzz('tap'); } else { sfx('ko'); buzz('ko'); }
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
      <div class="stats"><div><b>${score}</b><span>${duel.kind ? 'réponses' : 'notes'} ⚡</span></div><div><b>${secs.toFixed(1)} s</b><span>temps ⏱️</span></div><div><b>${acc}%</b><span>précision 🎯</span></div></div>
      <ul class="rewards">${rival ? `<li class="newbadge">${score > rival.score ? `🎉 Tu as battu ${esc(rival.name)} !` : score === rival.score ? `🤝 Égalité avec ${esc(rival.name)} !` : `😅 ${esc(rival.name)} garde l'avantage (${rival.score})`}</li>` : ''}<li>${isRecord ? `🏆 Nouveau record ! (avant : ${best})` : `Record à battre : ${best}`}</li>
      ${xp ? `<li>+${xp} XP ✨</li>` : ''}${badges.map(b => `<li class="newbadge">${b.emoji} Badge débloqué : <b>${b.title}</b></li>`).join('')}</ul>
      <div class="row"><button class="btn ghost" data-act="again">Rejouer</button><button class="btn" data-act="home">Continuer</button></div></section>`;
    root.querySelector('[data-act=home]')!.addEventListener('click', onExit);
    root.querySelector('[data-act=again]')!.addEventListener('click', () => startDuel(duel, root, onExit, rival));
  };
  show();
  raf = requestAnimationFrame(tick);
}
