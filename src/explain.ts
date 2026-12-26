// Explications affichées après chaque réponse (juste ou fausse) : calculées à partir de la théorie,
// pour que chaque exercice apprenne quelque chose (où est la note, combien de demi-tons, quelle recette…).
import type { Clef, Exercise } from './types';
import { parseNote } from './audio.ts';
import { keyAlter } from './staff.ts';
import type { FretPos } from './types';
import { CADENCES, CHORD_TYPES, DEGREE_NAMES, DEGREES, INTERVALS, intervalOf, keyName, keyTonic, NUMBER_NAMES, pitchName, SCALES, scaleNotes } from './theory.ts';

const LETTERS = 'CDEFGAB';
const step = (n: string) => { const p = parseNote(n); return LETTERS.indexOf(p.letter) + 7 * p.octave; };
const BOTTOM: Record<Clef, number> = { treble: step('E4'), bass: step('G2'), alto: step('F3') };
const CLEF_NAME: Record<Clef, string> = { treble: 'clé de sol', bass: 'clé de fa', alto: "clé d'ut" };
const ordF = (n: number) => (n === 1 ? '1re' : `${n}e`);
const ordM = (n: number) => (n === 1 ? '1er' : `${n}e`);

/** Position d'une note : « 2e ligne », « 3e interligne », « 1re ligne supplémentaire en dessous »… */
export function notePosition(n: string, clef: Clef = 'treble'): string {
  const k = step(n) - BOTTOM[clef];
  if (k >= 0 && k <= 8) return k % 2 === 0 ? `${ordF(k / 2 + 1)} ligne` : `${ordM((k + 1) / 2)} interligne`;
  if (k === -1) return 'juste sous la portée';
  if (k === 9) return 'juste au-dessus de la portée';
  if (k < 0) { const l = Math.floor(-k / 2); return k % 2 === 0 ? `${ordF(l)} ligne supplémentaire en dessous` : `sous la ${ordF(l)} ligne supplémentaire`; }
  const l = Math.floor((k - 8) / 2);
  return k % 2 === 0 ? `${ordF(l)} ligne supplémentaire au-dessus` : `au-dessus de la ${ordF(l)} ligne supplémentaire`;
}

/** « Mi : 1re ligne (clé de sol) », avec le Do central et le rôle de l'armure. */
export function explainNote(n: string, clef: Clef = 'treble', key = 0): string {
  const p = parseNote(n);
  let s = `${pitchName(n)} : ${notePosition(n, clef)} en ${CLEF_NAME[clef]}`;
  if (p.letter === 'C' && p.octave === 4) s += ' (le Do central)';
  const ka = keyAlter(p.letter, key);
  if (key && ka !== 0) s += p.alter === ka ? `, ${ka > 0 ? 'dièse' : 'bémol'} donné par l'armure` : p.alter === 0 ? `, le bécarre annule le ${ka > 0 ? 'dièse' : 'bémol'} de l'armure` : '';
  return s + '.';
}

/** Noms des notes naturelles parcourues de a à b (inclus) : « Do-Ré-Mi ». */
function walk(a: string, b: string): string {
  const [lo, hi] = step(a) <= step(b) ? [a, b] : [b, a];
  const out: string[] = [];
  for (let k = step(lo); k <= step(hi); k++) out.push(pitchName(LETTERS[k % 7] + '4'));
  return out.join('-');
}

/** « Do → Mi : Do-Ré-Mi = 3 notes, une tierce ; 4 demi-tons : tierce majeure. » */
export function explainInterval(a: string, b: string): string {
  const [lo, hi] = step(a) <= step(b) ? [a, b] : [b, a];
  const iv = intervalOf(lo, hi);
  const name = NUMBER_NAMES[Math.min(iv.number, 8) - 1] ?? `${iv.number}e`;
  const count = iv.number <= 8 ? `${walk(lo, hi)} = ${iv.number} notes, ${name === 'octave' ? 'une octave' : `une ${name}`}` : `${iv.number} notes`;
  const semi = `${iv.semis} demi-ton${iv.semis > 1 ? 's' : ''}`;
  return `${pitchName(a)} → ${pitchName(b)} : ${count} ; ${semi}${iv.code ? ` : ${INTERVALS[iv.code][2]}` : ''}.`;
}

const THIRD = (a: string, b: string) => { const s = intervalOf(a, b).semis; return s === 4 ? 'tierce majeure' : s === 3 ? 'tierce mineure' : `${s} demi-tons`; };

/** Accord rangé en tierces : « Do-Mi tierce majeure + Mi-Sol tierce mineure → accord majeur ». */
export function explainChord(notes: string[], quality?: string): string {
  const names = notes.map(pitchName).join('-');
  if (quality === '5') return `${names} : fondamentale + quinte (+ octave), pas de tierce → ni majeur ni mineur.`;
  const parts = notes.slice(1).map((n, i) => `${pitchName(notes[i])}-${pitchName(n)} ${THIRD(notes[i], n)}`).join(' + ');
  return `${names} : ${parts}${quality && CHORD_TYPES[quality] ? ` → accord ${CHORD_TYPES[quality].name}` : ''}.`;
}

/** Renversement : quelle note est à la basse. */
export function explainInversion(notes: string[], root: string, inv: number): string {
  const role = ['la fondamentale', 'la tierce', 'la quinte'][inv];
  return `Accord de ${pitchName(root)} : la note la plus grave est ${pitchName(notes[0])}, ${role} → ${['état fondamental', '1er renversement', '2e renversement'][inv]}.`;
}

const SHARPS = 'FCGDAEB', FLATS = 'BEADGCF';

/** Armure → tonalité, avec le truc pour la retrouver. */
export function explainKey(key: number, minor = false): string {
  const fr = (l: string, a: string) => pitchName(l + '4') + a;
  let s: string;
  if (key === 0) s = 'Aucune altération : Do majeur (ou La mineur)';
  else if (key > 0) {
    const list = [...SHARPS.slice(0, key)].map(l => fr(l, '♯'));
    s = `${key} dièse${key > 1 ? 's' : ''} (${list.join(', ')}) : dernier dièse ${list[key - 1]} + un demi-ton → ${keyName(key)}`;
  } else {
    const list = [...FLATS.slice(0, -key)].map(l => fr(l, '♭'));
    s = key === -1 ? '1 bémol (Si♭) : Fa majeur (à retenir par cœur)' : `${-key} bémols (${list.join(', ')}) : l'avant-dernier bémol, ${list[-key - 2]}, donne ${keyName(key)}`;
  }
  return minor && key !== 0 ? `${s} ; sa relative mineure est une tierce mineure plus bas : ${keyName(key, true)}.` : `${s}.`;
}

const GAP: Record<number, string> = { 1: '½', 2: 'T', 3: '1½', 4: '2T' };

/** Notes d'une gamme et sa recette de tons (T) et demi-tons (½). */
export function explainScale(tonic: string, kind: string): string {
  const notes = scaleNotes(tonic, kind);
  const recipe = SCALES[kind].semis.slice(1).map((s, i) => GAP[s - SCALES[kind].semis[i]] ?? '?').join(' ');
  return `Gamme ${SCALES[kind].name} de ${pitchName(tonic)} : ${notes.map(pitchName).join(' ')} (${recipe}).`;
}

const FIG: Record<string, string> = { '4': 'ronde', '3': 'blanche pointée', '2': 'blanche', '1.5': 'noire pointée', '1': 'noire', '0.75': 'croche pointée', '0.5': 'croche', '0.25': 'double croche' };
const REST: Record<string, string> = { '4': 'pause', '2': 'demi-pause', '1': 'soupir', '0.5': 'demi-soupir' };
const FRAC: Record<string, string> = { '0.25': '¼', '0.5': '½', '0.75': '¾', '1.5': '1½' };
const frac = (d: number) => (Math.abs(d - 1 / 3) < 0.01 ? '⅓' : Math.abs(d - 2 / 3) < 0.01 ? '⅔' : FRAC[String(d)] ?? String(d));

/** Figures d'un rythme et leur somme : « noire (1) + 2 croches (½ + ½) + soupir (1) = 4 temps ». */
export function explainRhythm(pattern: number[], pulse = 1): string {
  const name = (d: number) => {
    const a = Math.abs(d);
    if (Math.abs(a - 1 / 3) < 0.01) return d < 0 ? 'silence de triolet' : 'croche de triolet';
    if (Math.abs(a - 2 / 3) < 0.01) return 'croche swing longue';
    return (d < 0 ? REST : FIG)[String(a)] ?? `${a} temps`;
  };
  const items = pattern.map(d => `${name(d)} (${frac(Math.abs(d))})`);
  const total = pattern.reduce((a, b) => a + Math.abs(b), 0);
  const beats = Math.round((total / pulse) * 100) / 100;
  return `${items.join(' + ')} = ${beats} ${pulse === 1 ? 'temps' : 'croches'}${pattern.some(d => d < 0) ? ' (on ne tape pas les silences)' : ''}.`;
}

export const noteList = (notes: string[]) => notes.filter(n => n !== 'r').map(n => n.split('+').map(pitchName).join('-')).join(' – ');

/** Accord rangé en tierces à partir des notes (quel que soit le renversement) : [fondamentale, …] et numéro du renversement. */
function rootPosition(notes: string[]): { stacked: string[]; inv: number } {
  for (let r = 0; r < notes.length; r++) {
    const rot = [...notes.slice(r), ...notes.slice(0, r)];
    const ok = rot.slice(1).every((n, i) => { const s = (((intervalOf(rot[i], n).semis % 12) + 12) % 12); return s === 3 || s === 4; });
    if (ok) return { stacked: rot, inv: (notes.length - r) % notes.length };
  }
  return { stacked: notes, inv: 0 };
}

// cordes à vide (MIDI) et noms, comme src/guitar.ts (qui charge data/chords.json, illisible sans Vite)
const OPEN_MIDI = [64, 59, 55, 50, 45, 40];
const STRING_NAMES = ['Mi aigu', 'Si', 'Sol', 'Ré', 'La', 'Mi grave'];
const posMidi = (p: FretPos) => OPEN_MIDI[p.string - 1] + p.fret;
const PC = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
/** « corde de Sol, case 2 : La » */
export function explainFret(p: FretPos): string {
  return `Corde de ${STRING_NAMES[p.string - 1]}${p.fret === 0 ? ' à vide' : `, case ${p.fret}`} : ${PC[posMidi(p) % 12]}${p.fret ? ` (${p.fret} demi-ton${p.fret > 1 ? 's' : ''} au-dessus de la corde à vide)` : ''}.`;
}

/** Qualité d'un accord rangé en tierces (M, m, dim, aug, 7…), si elle est connue. */
function chordQuality(stacked: string[]): string | undefined {
  const iv = stacked.map(n => intervalOf(stacked[0], n).semis);
  return Object.keys(CHORD_TYPES).find(q => CHORD_TYPES[q].parts.length === iv.length && CHORD_TYPES[q].parts.every(([, se], k) => se === iv[k]));
}

/** Explication d'un exercice (sauf si son JSON en donne une) : déduite de sa compétence et de ses notes. */
export function explainExercise(ex: Exercise): string | undefined {
  if (ex.explain) return ex.explain;
  try {
    const [kind, a, b] = (ex.skill ?? '').split(':');
    const staffNotes = ex.type === 'qcm' ? ex.staff?.notes ?? [] : [];
    const clef: Clef = (ex.type === 'qcm' ? ex.staff?.clef : ex.type === 'tapnote' || ex.type === 'place' ? ex.clef : undefined) ?? 'treble';
    const key = ex.type === 'qcm' ? ex.staff?.key ?? 0 : ex.type === 'tapnote' ? ex.key ?? 0 : 0;
    if (ex.type === 'rhythm') return explainRhythm(ex.pattern, ex.pulse ?? 1);
    switch (kind) {
      case 'note': {
        const n = ex.type === 'tapnote' ? ex.notes[ex.answer] : ex.type === 'place' ? ex.answer : ex.type === 'qcm' ? staffNotes[0] : b;
        return explainNote(n, (a as Clef) ?? clef, key);
      }
      case 'letter': return `${explainNote(staffNotes[0], clef, key)} En lettres : A = La, B = Si, C = Do, D = Ré, E = Mi, F = Fa, G = Sol.`;
      case 'interval': { const p = ex.type === 'ear' || ex.type === 'qcm' ? ex.play ?? staffNotes : []; return p.length === 2 ? explainInterval(p[0], p[1]) : undefined; }
      case 'build': return ex.type === 'place' && ex.given ? explainInterval(ex.given[0], ex.answer) : undefined;
      case 'chord': case 'symbol': {
        const notes = ((ex.type === 'qcm' ? staffNotes[0] : ex.type === 'ear' ? ex.play?.[0] : '') ?? '').split('+');
        const { stacked, inv } = rootPosition(notes);
        if (a === 'inv' || a === 'root') return `${explainChord(stacked)} ${explainInversion(notes, stacked[0], inv)}`;
        const base = explainChord(stacked, a);
        return kind === 'symbol' && ex.type === 'qcm' ? `${base.slice(0, -1)} → chiffrage ${ex.choices[ex.answer]} (lettre de la fondamentale + couleur).` : base;
      }
      case 'key': return explainKey(Number(a.replace('m', '')), a.endsWith('m'));
      case 'scale': { const t = (ex.type === 'qcm' ? staffNotes : ex.type === 'ear' ? ex.play : [])?.[0]; return t ? explainScale(t, a) : undefined; }
      case 'scalefix': return ex.type === 'tapnote' ? `${explainScale(ex.notes[0], a)} La note fausse était ${pitchName(ex.notes[ex.answer])}.` : undefined;
      case 'buildscale': return ex.type === 'place' && ex.given ? explainScale(ex.given[0], a) : undefined;
      case 'octave': return ex.type === 'tapnote' ? `Deux ${pitchName(ex.notes[ex.answer])} à une octave d'écart (8 notes, 12 demi-tons) : le plus aigu est le plus haut sur la portée.` : undefined;
      case 'enh': return `${pitchName(staffNotes[0])} et ${ex.type === 'qcm' ? ex.choices[ex.answer] : ''} se jouent sur la même touche du piano : même son, deux noms.`;
      case 'tonality': {
        const k = Number(a.replace('m', '')), minor = a.endsWith('m');
        const acc = [...new Set(staffNotes.filter(n => parseNote(n).alter !== 0).map(pitchName))];
        return `${acc.length ? `Altérations : ${acc.join(', ')}` : 'Aucune altération'} ; la mélodie finit sur ${pitchName(staffNotes[staffNotes.length - 1])} → ${keyName(k, minor)}.`;
      }
      case 'synth': return ex.type === 'ear' ? `${a === 'wave' ? 'Forme d\'onde' : a === 'attack' ? 'Attaque' : 'Filtre'} : ${ex.choices[ex.answer]}.` : undefined;
      case 'cadence': return CADENCES[a] ? `Cadence ${CADENCES[a].name} : ${CADENCES[a].idea}.` : undefined;
      case 'degre': {
        if (!DEGREE_NAMES[a] || ex.type !== 'qcm') return undefined;
        const k = ex.staff?.key ?? 0, sc = scaleNotes(keyTonic(k), 'major');
        return `En ${keyName(k)} : ${DEGREES.map((x, i) => `${x} ${pitchName(sc[i])}`).join(', ')}. Le degré ${a} (${DEGREE_NAMES[a]}) est ${pitchName(sc[DEGREES.indexOf(a)])}.`;
      }
      case 'harmo': return ex.type === 'qcm' ? `${[...new Set(staffNotes.map(pitchName))].join(', ')} sont des notes de l'accord ${ex.choices[ex.answer]}.` : undefined;
      case 'grille': return ex.type === 'ear' ? `${ex.choices[ex.answer]} = ${a.split('-').join(' – ')} (degrés de la gamme).` : undefined;
      case 'dictee':
        if (a === 'rythme' && ex.type === 'ear' && ex.playDur) return explainRhythm(ex.play.map((n, i) => (n === 'r' ? -1 : 1) * ex.playDur![i]));
        if (a === 'note' && ex.type === 'place' && ex.given) return `${explainInterval(ex.given[0], ex.answer)} ${explainNote(ex.answer, clef)}`;
        if ((ex.type === 'ear' || ex.type === 'place') && ex.play) return `La mélodie : ${noteList(ex.play)}.`;
        return undefined;
    }
    // guitare : position sur le manche, notes d'un accord, tablature
    if (ex.type === 'fret') return explainFret(ex.answer);
    if (ex.type === 'qcm' && ex.fretboard?.length) {
      const played = ex.fretboard.filter(p => p.fret >= 0);
      if (played.length === 1) return explainFret(played[0]);
      return `Cordes jouées (du grave à l'aigu) : ${[...played].sort((a, b) => b.string - a.string).map(p => PC[posMidi(p) % 12]).join(', ')}.`;
    }
    if (ex.type === 'qcm' && ex.tab?.length) return ex.tab.map(p => explainFret(p).slice(0, -1)).join(' ; ') + '.';
    // exercices écrits à la main : on explique ce que montre la portée ou ce qu'on entend
    const pitched = (ns: string[]) => ns.filter(n => n !== 'r');
    if (ex.type === 'tapnote') {
      if (ex.work && ex.play) return `La note fausse était ${pitchName(ex.notes[ex.answer])}. Le thème : ${noteList(ex.play)}.`;
      if (/^Touche/.test(ex.prompt)) return explainNote(ex.notes[ex.answer], clef, key);
    }
    if (ex.work && (ex.type === 'qcm' || ex.type === 'ear')) {
      const ns = pitched(ex.play ?? staffNotes);
      return ns.length ? `Le thème : ${noteList(ns)}.` : undefined;
    }
    if (ex.type === 'qcm' && ex.staff) {
      const ns = pitched(staffNotes);
      if (ns.length === 0 && ex.staff.key !== undefined) return explainKey(ex.staff.key);
      if (ns.length === 1 && ns[0].includes('+')) { const { stacked } = rootPosition(ns[0].split('+')); return explainChord(stacked, chordQuality(stacked)); }
      if (ns.length === 1) return explainNote(ns[0], clef, key);
      if (ns.length === 2 && !ns.some(n => n.includes('+'))) return explainInterval(ns[0], ns[1]);
      if (ns.length > 2 && !ns.some(n => n.includes('+'))) return `Les notes : ${noteList(ns)}.`;
    }
    if (ex.type === 'ear' && ex.play) {
      const ns = pitched(ex.play);
      if (ns.length === 2 && !ns.some(n => n.includes('+'))) {
        const up = intervalOf(ns[0], ns[1]).semis;
        return `${explainInterval(ns[0], ns[1])} ${up > 0 ? 'Ça monte : la 2e note est plus aiguë.' : up < 0 ? 'Ça descend : la 2e note est plus grave.' : 'Deux fois la même note.'}`;
      }
      if (ns.length === 1 && ns[0].includes('+')) { const { stacked } = rootPosition(ns[0].split('+')); return explainChord(stacked, chordQuality(stacked)); }
      if (ns.length > 2 && !ns.some(n => n.includes('+'))) return `Les notes jouées : ${noteList(ns)}.`;
    }
  } catch { /* pas d'explication */ }
  return undefined;
}
