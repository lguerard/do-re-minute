// Tous les sons sont synthétisés avec Web Audio : aucun fichier audio.
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const FR_NAMES: Record<string, string> = { C: 'Do', D: 'Ré', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

export interface ParsedNote { letter: string; alter: number; octave: number }

export function parseNote(n: string): ParsedNote {
  const m = /^([A-G])(#|b)?(\d)$/.exec(n);
  if (!m) throw new Error('Note invalide : ' + n);
  return { letter: m[1], alter: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, octave: Number(m[3]) };
}

export function midi(n: string): number {
  const p = parseNote(n);
  return 12 * (p.octave + 1) + LETTERS[p.letter] + p.alter;
}

export function freq(n: string): number {
  return 440 * Math.pow(2, (midi(n) - 69) / 12);
}

export function frName(n: string): string {
  const p = parseNote(n);
  return FR_NAMES[p.letter] + (p.alter === 1 ? '♯' : p.alter === -1 ? '♭' : '');
}

/** Timbre de synthé : forme d'onde, attaque et filtre (unité électro : synthèse). */
export interface Timbre { wave?: OscillatorType; attack?: number; cutoff?: number }

export function tone(f: number, start: number, dur: number, vol = 0.25, type: OscillatorType = 'triangle', attack = 0.015, cutoff = 0): void {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  const t = c.currentTime + start;
  g.gain.setValueAtTime(0.0001, t);
  // attaque lente : le son « gonfle » ; on tient le niveau jusqu'à la fin de la note
  const a = Math.min(attack, dur * 0.8);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  if (a > 0.05) g.gain.setValueAtTime(vol, t + Math.max(a, dur * 0.85));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  // filtre passe-bas : son plus sombre (cutoff en Hz)
  if (cutoff > 0) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff; o.connect(fl).connect(g).connect(c.destination); }
  else o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Joue des notes l'une après l'autre. */
export function playNotes(notes: string[], step = 0.6, tb?: Timbre): void {
  // « C4+E4+G4 » : notes jouées ensemble (accord)
  const k = tb?.wave === 'square' || tb?.wave === 'sawtooth' ? 0.5 : 1;
  notes.forEach((n, i) => n.split('+').forEach(q => tone(freq(q), i * step, n.includes('+') ? Math.max(step, 1.2) * 0.9 : step * 0.9, (n.includes('+') ? 0.14 : 0.25) * k, tb?.wave, tb?.attack, tb?.cutoff)));
}

/** Clic de métronome, éventuellement programmé `at` secondes plus tard (horloge audio précise). */
export function click(accent = false, at = 0, vol = 0.3): void {
  tone(accent ? 1500 : 1000, at, 0.05, vol, 'square');
}

/** Latence de sortie audio (ms) : grande sur Android et en Bluetooth. 0 si inconnue. */
export function audioLatencyMs(): number {
  const c = ac();
  if (!c) return 0;
  const out = (c as AudioContext & { outputLatency?: number }).outputLatency ?? 0;
  return Math.round(((out || 0) + (c.baseLatency || 0)) * 1000);
}

/** Joue un rythme (durées en temps, négatif = silence) sur une note, à partir de `at` secondes. */
export function playRhythm(pattern: number[], bpm: number, note = 'C5', at = 0): number {
  const beat = 60 / bpm;
  let t = at;
  for (const d of pattern) {
    if (d > 0) tone(freq(note), t, Math.max(0.08, Math.min(d * beat * 0.85, 1.2)), 0.3);
    t += Math.abs(d) * beat;
  }
  return t;
}

/** Mélodie avec durées (en temps) ; « r » = silence. */
export function playMelody(notes: string[], durations: number[], bpm = 100, at = 0, tb?: Timbre): number {
  const beat = 60 / bpm;
  let t = at;
  const k = tb?.wave === 'square' || tb?.wave === 'sawtooth' ? 0.5 : 1;
  notes.forEach((n, i) => {
    const d = Math.abs(durations[i] ?? 1);
    if (n !== 'r') n.split('+').forEach(q => tone(freq(q), t, Math.max(0.1, d * beat * 0.9), (n.includes('+') ? 0.14 : 0.25) * k, tb?.wave, tb?.attack, tb?.cutoff));
    t += d * beat;
  });
  return t;
}

export function sfx(kind: 'ok' | 'ko' | 'win'): void {
  if (kind === 'ok') { tone(660, 0, 0.12); tone(880, 0.1, 0.18); }
  else if (kind === 'ko') { tone(220, 0, 0.2, 0.25, 'sawtooth'); tone(165, 0.15, 0.3, 0.25, 'sawtooth'); }
  else [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.12, 0.3));
}

/** Son de bonne réponse selon le combo : plus le combo est long, plus c'est aigu et festif. */
export function comboSfx(combo: number): void {
  if (combo < 3) return sfx('ok');
  // montée d'un demi-ton par bonne réponse, plafonnée à une octave
  const up = Math.pow(2, Math.min(combo - 3, 12) / 12);
  const base = 660 * up;
  if (combo < 5) { tone(base, 0, 0.1); tone(base * 1.25, 0.08, 0.1); tone(base * 1.5, 0.16, 0.2); }
  else if (combo < 10) [1, 1.25, 1.5, 2].forEach((r, i) => tone(base * r, i * 0.07, 0.18, 0.22));
  else {
    // fanfare : accord majeur en carré + petite cloche
    [1, 1.25, 1.5].forEach(r => tone(base * r, 0, 0.35, 0.12, 'square'));
    tone(base * 2, 0.12, 0.4, 0.2);
    tone(base * 3, 0.24, 0.5, 0.1, 'sine');
  }
}

export function unlockAudio(): void { ac(); }

/** Corde pincée (approximation) : notes MIDI jouées l'une après l'autre. */
export function pluck(midis: number[], step = 0.45): void {
  midis.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12);
    tone(f, i * step, 1.1, 0.22, 'triangle');
    tone(f * 2, i * step, 0.5, 0.05, 'sawtooth');
  });
}

/** Lame de xylophone / glockenspiel synthétisée avec Web Audio (harmonique brillante + décroissance douce). */
export function playGlock(f: number, start = 0, dur = 0.65, vol = 0.19): void {
  const c = ac();
  if (!c) return;
  try {
    const t = c.currentTime + start;
    const fund = c.createOscillator();
    const ping = c.createOscillator();
    const g = c.createGain();
    const gPing = c.createGain();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(f * 2, t);
    ping.type = 'sine';
    ping.frequency.setValueAtTime(f * 3.98, t);
    gPing.gain.setValueAtTime(0.14, t);
    gPing.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    fund.connect(g);
    ping.connect(gPing);
    gPing.connect(g);
    g.connect(c.destination);
    fund.start(t);
    ping.start(t);
    fund.stop(t + dur + 0.03);
    ping.stop(t + 0.15);
  } catch { /* audio indisponible */ }
}
