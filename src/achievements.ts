// Succès : définis dans data/badges.json, évalués sur la sauvegarde.
import type { Badge } from './types';
import BADGES_JSON from '../data/badges.json';
import { LESSONS } from './lessons';
import { levelOf, load, unlockBadge, type Save } from './store';

export const BADGES: Badge[] = BADGES_JSON as Badge[];

/** Valeur actuelle de la statistique d'un badge. */
export function statValue(stat: string, s: Save = load()): number {
  if (stat.startsWith('unit:')) {
    const unit = LESSONS.filter(l => l.unit.startsWith(stat.slice(5)));
    return unit.length > 0 && unit.every(l => s.done[l.id]) ? 1 : 0;
  }
  switch (stat) {
    case 'lessons': return Object.keys(s.done).length;
    case 'perfect': return s.stats.perfect;
    case 'bestStreak': return s.bestStreak;
    case 'xp': return s.xp;
    case 'goalDays': return s.goalDays;
    case 'rhythm': return s.stats.rhythm;
    case 'correct': return s.stats.correct;
    case 'friends': return s.friends.length;
    case 'level': return levelOf(s.xp).level;
    case 'challenges': return s.challenges;
    case 'chests': return s.chests;
    case 'reviews': return s.reviews;
    case 'practiced': return s.practiced;
    case 'boss': return s.bosses;
    case 'series': return Math.max(0, ...Object.values(s.series ?? {}));
    case 'duelBest': return Math.max(0, ...Object.values(s.records));
    default: return 0;
  }
}

/** Débloque les badges nouvellement mérités et les renvoie. */
export function checkBadges(): Badge[] {
  const s = load();
  const fresh = BADGES.filter(b => !s.badges[b.id] && statValue(b.stat, s) >= b.min);
  fresh.forEach(b => unlockBadge(b.id));
  return fresh;
}
