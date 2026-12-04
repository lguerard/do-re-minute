import type { Exercise, Lesson } from './types';
import { staffSvg } from './staff';
import { click, comboSfx, frName, playNotes, pluck, sfx, unlockAudio } from './audio';
import { CHORDS, chordMidis, fretboardSvg, markFret, posMidi, STRING_NAMES, tabSvg } from './guitar';
import { mascot } from './mascot';
import { STREAK_REWARDS, boostActive, completeLesson, completeReview, reviewAnswer, hearts, levelOf, load, loseHeart, MAX_HEARTS, recordAnswer, recordCombo } from './store';
import { checkBadges } from './achievements';
import { buzz, syncReminders } from './native';
import { setBack } from './nav';
import { CHALLENGE_XP, checkChallenge } from './challenge';

const XP_PER_OK = 10;

export interface SessionEnv {
  root: HTMLElement;
  onExit: () => void;
  /** séance de révision : les exercices viennent de plusieurs leçons */
  review?: { lesson: string; idx: number }[];
}

/** Lance une séance : file d'exercices, les erreurs sont rejouées en fin de séance. */
export function startSession(lesson: Lesson, env: SessionEnv): void {
  const queue: Exercise[] = [...lesson.exercises];
  const total = queue.length;
  let done = 0, mistakes = 0, okCount = 0;
  let cleanup: () => void = () => {};

  const exit = () => { cleanup(); env.onExit(); };
  setBack(() => { exit(); return true; });

  const next = () => {
    cleanup();
    if (hearts() <= 0) return finish(true);
    const ex = queue.shift();
    if (!ex) return finish(false);
    renderExercise(ex);
  };

  const shell = (inner: string) => {
    env.root.innerHTML = `
    <section class="session">
      <header class="topbar">
        <button class="x" aria-label="Quitter" data-act="quit">✕</button>
        <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${Math.round((done / total) * 100)}%"></i></div>
        <div class="hearts" aria-label="Cœurs">❤️ ${hearts()}</div>
      </header>
      <main class="ex">${inner}</main>
      <footer class="feedback" hidden></footer>
    </section>`;
    env.root.querySelector('[data-act=quit]')!.addEventListener('click', exit);
  };

  const feedback = (ok: boolean, msg: string) => {
    const f = env.root.querySelector<HTMLElement>('.feedback')!;
    f.hidden = false;
    f.className = 'feedback ' + (ok ? 'good' : 'bad');
    f.innerHTML = `<div class="fmsg">${mascot(ok ? 'happy' : 'sad', 56)}<strong>${msg}</strong></div><button class="btn" data-act="next">Continuer</button>`;
    f.querySelector('[data-act=next]')!.addEventListener('click', next);
    f.querySelector<HTMLElement>('[data-act=next]')!.focus();
  };

  let combo = 0;
  const failed = new Set<string>();
  const answered = (ex: Exercise, ok: boolean, goodMsg: string, badMsg: string) => {
    recordAnswer(ok, ex.type === 'rhythm');
    const src = env.review ? env.review[lesson.exercises.indexOf(ex)] : { lesson: lesson.id, idx: lesson.exercises.indexOf(ex) };
    // une erreur dans la séance annule la promotion de l'exercice quand il est rejoué
    const key = src ? `${src.lesson}#${src.idx}` : '';
    if (!ok) failed.add(key);
    if (src && (!ok || !failed.has(key))) reviewAnswer(src.lesson, src.idx, ok, Boolean(env.review));
    combo = ok ? combo + 1 : 0;
    recordCombo(combo);
    if (ok && combo >= 3) goodMsg += ` <span class="combo${combo >= 10 ? ' mega' : ''}">${combo >= 10 ? '🚀' : combo >= 5 ? '⚡' : '🔥'} Combo x${combo}</span>`;
    if (ok) { okCount++; done++; comboSfx(combo); feedback(true, goodMsg); }
    else { mistakes++; loseHeart(); queue.push(ex); sfx('ko'); feedback(false, badMsg); }
    const h = env.root.querySelector('.hearts'); if (h) h.textContent = `❤️ ${hearts()}`;
    const i = env.root.querySelector<HTMLElement>('.bar i'); if (i) i.style.width = `${Math.round((done / total) * 100)}%`;
    buzz(ok ? 'ok' : 'ko');
  };

  const renderExercise = (ex: Exercise) => {
    switch (ex.type) {
      case 'qcm':
      case 'ear': {
        const play = ex.play;
        const tab = ex.type === 'qcm' ? ex.tab : undefined;
        const visual = ex.type === 'qcm'
          ? (ex.staff ? staffSvg(ex.staff.notes, ex.staff.clef) : '') + (ex.fretboard ? fretboardSvg(ex.fretboard) : '') + (tab ? tabSvg(tab) : '')
          : '';
        const strum = ex.type === 'qcm' && ex.strum && ex.fretboard ? ex.fretboard : undefined;
        const speaker = play || tab || strum ? `<button class="speaker" data-act="play" aria-label="Écouter">🔊</button>` : '';
        shell(`<h2>${ex.prompt}</h2>${speaker}${visual}<div class="choices">${ex.choices.map((c, i) => `<button class="choice" data-idx="${i}">${c}</button>`).join('')}</div>`);
        const playIt = () => { if (play) playNotes(play, ex.type === 'ear' ? 0.7 : 0.5); else if (tab) pluck(tab.map(posMidi)); else if (strum) pluck(chordMidis(strum), 0.05); };
        env.root.querySelector('[data-act=play]')?.addEventListener('click', playIt);
        if (ex.type === 'ear') playIt();
        env.root.querySelectorAll<HTMLButtonElement>('.choice').forEach(b => b.addEventListener('click', () => {
          unlockAudio();
          const idx = Number(b.dataset.idx);
          env.root.querySelectorAll<HTMLButtonElement>('.choice').forEach(x => (x.disabled = true));
          b.classList.add(idx === ex.answer ? 'right' : 'wrong');
          env.root.querySelector(`.choice[data-idx="${ex.answer}"]`)!.classList.add('right');
          answered(ex, idx === ex.answer, 'Bravo !', `Réponse : ${ex.choices[ex.answer]}`);
        }));
        break;
      }
      case 'tapnote': {
        shell(`<h2>${ex.prompt}</h2>${staffSvg(ex.notes, ex.clef, true)}`);
        env.root.querySelectorAll<SVGElement>('.hit').forEach(h => {
          const go = () => {
            const idx = Number(h.dataset.idx);
            env.root.querySelectorAll('.hit').forEach(x => x.classList.add('off'));
            env.root.querySelector(`.n[data-n="${idx}"]`)!.classList.add(idx === ex.answer ? 'right' : 'wrong');
            env.root.querySelector(`.n[data-n="${ex.answer}"]`)!.classList.add('right');
            playNotes([ex.notes[idx]], 0.6);
            answered(ex, idx === ex.answer, 'Bien vu !', `C'était ${frName(ex.notes[ex.answer])}`);
          };
          h.addEventListener('click', go);
          h.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') go(); });
        });
        break;
      }
      case 'rhythm':
        renderRhythm(ex);
        break;
      case 'fret': {
        shell(`<h2>${ex.prompt}</h2>${fretboardSvg([], ex.frets ?? 5, true)}`);
        const svg = env.root.querySelector<SVGSVGElement>('.fretboard')!;
        const a = ex.answer;
        const where = `corde de ${STRING_NAMES[a.string - 1]}, ${a.fret === 0 ? 'à vide' : `case ${a.fret}`}`;
        svg.querySelectorAll<SVGElement>('.fhit').forEach(h => {
          const go = () => {
            unlockAudio();
            const p = { string: Number(h.dataset.s), fret: Number(h.dataset.f) };
            const ok = p.string === a.string && p.fret === a.fret;
            svg.querySelectorAll('.fhit').forEach(x => x.classList.add('off'));
            markFret(svg, p, ok);
            if (!ok) markFret(svg, a, true);
            pluck([posMidi(p)]);
            answered(ex, ok, 'Pile sur la case !', `C'était : ${where}`);
          };
          h.addEventListener('click', go);
          h.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') go(); });
        });
        break;
      }
    }
  };

  const renderRhythm = (ex: Extract<Exercise, { type: 'rhythm' }>) => {
    const beat = 60000 / ex.bpm;
    const count = ex.beats ?? 4;
    const chordOf = (i: number) => (d => d && CHORDS[d] ? d : '')(ex.chords?.[i]);
    const blocks = ex.pattern.map((d, i) => `<span class="rb${d < 0 ? ' rest' : ''}" data-i="${i}" title="${durName(d)}" style="flex:${Math.abs(d)}">${d > 0 && chordOf(i) ? `<em class="chord">${chordOf(i)}</em>` : ''}<b>${symbol(d)}</b>${Math.abs(d) >= 0.5 ? `<small>${durName(d)}</small>` : ''}</span>`).join('');
    shell(`<h2>${ex.prompt}</h2>${count !== 4 ? `<span class="meter">${count}/4</span>` : ''}<div class="rhythm">${blocks}</div>
      <div class="dancer" aria-hidden="true">${mascot('happy', 64)}</div>
      <p class="hint" id="rh">Écoute les ${count} clics, puis ${ex.chords ? 'gratte' : 'tape'} sur le gros bouton ${ex.pattern.some(d => d < 0) ? '(pas pendant les silences !)' : ''}</p>
      <button class="tap${ex.chords ? ' strum' : ''}" data-act="tap" disabled>${ex.chords ? '🎸 GRATTE' : 'TAP'}</button>
      <button class="btn ghost" data-act="go">▶ Démarrer</button>`);
    const tapBtn = env.root.querySelector<HTMLButtonElement>('[data-act=tap]')!;
    const goBtn = env.root.querySelector<HTMLButtonElement>('[data-act=go]')!;
    const hint = env.root.querySelector<HTMLElement>('#rh')!;
    const timers: number[] = [];
    cleanup = () => timers.forEach(clearTimeout);
    const taps: number[] = [];
    let t0 = 0, running = false;
    // dates attendues (ms après le 1er temps) des notes jouées ; les silences ne se tapent pas
    const expected: number[] = [];
    const noteBlocks: number[] = [];
    ex.pattern.reduce((acc, d, i) => { if (d > 0) { expected.push(acc * beat); noteBlocks.push(i); } return acc + Math.abs(d); }, 0);
    const totalBeats = ex.pattern.reduce((a, b) => a + Math.abs(b), 0);

    goBtn.addEventListener('click', () => {
      unlockAudio();
      goBtn.hidden = true;
      running = true;
      t0 = performance.now() + count * beat;
      for (let i = 0; i < count; i++) timers.push(window.setTimeout(() => { click(i === 0); hint.textContent = `${count - i}…`; }, i * beat));
      // la mascotte danse sur chaque temps (décompte puis mesure)
      const dancer = env.root.querySelector<HTMLElement>('.dancer');
      for (let i = 0; i < count + Math.ceil(totalBeats); i++) timers.push(window.setTimeout(() => {
        if (!dancer) return;
        dancer.classList.remove('l', 'r');
        void dancer.offsetWidth; // relance l'animation
        dancer.classList.add(i % 2 ? 'r' : 'l');
      }, i * beat));
      timers.push(window.setTimeout(() => { tapBtn.disabled = false; hint.textContent = 'Go !'; tapBtn.focus(); }, (count - 1) * beat + beat * 0.6));
      // fin : on laisse une marge après le dernier temps
      timers.push(window.setTimeout(evaluate, count * beat + totalBeats * beat + beat * 0.8));
    });
    tapBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (!running) return;
      taps.push(performance.now() - t0);
      // grattage : l'accord de la note attendue sonne (rapide balayage des cordes)
      const chord = chordOf(noteBlocks[taps.length - 1] ?? -1);
      if (chord) pluck(chordMidis(CHORDS[chord]), 0.012);
      else click(taps.length === 1);
      buzz('tap');
      tapBtn.classList.add('hot'); setTimeout(() => tapBtn.classList.remove('hot'), 90);
    });
    const evaluate = () => {
      running = false; tapBtn.disabled = true;
      const tol = Math.max(0.35 * beat, 130);
      const ok = taps.length === expected.length && expected.every((e, i) => Math.abs(taps[i] - e) <= tol);
      const rb = env.root.querySelectorAll('.rb');
      noteBlocks.forEach((b, k) => rb[b].classList.add(taps[k] !== undefined && Math.abs(taps[k] - expected[k]) <= tol ? 'right' : 'wrong'));
      answered(ex, ok, 'Dans le tempo !', taps.length > expected.length ? 'Trop de taps : attention aux silences !' : 'Presque ! On réessaie plus tard.');
    };
  };

  const finish = (outOfHearts: boolean) => {
    cleanup();
    if (outOfHearts) {
      env.root.innerHTML = `<section class="end">${mascot('sad', 140)}<h1>Plus de cœurs 💔</h1>
        <p>Reviens dans quelques minutes : un cœur revient toutes les 10 min.</p>
        <button class="btn" data-act="home">Retour</button></section>`;
      env.root.querySelector('[data-act=home]')!.addEventListener('click', env.onExit);
      return;
    }
    const perfect = mistakes === 0;
    const boosted = boostActive();
    const xp = (okCount * XP_PER_OK + (perfect ? 10 : 0)) * (boosted ? 2 : 1);
    const res = env.review ? completeReview(xp) : completeLesson(lesson.id, xp, perfect);
    // déjà joué aujourd'hui : pas de rappel ce soir
    void syncReminders();
    const ch = checkChallenge();
    if (ch?.goalReached) res.goalReached = true;
    const badges = checkBadges();
    sfx('win');
    buzz('win');
    const acc = Math.round((total / (total + mistakes)) * 100);
    const extras = [
      boosted ? `<li class="newbadge">⚡ Double XP !</li>` : '',
      perfect ? `<li>💎 Sans faute : +10 XP bonus</li>` : '',
      ch ? `<li class="newbadge">${ch.c.emoji} Défi du jour réussi : +${CHALLENGE_XP} XP</li>` : '',
      res.goalReached ? `<li>🎯 Objectif du jour atteint !</li>` : '',
      res.milestone ? `<li class="newbadge">🔥 Série de ${res.milestone} jours ! +${STREAK_REWARDS[res.milestone]} ♪</li>` : '',
      res.levelUp ? `<li>⬆️ Niveau ${levelOf(load().xp).level} : ${levelOf(load().xp).name}</li>` : '',
      ...badges.map(b => `<li class="newbadge">${b.emoji} Badge débloqué : <b>${b.title}</b></li>`),
    ].join('');
    const party = perfect || badges.length > 0 || res.levelUp || res.goalReached || res.milestone > 0 || ch !== null;
    env.root.innerHTML = `<section class="end">${party ? confetti() : ''}${mascot('happy', 140)}<h1>Séance terminée !</h1>
      <div class="stats"><div><b>+${xp}</b><span>XP ✨</span></div><div><b>${acc}%</b><span>précision 🎯</span></div><div><b>${MAX_HEARTS > 0 ? hearts() : 0}</b><span>cœurs ❤️</span></div></div>
      ${extras ? `<ul class="rewards">${extras}</ul>` : ''}
      <button class="btn" data-act="home">Continuer</button></section>`;
    env.root.querySelector('[data-act=home]')!.addEventListener('click', env.onExit);
  };

  next();
}

const DUR_NAMES: Record<string, string> = { '4': 'ronde', '3': 'blanche pointée', '2': 'blanche', '1.5': 'noire pointée', '1': 'noire', '0.75': 'croche pointée', '0.5': 'croche', '0.25': 'double' };
const REST_NAMES: Record<string, string> = { '4': 'pause', '2': 'demi-pause', '1': 'soupir', '0.5': 'demi-soupir' };

function durName(d: number): string { return (d < 0 ? REST_NAMES : DUR_NAMES)[String(Math.abs(d))] ?? `${Math.abs(d)} temps`; }

function symbol(d: number): string {
  if (d < 0) return Math.abs(d) >= 2 ? '▬' : Math.abs(d) >= 1 ? '𝄽' : '𝄾';
  const dotted = d === 1.5 || d === 3 || d === 0.75 ? '.' : '';
  return (d >= 1 ? '♩' : d >= 0.5 ? '♪' : '♬') + dotted;
}

function confetti(): string {
  const colors = ['#ffd23f', '#ff5d73', '#3ab0ff', '#3ddc84', '#9b5de5'];
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;background:${colors[i % 5]};animation-delay:${(i % 8) * 0.12}s"></i>`).join('')}</div>`;
}
