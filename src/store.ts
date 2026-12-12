// Progression dans localStorage ; toutes les lectures/écritures sont protégées.
export const MAX_HEARTS = 5;
export const HEART_REGEN_MS = 10 * 60 * 1000;
const KEY = 'doreminute.save.v1';

export const DAILY_GOAL = 30;

export interface Friend {
  id: string;
  name: string;
  xp: number;
  streak: number;
  badges: number;
  lessons: number;
  /** meilleur score en duel de vitesse */
  duel?: number;
  /** date (AAAA-MM-JJ) du code reçu */
  at: string;
  /** XP de la semaine au moment du code, et lundi de cette semaine */
  weekXp?: number;
  week?: string;
}

export interface Stats {
  answers: number;
  correct: number;
  perfect: number;
  rhythm: number;
}

export interface Daily {
  day: string;
  lessons: number;
  perfect: number;
  maxCombo: number;
  rhythm: number;
  correct: number;
  xp: number;
  /** questions répondues en Entraînement */
  practiced: number;
  /** défi du jour réussi */
  won: boolean;
}

export const freshDaily = (day: string): Daily => ({ day, lessons: 0, perfect: 0, maxCombo: 0, rhythm: 0, correct: 0, xp: 0, practiced: 0, won: false });

/** Exercice à réviser (boîtes de Leitner). */
export interface ReviewItem { lesson: string; idx: number; box: number; due: string }

export interface Save {
  xp: number;
  streak: number;
  bestStreak: number;
  lastDay: string;
  hearts: number;
  heartsAt: number;
  done: Record<string, number>;
  /** XP gagnés par jour (AAAA-MM-JJ) */
  history: Record<string, number>;
  /** badge → date de déblocage */
  badges: Record<string, string>;
  stats: Stats;
  /** jours où l'objectif quotidien a été atteint */
  goalDays: number;
  id: string;
  name: string;
  friends: Friend[];
  daily: Daily;
  /** ancienne heure du rappel (-1 : désactivé), remplacée par reminderAt */
  reminder: number;
  /** heure du rappel quotidien « HH:MM » ('' : désactivé) */
  reminderAt: string;
  /** record (notes justes) par duel */
  records: Record<string, number>;
  /** exercices ratés à revoir, clé « leçon#index » */
  review: Record<string, ReviewItem>;
  /** séances de révision terminées */
  reviews: number;
  /** monnaie de la boutique (♪ croches) */
  coins: number;
  owned: string[];
  hat: string;
  color: string;
  /** gels de série 🧊 en réserve */
  freezes: number;
  /** nombre de défis du jour réussis */
  challenges: number;
  /** coffre de la semaine : semaine (lundi AAAA-MM-JJ) et nombre de paliers déjà ouverts */
  chest: { week: string; opened: number };
  /** coffres ouverts au total */
  chests: number;
  /** apparence : clair, sombre ou comme le système */
  theme: 'auto' | 'light' | 'dark';
  /** couleur de l'appli (id d'un article « accent » de la boutique, '' = vert) */
  accent: string;
  /** double XP actif jusqu'à cette date (ms) */
  boostUntil: number;
  /** calibrage du rythme : retard moyen (ms) des taps par rapport aux clics entendus */
  rhythmOffset: number;
  /** tutoriel du rythme déjà vu */
  rhythmTuto: boolean;
  /** statistiques par compétence (note, intervalle, accord…) : entraînement ciblé */
  skills: Record<string, SkillStat>;
  /** questions répondues en mode Entraînement */
  practiced: number;
  /** mini-boss de fin d'unité battus */
  bosses: number;
  /** « série parfaite » de l'Entraînement : record de bonnes réponses d'affilée par notion */
  series: Record<string, number>;
  /** quête d'équipe de la semaine déjà récompensée (lundi de la semaine) */
  questWeek: string;
}

/** Suivi d'une compétence : essais, réussites, temps moyen (ms) des bonnes réponses, série en cours. */
export interface SkillStat { n: number; ok: number; ms: number; run: number; day: string }

const rid = () => Math.random().toString(36).slice(2, 10);

const fresh = (): Save => ({
  xp: 0, streak: 0, bestStreak: 0, lastDay: '', hearts: MAX_HEARTS, heartsAt: Date.now(), done: {},
  history: {}, badges: {}, stats: { answers: 0, correct: 0, perfect: 0, rhythm: 0 }, goalDays: 0,
  id: rid(), name: '', friends: [], daily: freshDaily(''), challenges: 0, reminder: -1, reminderAt: '', records: {}, review: {}, reviews: 0, coins: 0, owned: [], hat: '', color: '', freezes: 0,
  chest: { week: '', opened: 0 }, chests: 0, theme: 'auto', accent: '', boostUntil: 0, rhythmOffset: 0, rhythmTuto: false, skills: {}, practiced: 0, bosses: 0, series: {}, questWeek: '',
});

/** Compteurs du jour, remis à zéro chaque jour. */
export function daily(now = new Date()): Daily {
  const s = load();
  const t = today(now);
  if (s.daily.day !== t) s.daily = freshDaily(t);
  return s.daily;
}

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
    if (raw) {
      const old = JSON.parse(raw) as Partial<Save>;
      s = { ...s, ...old, stats: { ...s.stats, ...old.stats } };
      if (!old.bestStreak) s.bestStreak = s.streak;
      // rappel à l'heure pile des anciennes versions → « HH:00 »
      if (old.reminderAt === undefined && typeof old.reminder === 'number' && old.reminder >= 0) s.reminderAt = `${String(old.reminder).padStart(2, '0')}:00`;
    }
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

/** Jours manqués entre le dernier jour joué et aujourd'hui (0 si joué hier ou aujourd'hui). */
function missedDays(s: Save, now: Date): number {
  if (!s.lastDay) return Infinity;
  const [y, m, d] = s.lastDay.split('-').map(Number);
  const last = new Date(y, m - 1, d);
  const cur = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((cur.getTime() - last.getTime()) / 86400000) - 1);
}

/** Paliers de série récompensés : jours → ♪ croches. */
export const STREAK_REWARDS: Record<number, number> = { 3: 5, 7: 10, 14: 15, 30: 30, 50: 40, 100: 60, 365: 100 };

/**
 * Série de jours : +1 si on a joué hier ; les gels 🧊 couvrent les jours manqués ; sinon remise à 1.
 * Renvoie le palier de série atteint aujourd'hui (0 sinon) ; ses ♪ croches sont déjà créditées.
 */
export function touchStreak(now = new Date()): number {
  const s = load();
  const t = today(now);
  if (s.lastDay === t) return 0;
  const miss = missedDays(s, now);
  if (miss === 0) s.streak++;
  else if (s.streak > 0 && miss <= s.freezes) { s.freezes -= miss; s.streak++; }
  else s.streak = 1;
  s.bestStreak = Math.max(s.bestStreak, s.streak);
  s.lastDay = t;
  const reward = STREAK_REWARDS[s.streak] ?? 0;
  s.coins += reward;
  save();
  return reward ? s.streak : 0;
}

export function currentStreak(now = new Date()): number {
  const s = load();
  return missedDays(s, now) <= s.freezes ? s.streak : 0;
}

/** Gels qui seront consommés à la prochaine séance. */
export function pendingFreezes(now = new Date()): number {
  const s = load();
  const m = missedDays(s, now);
  return m > 0 && m <= s.freezes ? m : 0;
}

export function addCoins(n: number): void { load().coins += n; save(); }

export const BOOST_MS = 15 * 60 * 1000;
export type Effect = 'own' | 'freeze' | 'hearts' | 'boost';

/** Achat en boutique ; renvoie false si pas assez de croches. true (ancien appel) = gel de série. */
export function buy(id: string, price: number, effect: Effect | boolean = 'own', now = Date.now()): boolean {
  const s = load();
  if (s.coins < price) return false;
  const e: Effect = effect === true ? 'freeze' : effect === false ? 'own' : effect;
  s.coins -= price;
  if (e === 'freeze') s.freezes++;
  else if (e === 'hearts') { s.hearts = MAX_HEARTS; s.heartsAt = now; }
  else if (e === 'boost') s.boostUntil = Math.max(now, s.boostUntil) + BOOST_MS;
  else if (!s.owned.includes(id)) s.owned.push(id);
  save();
  return true;
}

/** Double XP en cours ? */
export function boostActive(now = Date.now()): boolean { return load().boostUntil > now; }

export function equip(kind: 'hat' | 'color', id: string): void {
  const s = load();
  s[kind] = s[kind] === id ? '' : id;
  save();
}

export function setAccent(id: string): void { load().accent = id; save(); }
export function setTheme(t: Save['theme']): void { load().theme = t; save(); }
export function setRhythmOffset(ms: number): void { load().rhythmOffset = Math.round(ms); save(); }
export function setRhythmTuto(): void { load().rhythmTuto = true; save(); }

export function todayXp(now = new Date()): number { return load().history[today(now)] ?? 0; }

/** Enregistre une réponse (pour la précision globale). */
export function recordAnswer(ok: boolean, rhythm = false): void {
  const st = load().stats;
  const d = daily();
  st.answers++;
  if (ok) { st.correct++; d.correct++; if (rhythm) { st.rhythm++; d.rhythm++; } }
  save();
}

export function recordCombo(n: number): void {
  const d = daily();
  if (n > d.maxCombo) { d.maxCombo = n; save(); }
}

/** Ajoute des XP ; renvoie true si l'objectif du jour vient d'être atteint. */
export function addXp(xp: number, now = new Date()): boolean {
  const s = load();
  const before = s.history[today(now)] ?? 0;
  s.xp += xp;
  s.history[today(now)] = before + xp;
  const goalReached = before < DAILY_GOAL && before + xp >= DAILY_GOAL;
  if (goalReached) s.goalDays++;
  save();
  return goalReached;
}

/** milestone : palier de série atteint (0 sinon) */
export interface LessonResult { goalReached: boolean; levelUp: boolean; milestone: number }

export function completeLesson(id: string, xp: number, perfect = false, now = new Date()): LessonResult {
  const s = load();
  const before = levelOf(s.xp).level;
  const goalReached = addXp(xp, now);
  s.done[id] = (s.done[id] ?? 0) + 1;
  if (perfect) s.stats.perfect++;
  s.coins += perfect ? 3 : 1;
  const d = daily(now);
  d.lessons++; d.xp += xp; if (perfect) d.perfect++;
  const milestone = touchStreak(now);
  save();
  return { goalReached, levelUp: levelOf(s.xp).level > before, milestone };
}

const LEVEL_NAMES = ['Croche curieuse', 'Noire motivée', 'Blanche assurée', 'Ronde rayonnante', 'Clé de sol', 'Chef·fe d\'orchestre', 'Virtuose'];

/** Niveau n atteint à 25·n·(n−1) XP : 0, 50, 150, 300, 500… */
export function levelOf(xp: number): { level: number; name: string; from: number; to: number } {
  let level = 1;
  while (25 * (level + 1) * level <= xp) level++;
  return { level, name: LEVEL_NAMES[Math.min(level - 1, LEVEL_NAMES.length - 1)], from: 25 * level * (level - 1), to: 25 * (level + 1) * level };
}

/** Intervalles en jours selon la boîte ; au-delà de la dernière, l'exercice est su. */
const REVIEW_DAYS = [1, 3, 7, 14];

function addDays(day: Date, n: number): string { const d = new Date(day); d.setDate(d.getDate() + n); return today(d); }

/** Met à jour la file de révision après une réponse. inReview : réponse donnée pendant une révision. */
export function reviewAnswer(lesson: string, idx: number, ok: boolean, inReview: boolean, now = new Date()): void {
  if (idx < 0) return;
  const s = load();
  const key = `${lesson}#${idx}`;
  const it = s.review[key];
  if (!ok) s.review[key] = { lesson, idx, box: 0, due: addDays(now, 1) };
  else if (it && inReview) {
    it.box++;
    if (it.box >= REVIEW_DAYS.length) delete s.review[key];
    else it.due = addDays(now, REVIEW_DAYS[it.box]);
  }
  save();
}

/** Exercices à réviser aujourd'hui (les plus anciens d'abord). */
export function dueReviews(now = new Date(), max = 10): ReviewItem[] {
  const t = today(now);
  return Object.values(load().review).filter(r => r.due <= t).sort((a, b) => a.due.localeCompare(b.due)).slice(0, max);
}

export function completeReview(xp: number, now = new Date()): LessonResult {
  const s = load();
  const before = levelOf(s.xp).level;
  const goalReached = addXp(xp, now);
  s.reviews++;
  s.coins += 2;
  daily(now).xp += xp;
  const milestone = touchStreak(now);
  save();
  return { goalReached, levelUp: levelOf(s.xp).level > before, milestone };
}

/** Enregistre une « série parfaite » (bonnes réponses d'affilée) ; renvoie true si c'est un record. */
export function recordSeries(id: string, n: number): boolean {
  const s = load();
  const best = s.series[id] ?? 0;
  if (n > best) s.series[id] = n;
  save();
  return n > best;
}

/** Enregistre un score de duel ; renvoie true si c'est un nouveau record. */
export function recordDuel(id: string, score: number): boolean {
  const s = load();
  const best = s.records[id] ?? 0;
  if (score > best) s.records[id] = score;
  save();
  return score > best;
}

export function setReminderTime(t: string): void { load().reminderAt = t; save(); }

export function setName(name: string): void { load().name = name.trim().slice(0, 20); save(); }

export function upsertFriend(f: Friend): 'added' | 'updated' | 'self' {
  const s = load();
  if (f.id === s.id) return 'self';
  const i = s.friends.findIndex(x => x.id === f.id);
  if (i >= 0) s.friends[i] = f; else s.friends.push(f);
  save();
  return i >= 0 ? 'updated' : 'added';
}

export function removeFriend(id: string): void {
  const s = load();
  s.friends = s.friends.filter(f => f.id !== id);
  save();
}

export function unlockBadge(id: string): void { load().badges[id] = today(); save(); }

/** Paliers du coffre de la semaine : XP à atteindre depuis lundi → ♪ croches gagnées. */
export const WEEK_CHEST = [{ xp: 100, coins: 5 }, { xp: 250, coins: 10 }, { xp: 500, coins: 20 }];

/** Lundi de la semaine (AAAA-MM-JJ). */
export function weekStart(now = new Date()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return today(d);
}

/** XP gagnés depuis lundi. */
export function weekXp(now = new Date(), s: Save = load()): number {
  const from = weekStart(now), to = today(now);
  return Object.entries(s.history).filter(([d]) => d >= from && d <= to).reduce((a, [, x]) => a + x, 0);
}

/** Paliers du coffre déjà ouverts cette semaine. */
export function chestOpened(now = new Date()): number {
  const c = load().chest;
  return c.week === weekStart(now) ? c.opened : 0;
}

/** Paliers atteints mais pas encore ouverts cette semaine. */
export function chestReady(now = new Date()): number {
  const reached = WEEK_CHEST.filter(t => weekXp(now) >= t.xp).length;
  return reached - chestOpened(now);
}

/** Ouvre les paliers atteints ; renvoie les ♪ croches gagnées (0 si rien à ouvrir). */
export function openChest(now = new Date()): number {
  const s = load();
  const opened = chestOpened(now);
  const ready = chestReady(now);
  if (ready <= 0) return 0;
  const coins = WEEK_CHEST.slice(opened, opened + ready).reduce((a, t) => a + t.coins, 0);
  s.chest = { week: weekStart(now), opened: opened + ready };
  s.chests += ready;
  s.coins += coins;
  save();
  return coins;
}

/** Enregistre une réponse sur une compétence (temps de réponse en ms). */
export function recordSkill(skill: string, ok: boolean, ms: number, practice = false, now = new Date()): void {
  const s = load();
  const k = s.skills[skill] ?? { n: 0, ok: 0, ms: 0, run: 0, day: '' };
  k.n++;
  if (ok) {
    k.ok++;
    // moyenne glissante du temps de réponse, bornée (une pause ne fausse pas tout)
    const t = Math.min(Math.max(ms, 200), 15000);
    k.ms = k.ms ? Math.round(k.ms * 0.7 + t * 0.3) : Math.round(t);
    k.run++;
  } else k.run = 0;
  k.day = today(now);
  s.skills[skill] = k;
  if (practice) { s.practiced++; const d = daily(now); d.practiced = (d.practiced ?? 0) + 1; }
  save();
}

/** Précision lissée d'une compétence (0..1) ; 0.5 si jamais vue. */
export function skillAccuracy(k?: SkillStat): number {
  return k ? (k.ok + 1) / (k.n + 2) : 0.5;
}

/**
 * Poids de tirage pour l'entraînement : les compétences ratées, lentes ou jamais vues reviennent plus souvent ;
 * une compétence maîtrisée (longue série juste et rapide) devient rare sans disparaître.
 */
export function skillWeight(skill: string, s: Save = load()): number {
  const k = s.skills[skill];
  if (!k) return 2;
  let w = 0.3 + (1 - skillAccuracy(k)) * 4;
  if (k.run === 0) w += 1.5;
  if (k.ms > 4000) w += 0.8; else if (k.ms > 2500) w += 0.4;
  if (k.run >= 5 && k.ms && k.ms < 2000) w *= 0.5;
  return w;
}

/** Compétences suivies dont la clé commence par `prefix`, des plus faibles aux plus solides. */
export function weakest(prefix: string, s: Save = load()): [string, SkillStat][] {
  return Object.entries(s.skills).filter(([k]) => k.startsWith(prefix)).sort((a, b) => skillWeight(b[0], s) - skillWeight(a[0], s));
}

/** Fin d'une séance d'entraînement : XP et série, sans compter de leçon. */
export function completePractice(xp: number, now = new Date()): LessonResult {
  const s = load();
  const before = levelOf(s.xp).level;
  const goalReached = xp > 0 ? addXp(xp, now) : false;
  daily(now).xp += xp;
  const milestone = xp > 0 ? touchStreak(now) : 0;
  save();
  return { goalReached, levelUp: levelOf(s.xp).level > before, milestone };
}

export function recordBoss(): void { load().bosses++; save(); }

/** Quête d'équipe : XP de la semaine de toute la bande (codes amis de cette semaine), objectif selon la taille de l'équipe. */
export const QUEST_COINS = 15;
export function questProgress(now = new Date(), s: Save = load()): { team: number; goal: number; members: number; done: boolean; claimed: boolean } {
  const wk = weekStart(now);
  const mates = s.friends.filter(f => f.week === wk);
  const team = weekXp(now, s) + mates.reduce((a, f) => a + (f.weekXp ?? 0), 0);
  const members = 1 + mates.length;
  const goal = 300 * members;
  return { team, goal, members, done: team >= goal, claimed: s.questWeek === wk };
}

/** Récupère la récompense de la quête d'équipe (une fois par semaine) ; renvoie les ♪ gagnées. */
export function claimQuest(now = new Date()): number {
  const s = load();
  const q = questProgress(now, s);
  if (!q.done || q.claimed || q.members < 2) return 0;
  s.questWeek = weekStart(now);
  s.coins += QUEST_COINS;
  save();
  return QUEST_COINS;
}
