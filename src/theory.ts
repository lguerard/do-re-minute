// Théorie musicale de base (logique pure, testée dans tests/unit.mjs) : intervalles, accords, armures.
import { FR_NAMES, midi, parseNote } from './audio.ts';

const LETTERS = 'CDEFGAB';
const NAT: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteStr(letter: string, alter: number, octave: number): string {
  return letter + (alter > 0 ? '#'.repeat(alter) : alter < 0 ? 'b'.repeat(-alter) : '') + octave;
}

/** Note située `steps` degrés diatoniques au-dessus (lettres), avec l'altération qui donne `semis` demi-tons. */
export function above(n: string, steps: number, semis: number): string {
  const p = parseNote(n);
  const li = LETTERS.indexOf(p.letter) + steps;
  const letter = LETTERS[((li % 7) + 7) % 7];
  const octave = p.octave + Math.floor(li / 7);
  const target = midi(n) + semis;
  const nat = 12 * (octave + 1) + NAT[letter];
  return noteStr(letter, target - nat, octave);
}

/** Intervalles : code → [degrés, demi-tons, nom français]. */
export const INTERVALS: Record<string, [number, number, string]> = {
  '2m': [1, 1, 'seconde mineure'], '2M': [1, 2, 'seconde majeure'],
  '3m': [2, 3, 'tierce mineure'], '3M': [2, 4, 'tierce majeure'],
  '4J': [3, 5, 'quarte juste'], '4A': [3, 6, 'quarte augmentée'],
  '5d': [4, 6, 'quinte diminuée'], '5J': [4, 7, 'quinte juste'], '5A': [4, 8, 'quinte augmentée'],
  '6m': [5, 8, 'sixte mineure'], '6M': [5, 9, 'sixte majeure'],
  '7m': [6, 10, 'septième mineure'], '7M': [6, 11, 'septième majeure'],
  '8J': [7, 12, 'octave'],
};
export const NUMBER_NAMES = ['unisson', 'seconde', 'tierce', 'quarte', 'quinte', 'sixte', 'septième', 'octave'];

export function intervalNotes(low: string, code: string): [string, string] {
  const [st, se] = INTERVALS[code];
  return [low, above(low, st, se)];
}

/** Intervalle entre deux notes (b au-dessus de a) : nombre (2..8) et code s'il est connu. */
export function intervalOf(a: string, b: string): { number: number; semis: number; code: string | null } {
  const pa = parseNote(a), pb = parseNote(b);
  const steps = LETTERS.indexOf(pb.letter) + 7 * pb.octave - (LETTERS.indexOf(pa.letter) + 7 * pa.octave);
  const semis = midi(b) - midi(a);
  const code = Object.keys(INTERVALS).find(k => INTERVALS[k][0] === steps && INTERVALS[k][1] === semis) ?? null;
  return { number: steps + 1, semis, code };
}

/** Accords : qualité → intervalles depuis la fondamentale [degrés, demi-tons], nom. */
export const CHORD_TYPES: Record<string, { name: string; parts: [number, number][] }> = {
  M: { name: 'majeur', parts: [[0, 0], [2, 4], [4, 7]] },
  m: { name: 'mineur', parts: [[0, 0], [2, 3], [4, 7]] },
  dim: { name: 'diminué', parts: [[0, 0], [2, 3], [4, 6]] },
  aug: { name: 'augmenté', parts: [[0, 0], [2, 4], [4, 8]] },
  '7': { name: 'de septième (dominante)', parts: [[0, 0], [2, 4], [4, 7], [6, 10]] },
  M7: { name: 'majeur 7', parts: [[0, 0], [2, 4], [4, 7], [6, 11]] },
  m7: { name: 'mineur 7', parts: [[0, 0], [2, 3], [4, 7], [6, 10]] },
  m7b5: { name: 'demi-diminué (m7♭5)', parts: [[0, 0], [2, 3], [4, 6], [6, 10]] },
  // rock : fondamentale + quinte (+ octave), ni majeur ni mineur
  '5': { name: 'power chord (quinte)', parts: [[0, 0], [4, 7], [7, 12]] },
};

export function chordNotes(root: string, quality: string, inversion = 0): string[] {
  const notes = CHORD_TYPES[quality].parts.map(([st, se]) => above(root, st, se));
  for (let i = 0; i < inversion; i++) {
    const low = notes.shift()!;
    const p = parseNote(low);
    notes.push(noteStr(p.letter, p.alter, p.octave + 1));
  }
  return notes;
}

/** Nom français d'une note sans octave : « Fa♯ », « Si♭ ». */
export function pitchName(n: string): string {
  const p = parseNote(n);
  return FR_NAMES[p.letter] + (p.alter > 0 ? '♯'.repeat(p.alter) : p.alter < 0 ? '♭'.repeat(-p.alter) : '');
}

/** Armures : nombre d'altérations (dièses > 0, bémols < 0) → tonique majeure et relative mineure. */
export const MAJOR_KEYS: Record<number, string> = { 0: 'C4', 1: 'G4', 2: 'D4', 3: 'A4', 4: 'E4', 5: 'B4', 6: 'F#4', 7: 'C#4', [-1]: 'F4', [-2]: 'Bb4', [-3]: 'Eb4', [-4]: 'Ab4', [-5]: 'Db4', [-6]: 'Gb4', [-7]: 'Cb4' };

export function keyName(key: number, minor = false): string {
  const tonic = MAJOR_KEYS[key];
  return minor ? `${pitchName(above(tonic, 5, 9))} mineur` : `${pitchName(tonic)} majeur`;
}

/** Gammes : majeure et mineures, à partir d'une tonique. */
export const SCALES: Record<string, { name: string; semis: number[]; steps?: number[] }> = {
  major: { name: 'majeure', semis: [0, 2, 4, 5, 7, 9, 11, 12] },
  minor: { name: 'mineure naturelle', semis: [0, 2, 3, 5, 7, 8, 10, 12] },
  harmonic: { name: 'mineure harmonique', semis: [0, 2, 3, 5, 7, 8, 11, 12] },
  melodic: { name: 'mineure mélodique', semis: [0, 2, 3, 5, 7, 9, 11, 12] },
  // modes (gammes de 7 notes) : dorien, phrygien, lydien, mixolydien
  dorian: { name: 'mode dorien', semis: [0, 2, 3, 5, 7, 9, 10, 12] },
  phrygian: { name: 'mode phrygien', semis: [0, 1, 3, 5, 7, 8, 10, 12] },
  lydian: { name: 'mode lydien', semis: [0, 2, 4, 6, 7, 9, 11, 12] },
  mixolydian: { name: 'mode mixolydien', semis: [0, 2, 4, 5, 7, 9, 10, 12] },
  // gammes à moins de 7 notes : degrés (lettres) donnés à part — 1 2 3 5 6, 1 ♭3 4 5 ♭7, 1 ♭3 4 ♭5 5 ♭7
  pentatonic: { name: 'pentatonique majeure', semis: [0, 2, 4, 7, 9, 12], steps: [0, 1, 2, 4, 5, 7] },
  minorpent: { name: 'pentatonique mineure', semis: [0, 3, 5, 7, 10, 12], steps: [0, 2, 3, 4, 6, 7] },
  blues: { name: 'blues', semis: [0, 3, 5, 6, 7, 10, 12], steps: [0, 2, 3, 4, 4, 6, 7] },
  // Debussy : six notes à un ton d'écart (Do Ré Mi Fa♯ Sol♯ La♯)
  wholetone: { name: 'par tons', semis: [0, 2, 4, 6, 8, 10, 12], steps: [0, 1, 2, 3, 4, 5, 7] },
};

export function scaleNotes(tonic: string, kind: string): string[] {
  const sc = SCALES[kind];
  return sc.semis.map((se, i) => above(tonic, sc.steps?.[i] ?? i, se));
}

/** Toutes les notes naturelles de `low` à `high` inclus. */
export function naturalRange(low: string, high: string): string[] {
  const out: string[] = [];
  const pl = parseNote(low);
  let li = LETTERS.indexOf(pl.letter) + 7 * pl.octave;
  const ph = parseNote(high);
  const hi = LETTERS.indexOf(ph.letter) + 7 * ph.octave;
  for (; li <= hi; li++) out.push(LETTERS[li % 7] + Math.floor(li / 7));
  return out;
}

/** Note naturelle située `k` degrés plus haut (k > 0) ou plus bas (k < 0) : Ré4 + 2 = Fa4. */
export function natStep(n: string, k: number): string {
  const p = parseNote(n);
  const li = LETTERS.indexOf(p.letter) + 7 * p.octave + k;
  return LETTERS[((li % 7) + 7) % 7] + Math.floor(li / 7);
}

/** Autre nom de la même note (enharmonie) avec au plus une altération : Do♯ ↔ Ré♭, Mi ↔ Fa♭. */
export function enharmonic(n: string): string | null {
  const p = parseNote(n);
  for (const k of [1, -1]) {
    const li = LETTERS.indexOf(p.letter) + k;
    const letter = LETTERS[((li % 7) + 7) % 7];
    const octave = p.octave + Math.floor(li / 7);
    const alter = midi(n) - (12 * (octave + 1) + NAT[letter]);
    if (Math.abs(alter) <= 1) return noteStr(letter, alter, octave);
  }
  return null;
}

/** Tonique d'une tonalité (armure `key`), majeure ou relative mineure, ramenée sous le Do5. */
export function keyTonic(key: number, minor = false): string {
  const t = minor ? above(MAJOR_KEYS[key], 5, 9) : MAJOR_KEYS[key];
  const p = parseNote(t);
  return p.octave >= 5 ? noteStr(p.letter, p.alter, p.octave - 1) : t;
}

/** Armure (nombre de dièses ou de bémols) d'une tonique majeure, ex. « G » → 1. */
export function keyOfTonic(tonic: string): number {
  const name = pitchName(tonic);
  const k = Object.keys(MAJOR_KEYS).map(Number).find(k => pitchName(MAJOR_KEYS[k]) === name);
  return k ?? 0;
}

export const DEGREES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Noms des degrés de la gamme majeure. */
export const DEGREE_NAMES: Record<string, string> = { I: 'tonique', II: 'sus-tonique', III: 'médiante', IV: 'sous-dominante', V: 'dominante', VI: 'sus-dominante', VII: 'sensible' };

/** Cadences : une phrase de 4 accords dont les deux derniers font la cadence. */
export const CADENCES: Record<string, { name: string; prog: string[]; idea: string }> = {
  parfaite: { name: 'parfaite', prog: ['I', 'IV', 'V', 'I'], idea: 'V → I : la phrase se termine, comme un point final' },
  plagale: { name: 'plagale', prog: ['I', 'VI', 'IV', 'I'], idea: 'IV → I : fin douce, « Amen »' },
  demi: { name: 'demi-cadence', prog: ['I', 'VI', 'IV', 'V'], idea: 'on s\'arrête sur V : suspendu, comme une virgule ou une question' },
  rompue: { name: 'rompue', prog: ['I', 'IV', 'V', 'VI'], idea: 'V → VI au lieu de V → I : la fin attendue est « trompée »' },
};

/** Accord de trois sons construit sur un degré de la gamme majeure de `tonic` (notes de la gamme). */
export function degreeChord(tonic: string, degree: string): { notes: string[]; quality: string } {
  const i = DEGREES.indexOf(degree);
  const sc = [...scaleNotes(tonic, 'major').slice(0, 7), ...scaleNotes(above(tonic, 7, 12), 'major').slice(0, 7)];
  const notes = [sc[i], sc[i + 2], sc[i + 4]];
  const third = midi(notes[1]) - midi(notes[0]), fifth = midi(notes[2]) - midi(notes[0]);
  return { notes, quality: fifth === 6 ? 'dim' : third === 4 ? 'M' : 'm' };
}

/** Nom anglo-saxon d'une note : « F#4 » → « F♯ ». */
export function letterName(n: string): string {
  const p = parseNote(n);
  return p.letter + (p.alter > 0 ? '♯'.repeat(p.alter) : p.alter < 0 ? '♭'.repeat(-p.alter) : '');
}

const SYMBOL_SUFFIX: Record<string, string> = { M: '', m: 'm', dim: 'dim', aug: '+', '7': '7', M7: 'maj7', m7: 'm7', '5': '5', m7b5: 'm7♭5' };

/** Chiffrage anglo-saxon d'un accord : (« A3 », « m ») → « Am », (« G4 », « 7 ») → « G7 ». */
export function chordSymbol(root: string, quality: string): string {
  return letterName(root) + SYMBOL_SUFFIX[quality];
}

/** Accord de 4 sons (7e) sur un degré de la gamme majeure : Cmaj7, Dm7, Em7, Fmaj7, G7, Am7, Bm7♭5. */
export function degreeSeventh(tonic: string, degree: string): { notes: string[]; quality: string } {
  const i = DEGREES.indexOf(degree);
  const sc = [...scaleNotes(tonic, 'major').slice(0, 7), ...scaleNotes(above(tonic, 7, 12), 'major').slice(0, 7)];
  const notes = [sc[i], sc[i + 2], sc[i + 4], sc[i + 6]];
  const iv = notes.map(n => midi(n) - midi(notes[0]));
  const quality = Object.keys(CHORD_TYPES).find(q => CHORD_TYPES[q].parts.length === 4 && CHORD_TYPES[q].parts.every(([, se], k) => se === iv[k]))!;
  return { notes, quality };
}
