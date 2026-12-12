// Notation des exercices de rythme : logique pure, testée sans navigateur (tests/unit.mjs).

/** Dates attendues (ms après le 1er temps) des notes jouées ; les silences (durées négatives) ne se tapent pas. */
export function expectedOnsets(pattern: number[], beatMs: number): number[] {
  const out: number[] = [];
  let at = 0;
  for (const d of pattern) { if (d > 0) out.push(at * beatMs); at += Math.abs(d); }
  return out;
}

/** Tolérance (ms) : généreuse, mais jamais plus de la moitié de l'écart le plus court entre deux notes. */
export function tolerance(expected: number[], beatMs: number): number {
  let minGap = Infinity;
  for (let i = 1; i < expected.length; i++) minGap = Math.min(minGap, expected[i] - expected[i - 1]);
  const wide = Math.max(150, 0.25 * beatMs);
  return Math.max(70, Math.min(wide, minGap * 0.48));
}

export type Hit = 'ok' | 'early' | 'late' | 'miss';

export interface RhythmScore {
  /** une case par note attendue */
  hits: Hit[];
  /** écart (ms) de chaque tap retenu, NaN si raté */
  deltas: number[];
  /** taps en trop (pendant un silence, doublés…) */
  extra: number;
  good: number;
  ok: boolean;
}

/** Nombre d'erreurs tolérées : aucune jusqu'à 3 notes, puis environ une sur cinq. */
export function allowedErrors(n: number): number {
  return n < 4 ? 0 : Math.max(1, Math.floor(n / 5));
}

/**
 * Associe chaque note attendue au tap le plus proche (dans l'ordre, sans réutiliser un tap).
 * `taps` : dates des taps (ms après le 1er temps) déjà corrigées de la latence.
 */
export function scoreTaps(taps: number[], expected: number[], beatMs: number): RhythmScore {
  const tol = tolerance(expected, beatMs);
  const used = new Set<number>();
  const hits: Hit[] = [];
  const deltas: number[] = [];
  let from = 0;
  for (const e of expected) {
    let best = -1, bestD = Infinity;
    for (let j = from; j < taps.length; j++) {
      if (used.has(j)) continue;
      const d = taps[j] - e;
      if (Math.abs(d) < Math.abs(bestD)) { best = j; bestD = d; }
      if (d > tol) break;
    }
    if (best >= 0 && Math.abs(bestD) <= tol) {
      used.add(best);
      from = best + 1;
      deltas.push(bestD);
      // « juste » au centre, « tôt » / « tard » dans la marge mais compté juste
      hits.push(Math.abs(bestD) <= tol * 0.6 ? 'ok' : bestD < 0 ? 'early' : 'late');
    } else {
      hits.push('miss');
      deltas.push(NaN);
    }
  }
  const good = hits.filter(h => h !== 'miss').length;
  const extra = taps.length - used.size;
  const errors = expected.length - good + extra;
  return { hits, deltas, extra, good, ok: good > 0 && errors <= allowedErrors(expected.length) };
}

/** Décalage de calibrage : médiane des écarts entre taps et clics (ms), bornée. */
export function calibrationOffset(deltas: number[]): number {
  const d = deltas.filter(x => Number.isFinite(x)).sort((a, b) => a - b);
  if (d.length < 3) return 0;
  const med = d.length % 2 ? d[(d.length - 1) / 2] : (d[d.length / 2 - 1] + d[d.length / 2]) / 2;
  return Math.round(Math.max(-100, Math.min(400, med)));
}
