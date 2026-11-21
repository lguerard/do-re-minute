import type { Clef } from './types';
import { parseNote } from './audio';

const LETTER_IDX: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const step = (n: string) => { const p = parseNote(n); return LETTER_IDX[p.letter] + 7 * p.octave; };
// pas diatonique de la ligne du bas : Mi4 (clé de sol) / Sol2 (clé de fa)
const BOTTOM: Record<Clef, number> = { treble: step('E4'), bass: step('G2') };

const BOTTOM_Y = 90;
const SP = 10;
const Y0 = 22;
const H = 98;

const TREBLE_PATH =
  'M33 102 C33 108 24 109 23 103 C22 98 29 98 30 102 L30 96 C30 70 38 52 38 38 C38 26 33 24 30 30 C27 38 34 60 37 78 ' +
  'C40 92 40 96 33 96 C24 96 20 86 26 80 C32 75 40 80 38 87 C36 92 29 90 30 85';
const BASS_PATH = 'M22 60 C34 58 40 64 40 72 C40 86 30 94 16 100';

export function noteY(n: string, clef: Clef): number {
  return BOTTOM_Y - (step(n) - BOTTOM[clef]) * (SP / 2);
}

/** Portée SVG. Si `clickable`, chaque note reçoit un data-idx et la classe .hit. */
export function staffSvg(notes: string[], clef: Clef = 'treble', clickable = false): string {
  const width = 300;
  const left = 62;
  const gap = notes.length > 1 ? Math.min(46, (width - left - 24) / (notes.length - 1)) : 0;
  const lines = [0, 1, 2, 3, 4].map(i => `<line x1="8" x2="${width - 8}" y1="${BOTTOM_Y - i * SP}" y2="${BOTTOM_Y - i * SP}" class="sl"/>`).join('');
  const clefSvg = clef === 'treble'
    ? `<path d="${TREBLE_PATH}" class="clef"/>`
    : `<path d="${BASS_PATH}" class="clef"/><circle cx="46" cy="55" r="2.6" class="dot"/><circle cx="46" cy="65" r="2.6" class="dot"/>`;
  const body = notes.map((n, i) => {
    const p = parseNote(n);
    const x = notes.length > 1 ? left + i * gap : (left + width - 8) / 2;
    const y = noteY(n, clef);
    let ledgers = '';
    const bottomLine = BOTTOM_Y, topLine = BOTTOM_Y - 4 * SP;
    for (let ly = bottomLine + SP; ly <= y + 1; ly += SP) ledgers += `<line x1="${x - 11}" x2="${x + 11}" y1="${ly}" y2="${ly}" class="sl"/>`;
    for (let ly = topLine - SP; ly >= y - 1; ly -= SP) ledgers += `<line x1="${x - 11}" x2="${x + 11}" y1="${ly}" y2="${ly}" class="sl"/>`;
    const acc = p.alter ? `<text x="${x - 20}" y="${y + 6}" class="acc">${p.alter > 0 ? '♯' : '♭'}</text>` : '';
    const up = y > BOTTOM_Y - 2 * SP;
    const stem = up
      ? `<line x1="${x + 6.5}" x2="${x + 6.5}" y1="${y}" y2="${y - 32}" class="stem"/>`
      : `<line x1="${x - 6.5}" x2="${x - 6.5}" y1="${y}" y2="${y + 32}" class="stem"/>`;
    const hit = clickable ? `<rect x="${x - 17}" y="${y - 13}" width="34" height="26" rx="8" class="hit" data-idx="${i}" tabindex="0"/>` : '';
    return `<g class="n" data-n="${i}">${ledgers}${acc}${stem}<ellipse cx="${x}" cy="${y}" rx="7.5" ry="5.4" transform="rotate(-20 ${x} ${y})" class="head"/>${hit}</g>`;
  }).join('');
  return `<svg class="staff" viewBox="0 ${Y0} ${width} ${H}" role="img" aria-label="Portée">${lines}${clefSvg}${body}</svg>`;
}
