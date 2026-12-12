// Défi du jour : un défi tiré chaque jour dans data/challenges.json.
import type { Challenge } from './types';
import CHALLENGES_JSON from '../data/challenges.json';
import { addXp, daily, load, save, today } from './store';

export const CHALLENGES = CHALLENGES_JSON as Challenge[];
export const CHALLENGE_XP = 20;
export const CHALLENGE_COINS = 5;

export function challengeOf(now = new Date()): Challenge {
  const n = [...today(now)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  return CHALLENGES[n % CHALLENGES.length];
}

export function challengeProgress(now = new Date()): { c: Challenge; value: number; won: boolean } {
  const c = challengeOf(now);
  const d = daily(now);
  return { c, value: Math.min(d[c.stat] ?? 0, c.goal), won: d.won };
}

/** Si le défi vient d'être réussi : bonus d'XP et renvoie le défi (et si l'objectif du jour est atteint grâce au bonus). */
export function checkChallenge(now = new Date()): { c: Challenge; goalReached: boolean } | null {
  const { c, value, won } = challengeProgress(now);
  if (won || value < c.goal) return null;
  daily(now).won = true;
  load().challenges++;
  load().coins += CHALLENGE_COINS;
  save();
  return { c, goalReached: addXp(CHALLENGE_XP, now) };
}
