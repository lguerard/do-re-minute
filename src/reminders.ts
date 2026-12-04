// Rappels quotidiens : calcul des prochaines notifications (logique pure, testée sans Android).

/** Nombre de jours programmés d'avance ; la liste est recalculée à chaque ouverture et chaque séance. */
export const REMINDER_DAYS = 14;
/** Identifiants des notifications de rappel : 100, 101… */
export const REMINDER_ID0 = 100;

/** « HH:MM » valide → minutes depuis minuit ; null sinon. */
export function parseTime(t: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(t.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export interface PlannedReminder { id: number; at: Date; title: string; body: string }

const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** Texte du rappel du jour `i` (varié, et qui parle de la série quand il y en a une). */
export function reminderText(i: number, streak: number): { title: string; body: string } {
  if (i === 0 && streak > 0) return { title: `🔥 Ta série de ${plural(streak, 'jour')} t'attend`, body: '5 minutes de musique et elle continue !' };
  const msgs = [
    { title: '🎵 C\'est l\'heure de ta séance', body: 'Ta séance de 5 minutes t\'attend.' },
    { title: '🎶 La croche pressée s\'impatiente', body: 'Quelques notes à lire et c\'est gagné !' },
    { title: '🎼 Une petite lecture de notes ?', body: 'La répétition, c\'est le secret pour lire vite.' },
    { title: '🥁 On garde le rythme ?', body: 'Un exercice, deux minutes, une étoile de plus ✨' },
  ];
  return msgs[i % msgs.length];
}

/**
 * Rappels à programmer : un par jour à l'heure choisie, pendant REMINDER_DAYS jours.
 * Aujourd'hui est sauté si l'heure est passée ou si l'utilisateur a déjà joué aujourd'hui.
 */
export function planReminders(now: Date, time: string, playedToday: boolean, streak: number): PlannedReminder[] {
  const min = parseTime(time);
  if (min === null) return [];
  const out: PlannedReminder[] = [];
  for (let d = 0; d < REMINDER_DAYS; d++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, Math.floor(min / 60), min % 60, 0, 0);
    if (d === 0 && (playedToday || at.getTime() <= now.getTime() + 30_000)) continue;
    // la série est en jeu le jour même ; les jours suivants, message neutre
    const text = reminderText(d === 0 || (d === 1 && playedToday) ? 0 : d, d <= 1 ? streak : 0);
    out.push({ id: REMINDER_ID0 + d, at, ...text });
  }
  return out;
}
