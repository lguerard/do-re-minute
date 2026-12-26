// Exercices générés : une ligne « drill » en JSON produit une série variée d'exercices.
// Le JSON décrit la pédagogie (clé, notes, intervalles, accords…), ce module ne fait que tirer au sort.
import type { Clef, DrillSpec, Exercise, Lesson } from './types';
import { midi, parseNote } from './audio.ts';
import { staffSvg } from './staff.ts';
import { above, CADENCES, DEGREE_NAMES, DEGREES, chordSymbol, letterName, CHORD_TYPES, degreeChord, degreeSeventh, enharmonic, keyOfTonic, keyTonic, INTERVALS, chordNotes, intervalNotes, keyName, natStep, naturalRange, noteStr, NUMBER_NAMES, pitchName, SCALES, scaleNotes } from './theory.ts';

export type Rng = () => number;

const pick = <T>(a: T[], rnd: Rng): T => a[Math.floor(rnd() * a.length)];

function shuffle<T>(a: T[], rnd: Rng): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

/** Choix multiples : la bonne réponse + des intrus distincts, mélangés. */
function choicesOf(answer: string, pool: string[], n: number, rnd: Rng): { choices: string[]; answer: number } {
  const others = shuffle([...new Set(pool.filter(p => p !== answer))], rnd).slice(0, n - 1);
  const choices = shuffle([answer, ...others], rnd);
  return { choices, answer: choices.indexOf(answer) };
}

const valid = (n: string) => { try { parseNote(n); return true; } catch { return false; } };

export function drillNotes(d: DrillSpec): string[] {
  return d.notes ?? (d.range ? naturalRange(d.range[0], d.range[1]) : naturalRange('E4', 'F5'));
}

/** Pondération : `weight(skill)` renvoie le poids d'une compétence (points faibles plus fréquents). */
export type Weigher = (skill: string) => number;

function weighted<T>(items: T[], skill: (t: T) => string, rnd: Rng, weight?: Weigher): T {
  if (!weight) return pick(items, rnd);
  const w = items.map(i => Math.max(0.05, weight(skill(i))));
  let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}

/** Un exercice tiré au sort selon la description. `last` évite de reposer la même question deux fois de suite. */
export function drillOne(d: DrillSpec, rnd: Rng = Math.random, weight?: Weigher, last?: string): Exercise {
  const clef: Clef = d.clef ?? 'treble';
  const nc = d.choices ?? 4;
  const avoid = <T>(items: T[], skill: (t: T) => string): T => {
    const pool = items.length > 1 ? items.filter(i => skill(i) !== last) : items;
    return weighted(pool, skill, rnd, weight);
  };
  switch (d.kind) {
    case 'name':
    case 'tap':
    case 'place':
    case 'ear-note': {
      const notes = drillNotes(d);
      const sk = (n: string) => `note:${clef}:${n}`;
      const n = avoid(notes, sk);
      const name = pitchName(n);
      const names = [...new Set(notes.map(pitchName))];
      if (d.kind === 'name') {
        if (d.letters) {
          // notation anglo-saxonne : C = Do, D = Ré…
          const ln = letterName(n);
          const ls = [...new Set(notes.map(letterName))];
          const c = choicesOf(ln, ls.length >= nc ? ls : ['C', 'D', 'E', 'F', 'G', 'A', 'B'], nc, rnd);
          return { type: 'qcm', prompt: d.prompt ?? 'Cette note en lettre ?', staff: { clef, notes: [n], key: d.key }, ...c, skill: `letter:${ln}`, gen: true };
        }
        const c = choicesOf(name, names.length >= nc ? names : ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'], nc, rnd);
        // avec une armure : l'altération vient de l'armure, un bécarre l'annule
        return { type: 'qcm', prompt: d.prompt ?? 'Quelle est cette note ?', staff: { clef, notes: [n], key: d.key }, ...c, skill: sk(n), gen: true };
      }
      if (d.kind === 'place') {
        return { type: 'place', prompt: d.prompt ?? `Place le ${name}`, clef, answer: n, range: [notes[0], notes[notes.length - 1]], skill: sk(n), gen: true };
      }
      if (d.kind === 'ear-note') {
        // note de référence (Do) puis la note à reconnaître
        const ref = d.ref ?? 'C4';
        const c = choicesOf(name, names, nc, rnd);
        return { type: 'ear', prompt: d.prompt ?? `Voici ${pitchName(ref)}, puis une autre note. Laquelle ?`, play: [ref, n], ...c, skill: sk(n), gen: true };
      }
      // toucher : la bonne note et des intrus de noms différents
      const others = shuffle(notes.filter(x => pitchName(x) !== name), rnd);
      const set: string[] = [n];
      for (const o of others) { if (set.length >= Math.min(nc, 4)) break; if (!set.some(s => pitchName(s) === pitchName(o))) set.push(o); }
      const shown = shuffle(set, rnd);
      return { type: 'tapnote', prompt: d.prompt ?? `Touche le ${name}`, clef, notes: shown, answer: shown.indexOf(n), key: d.key, skill: sk(n), gen: true };
    }
    case 'interval':
    case 'ear-interval': {
      const codes = d.intervals ?? ['2M', '3M', '4J', '5J', '6M', '7M', '8J'];
      const roots = drillNotes(d);
      const skillOf = (c: string) => `interval:${d.quality ? c : c[0]}`;
      const code = avoid(codes, skillOf);
      let low = pick(roots, rnd);
      let pair = intervalNotes(low, code);
      for (let k = 0; k < 8 && !pair.every(valid); k++) { low = pick(roots, rnd); pair = intervalNotes(low, code); }
      // par nombre (« tierce ») ou par nom complet (« tierce majeure »)
      const label = (c: string) => (d.quality ? INTERVALS[c][2] : INTERVALS[c][2].split(' ')[0]);
      const labels = [...new Set(codes.map(label))];
      const c = choicesOf(label(code), labels, Math.min(nc, labels.length), rnd);
      const skill = skillOf(code);
      if (d.kind === 'ear-interval') {
        return { type: 'ear', prompt: d.prompt ?? 'Quel intervalle entends-tu ?', play: pair, ...c, skill, gen: true };
      }
      return { type: 'qcm', prompt: d.prompt ?? 'Quel est cet intervalle ?', staff: { clef, notes: pair }, play: pair, ...c, skill, gen: true };
    }
    case 'chord':
    case 'ear-chord': {
      const qs = d.qualities ?? ['M', 'm'];
      const roots = d.roots ?? ['C4', 'D4', 'E4', 'F4', 'G4', 'A4'];
      const q = avoid(qs, x => `chord:${x}`);
      let root = pick(roots, rnd);
      let inv = d.inversions ? Math.floor(rnd() * 3) : 0;
      let notes = chordNotes(root, q, inv);
      for (let k = 0; k < 8 && !notes.every(valid); k++) { root = pick(roots, rnd); notes = chordNotes(root, q, inv); }
      const names = [...new Set(qs.map(x => CHORD_TYPES[x].name))];
      if (d.ask === 'root') {
        // « Quelle est la fondamentale ? » (utile avec les renversements)
        const rn = pitchName(root);
        const c = choicesOf(rn, notes.map(pitchName).concat(['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si']), nc, rnd);
        return { type: 'qcm', prompt: d.prompt ?? 'Quelle est la fondamentale de cet accord ?', staff: { clef, notes: [notes.join('+')] }, play: notes, ...c, skill: `chord:root:${inv}`, gen: true };
      }
      if (d.ask === 'symbol') {
        // chiffrage anglo-saxon (C, Am, G7…) : fondamentale et couleur de l'accord
        const sym = chordSymbol(root, q);
        const pool = [...new Set(roots.flatMap(r => qs.map(x => chordSymbol(r, x))))];
        const c = choicesOf(sym, pool, nc, rnd);
        return { type: 'qcm', prompt: d.prompt ?? 'Quel est le chiffrage de cet accord ?', staff: { clef, notes: [notes.join('+')] }, play: [notes.join('+')], ...c, skill: `symbol:${q}`, gen: true };
      }
      if (d.ask === 'inversion') {
        const invNames = ['état fondamental', '1er renversement', '2e renversement'];
        const c = choicesOf(invNames[inv], invNames, 3, rnd);
        return { type: 'qcm', prompt: d.prompt ?? `Accord de ${pitchName(root)} : quelle position ?`, staff: { clef, notes: [notes.join('+')] }, play: notes, ...c, skill: `chord:inv:${inv}`, gen: true };
      }
      const c = choicesOf(CHORD_TYPES[q].name, names, Math.min(nc, names.length), rnd);
      if (d.kind === 'ear-chord') {
        return { type: 'ear', prompt: d.prompt ?? 'Cet accord est…', play: [notes.join('+')], ...c, skill: `chord:${q}`, gen: true };
      }
      return { type: 'qcm', prompt: d.prompt ?? `Accord sur ${pitchName(root)} : il est…`, staff: { clef, notes: [notes.join('+')] }, play: [notes.join('+')], ...c, skill: `chord:${q}`, gen: true };
    }
    case 'key': {
      const keys = d.keys ?? [0, 1, 2, -1, -2];
      const key = avoid(keys, k => `key:${k}${d.minor ? 'm' : ''}`);
      const name = keyName(key, d.minor);
      const c = choicesOf(name, keys.map(k => keyName(k, d.minor)), Math.min(nc, keys.length), rnd);
      return { type: 'qcm', prompt: d.prompt ?? `Quelle tonalité ${d.minor ? 'mineure ' : 'majeure '}a cette armure ?`, staff: { clef, notes: [], key }, ...c, skill: `key:${key}${d.minor ? 'm' : ''}`, gen: true };
    }
    case 'scale':
    case 'ear-scale': {
      const kinds = d.scales ?? ['major', 'minor'];
      const kind = avoid(kinds, k => `scale:${k}`);
      // tonique tirée parmi celles dont toutes les notes s'écrivent (pas de double dièse : Mi par tons → Do𝄪)
      const tonics = (d.roots ?? ['C4', 'D4', 'G4', 'A4']).filter(t => scaleNotes(t, kind).every(valid));
      const tonic = pick(tonics.length ? tonics : ['C4'], rnd);
      const notes = scaleNotes(tonic, kind);
      const c = choicesOf(SCALES[kind].name, kinds.map(k => SCALES[k].name), Math.min(nc, kinds.length), rnd);
      if (d.kind === 'ear-scale') return { type: 'ear', prompt: d.prompt ?? 'Quelle gamme entends-tu ?', play: notes, ...c, skill: `scale:${kind}`, gen: true };
      return { type: 'qcm', prompt: d.prompt ?? `Gamme de ${pitchName(tonic)} : laquelle ?`, staff: { clef, notes }, play: notes, ...c, skill: `scale:${kind}`, gen: true };
    }
    case 'sign': {
      // un signe dessiné sur une mesure (nuance, articulation, point d'orgue, reprise) : que demande-t-il ?
      const signs = d.signs ?? {};
      const k = avoid(Object.keys(signs), x => `sign:${x}`);
      const pool = drillNotes(d);
      let i = Math.floor(rnd() * pool.length);
      const notes = [0, 1, 2, 3].map(() => { const n = pool[i]; i = Math.max(0, Math.min(pool.length - 1, i + pick([-1, 1, 2, -2], rnd))); return n; });
      const dyn = /^[mpf]+$/.test(k);
      const span = ['cresc', 'decresc', 'slur'].includes(k);
      const marks = notes.map((_, j) => (k === 'repeat' ? null : dyn || span ? (j === 0 ? k : null) : k === 'fermata' ? (j === 3 ? k : null) : j === 1 || j === 2 ? k : null));
      const c = choicesOf(signs[k], Object.values(signs), nc, rnd);
      return { type: 'qcm', prompt: d.prompt ?? 'Que demande ce signe ?', staff: { clef, notes, durations: [1, 1, 1, 1], time: [4, 4], marks, repeat: k === 'repeat' }, ...c, skill: `sign:${k}`, gen: true };
    }
    case 'ear-dictation': {
      // dictée de mélodie, note après note : les premières notes sont écrites, on place la suivante
      const notes = drillNotes(d);
      const len = d.length ?? 4;
      let i = Math.floor(rnd() * notes.length);
      const mel: string[] = [];
      for (let k = 0; k < len; k++) { mel.push(notes[i]); i = Math.max(0, Math.min(notes.length - 1, i + pick([-2, -1, 1, 1, 2, -1], rnd))); }
      const k = 1 + Math.floor(rnd() * (len - 1));
      return { type: 'place', prompt: d.prompt ?? `Écoute la mélodie : place la ${k + 1}e note`, clef, given: mel.slice(0, k), answer: mel[k], exact: true, range: [notes[0], notes[notes.length - 1]], play: mel, skill: 'dictee:suite', gen: true };
    }
    case 'ear-progression': {
      // grille d'accords à l'oreille : I – V – VI – IV, I – IV – V – I…
      const tonic = pick(d.roots ?? ['C4'], rnd);
      const progs = d.progressions ?? [['I', 'IV', 'V', 'I'], ['I', 'V', 'VI', 'IV'], ['I', 'VI', 'IV', 'V']];
      const prog = avoid(progs, p => `grille:${p.join('-')}`);
      // blues : accords de 7e de dominante (C7, F7, G7)
      // jazz : accords de 4 sons de la gamme (Dm7, G7, Cmaj7)
      const sym = (deg: string) => { if (d.jazz) { const j = degreeSeventh(tonic, deg); return chordSymbol(j.notes[0], j.quality); } const ch = degreeChord(tonic, deg); return d.sevenths ? chordSymbol(ch.notes[0], '7') : chordSymbol(ch.notes[0], ch.quality); };
      const label = (p: string[]) => p.map(sym).join(' – ');
      // accords serrés autour du Do4 : basse (fondamentale grave) + accord
      const voiced = (deg: string) => {
        const root = degreeChord(tonic, deg).notes[0];
        const ch = d.jazz ? degreeSeventh(tonic, deg).notes : d.sevenths ? chordNotes(root, '7') : degreeChord(tonic, deg).notes;
        const b = parseNote(ch[0]);
        return [noteStr(b.letter, b.alter, b.octave - 1), ...ch].join('+');
      };
      const c = choicesOf(label(prog), progs.map(label), Math.min(nc, progs.length), rnd);
      return { type: 'ear', prompt: d.prompt ?? `Quelle grille entends-tu (en ${pitchName(tonic)} majeur) ?`, play: prog.map(voiced), playDur: prog.map(() => 2), bpm: d.bpm ?? 100, ...c, skill: `grille:${prog.join('-')}`, gen: true };
    }
    case 'ear-place': {
      // dictée : on entend la note de référence puis une note, on place celle-ci sur la portée
      const ref = d.ref ?? 'C4';
      const notes = drillNotes(d).filter(n => n !== ref);
      const n = avoid(notes, x => `dictee:note:${x}`);
      const range: [string, string] = [notes[0], notes[notes.length - 1]];
      return { type: 'place', prompt: d.prompt ?? `Écoute ${pitchName(ref)}, puis une autre note : place-la !`, clef, given: [ref], answer: n, exact: true, range, play: [ref, n], skill: `dictee:note:${n}`, gen: true };
    }
    case 'build-interval': {
      // construire : une note est donnée, on place la 2e (notes naturelles, intervalle par son nombre)
      const codes = d.intervals ?? ['2M', '3M', '4J', '5J', '6M', '7M', '8J'];
      const dir = d.down ? -1 : 1;
      const code = avoid(codes, c => `build:${c[0]}${d.down ? 'v' : '^'}`);
      const st = INTERVALS[code][0];
      const low = pick(drillNotes(d), rnd);
      const target = natStep(low, dir * st);
      const prompt = d.prompt ?? (st === 7
        ? `Place le ${pitchName(low)} une octave plus ${d.down ? 'bas' : 'haut'}`
        : `Place une ${NUMBER_NAMES[st]} ${d.down ? 'en dessous' : 'au-dessus'} de ${pitchName(low)}`);
      const ends = [natStep(low, dir), natStep(low, dir * 9)];
      const range: [string, string] = d.down ? [ends[1], ends[0]] : [ends[0], ends[1]];
      if (d.quality) {
        // nom complet (tierce majeure, quarte juste…) : la note exacte, avec ♭ ♮ ♯
        const se = INTERVALS[code][1];
        let base = low, t = above(low, dir * st, dir * se);
        for (let k = 0; k < 12 && Math.abs(parseNote(t).alter) > 1; k++) { base = pick(drillNotes(d), rnd); t = above(base, dir * st, dir * se); }
        const e2 = [natStep(base, dir), natStep(base, dir * 9)];
        return { type: 'place', prompt: d.prompt ?? `Place une ${INTERVALS[code][2]} ${d.down ? 'en dessous' : 'au-dessus'} de ${pitchName(base)}`, clef, given: [base], answer: t, exact: true, accidentals: true,
          range: d.down ? [e2[1], e2[0]] : [e2[0], e2[1]], skill: `build:${code}${d.down ? 'v' : '^'}`, gen: true };
      }
      return { type: 'place', prompt, clef, given: [low], answer: target, exact: true, range, skill: `build:${code[0]}${d.down ? 'v' : '^'}`, gen: true };
    }
    case 'build-scale': {
      // construire une gamme degré par degré : les premières notes sont données, on place la suivante
      const kinds = d.scales ?? ['major'];
      const kind = avoid(kinds, k => `buildscale:${k}`);
      // tonique tirée parmi celles dont toutes les notes s'écrivent (pas de double dièse : Mi par tons → Do𝄪)
      const tonics = (d.roots ?? ['C4', 'G4', 'D4', 'F4']).filter(t => scaleNotes(t, kind).every(valid));
      const tonic = pick(tonics.length ? tonics : ['C4'], rnd);
      const sc = scaleNotes(tonic, kind);
      const k = 1 + Math.floor(rnd() * (sc.length - 1));
      const tn = tonic[0] + tonic.slice(-1);
      return { type: 'place', prompt: d.prompt ?? `Gamme ${SCALES[kind].name} de ${pitchName(tonic)} : place la ${k + 1}e note`, clef, given: sc.slice(0, k), answer: sc[k], exact: true, accidentals: true,
        range: [natStep(tn, 1), natStep(tn, 8)], skill: `buildscale:${kind}`, gen: true };
    }
    case 'octave': {
      // deux notes de même nom à l'octave parmi des intrus : toucher la plus aiguë ou la plus grave
      const notes = drillNotes(d);
      const lows = notes.filter(n => notes.includes(natStep(n, 7)));
      const low = avoid(lows, n => `octave:${n}`);
      const high = natStep(low, 7);
      const wantHigh = rnd() < 0.5;
      const others = shuffle(notes.filter(x => pitchName(x) !== pitchName(low)), rnd);
      const set: string[] = [low, high];
      for (const o of others) { if (set.length >= Math.min(nc, 4)) break; if (!set.some(s => pitchName(s) === pitchName(o))) set.push(o); }
      const shown = shuffle(set, rnd);
      const answer = shown.indexOf(wantHigh ? high : low);
      return { type: 'tapnote', prompt: d.prompt ?? `Touche le ${pitchName(low)} le plus ${wantHigh ? 'aigu' : 'grave'}`, clef, notes: shown, answer, skill: `octave:${low}`, gen: true };
    }
    case 'scale-fix': {
      // une gamme avec une note fausse (altération oubliée ou en trop) : la toucher
      const kinds = d.scales ?? ['major'];
      const kind = avoid(kinds, k => `scalefix:${k}`);
      // tonique tirée parmi celles dont toutes les notes s'écrivent (pas de double dièse : Mi par tons → Do𝄪)
      const tonics = (d.roots ?? ['C4', 'G4', 'D4', 'F4']).filter(t => scaleNotes(t, kind).every(valid));
      const tonic = pick(tonics.length ? tonics : ['C4'], rnd);
      const notes = scaleNotes(tonic, kind);
      // la note fausse ne doit pas sonner comme une autre note de la gamme (gamme blues : Mi♭ → Mi)
      let j = 1, wrong = '';
      for (let t = 0; t < 20; t++) {
        j = 1 + Math.floor(rnd() * (notes.length - 2));
        const p = parseNote(notes[j]);
        const alt = p.alter !== 0 ? 0 : rnd() < 0.5 ? 1 : -1;
        wrong = noteStr(p.letter, alt, p.octave);
        if (!notes.some(n => midi(n) === midi(wrong))) break;
      }
      const shown = [...notes];
      shown[j] = wrong;
      return { type: 'tapnote', prompt: d.prompt ?? `Gamme ${SCALES[kind].name} de ${pitchName(tonic)} : touche la fausse note`, clef, notes: shown, answer: j, skill: `scalefix:${kind}`, gen: true };
    }
    case 'enharmonic': {
      // même son, autre nom : Do♯ = Ré♭
      const pool = drillNotes(d).filter(n => enharmonic(n));
      const n = avoid(pool, x => `enh:${x}`);
      const e = enharmonic(n)!;
      const pn = parseNote(n);
      const letters = 'CDEFGAB';
      const near: string[] = [];
      for (const k of [-1, 0, 1]) for (const a of [-1, 0, 1]) {
        const li = letters.indexOf(pn.letter) + k;
        const cand = noteStr(letters[((li % 7) + 7) % 7], a, pn.octave + Math.floor(li / 7));
        if (midi(cand) !== midi(n)) near.push(pitchName(cand));
      }
      const c = choicesOf(pitchName(e), near, nc, rnd);
      return { type: 'qcm', prompt: d.prompt ?? `${pitchName(n)} s'appelle aussi…`, staff: { clef, notes: [n] }, play: [n], ...c, skill: `enh:${n}`, gen: true };
    }
    case 'tonality': {
      // une petite mélodie sans armure, qui finit sur la tonique : les altérations trahissent la tonalité
      const opts = (d.keys ?? [0, 1, -1]).flatMap(k => (d.minor ? [{ k, m: false }, { k, m: true }] : [{ k, m: false }]));
      const sk = (o: { k: number; m: boolean }) => `tonality:${o.k}${o.m ? 'm' : ''}`;
      const o = avoid(opts, sk);
      const tonic = keyTonic(o.k, o.m);
      const sc = scaleNotes(tonic, o.m ? 'harmonic' : 'major');
      const len = d.length ?? 6;
      let mel: string[] = [];
      for (let t = 0; t < 30; t++) {
        let i = pick([0, 2, 4], rnd);
        mel = [];
        for (let k = 0; k < len - 1; k++) { mel.push(sc[i]); i = Math.max(0, Math.min(7, i + pick([-2, -1, 1, 1, 2, -1], rnd))); }
        mel.push(sc[i >= 4 ? 7 : 0]);
        if (mel.some(n => parseNote(n).alter !== 0) || sc.every(n => parseNote(n).alter === 0)) break;
      }
      const name = (x: { k: number; m: boolean }) => keyName(x.k, x.m);
      const c = choicesOf(name(o), opts.map(name), Math.min(nc, opts.length), rnd);
      return { type: 'qcm', prompt: d.prompt ?? 'Dans quelle tonalité est cette mélodie ?', staff: { clef, notes: mel }, play: mel, ...c, skill: sk(o), gen: true };
    }
    case 'cadence': {
      // fin de phrase à reconnaître : 4 accords, les deux derniers forment la cadence
      const tonic = pick(d.roots ?? ['C4'], rnd);
      const names = (d.cadences ?? Object.keys(CADENCES)).filter(k => CADENCES[k]);
      const k = avoid(names, x => `cadence:${x}`);
      const prog = CADENCES[k].prog;
      // accords serrés en position proche : on garde la note la plus haute sous le Sol5
      const voiced = (deg: string) => {
        let ch = degreeChord(tonic, deg).notes;
        while (midi(ch[2]) > midi('G5')) ch = ch.map(n => { const p = parseNote(n); return noteStr(p.letter, p.alter, p.octave - 1); });
        return ch;
      };
      const label = (x: string) => `${CADENCES[x].name} (${CADENCES[x].prog.slice(2).join(' → ')})`;
      const c = choicesOf(label(k), names.map(label), Math.min(nc, names.length), rnd);
      const play = prog.map(deg => { const ch = voiced(deg); const b = parseNote(degreeChord(tonic, deg).notes[0]); return [noteStr(b.letter, b.alter, 3), ...ch].join('+'); });
      const base = { play, playDur: [2, 2, 2, 4], bpm: d.bpm ?? 100, ...c, skill: `cadence:${k}`, gen: true as const };
      if (d.see) return { type: 'qcm', prompt: d.prompt ?? `En ${pitchName(tonic)} majeur : quelle cadence termine cette phrase ?`, staff: { clef, notes: prog.map(deg => voiced(deg).join('+')), key: keyOfTonic(tonic) }, ...base };
      return { type: 'ear', prompt: d.prompt ?? `En ${pitchName(tonic)} majeur : quelle cadence entends-tu à la fin ?`, ...base };
    }
    case 'ear-synth': {
      // synthèse : forme d'onde, attaque ou filtre, sur une petite mélodie
      const param = d.synthParam ?? 'wave';
      const tim = d.timbres ?? {};
      const k = avoid(Object.keys(tim), x => `synth:${param}:${x}`);
      const notes = drillNotes(d);
      let i = Math.floor(rnd() * notes.length);
      const mel = [0, 1, 2, 3].map(() => { const n = notes[i]; i = Math.max(0, Math.min(notes.length - 1, i + pick([-2, -1, 1, 2], rnd))); return n; });
      const synth = param === 'wave' ? { wave: k as 'sine' } : param === 'attack' ? { wave: 'sawtooth' as const, attack: Number(k), cutoff: 2500 } : { wave: 'sawtooth' as const, cutoff: Number(k) };
      const c = choicesOf(tim[k], Object.values(tim), Math.min(nc, Object.keys(tim).length), rnd);
      const ask = param === 'wave' ? 'Quelle forme d\'onde entends-tu ?' : param === 'attack' ? 'Comment le son démarre-t-il ?' : 'Le filtre est…';
      return { type: 'ear', prompt: d.prompt ?? ask, play: mel, playDur: [1, 1, 1, 1], bpm: d.bpm ?? 96, synth, ...c, skill: `synth:${param}:${k}`, gen: true };
    }
    case 'degree': {
      // nom des degrés : en Sol majeur, la dominante est Ré ; Fa♯ est la sensible
      const tonic = pick(d.roots ?? ['C4'], rnd);
      const degs = d.degrees ?? DEGREES;
      const deg = avoid(degs, x => `degre:${x}`);
      const sc = scaleNotes(tonic, 'major');
      const note = sc[DEGREES.indexOf(deg)];
      const key = keyOfTonic(tonic);
      if (d.ask === 'root') {
        const c = choicesOf(`${DEGREE_NAMES[deg]} (${deg})`, degs.map(x => `${DEGREE_NAMES[x]} (${x})`), nc, rnd);
        return { type: 'qcm', prompt: d.prompt ?? `En ${pitchName(tonic)} majeur, ${pitchName(note)} est…`, staff: { clef, notes: [note], key }, play: [tonic, note], ...c, skill: `degre:${deg}`, gen: true };
      }
      const c = choicesOf(pitchName(note), sc.slice(0, 7).map(pitchName), nc, rnd);
      return { type: 'qcm', prompt: d.prompt ?? `En ${pitchName(tonic)} majeur, quelle note est la ${DEGREE_NAMES[deg]} (${deg}) ?`, staff: { clef, notes: [], key }, ...c, skill: `degre:${deg}`, gen: true };
    }
    case 'harmonize': {
      // une mesure de mélodie faite des notes d'un accord : lequel l'accompagne ?
      const tonic = pick(d.roots ?? ['C4'], rnd);
      const degs = d.degrees ?? ['I', 'IV', 'V'];
      const deg = avoid(degs, x => `harmo:${x}`);
      const label = (x: string) => { const ch = degreeChord(tonic, x); return `${pitchName(ch.notes[0])} ${ch.quality === 'm' ? 'mineur' : ch.quality === 'dim' ? 'diminué' : 'majeur'} (${x})`; };
      const tones = degreeChord(tonic, deg).notes;
      // chaque note de l'accord ramenée entre Ré4 et Fa5
      const place = (n: string) => { const p = parseNote(n); let o = 4; if (midi(noteStr(p.letter, p.alter, o)) < midi('D4')) o = 5; return noteStr(p.letter, p.alter, o); };
      const placed = tones.map(place);
      const mel = [placed[0], ...shuffle(placed.slice(1), rnd)];
      mel.push(pick(placed.filter(n => n !== mel[2]), rnd));
      const c = choicesOf(label(deg), degs.map(label), Math.min(nc, degs.length), rnd);
      const key = keyOfTonic(tonic);
      return { type: 'qcm', prompt: d.prompt ?? `En ${pitchName(tonic)} majeur : quel accord va avec cette mesure ?`, staff: { clef, notes: mel, durations: [1, 1, 1, 1], time: [4, 4], key }, play: [...mel, tones.join('+')], playDur: [1, 1, 1, 1, 2], bpm: 96, ...c, skill: `harmo:${deg}`, gen: true };
    }
    case 'read-rhythm':
    case 'rhythm':
    case 'ear-rhythm': {
      const beats = d.beats ?? 4;
      const pattern = makePattern(d, rnd, last);
      if (d.kind === 'rhythm') return { type: 'rhythm', prompt: d.prompt ?? 'Tape ce rythme', bpm: d.bpm ?? 80, pattern, beats, pulse: d.pulse, meter: d.meter, skill: 'rhythm:' + pattern.join(' '), gen: true };
      if (d.kind === 'read-rhythm') {
        // lecture : la mélodie est écrite sur la portée (pas conjoints), on tape son rythme
        const notes = drillNotes(d);
        let i = Math.floor(rnd() * notes.length);
        const mel = pattern.map(x => { if (x < 0) return 'r'; const n = notes[i]; i = Math.max(0, Math.min(notes.length - 1, i + pick([-1, 1, 1, -1, 2, -2, 0], rnd))); return n; });
        return { type: 'rhythm', prompt: d.prompt ?? 'Lis la mesure et tape son rythme', bpm: d.bpm ?? 80, pattern, beats, pulse: d.pulse, meter: d.meter, notes: mel, clef, oneLine: d.oneLine, skill: 'rhythm:' + pattern.join(' '), gen: true };
      }
      // dictée de rythme : on entend un rythme, on choisit sa notation
      const opts = [pattern.join()];
      for (let k = 0; k < 40 && opts.length < Math.min(nc, 3); k++) { const p = makePattern(d, rnd).join(); if (!opts.includes(p)) opts.push(p); }
      const choices = shuffle(opts, rnd);
      const draw = (p: string) => { const ds = p.split(',').map(Number); return staffSvg(ds.map(x => (x < 0 ? 'r' : 'B4')), 'treble', { durations: ds, time: d.meter ?? [beats, 4] }); };
      return { type: 'ear', prompt: d.prompt ?? 'Quel rythme entends-tu ?', play: pattern.map(x => (x < 0 ? 'r' : 'C5')), playDur: pattern.map(Math.abs), bpm: (d.bpm ?? 80) * (d.pulse ?? 1), choices: choices.map(draw), answer: choices.indexOf(pattern.join()), skill: 'dictee:rythme', gen: true };
    }
    case 'ear-melody': {
      // dictée : quelques notes conjointes ou petits sauts, intrus = une note changée
      const notes = drillNotes(d);
      const len = d.length ?? 4;
      let i = Math.floor(rnd() * notes.length);
      const mel: string[] = [];
      for (let k = 0; k < len; k++) { mel.push(notes[i]); i = Math.max(0, Math.min(notes.length - 1, i + pick([-2, -1, 1, 1, 2, -1], rnd))); }
      const opts = [mel.join()];
      for (let k = 0; k < 40 && opts.length < Math.min(nc, 3); k++) {
        const alt = [...mel];
        const j = 1 + Math.floor(rnd() * (len - 1));
        const ni = notes.indexOf(alt[j]) + pick([-2, -1, 1, 2], rnd);
        if (ni < 0 || ni >= notes.length) continue;
        alt[j] = notes[ni];
        if (!opts.includes(alt.join())) opts.push(alt.join());
      }
      const choices = shuffle(opts, rnd);
      return { type: 'ear', prompt: d.prompt ?? 'Quelle mélodie entends-tu ?', play: mel, choices: choices.map(o => staffSvg(o.split(','), clef)), answer: choices.indexOf(mel.join()), skill: 'dictee:melodie', gen: true };
    }
  }
}

/** Rythme aléatoire : des cellules assemblées jusqu'à remplir les mesures, en commençant par une note jouée. */
function makePattern(d: DrillSpec, rnd: Rng, last?: string): number[] {
  const cells = d.cells ?? [[1], [1], [2], [0.5, 0.5]];
  const total = (d.beats ?? 4) * (d.pulse ?? 1) * (d.bars ?? 1);
  const eps = 1e-3; // triolets : 0.3333
  let pattern: number[] = [];
  for (let k = 0; k < 30; k++) {
    pattern = [];
    let sum = 0;
    while (sum < total - eps) {
      const fit = cells.filter(c => sum + c.reduce((a, b) => a + Math.abs(b), 0) <= total + eps);
      if (!fit.length) break;
      const cell = pick(fit, rnd);
      pattern.push(...cell);
      sum += cell.reduce((a, b) => a + Math.abs(b), 0);
    }
    if (Math.abs(sum - total) < eps && pattern[0] > 0 && pattern.join() !== last) break;
  }
  return pattern;
}

/** Série de `count` exercices, en évitant les répétitions immédiates. */
export function drillSeries(d: DrillSpec, rnd: Rng = Math.random, weight?: Weigher): Exercise[] {
  const out: Exercise[] = [];
  let last: string | undefined;
  for (let i = 0; i < d.count; i++) {
    const ex = drillOne(d, rnd, weight, last);
    last = ex.type === 'rhythm' ? ex.pattern.join() : ex.skill;
    out.push(ex);
  }
  return out;
}

/** Exercices d'une leçon : les « drill » sont développés, les séries sont mélangées entre elles. */
export function expandLesson(lesson: Lesson, rnd: Rng = Math.random): Exercise[] {
  const fixed: Exercise[] = [];
  const gen: Exercise[] = [];
  for (const ex of lesson.exercises) {
    if (ex.type === 'drill') gen.push(...drillSeries(ex, rnd));
    else fixed.push(ex);
  }
  if (lesson.mix === false) return [...fixed, ...gen];
  // les exercices écrits à la main (explications, exemples) gardent leur ordre ; la pratique générée suit,
  // et s'intercale quand plus de 3 exercices écrits de la même forme s'enchaîneraient
  const pool = spread(shuffle(gen, rnd));
  const out: Exercise[] = [];
  for (const ex of fixed) {
    const tail = out.slice(-3).map(formOf);
    if (ex.type !== 'info' && tail.length === 3 && tail.every(f => f === formOf(ex))) {
      const i = pool.findIndex(g => formOf(g) !== formOf(ex));
      if (i >= 0) out.push(...pool.splice(i, 1));
    }
    out.push(ex);
  }
  return [...out, ...spread(pool)];
}

/** Forme d'un exercice (QCM de notes, toucher, placer, oreille…) : pour varier les formes au fil de la leçon. */
export const formOf = (ex: Exercise): string => `${ex.type}:${(ex.skill ?? '').split(':')[0]}`;

/** Réordonne pour éviter plus de 3 exercices de la même forme d'affilée (quand c'est possible). */
export function spread(list: Exercise[], max = 3): Exercise[] {
  const rest = [...list];
  const out: Exercise[] = [];
  while (rest.length) {
    const tail = out.slice(-max).map(formOf);
    const stuck = tail.length === max && tail.every(f => f === tail[0]) ? tail[0] : null;
    // forme majoritaire : à placer assez tôt pour pouvoir l'entrecouper jusqu'au bout
    const counts = new Map<string, number>();
    rest.forEach(e => counts.set(formOf(e), (counts.get(formOf(e)) ?? 0) + 1));
    const [top, n] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    let i = 0;
    if (top !== stuck && n > max * (rest.length - n)) i = rest.findIndex(e => formOf(e) === top);
    else if (stuck) i = rest.findIndex(e => formOf(e) !== stuck);
    out.push(...rest.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}

/** Générateur pseudo-aléatoire reproductible (tests). */
export function seeded(seed: number): Rng {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
