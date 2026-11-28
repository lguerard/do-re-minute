// Code ami : la progression résumée dans un texte à partager (pas de serveur).
import type { Friend, Save } from './store';
import { currentStreak, today, weekStart, weekXp } from './store';

const PREFIX = 'DRM1-';

const b64e = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

export function myCode(s: Save): string {
  return PREFIX + b64e(JSON.stringify({
    i: s.id, n: s.name || 'Anonyme', x: s.xp, s: currentStreak(), b: Object.keys(s.badges).length, l: Object.keys(s.done).length, r: Math.max(0, ...Object.values(s.records)), d: today(), w: weekXp(new Date(), s), k: weekStart(),
  }));
}

/** Décode un code ami ; renvoie null s'il est invalide. */
export function parseCode(code: string): Friend | null {
  const m = /DRM1-([A-Za-z0-9_-]+)/.exec(code.trim());
  if (!m) return null;
  try {
    const o = JSON.parse(b64d(m[1])) as Record<string, unknown>;
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);
    const [x, s, b, l] = [num(o.x), num(o.s), num(o.b), num(o.l)];
    if (typeof o.i !== 'string' || typeof o.n !== 'string' || x === null || s === null || b === null || l === null) return null;
    return { id: o.i.slice(0, 16), name: o.n.slice(0, 20) || 'Anonyme', xp: x, streak: s, badges: b, lessons: l, duel: num(o.r) ?? 0, at: typeof o.d === 'string' ? o.d.slice(0, 10) : today(), weekXp: num(o.w) ?? 0, week: typeof o.k === 'string' ? o.k.slice(0, 10) : '' };
  } catch {
    return null;
  }
}
