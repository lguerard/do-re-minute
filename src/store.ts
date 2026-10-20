// Progression dans localStorage ; toutes les lectures/écritures sont protégées.
export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 10 * 60 * 1000;
const KEY = 'doreminute.save.v1';

export interface Save {
  xp: number;
  streak: number;
  lastDay: string;
  hearts: number;
  heartsAt: number;
  done: Record<string, number>;
}

const fresh = (): Save => ({ xp: 0, streak: 0, lastDay: '', hearts: MAX_HEARTS, heartsAt: Date.now(), done: {} });

let mem: Save | null = null;

export function today(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function load(): Save {
  if (mem) return mem;
  let s = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) s = { ...s, ...JSON.parse(raw) };
  } catch { /* stockage indisponible : on reste en mémoire */ }
  mem = s;
  regen(s);
  return s;
}

export function save(): void {
  try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* ignoré */ }
}

function regen(s: Save): void {
  if (s.hearts >= MAX_HEARTS) { s.heartsAt = Date.now(); return; }
  const gained = Math.floor((Date.now() - s.heartsAt) / HEART_REGEN_MS);
  if (gained > 0) {
    s.hearts = Math.min(MAX_HEARTS, s.hearts + gained);
    s.heartsAt = s.hearts >= MAX_HEARTS ? Date.now() : s.heartsAt + gained * HEART_REGEN_MS;
  }
}

export function hearts(): number { const s = load(); regen(s); return s.hearts; }

export function loseHeart(): void {
  const s = load();
  if (s.hearts >= MAX_HEARTS) s.heartsAt = Date.now();
  s.hearts = Math.max(0, s.hearts - 1);
  save();
}

/** Série de jours : +1 si on a joué hier, remise à 1 si un jour a été manqué. */
export function touchStreak(now = new Date()): void {
  const s = load();
  const t = today(now);
  if (s.lastDay === t) return;
  const y = new Date(now); y.setDate(y.getDate() - 1);
  s.streak = s.lastDay === today(y) ? s.streak + 1 : 1;
  s.lastDay = t;
  save();
}

export function currentStreak(now = new Date()): number {
  const s = load();
  const y = new Date(now); y.setDate(y.getDate() - 1);
  return s.lastDay === today(now) || s.lastDay === today(y) ? s.streak : 0;
}

export function completeLesson(id: string, xp: number): void {
  const s = load();
  s.xp += xp;
  s.done[id] = (s.done[id] ?? 0) + 1;
  touchStreak();
  save();
}
