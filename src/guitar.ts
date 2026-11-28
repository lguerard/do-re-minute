// Manche de guitare et tablature en SVG ; hauteur des sons de chaque position.
import type { FretPos } from './types';
import CHORDS_JSON from '../data/chords.json';

/** Formes d'accords (data/chords.json) : nom → positions. */
export const CHORDS: Record<string, FretPos[]> = CHORDS_JSON as Record<string, FretPos[]>;

/** Cordes à vide (MIDI) : 1 = Mi aigu (E4) … 6 = Mi grave (E2). */
const OPEN_MIDI = [64, 59, 55, 50, 45, 40];
export const STRING_NAMES = ['Mi aigu', 'Si', 'Sol', 'Ré', 'La', 'Mi grave'];
const TAB_LETTERS = ['e', 'B', 'G', 'D', 'A', 'E'];

export function posMidi(p: FretPos): number { return OPEN_MIDI[p.string - 1] + p.fret; }

const PITCH_LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
/** Nom anglais de la note d'une position (« C », « F# »…). */
export function posLetter(p: FretPos): string { return PITCH_LETTERS[posMidi(p) % 12]; }

const NUT = 56, FW = 58, SY = 20, SG = 28;
const sy = (s: number) => SY + (s - 1) * SG;
/** abscisse du milieu d'une case (case 0 : avant le sillet) */
const fx = (f: number) => (f === 0 ? NUT - 18 : NUT + (f - 0.5) * FW);

/** Manche vu de face (Mi aigu en haut, comme une tab). Si `clickable`, chaque position reçoit .fhit[data-s][data-f]. */
export function fretboardSvg(dots: FretPos[] = [], frets = 5, clickable = false): string {
  const w = NUT + frets * FW + 8;
  const h = sy(6) + 26;
  const marks = [3, 5, 7, 9].filter(f => f <= frets).map(f => `<circle cx="${fx(f)}" cy="${(sy(3) + sy(4)) / 2}" r="5" class="inlay"/>`).join('');
  const fretLines = Array.from({ length: frets }, (_, i) => `<line x1="${NUT + (i + 1) * FW}" x2="${NUT + (i + 1) * FW}" y1="${sy(1)}" y2="${sy(6)}" class="fl"/>`).join('');
  const nums = Array.from({ length: frets }, (_, i) => `<text x="${fx(i + 1)}" y="${h - 4}" class="fnum">${i + 1}</text>`).join('');
  const strings = [1, 2, 3, 4, 5, 6].map(s => `<line x1="${NUT - 30}" x2="${w - 4}" y1="${sy(s)}" y2="${sy(s)}" class="gs" style="stroke-width:${0.8 + s * 0.35}"/><text x="4" y="${sy(s) + 4}" class="sname">${TAB_LETTERS[s - 1]}</text>`).join('');
  const dotsSvg = dots.map(d => d.fret < 0
    ? `<text x="${fx(0)}" y="${sy(d.string) + 5}" class="mute">×</text>`
    : d.fret === 0
    ? `<circle cx="${fx(0)}" cy="${sy(d.string)}" r="7" class="odot"/>`
    : `<circle cx="${fx(d.fret)}" cy="${sy(d.string)}" r="8" class="fdot"/>`).join('');
  let hits = '';
  if (clickable) for (let s = 1; s <= 6; s++) for (let f = 0; f <= frets; f++)
    hits += `<rect x="${f === 0 ? NUT - 34 : NUT + (f - 1) * FW}" y="${sy(s) - SG / 2}" width="${f === 0 ? 32 : FW}" height="${SG}" rx="6" class="fhit" data-s="${s}" data-f="${f}" tabindex="0" aria-label="Corde ${STRING_NAMES[s - 1]}, ${f === 0 ? 'à vide' : 'case ' + f}"/>`;
  return `<svg class="fretboard" viewBox="0 0 ${w} ${h}" role="img" aria-label="Manche de guitare">${marks}<rect x="${NUT - 3}" y="${sy(1) - 2}" width="6" height="${sy(6) - sy(1) + 4}" class="nut"/>${fretLines}${strings}${nums}${dotsSvg}<g class="mark"></g>${hits}</svg>`;
}

/** Notes MIDI d'un accord, de la corde la plus grave à la plus aiguë (cordes non jouées exclues). */
export function chordMidis(pos: FretPos[]): number[] {
  return pos.filter(p => p.fret >= 0).sort((a, b) => b.string - a.string).map(posMidi);
}

/** Marque une position (bonne ou mauvaise réponse) sur un manche déjà affiché. */
export function markFret(svg: SVGSVGElement, p: FretPos, ok: boolean): void {
  const g = svg.querySelector('.mark');
  if (g) g.insertAdjacentHTML('beforeend', `<circle cx="${fx(p.fret)}" cy="${sy(p.string)}" r="8" class="${ok ? 'fok' : 'fko'}"/>`);
}

/** Tablature : 6 lignes, les numéros de case se lisent de gauche à droite. */
export function tabSvg(notes: FretPos[]): string {
  const w = 300, left = 40;
  const gap = notes.length > 1 ? Math.min(52, (w - left - 30) / (notes.length - 1)) : 0;
  const lines = [1, 2, 3, 4, 5, 6].map(s => `<line x1="24" x2="${w - 8}" y1="${sy(s)}" y2="${sy(s)}" class="sl"/><text x="6" y="${sy(s) + 4}" class="sname">${TAB_LETTERS[s - 1]}</text>`).join('');
  const nums = notes.map((n, i) => {
    const x = notes.length > 1 ? left + 14 + i * gap : (left + w) / 2;
    return `<rect x="${x - 8}" y="${sy(n.string) - 8}" width="16" height="16" class="tbg"/><text x="${x}" y="${sy(n.string) + 5}" class="tnum">${n.fret}</text>`;
  }).join('');
  return `<svg class="tab" viewBox="0 0 ${w} ${sy(6) + 14}" role="img" aria-label="Tablature"><text x="${w - 30}" y="10" class="tlabel">TAB</text>${lines}${nums}</svg>`;
}
