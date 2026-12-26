// Portée SVG dessinée avec les glyphes SMuFL de Bravura (src/glyphs.ts) : clés, têtes, hampes, crochets, silences.
import type { Clef } from './types';
import { parseNote } from './audio.ts';
import { GLYPHS, type GlyphName } from './glyphs.ts';

const LETTER_IDX: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
const step = (n: string) => { const p = parseNote(n); return LETTER_IDX[p.letter] + 7 * p.octave; };
// pas diatonique de la ligne du bas : Mi4 (clé de sol) / Sol2 (clé de fa) / Fa3 (clé d'ut 3e ligne)
const BOTTOM: Record<Clef, number> = { treble: step('E4'), bass: step('G2'), alto: step('F3') };

const BOTTOM_Y = 90;
const SP = 10;
/** échelle des glyphes : 1 interligne SMuFL (250 unités) = SP pixels */
const K = SP / 250;
const Y0 = 22;
const H = 98;
const HEAD_W = GLYPHS.noteheadBlack.w * K;

/** Ordre des dièses et des bémols, positions sur la portée selon la clé. */
const SHARPS: Record<Clef, string[]> = {
  treble: ['F5', 'C5', 'G5', 'D5', 'A4', 'E5', 'B4'],
  bass: ['F3', 'C3', 'G3', 'D3', 'A2', 'E3', 'B2'],
  alto: ['F4', 'C4', 'G4', 'D4', 'A3', 'E4', 'B3'],
};
const FLATS: Record<Clef, string[]> = {
  treble: ['B4', 'E5', 'A4', 'D5', 'G4', 'C5', 'F4'],
  bass: ['B2', 'E3', 'A2', 'D3', 'G2', 'C3', 'F2'],
  alto: ['B3', 'E4', 'A3', 'D4', 'G3', 'C4', 'F3'],
};

export function noteY(n: string, clef: Clef): number {
  return BOTTOM_Y - (step(n) - BOTTOM[clef]) * (SP / 2);
}

/** Glyphe placé avec son origine SMuFL en (x, y). */
function glyph(name: GlyphName, x: number, y: number, cls = 'gl'): string {
  return `<path class="${cls}" d="${GLYPHS[name].d}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${K} ${-K})"/>`;
}

/** Altération de l'armure pour une lettre (+1 dièse, -1 bémol, 0). */
export function keyAlter(letter: string, key = 0): number {
  const order = key > 0 ? 'FCGDAEB' : 'BEADGCF';
  return order.slice(0, Math.abs(key)).includes(letter) ? Math.sign(key) : 0;
}

export interface StaffOpts {
  /** chaque note devient touchable (data-idx, classe .hit) */
  clickable?: boolean;
  /** durées en temps (1 = noire, 2 = blanche, 0.5 = croche…) ; note « r » = silence */
  durations?: number[];
  /** chiffrage de mesure, ex. [3, 4] : barres de mesure ajoutées */
  time?: [number, number];
  /** armure : nombre de dièses (> 0) ou de bémols (< 0) */
  key?: number;
  /** signes par note : nuances (pp, p, mp, mf, f, ff) sous la portée, stacc, accent, tenuto, fermata ; cresc, decresc, slur : de cette note à la dernière */
  marks?: (string | null)[];
  /** barres de reprise au début et à la fin */
  repeat?: boolean;
  /** portée à une ligne (rythme seul, clé de percussion) : les notes sont posées sur la ligne */
  oneLine?: boolean;
  /** un nom écrit sous chaque note (mémo) */
  labels?: string[];
}

const DYN: Record<string, GlyphName> = { p: 'dynamicPiano', m: 'dynamicMezzo', f: 'dynamicForte' };
const ARTIC: Record<string, GlyphName> = { stacc: 'articStaccatoAbove', accent: 'articAccentAbove', tenuto: 'articTenutoAbove' };

/** Nuance (« mf ») écrite avec les lettres Bravura, centrée en x (ou commençant en x). */
function dynamic(mark: string, x: number, y: number, left = false): string {
  const ws = [...mark].map(c => GLYPHS[DYN[c]].w * K * 0.92);
  let cx = left ? x : x - ws.reduce((a, b) => a + b, 0) / 2;
  return [...mark].map((c, i) => { const g = glyph(DYN[c], cx, y, 'head'); cx += ws[i]; return g; }).join('');
}

/** Portée SVG. Si `clickable`, chaque note reçoit un data-idx et la classe .hit. */
export function staffSvg(notes: string[], clef: Clef = 'treble', o: boolean | StaffOpts = false): string {
  const opts: StaffOpts = typeof o === 'boolean' ? { clickable: o } : o;
  const key = opts.key ?? 0;
  const durs = opts.durations;
  const clefGlyph: GlyphName = opts.oneLine ? 'unpitchedPercussionClef1' : clef === 'treble' ? 'gClef' : clef === 'bass' ? 'fClef' : 'cClef';
  // une ligne : toutes les notes sur la ligne du milieu (Si4 en clé de sol)
  if (opts.oneLine) { notes = notes.map(n => (n === 'r' ? n : 'B4')); clef = 'treble'; }
  // la clé de sol s'enroule autour de la ligne du Sol, la clé de fa encadre la ligne du Fa, la clé d'ut est centrée sur le Do
  const clefY = opts.oneLine ? noteY('B4', clef) : clef === 'treble' ? noteY('G4', clef) : clef === 'bass' ? noteY('F3', clef) : noteY('C4', clef);
  let x = 12;
  let head = glyph(clefGlyph, x, clefY, 'clef');
  x += GLYPHS[clefGlyph].w * K + 8;
  (key > 0 ? SHARPS : FLATS)[clef].slice(0, Math.abs(key)).forEach(n => {
    head += glyph(key > 0 ? 'accidentalSharp' : 'accidentalFlat', x, noteY(n, clef), 'acc');
    x += 9;
  });
  if (key) x += 4;
  if (opts.repeat) {
    head += glyph('repeatLeft', x, BOTTOM_Y, 'clef');
    x += GLYPHS.repeatLeft.w * K + 6;
  }
  // chiffrage : chiffres Bravura côte à côte (12/8 = « 1 » + « 2 »), centrés l'un sur l'autre
  if (opts.time) {
    const digits = (n: number) => String(n).split('').map(c => `timeSig${c}` as GlyphName);
    const wOf = (g: GlyphName[]) => g.reduce((a, d) => a + GLYPHS[d].w * K, 0);
    const [top, bot] = opts.time.map(digits);
    const wd = Math.max(wOf(top), wOf(bot));
    const row = (g: GlyphName[], y: number) => { let cx = x - 1 + (wd - wOf(g)) / 2; return g.map(d => { const out = glyph(d, cx, y, 'acc'); cx += GLYPHS[d].w * K; return out; }).join(''); };
    head += row(top, BOTTOM_Y - 3 * SP) + row(bot, BOTTOM_Y - SP);
    x += Math.max(22, wd + 4);
  }
  const left = Math.max(x + 14, 62);
  // espacement : un peu plus large pour les notes longues
  const space = (i: number) => (durs ? 24 + 10 * Math.min(Math.abs(durs[i] ?? 1), 2) : 46);
  const measure = opts.time ? opts.time[0] * (4 / opts.time[1]) : 0;
  const xs: number[] = [];
  const bars: number[] = [];
  let cx = left, beats = 0;
  // place pour une altération devant la note
  const accRoom = (n: string) => { if (n === 'r' || n.includes('+')) return 0; const p = parseNote(n); return p.alter !== keyAlter(p.letter, key) ? 10 : 0; };
  notes.forEach((n, i) => {
    if (durs) cx += accRoom(n);
    xs.push(cx);
    cx += space(i);
    beats += Math.abs(durs?.[i] ?? 0);
    if (measure && Math.abs(beats / measure - Math.round(beats / measure)) < 1e-6 && i < notes.length - 1) { bars.push(cx - 8); cx += 6; }
  });
  let width = Math.max(300, cx + (measure ? 8 : 0));
  if (notes.length > 1 && !durs) {
    // sans rythme : notes réparties sur toute la largeur, comme avant
    const gap = Math.min(46, (300 - left - 24) / (notes.length - 1));
    notes.forEach((_, i) => (xs[i] = left + i * gap));
    width = 300;
  } else if (notes.length === 1 && !durs) xs[0] = (left + width - 8) / 2;
  const lines = (opts.oneLine ? [2] : [0, 1, 2, 3, 4]).map(i => `<line x1="8" x2="${width - 8}" y1="${BOTTOM_Y - i * SP}" y2="${BOTTOM_Y - i * SP}" class="sl"/>`).join('');
  const [bt, bb] = opts.oneLine ? [BOTTOM_Y - 3 * SP, BOTTOM_Y - SP] : [BOTTOM_Y - 4 * SP, BOTTOM_Y];
  const barSvg = bars.map(bx => `<line x1="${bx}" x2="${bx}" y1="${bt}" y2="${bb}" class="bar"/>`).join('')
    + (opts.repeat ? glyph('repeatRight', width - 8 - GLYPHS.repeatRight.w * K, BOTTOM_Y, 'clef')
      : measure ? `<line x1="${width - 12}" x2="${width - 12}" y1="${bt}" y2="${bb}" class="bar"/><line x1="${width - 8.5}" x2="${width - 8.5}" y1="${bt}" y2="${bb}" class="bar end"/>` : '');
  const middle = BOTTOM_Y - 2 * SP;
  const isTriplet = (d: number) => Math.abs(d - 1 / 3) < 0.01;
  let tripletRun = 0;
  // ligatures : croches et doubles croches d'un même temps (noire pointée en 6/8) reliées par une barre
  const beamed: ({ up: boolean; tip: number } | undefined)[] = [];
  let beamSvg = '';
  if (durs) {
    const unit = opts.time?.[1] === 8 ? 1.5 : 1;
    const groups: number[][] = [];
    let pos = 0, cur: number[] = [], win = -1;
    notes.forEach((n, i) => {
      const d = Math.abs(durs[i] ?? 1);
      const w = Math.floor(pos / unit + 1e-6);
      const can = n !== 'r' && !n.includes('+') && d < 1 - 1e-6 && (unit === 1.5 ? d <= 1 + 1e-6 : true);
      if (!can || w !== win) { if (cur.length > 1) groups.push(cur); cur = []; }
      if (can) { cur.push(i); win = w; }
      pos += d;
    });
    if (cur.length > 1) groups.push(cur);
    for (const g of groups) {
      const ys = g.map(i => noteY(notes[i], clef));
      const up = ys.reduce((a, b) => a + b, 0) / ys.length > middle;
      const tip = up ? Math.min(...ys) - 32 : Math.max(...ys) + 32;
      g.forEach(i => (beamed[i] = { up, tip }));
      const sx = (i: number) => (up ? xs[i] - HEAD_W / 2 + HEAD_W - 0.6 : xs[i] - HEAD_W / 2 + 0.6);
      const x1 = sx(g[0]), x2 = sx(g[g.length - 1]);
      const bar = (a: number, b: number, k: number) => { const y = up ? tip + k * 7 : tip - k * 7 - 4; return `<rect x="${a.toFixed(1)}" y="${y.toFixed(1)}" width="${(b - a).toFixed(1)}" height="4.2" class="beam"/>`; };
      beamSvg += bar(x1, x2 + 0.9, 0);
      // 2e barre pour les doubles croches (bout de barre si la double est seule)
      g.forEach((i, k) => {
        if (Math.abs(durs[i]) >= 0.3) return;
        const prev = g[k - 1], next = g[k + 1];
        const pd = prev !== undefined && Math.abs(durs[prev]) < 0.3, nd = next !== undefined && Math.abs(durs[next]) < 0.3;
        if (nd) beamSvg += bar(sx(i), sx(next!) + 0.9, 1);
        else if (!pd) beamSvg += k === 0 ? bar(sx(i), sx(i) + 8, 1) : bar(sx(i) - 8, sx(i) + 0.9, 1);
      });
      if (g.every(i => isTriplet(Math.abs(durs[i])))) {
        const mx = (xs[g[0]] + xs[g[g.length - 1]]) / 2;
        beamSvg += `<text x="${mx.toFixed(1)}" y="${(up ? tip - 4 : tip + 14).toFixed(1)}" class="tri">3</text>`;
      }
    }
  }
  const body = notes.map((n, i) => {
    const x = xs[i];
    const d = durs ? Math.abs(durs[i] ?? 1) : 1;
    const hit = (y: number) => opts.clickable ? `<rect x="${x - 17}" y="${y - 13}" width="34" height="26" rx="8" class="hit" data-idx="${i}" tabindex="0"/>` : '';
    if (n === 'r') {
      tripletRun = 0;
      const rest: GlyphName = d >= 4 ? 'restWhole' : d >= 2 ? 'restHalf' : d >= 1 ? 'restQuarter' : d >= 0.5 ? 'rest8th' : 'rest16th';
      const ry = d >= 4 ? BOTTOM_Y - 3 * SP : middle;
      const dot = [3, 1.5, 0.75].includes(d) ? glyph('augmentationDot', x + 10, middle - SP / 2, 'head') : '';
      return `<g class="n rest" data-n="${i}">${glyph(rest, x - GLYPHS[rest].w * K / 2, ry, 'head')}${dot}</g>`;
    }
    if (n.includes('+')) {
      // accord : têtes superposées (rondes), lignes supplémentaires jusqu'à la note extrême
      const parts = n.split('+');
      const ys = parts.map(q => noteY(q, clef));
      const hw = GLYPHS.noteheadWhole.w * K;
      let led = '';
      const lo = Math.max(...ys), hi = Math.min(...ys);
      for (let ly = BOTTOM_Y + SP; ly <= lo + 1; ly += SP) led += `<line x1="${x - hw / 2 - 4}" x2="${x + hw / 2 + 4}" y1="${ly}" y2="${ly}" class="sl"/>`;
      for (let ly = BOTTOM_Y - 5 * SP; ly >= hi - 1; ly -= SP) led += `<line x1="${x - hw / 2 - 4}" x2="${x + hw / 2 + 4}" y1="${ly}" y2="${ly}" class="sl"/>`;
      // altérations décalées en escalier pour ne pas se chevaucher
      let accs = '', k = 0;
      parts.forEach((q, j) => {
        const pq = parseNote(q);
        const ka = keyAlter(pq.letter, key);
        if (pq.alter === ka) return;
        const an: GlyphName = pq.alter > 0 ? 'accidentalSharp' : pq.alter < 0 ? 'accidentalFlat' : 'accidentalNatural';
        accs += glyph(an, x - hw / 2 - 3 - GLYPHS[an].w * K - (k++ % 2) * 9, ys[j], 'acc');
      });
      return `<g class="n" data-n="${i}">${led}${accs}${ys.map(y => glyph('noteheadWhole', x - hw / 2, y, 'head')).join('')}${hit(lo)}</g>`;
    }
    const p = parseNote(n);
    const y = noteY(n, clef);
    const hx = x - HEAD_W / 2;
    const hname: GlyphName = d >= 4 ? 'noteheadWhole' : d >= 2 ? 'noteheadHalf' : 'noteheadBlack';
    const hw = GLYPHS[hname].w * K;
    let ledgers = '';
    for (let ly = BOTTOM_Y + SP; ly <= y + 1; ly += SP) ledgers += `<line x1="${x - hw / 2 - 4}" x2="${x + hw / 2 + 4}" y1="${ly}" y2="${ly}" class="sl"/>`;
    for (let ly = BOTTOM_Y - 5 * SP; ly >= y - 1; ly -= SP) ledgers += `<line x1="${x - hw / 2 - 4}" x2="${x + hw / 2 + 4}" y1="${ly}" y2="${ly}" class="sl"/>`;
    const ka = keyAlter(p.letter, key);
    const accName: GlyphName | null = p.alter === ka ? null : p.alter > 0 ? 'accidentalSharp' : p.alter < 0 ? 'accidentalFlat' : 'accidentalNatural';
    const acc = accName ? glyph(accName, x - hw / 2 - 3 - GLYPHS[accName].w * K, y, 'acc') : '';
    // hampe en haut à droite sous la 3e ligne, en bas à gauche à partir de la 3e ligne (Si en clé de sol)
    const bm = beamed[i];
    const up = bm ? bm.up : y > middle;
    let stem = '';
    if (d < 4) {
      // une hampe atteint au moins la ligne du milieu pour les notes très hautes ou très basses
      const len = Math.max(35, Math.abs(y - middle));
      const sx = up ? hx + HEAD_W - 0.6 : hx + 0.6;
      const tip = bm ? bm.tip : up ? y - len : y + len;
      stem = `<line x1="${sx}" x2="${sx}" y1="${up ? y - 1.5 : y + 1.5}" y2="${tip}" class="stem"/>`;
      // triolet de croches (⅓ de temps) : crochet de croche, « 3 » au-dessus
      const flag: GlyphName | null = d < 0.3 ? (up ? 'flag16thUp' : 'flag16thDown') : d < 1 ? (up ? 'flag8thUp' : 'flag8thDown') : null;
      if (flag && !bm) stem += glyph(flag, sx - 0.6, tip, 'head');
    }
    // point : dans l'interligne au-dessus si la note est sur une ligne
    const onLine = Math.round((BOTTOM_Y - y) / (SP / 2)) % 2 === 0;
    const dot = [3, 1.5, 0.75].includes(d) ? glyph('augmentationDot', x + hw / 2 + 3, onLine ? y - SP / 2 : y, 'head') : '';
    // « 3 » au-dessus de la 2e note de chaque groupe de triolet
    let tri = '';
    if (isTriplet(d) && !bm) { tripletRun++; if (tripletRun % 3 === 2) tri = `<text x="${x}" y="${Math.min(y, middle) - 40}" class="tri">3</text>`; } else tripletRun = 0;
    // signes : articulation côté tête (à l'opposé de la hampe), point d'orgue au-dessus, nuance sous la portée
    let mk = '';
    const m = opts.marks?.[i];
    if (m && ARTIC[m]) { const g = ARTIC[m]; mk = glyph(g, x - GLYPHS[g].w * K / 2, up || d >= 4 ? y + 12 + (m === 'accent' ? 3 : 0) : y - 9, 'head'); }
    else if (m === 'fermata') mk = glyph('fermataAbove', x - GLYPHS.fermataAbove.w * K / 2, Math.min(y - 8, BOTTOM_Y - 4 * SP - 5), 'head');
    // nuance : décalée à droite de la hampe quand elle descend
    else if (m && /^[mpf]+$/.test(m)) mk = up || d >= 4 ? dynamic(m, x, Math.max(BOTTOM_Y + 21, y + 16)) : dynamic(m, x - 2, BOTTOM_Y + 21, true);
    return `<g class="n" data-n="${i}">${ledgers}${acc}${stem}${glyph(hname, x - hw / 2, y, 'head')}${dot}${tri}${mk}${hit(y)}</g>`;
  }).join('');
  // signes étendus, de la note marquée à la dernière note : soufflets (cresc., decresc.) sous la portée, liaison (legato)
  let spans = '';
  let low = Y0 + H;
  opts.marks?.forEach((m, i) => {
    if (!m || !['cresc', 'decresc', 'slur'].includes(m) || xs[i] === undefined) return;
    const j = notes.length - 1;
    const x1 = xs[i] - 6, x2 = xs[j] + 6;
    if (m === 'slur') {
      const ys = notes.slice(i).map(n => (n === 'r' ? middle : noteY(n.split('+')[0], clef)));
      // toutes les hampes en haut (notes graves) : liaison sous les têtes ; sinon au-dessus, en passant au-dessus des hampes montantes
      const below = ys.every(y => y > middle);
      const ends = ys.map(y => (below ? y + 9 : y > middle ? y - 40 : y - 9));
      const e1 = ends[0], e2 = ends[ends.length - 1];
      const c = below ? Math.max(...ends) + 16 : Math.min(...ends) - 16;
      spans += `<path d="M${xs[i].toFixed(1)} ${e1.toFixed(1)} Q${((xs[i] + xs[j]) / 2).toFixed(1)} ${c.toFixed(1)} ${xs[j].toFixed(1)} ${e2.toFixed(1)}" class="slur"/>`;
      return;
    }
    // sous la portée, sous les têtes et sous les hampes descendantes
    const hy = Math.max(BOTTOM_Y + 24, ...notes.slice(i).map(n => { if (n === 'r') return 0; const y = noteY(n.split('+')[0], clef); return y > middle ? y + 18 : y + Math.max(35, middle - y) + 10; }));
    const [open, shut] = m === 'cresc' ? [x2, x1] : [x1, x2];
    low = Math.max(low, hy + 9);
    spans += `<path d="M${open.toFixed(1)} ${(hy - 6).toFixed(1)} L${shut.toFixed(1)} ${hy.toFixed(1)} L${open.toFixed(1)} ${(hy + 6).toFixed(1)}" class="hairpin"/>`;
  });
  // noms sous les notes (mémo) : une ligne de texte de plus sous la portée
  const labels = opts.labels ? opts.labels.map((t, i) => (t && xs[i] !== undefined ? `<text x="${xs[i].toFixed(1)}" y="${BOTTOM_Y + 42}" class="lab">${t}</text>` : '')).join('') : '';
  return `<svg class="staff" viewBox="0 ${Y0} ${width} ${low - Y0 + (opts.labels ? 18 : 0)}" role="img" aria-label="Portée">${lines}${head}${barSvg}${body}${beamSvg}${spans}${labels}</svg>`;
}

/** Petite icône d'altération (♭ ♮ ♯) en glyphe Bravura, couleur du texte : pour les boutons. */
export function accidentalIcon(alter: number): string {
  const name: GlyphName = alter > 0 ? 'accidentalSharp' : alter < 0 ? 'accidentalFlat' : 'accidentalNatural';
  const w = GLYPHS[name].w;
  return `<svg class="acc-ico" viewBox="-30 -460 ${w + 60} 920" aria-hidden="true"><path d="${GLYPHS[name].d}" transform="scale(1 -1)" fill="currentColor"/></svg>`;
}
