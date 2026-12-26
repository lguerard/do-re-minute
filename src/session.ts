import type { Exercise, Lesson, StaffSpec } from './types';
import { expandLesson } from './drill';
import { pitchName } from './theory';
import { naturalRange } from './theory';
import { accidentalIcon, staffSvg } from './staff';
import { noteBarIndex, XYLO_SCALE } from './xylo';
import { type Timbre, audioLatencyMs, click, comboSfx, freq, frName, playMelody, playNotes, playRhythm, pluck, sfx, tone, unlockAudio } from './audio';
import { expectedOnsets, scoreTaps } from './rhythm';
import { explainExercise } from './explain';
import { CHORDS, chordMidis, fretboardSvg, markFret, posMidi, STRING_NAMES, tabSvg } from './guitar';
import { mascot } from './mascot';
import { STREAK_REWARDS, setRhythmTuto, boostActive, completeLesson, completeReview, reviewAnswer, hearts, levelOf, load, loseHeart, MAX_HEARTS, recordAnswer, recordCombo, recordSkill, completePractice, recordBoss, recordSeries } from './store';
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
  /** entraînement illimité : exercices tirés un par un, pas de cœurs perdus */
  practice?: { next: () => Exercise; skillName: (skill: string) => string; /** « série parfaite » : la première erreur termine, record par notion */ sudden?: string; /** chrono qui accélère : temps limité par question, de plus en plus court */ timed?: boolean };
}

/** Portée d'un exercice (durées, chiffrage, armure). */
export const staffOf = (st: StaffSpec, clickable = false) => staffSvg(st.notes, st.clef, { durations: st.durations, time: st.time, key: st.key, marks: st.marks, repeat: st.repeat, clickable, labels: st.labels === 'auto' ? st.notes.map(n => (n === 'r' ? '' : n.split('+').map(pitchName).join('-'))) : st.labels });

/** Joue les notes d'un exercice : mélodie avec durées si elles sont données. */
function playEx(play: string[], dur?: number[], bpm?: number, step = 0.6, tb?: Timbre): void {
  if (dur) playMelody(play, dur, bpm ?? 100, 0, tb);
  else playNotes(play, step, tb);
}

/** Lance une séance : file d'exercices, les erreurs sont rejouées en fin de séance. */
export function startSession(lesson: Lesson, env: SessionEnv): void {
  const practice = env.practice;
  const queue: Exercise[] = practice ? [] : expandLesson(lesson);
  const total = practice ? 1 : queue.length;
  let shownAt = 0;
  const seen: { skill: string; ok: boolean; ms: number }[] = [];
  let done = 0, mistakes = 0, okCount = 0;
  let cleanup: () => void = () => {};

  const exit = () => { cleanup(); env.onExit(); };
  setBack(() => { exit(); return true; });

  let over = false;
  // chrono : une barre qui se vide, de 9 s à 3 s selon la série en cours
  let qTimer = 0;
  const stopTimer = () => { clearTimeout(qTimer); qTimer = 0; env.root.querySelector<HTMLElement>('.qtimer i')?.style.setProperty('transition', 'none'); };
  const startTimer = (ex: Exercise) => {
    const ms = Math.max(3000, 9000 - 400 * okCount);
    env.root.querySelector('.topbar')?.insertAdjacentHTML('afterend', '<div class="qtimer" aria-hidden="true"><i></i></div>');
    const bar = env.root.querySelector<HTMLElement>('.qtimer i')!;
    bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
    bar.style.transition = `width ${ms}ms linear`; bar.style.width = '0%';
    qTimer = window.setTimeout(() => {
      if (env.root.querySelector('.feedback:not([hidden])')) return;
      env.root.querySelectorAll<HTMLButtonElement>('.ex button').forEach(b => (b.disabled = true));
      env.root.querySelectorAll('.hit, .fhit').forEach(h => h.classList.add('off'));
      answered(ex, false, '', '⏱️ Temps écoulé !');
    }, ms);
  };
  const next = () => {
    cleanup();
    stopTimer();
    if (over) return finish(false);
    if (!practice && hearts() <= 0) return finish(true);
    const ex = queue.shift() ?? practice?.next();
    if (!ex) return finish(false);
    renderExercise(ex);
    if (practice?.timed && ex.type !== 'rhythm' && ex.type !== 'info') startTimer(ex);
    // tests e2e : l'exercice courant est exposé (les séries générées sont tirées au sort)
    if ((window as unknown as { __DRM_TEST__?: boolean }).__DRM_TEST__) env.root.querySelector<HTMLElement>('.ex')?.setAttribute('data-ex', JSON.stringify(ex));
    shownAt = performance.now();
    if (practice) env.root.querySelector('[data-act=quit]')?.setAttribute('aria-label', 'Terminer');
  };

  const shell = (inner: string) => {
    env.root.innerHTML = `
    <section class="session">
      <header class="topbar">
        <button class="x" aria-label="Quitter" data-act="quit">✕</button>
        ${practice
          ? `<div class="pstat" data-pstat>✅ ${okCount} / ${seen.length} · 🔥 ${combo}</div><button class="btn small ghost" data-act="stop">Terminer</button>`
          : `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><i style="width:${Math.round((done / total) * 100)}%"></i></div>
        <div class="hearts" aria-label="Cœurs">❤️ ${hearts()}</div>`}
      </header>
      <main class="ex">${inner}</main>
      <footer class="feedback" hidden></footer>
    </section>`;
    env.root.querySelector('[data-act=quit]')!.addEventListener('click', practice && seen.length ? () => finish(false) : exit);
    env.root.querySelector('[data-act=stop]')?.addEventListener('click', () => (seen.length ? finish(false) : exit()));
  };

  const feedback = (ok: boolean, msg: string, explain?: string) => {
    const f = env.root.querySelector<HTMLElement>('.feedback')!;
    f.hidden = false;
    f.className = 'feedback ' + (ok ? 'good' : 'bad');
    // explication, que la réponse soit juste ou fausse : on apprend à chaque fois
    f.innerHTML = `<div class="fbody"><div class="fmsg">${mascot(ok ? 'happy' : 'sad', 56)}<strong>${msg}</strong></div>${explain ? `<p class="explain">💡 ${explain}</p>` : ''}</div><button class="btn" data-act="next">Continuer</button>`;
    f.querySelector('[data-act=next]')!.addEventListener('click', next);
    f.querySelector<HTMLElement>('[data-act=next]')!.focus();
  };

  let combo = 0;
  const failed = new Set<string>();
  const answered = (ex: Exercise, ok: boolean, goodMsg: string, badMsg: string) => {
    stopTimer();
    recordAnswer(ok, ex.type === 'rhythm');
    const ms = performance.now() - shownAt;
    if (ex.skill) { recordSkill(ex.skill, ok, ms, Boolean(practice)); seen.push({ skill: ex.skill, ok, ms }); }
    else if (practice) seen.push({ skill: '', ok, ms });
    const idx = lesson.exercises.indexOf(ex);
    const src = practice || ex.gen || idx < 0 ? undefined : env.review ? env.review[idx] : { lesson: lesson.id, idx };
    // une erreur dans la séance annule la promotion de l'exercice quand il est rejoué
    const key = src ? `${src.lesson}#${src.idx}` : '';
    if (!ok) failed.add(key);
    if (src && (!ok || !failed.has(key))) reviewAnswer(src.lesson, src.idx, ok, Boolean(env.review));
    combo = ok ? combo + 1 : 0;
    recordCombo(combo);
    // œuvre classique : compositeur et titre rappelés après la réponse
    const credit = ex.work ? `<small class="work">🎼 ${ex.work}</small>` : '';
    goodMsg += credit; badMsg += credit;
    if (ok && practice?.sudden && [10, 20, 30, 50].includes(combo)) goodMsg += ` <span class="combo mega">🏅 Palier ${combo} !</span>`;
    else if (ok && combo >= 3) goodMsg += ` <span class="combo${combo >= 10 ? ' mega' : ''}">${combo >= 10 ? '🚀' : combo >= 5 ? '⚡' : '🔥'} Combo x${combo}</span>`;
    const why = explainExercise(ex);
    if (ok) { okCount++; done++; comboSfx(combo); feedback(true, goodMsg, why); }
    else if (practice?.sudden) { mistakes++; over = true; sfx('ko'); feedback(false, `${badMsg}<br>Fin de la série : ${okCount} d'affilée !`, why); }
    else if (practice) { mistakes++; queue.splice(2, 0, ex); sfx('ko'); feedback(false, badMsg, why); }
    else { mistakes++; loseHeart(); queue.push(ex); sfx('ko'); feedback(false, badMsg, why); }
    const h = env.root.querySelector('.hearts'); if (h) h.textContent = `❤️ ${hearts()}`;
    const ps = env.root.querySelector('[data-pstat]'); if (ps) ps.textContent = `✅ ${okCount} / ${seen.length} · 🔥 ${combo}`;
    const i = env.root.querySelector<HTMLElement>('.bar i'); if (i) i.style.width = `${Math.round((done / total) * 100)}%`;
    buzz(ok ? 'ok' : 'ko');
  };

  const renderExercise = (ex: Exercise) => {
    switch (ex.type) {
      case 'qcm':
      case 'ear': {
        const play = ex.play;
        const tab = ex.type === 'qcm' ? ex.tab : undefined;
        const rawVisual = ex.type === 'qcm'
          ? (ex.staff ? staffOf(ex.staff) : '') + (ex.fretboard ? fretboardSvg(ex.fretboard) : '') + (tab ? tabSvg(tab) : '')
          : '';
        const visual = rawVisual ? `<div class="sheet-clip">${rawVisual}</div>` : '';
        const strum = ex.type === 'qcm' && ex.strum && ex.fretboard ? ex.fretboard : undefined;
        const speaker = play || tab || strum ? `<button class="speaker" data-act="play" aria-label="Écouter">🔊</button>` : '';
        const barIdxs = !ex.choices[0]?.includes('<svg') && ex.choices.length >= 3 && ex.choices.length <= 7
          ? ex.choices.map(c => noteBarIndex(c))
          : [];
        const isXylo = barIdxs.length > 0 && barIdxs.every((idx): idx is number => idx !== null);
        const choicesHtml = isXylo
          ? `<div class="choices xylo-bars" style="--cols:${ex.choices.length}">${ex.choices.map((c, i) => {
              const bar = XYLO_SCALE[barIdxs[i]!];
              return `<button class="choice" data-idx="${i}" data-bar-idx="${barIdxs[i]}" style="--bar-col:${bar.color};--bar-h:${bar.height}px"><span class="rivet" aria-hidden="true"></span><span class="clbl">${c}</span><span class="rivet" aria-hidden="true"></span></button>`;
            }).join('')}</div>`
          : `<div class="choices${ex.choices[0]?.includes('<svg') ? ' visual' : ''}">${ex.choices.map((c, i) => `<button class="choice" data-idx="${i}">${c}</button>`).join('')}</div>`;
        shell(`<h2>${ex.prompt}</h2>${speaker}${visual}${choicesHtml}`);
        const playIt = () => { if (play) playEx(play, ex.playDur, ex.bpm, ex.type === 'ear' ? 0.7 : 0.5, ex.synth); else if (tab) pluck(tab.map(posMidi)); else if (strum) pluck(chordMidis(strum), 0.05); };
        env.root.querySelector('[data-act=play]')?.addEventListener('click', playIt);
        if (ex.type === 'ear') playIt();
        env.root.querySelectorAll<HTMLButtonElement>('.choice').forEach(b => b.addEventListener('click', () => {
          unlockAudio();
          const idx = Number(b.dataset.idx);
          env.root.querySelectorAll<HTMLButtonElement>('.choice').forEach(x => (x.disabled = true));
          b.classList.add(idx === ex.answer ? 'right' : 'wrong');
          env.root.querySelector(`.choice[data-idx="${ex.answer}"]`)!.classList.add('right');
          const visualChoice = ex.choices[ex.answer].includes('<svg');
          answered(ex, idx === ex.answer, 'Bravo !', visualChoice ? 'La bonne réponse est en vert : réécoute avec 🔊' : `Réponse : ${ex.choices[ex.answer]}`);
        }));
        break;
      }
      case 'tapnote': {
        shell(`<h2>${ex.prompt}</h2>${ex.play ? '<button class="speaker" data-act="play" aria-label="Écouter">🔊</button>' : ''}<div class="sheet-clip">${staffSvg(ex.notes, ex.clef, { clickable: true, key: ex.key })}</div>`);
        env.root.querySelector('[data-act=play]')?.addEventListener('click', () => { unlockAudio(); playEx(ex.play!, ex.playDur, ex.bpm, 0.6, ex.synth); });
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
      case 'info': {
        shell(`<div class="info card"><h2>${ex.title}</h2><p>${ex.text}</p>${ex.staff ? staffOf(ex.staff) : ''}${ex.play ? '<button class="btn ghost small" data-act="play">🔊 Écouter</button>' : ''}</div>`);
        env.root.querySelector('[data-act=play]')?.addEventListener('click', () => { unlockAudio(); playEx(ex.play!, ex.playDur, ex.bpm, 0.6, ex.synth); });
        const f = env.root.querySelector<HTMLElement>('.feedback')!;
        f.hidden = false;
        f.className = 'feedback info';
        f.innerHTML = `<div class="fmsg">${mascot('happy', 48)}<strong>Retiens bien !</strong></div><button class="btn" data-act="next">Compris !</button>`;
        f.querySelector('[data-act=next]')!.addEventListener('click', next);
        break;
      }
      case 'place': {
        const clef = ex.clef ?? 'treble';
        const range = naturalRange(...(ex.range ?? (clef === 'bass' ? ['E2', 'C4'] : ['C4', 'A5'])) as [string, string]);
        // notes données (1re note d'un intervalle à construire) puis la note mobile
        const given = ex.given ?? [];
        const mi = given.length;
        const same = (n: string) => (ex.exact ? n === ex.answer : pitchName(n) === pitchName(ex.answer));
        // altération choisie avec ♭ ♮ ♯ (si l'exercice le permet)
        let alt = 0;
        const cur = () => { const r = range[pos]; return alt ? r[0] + (alt > 0 ? '#' : 'b') + r.slice(1) : r; };
        // départ au milieu de la plage, jamais sur la réponse
        let pos = Math.floor(range.length / 2);
        if (same(range[pos])) pos = Math.max(0, pos - 2);
        const altBtns = ex.accidentals ? `<div class="altbtns" role="group" aria-label="Altération">${([[-1, 'bémol'], [0, 'bécarre'], [1, 'dièse']] as [number, string][]).map(([v, l]) => `<button class="btn ghost${v === 0 ? ' on' : ''}" data-alt="${v}" aria-label="${l}">${accidentalIcon(v)}</button>`).join('')}</div>` : '';
        shell(`<h2>${ex.prompt}</h2>${ex.play ? '<button class="speaker" data-act="play" aria-label="Écouter">🔊</button>' : ''}<div class="sheet-clip" data-place>${staffSvg([...given, range[pos]], clef)}</div>
          <div class="placebtns"><button class="btn ghost" data-act="down" aria-label="Descendre">▼</button><button class="btn ghost" data-act="up" aria-label="Monter">▲</button></div>${altBtns}
          <button class="btn" data-act="check">Valider</button>`);
        const box = env.root.querySelector<HTMLElement>('[data-place]')!;
        // dictée : la note à placer est jouée (après la note de référence)
        if (ex.play) { const pl = ex.play; env.root.querySelector('[data-act=play]')!.addEventListener('click', () => { unlockAudio(); playNotes(pl, 0.7); }); playNotes(pl, 0.7); }
        const draw = () => {
          box.innerHTML = staffSvg([...given, cur()], clef);
          box.dataset.note = cur();
          if (mi) box.querySelectorAll('.n').forEach((n, i) => i < mi && n.classList.add('given'));
        };
        draw();
        const move = (d: number) => { pos = Math.max(0, Math.min(range.length - 1, pos + d)); draw(); playNotes([...given, cur()], 0.3); };
        env.root.querySelector('[data-act=up]')!.addEventListener('click', () => { unlockAudio(); move(1); });
        env.root.querySelector('[data-act=down]')!.addEventListener('click', () => { unlockAudio(); move(-1); });
        env.root.querySelectorAll<HTMLButtonElement>('[data-alt]').forEach(btn => btn.addEventListener('click', () => {
          unlockAudio();
          alt = Number(btn.dataset.alt);
          env.root.querySelectorAll('[data-alt]').forEach(x => x.classList.toggle('on', x === btn));
          move(0);
        }));
        env.root.querySelector('[data-act=check]')!.addEventListener('click', () => {
          env.root.querySelectorAll<HTMLButtonElement>('.placebtns button, .altbtns button, [data-act=check]').forEach(b => (b.disabled = true));
          // sans « exact » : même nom de note (Ré grave ou Ré aigu), c'est juste
          const mine = cur();
          const ok = same(mine);
          const good = ex.exact ? [ex.answer] : range.filter(n => pitchName(n) === pitchName(ex.answer));
          box.innerHTML = staffSvg([...given, mine, ...(ok ? [] : good)], clef);
          box.querySelectorAll('.n').forEach((n, i) => n.classList.add(i < mi ? 'given' : i === mi ? (ok ? 'right' : 'wrong') : 'right'));
          if (mi) playNotes([...given, ok ? mine : ex.answer], 0.4);
          answered(ex, ok, 'Bien placé !', `Le ${pitchName(ex.answer)} est ici (en vert)`);
        });
        break;
      }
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
    // temps compté (clic) : une noire par défaut, une croche en 6/8 (pulse 0.5) ; `beat` = durée d'une noire
    const pq = ex.pulse ?? 1;
    const pms = 60000 / ex.bpm;
    const beat = pms / pq;
    const count = ex.beats ?? 4;
    const chordOf = (i: number) => (d => d && CHORDS[d] ? d : '')(ex.chords?.[i]);
    const blocks = ex.pattern.map((d, i) => `<span class="rb${d < 0 ? ' rest' : ''}" data-i="${i}" title="${durName(d)}" style="flex:${Math.abs(d)}">${d > 0 && chordOf(i) ? `<em class="chord">${chordOf(i)}</em>` : ''}<b>${symbol(d)}</b>${Math.abs(d) >= 0.5 ? `<small>${durName(d)}</small>` : ''}<i class="when"></i></span>`).join('');
    const totalBeats = ex.pattern.reduce((a, b) => a + Math.abs(b), 0);
    const nBeats = Math.ceil(totalBeats / pq - 1e-3);
    const beatDots = Array.from({ length: count }, (_, i) => `<span data-b="${i}">${i + 1}</span>`).join('');
    const tuto = load().rhythmTuto ? '' : `<div class="tuto card" role="dialog" aria-label="Comment ça marche">
        <h3>🥁 Comment ça marche ?</h3>
        <ol><li><b>🔊 Écoute</b> le rythme autant de fois que tu veux.</li>
        <li><b>▶ À moi !</b> : le métronome compte ${count} clics (${Array.from({ length: count }, (_, i) => i + 1).join(', ')})…</li>
        <li>… puis <b>tape</b> chaque note sur le gros bouton, en suivant les clics qui continuent.</li></ol>
        <p class="hint">Pas besoin d'être parfait : si presque toutes les notes tombent dans le temps, c'est gagné. Rythme décalé ? Calibre-le dans Progrès.</p>
        <button class="btn" data-act="tuto">C'est parti !</button></div>`;
    // chiffrage dans le titre : la page tient sur un écran de téléphone
    const meter = ex.meter ? `${ex.meter[0]}/${ex.meter[1]}` : count !== 4 ? `${count}/4` : '';
    // lecture rythmique : la mesure est écrite sur la portée (à la place des cases)
    const read = ex.notes ? staffSvg(ex.notes, ex.clef ?? 'treble', { durations: ex.pattern.map(Math.abs), time: ex.meter ?? [count, 4], oneLine: ex.oneLine }) : '';
    shell(`<h2>${ex.prompt}${meter && !read ? ` <span class="meter">${meter}</span>` : ''}</h2>${read ? `<div class="readr">${read}</div>` : `<div class="rhythm">${blocks}</div>`}
      <div class="beats" aria-hidden="true">${beatDots}</div>
      <div class="dancer" aria-hidden="true">${mascot('happy', 56)}</div>
      <p class="hint" id="rh">Écoute le modèle, puis ${ex.chords ? 'gratte' : 'tape'} en rythme ${ex.pattern.some(d => d < 0) ? '(pas pendant les silences !)' : ''}</p>
      <button class="tap${ex.chords ? ' strum' : ''}" data-act="tap" disabled>${ex.chords ? '🎸 GRATTE' : 'TAP'}</button>
      <div class="rbtns"><button class="btn ghost" data-act="listen">🔊 Écouter le rythme</button><button class="btn" data-act="go">▶ À moi !</button></div>${tuto}`);
    env.root.querySelector('[data-act=tuto]')?.addEventListener('click', () => { setRhythmTuto(); env.root.querySelector('.tuto')?.remove(); });
    const tapBtn = env.root.querySelector<HTMLButtonElement>('[data-act=tap]')!;
    const goBtn = env.root.querySelector<HTMLButtonElement>('[data-act=go]')!;
    const listenBtn = env.root.querySelector<HTMLButtonElement>('[data-act=listen]')!;
    const hint = env.root.querySelector<HTMLElement>('#rh')!;
    const dots = env.root.querySelectorAll<HTMLElement>('.beats span');
    // une case par élément du rythme : les blocs, ou les notes de la portée en lecture
    const rb: Element[] = ex.notes ? Array.from(env.root.querySelectorAll('.readr .n')) : Array.from(env.root.querySelectorAll('.rb'));
    const dancer = env.root.querySelector<HTMLElement>('.dancer');
    const timers: number[] = [];
    cleanup = () => timers.forEach(clearTimeout);
    const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, Math.max(0, ms)));
    const expected = expectedOnsets(ex.pattern, beat);
    const noteBlocks = ex.pattern.map((d, i) => (d > 0 ? i : -1)).filter(i => i >= 0);
    const taps: number[] = [];
    let t0 = 0, running = false, busy = false;
    const LEAD = 0.15; // s : marge pour programmer l'audio

    // pulsation visuelle : temps du décompte puis temps de la mesure ; la mascotte danse
    const pulse = (i: number) => {
      dots.forEach(d => d.classList.remove('on'));
      dots[i % count]?.classList.add('on');
      if (dancer) { dancer.classList.remove('l', 'r'); void dancer.offsetWidth; dancer.classList.add(i % 2 ? 'r' : 'l'); }
    };
    const lightNotes = (startMs: number) => noteBlocks.forEach((b, k) => later(startMs + expected[k], () => {
      rb[b].classList.add('play'); later(Math.min(beat * 0.5, 250), () => rb[b].classList.remove('play'));
    }));

    listenBtn.addEventListener('click', () => {
      if (busy) return;
      unlockAudio();
      busy = true; listenBtn.disabled = goBtn.disabled = true;
      // un temps de clic, puis le rythme avec le métronome en fond
      const startS = LEAD + pms / 1000;
      click(true, LEAD, 0.2);
      for (let j = 0; j < nBeats; j++) click(j % count === 0, startS + (j * pms) / 1000, 0.1);
      if (ex.notes && !ex.oneLine) playMelody(ex.notes, ex.pattern.map(Math.abs), ex.bpm * pq, startS);
      else playRhythm(ex.pattern, ex.bpm * pq, 'C5', startS);
      for (let j = 0; j <= nBeats; j++) later((LEAD * 1000) + j * pms, () => pulse(j));
      lightNotes(startS * 1000);
      later(startS * 1000 + totalBeats * beat + 200, () => { busy = false; listenBtn.disabled = goBtn.disabled = false; dots.forEach(d => d.classList.remove('on')); });
    });

    goBtn.addEventListener('click', () => {
      if (busy) return;
      unlockAudio();
      busy = true;
      env.root.querySelector('.rbtns')!.setAttribute('hidden', '');
      running = true;
      // décompte puis métronome pendant toute la mesure (horloge audio)
      for (let i = 0; i < count; i++) click(i === 0, LEAD + (i * pms) / 1000, 0.3);
      for (let j = 0; j < nBeats; j++) click(j % count === 0, LEAD + ((count + j) * pms) / 1000, 0.14);
      t0 = performance.now() + LEAD * 1000 + count * pms;
      tapBtn.dataset.start = String(Date.now() + (t0 - performance.now()));
      for (let i = 0; i < count + nBeats; i++) later(LEAD * 1000 + i * pms, () => {
        pulse(i);
        hint.textContent = i < count ? `${i + 1}…` : i === count ? 'Tape !' : hint.textContent;
        hint.classList.toggle('count', i < count);
      });
      later(LEAD * 1000 + (count - 1) * pms, () => { tapBtn.disabled = false; tapBtn.focus(); });
      later(LEAD * 1000 + count * pms + totalBeats * beat + Math.max(beat, pms) * 0.8, evaluate);
    });
    const onTap = () => {
      if (!running || tapBtn.disabled) return;
      taps.push(performance.now() - t0);
      // grattage : l'accord de la note attendue sonne (rapide balayage des cordes)
      const chord = chordOf(noteBlocks[taps.length - 1] ?? -1);
      if (chord) pluck(chordMidis(CHORDS[chord]), 0.012);
      else tone(freq('C5'), 0, 0.12, 0.2);
      buzz('tap');
      tapBtn.classList.add('hot'); setTimeout(() => tapBtn.classList.remove('hot'), 90);
    };
    tapBtn.addEventListener('pointerdown', e => { e.preventDefault(); onTap(); });
    tapBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) onTap(); } });
    // pas de menu ni de zoom sur appui long / double tap
    tapBtn.addEventListener('contextmenu', e => e.preventDefault());
    const evaluate = () => {
      running = false; tapBtn.disabled = true;
      dots.forEach(d => d.classList.remove('on'));
      hint.classList.remove('count');
      // latence : calibrage de l'utilisateur, sinon latence annoncée par le navigateur
      const s = load();
      const comp = s.rhythmOffset || audioLatencyMs();
      const sc = scoreTaps(taps.map(t => t - comp), expected, beat);
      noteBlocks.forEach((b, k) => {
        const h = sc.hits[k];
        rb[b].classList.add(h === 'miss' ? 'wrong' : 'right');
        const w = rb[b].querySelector('.when');
        if (w) w.textContent = h === 'early' ? 'tôt' : h === 'late' ? 'tard' : h === 'miss' ? '✗' : '✓';
      });
      const n = expected.length;
      const msg = `${sc.good}/${n} note${n > 1 ? 's' : ''} dans le temps`;
      answered(ex, sc.ok, `Dans le tempo ! ${msg}`, sc.extra > 0 && sc.good === n ? `Trop de taps (${sc.extra}) : attention aux silences !` : `${msg}. Écoute le modèle et réessaie !`);
    };
  };

  const finish = (outOfHearts: boolean) => {
    cleanup();
    if (practice) return finishPractice();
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
    if (lesson.boss) recordBoss();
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

  /** Bilan de l'entraînement : précision, temps moyen, points faibles de la séance. */
  const finishPractice = () => {
    const n = seen.length;
    const ok = seen.filter(x => x.ok).length;
    const xp = Math.min(60, ok * 2) * (boostActive() ? 2 : 1);
    // série parfaite : record avant les badges (badge « série »)
    const sudden = practice!.sudden;
    const best = sudden ? load().series[sudden] ?? 0 : 0;
    const isRecord = sudden ? recordSeries(sudden, ok) : false;
    const res = completePractice(xp);
    void syncReminders();
    const ch = checkChallenge();
    if (ch?.goalReached) res.goalReached = true;
    const badges = checkBadges();
    sfx('win');
    const avg = ok ? Math.round(seen.filter(x => x.ok).reduce((a, x) => a + x.ms, 0) / ok / 100) / 10 : 0;
    // points faibles : erreurs ou réponses lentes de cette séance
    const by = new Map<string, { n: number; ok: number; ms: number }>();
    for (const x of seen) if (x.skill) { const b = by.get(x.skill) ?? { n: 0, ok: 0, ms: 0 }; b.n++; if (x.ok) b.ok++; b.ms += x.ms; by.set(x.skill, b); }
    const weak = [...by.entries()].filter(([, b]) => b.ok < b.n || b.ms / b.n > 4000).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n).slice(0, 5);
    const head = sudden
      ? `<h1>${isRecord ? 'Nouveau record ! 🏆' : 'Série terminée !'}</h1><p class="bigscore">⚡ ${ok} d'affilée</p><p>${isRecord ? (best ? `Ancien record : ${best}` : 'Premier record pour cette notion') : `Record : ${best}`}</p>`
      : '<h1>Entraînement terminé !</h1>';
    env.root.innerHTML = `<section class="end">${isRecord ? confetti() : ''}${mascot(ok >= 5 ? 'happy' : 'sad', 120)}${head}
      <div class="stats"><div><b>${ok}/${n}</b><span>justes ✅</span></div><div><b>${n ? Math.round((ok / n) * 100) : 0}%</b><span>précision 🎯</span></div><div><b>${avg} s</b><span>par réponse ⏱️</span></div></div>
      <ul class="rewards"><li>✨ +${xp} XP</li>${ch ? `<li class="newbadge">${ch.c.emoji} Défi du jour réussi : +${CHALLENGE_XP} XP</li>` : ''}${res.goalReached ? '<li>🎯 Objectif du jour atteint !</li>' : ''}${badges.map(b => `<li class="newbadge">${b.emoji} Badge débloqué : <b>${b.title}</b></li>`).join('')}
      ${weak.length ? `<li>🧐 À retravailler : ${weak.map(([k]) => `<b>${practice!.skillName(k)}</b>`).join(', ')}</li>` : n >= 5 ? '<li>💎 Aucun point faible dans cette séance !</li>' : ''}</ul>
      <button class="btn" data-act="home">Continuer</button></section>`;
    env.root.querySelector('[data-act=home]')!.addEventListener('click', env.onExit);
  };

  next();
}

const DUR_NAMES: Record<string, string> = { '4': 'ronde', '3': 'blanche pointée', '2': 'blanche', '1.5': 'noire pointée', '1': 'noire', '0.75': 'croche pointée', '0.5': 'croche', '0.25': 'double' };
const REST_NAMES: Record<string, string> = { '4': 'pause', '2': 'demi-pause', '1': 'soupir', '0.5': 'demi-soupir' };

function durName(d: number): string {
  if (Math.abs(Math.abs(d) - 1 / 3) < 0.01) return d < 0 ? 'soupir de triolet' : 'triolet';
  if (Math.abs(Math.abs(d) - 2 / 3) < 0.01) return 'swing long';
  return (d < 0 ? REST_NAMES : DUR_NAMES)[String(Math.abs(d))] ?? `${Math.abs(d)} temps`; }

function symbol(d: number): string {
  if (d < 0) return Math.abs(d) >= 2 ? '▬' : Math.abs(d) >= 1 ? '𝄽' : '𝄾';
  if (Math.abs(d - 1 / 3) < 0.01) return '♪³';
  if (Math.abs(d - 2 / 3) < 0.01) return '♩³';
  const dotted = d === 1.5 || d === 3 || d === 0.75 ? '.' : '';
  return (d >= 1 ? '♩' : d >= 0.5 ? '♪' : '♬') + dotted;
}

function confetti(): string {
  const colors = ['#ffd23f', '#ff5d73', '#3ab0ff', '#3ddc84', '#9b5de5'];
  return `<div class="confetti" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
    `<i style="left:${(i * 37) % 100}%;background:${colors[i % 5]};animation-delay:${(i % 8) * 0.12}s"></i>`).join('')}</div>`;
}
