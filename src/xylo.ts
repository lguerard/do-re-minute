// Palette laquée et géométrie du xylophone (7 notes de la gamme de Do).
export interface XyloBar {
  name: string;
  letter: string;
  code: string;
  freq: number;
  color: string;
  height: number;
}

export const XYLO_SCALE: XyloBar[] = [
  { name: 'Do', letter: 'C', code: 'C4', freq: 261.63, color: '#d9383a', height: 148 },
  { name: 'Ré', letter: 'D', code: 'D4', freq: 293.66, color: '#e0651d', height: 141 },
  { name: 'Mi', letter: 'E', code: 'E4', freq: 329.63, color: '#d48d0d', height: 134 },
  { name: 'Fa', letter: 'F', code: 'F4', freq: 349.23, color: '#1c8a62', height: 127 },
  { name: 'Sol', letter: 'G', code: 'G4', freq: 392.00, color: '#215bb5', height: 120 },
  { name: 'La', letter: 'A', code: 'A4', freq: 440.00, color: '#5843b5', height: 113 },
  { name: 'Si', letter: 'B', code: 'B4', freq: 493.88, color: '#9c3691', height: 106 },
];

const BAR_MAP: Record<string, number> = {
  do: 0, c: 0,
  re: 1, ré: 1, d: 1,
  mi: 2, e: 2,
  fa: 3, f: 3,
  sol: 4, g: 4,
  la: 5, a: 5,
  si: 6, b: 6,
};

/** Associe un nom de note (« Mi », « Fa♯ », « Ré♭ », « G ») à sa lame (0–6), sinon null. */
export function noteBarIndex(label: string): number | null {
  const s = label.trim().toLowerCase();
  if (!s || s.includes('<') || s.includes(' ')) return null;
  const clean = s.replace(/[\d♯♭#b]+$/g, '');
  const idx = BAR_MAP[clean];
  return idx !== undefined ? idx : null;
}

export interface XyloSong {
  id: string;
  title: string;
  seq: number[];
}

export const XYLO_SONGS: XyloSong[] = [
  { id: 'clair', title: 'Au clair de la lune', seq: [0, 0, 0, 1, 2, 1] },
  { id: 'frere', title: 'Frère Jacques', seq: [0, 1, 2, 0, 0, 1, 2, 0] },
  { id: 'gamme', title: 'Gamme de Do', seq: [0, 1, 2, 3, 4, 5, 6] },
];
