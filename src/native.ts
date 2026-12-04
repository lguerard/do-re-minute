// Fonctions natives (Capacitor) : vibrations et rappels quotidiens. Sans effet sur le web si indisponibles.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { handleBack } from './nav';
import { currentStreak, load, today } from './store';
import { planReminders, REMINDER_DAYS, REMINDER_ID0, reminderText } from './reminders';

export const isNative = (): boolean => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

export function buzz(kind: 'ok' | 'ko' | 'tap' | 'win'): void {
  try {
    if (isNative()) {
      if (kind === 'tap') void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      else void Haptics.notification({ type: kind === 'ko' ? NotificationType.Error : NotificationType.Success }).catch(() => {});
    } else if (kind === 'ko') navigator.vibrate?.(60);
  } catch { /* ignoré */ }
}

const CHANNEL = 'rappels';
/** ancien rappel répété (versions ≤ 0.6) */
const OLD_REMINDER_ID = 1;

export type ReminderResult = 'ok' | 'off' | 'denied' | 'unavailable';

/** Annule tous les rappels programmés par l'appli. */
async function cancelAll(): Promise<void> {
  const ids = [OLD_REMINDER_ID, ...Array.from({ length: REMINDER_DAYS }, (_, i) => REMINDER_ID0 + i)];
  await LocalNotifications.cancel({ notifications: ids.map(id => ({ id })) });
}

/**
 * (Re)programme les rappels des prochains jours à l'heure choisie (« HH:MM », '' = désactivé).
 * ask : l'utilisateur vient de régler l'heure → on peut demander les autorisations
 * (notifications, puis « Alarmes et rappels » pour l'heure exacte). Sinon, on reprogramme en silence.
 */
export async function syncReminders(ask = false): Promise<ReminderResult> {
  if (!isNative()) return 'unavailable';
  try {
    const s = load();
    await cancelAll();
    if (!s.reminderAt) return 'off';
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted' && ask) perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 'denied';
    // heure exacte (Android 12+) : sinon Android peut décaler le rappel de plusieurs minutes
    let exact = (await LocalNotifications.checkExactNotificationSetting().catch(() => ({ exact_alarm: 'granted' }))).exact_alarm === 'granted';
    if (!exact && ask) exact = (await LocalNotifications.changeExactNotificationSetting().catch(() => ({ exact_alarm: 'denied' }))).exact_alarm === 'granted';
    await LocalNotifications.createChannel({ id: CHANNEL, name: 'Rappels quotidiens', description: 'Ta séance de musique du jour', importance: 4, visibility: 1, vibration: true }).catch(() => {});
    const plan = planReminders(new Date(), s.reminderAt, s.lastDay === today(), currentStreak());
    if (plan.length) await LocalNotifications.schedule({
      notifications: plan.map(p => ({
        id: p.id, title: p.title, body: p.body, channelId: CHANNEL, autoCancel: true,
        schedule: { at: p.at, allowWhileIdle: true },
        isExactNotification: exact,
      })),
    });
    return 'ok';
  } catch {
    return 'denied';
  }
}

/** Notification de test, quelques secondes plus tard. */
export async function testReminder(): Promise<ReminderResult> {
  if (!isNative()) return 'unavailable';
  try {
    let perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return 'denied';
    await LocalNotifications.createChannel({ id: CHANNEL, name: 'Rappels quotidiens', description: 'Ta séance de musique du jour', importance: 4, visibility: 1, vibration: true }).catch(() => {});
    const t = reminderText(1, 0);
    await LocalNotifications.schedule({ notifications: [{ id: REMINDER_ID0 + REMINDER_DAYS, title: t.title, body: t.body, channelId: CHANNEL, schedule: { at: new Date(Date.now() + 5000), allowWhileIdle: true }, isExactNotification: false }] });
    return 'ok';
  } catch {
    return 'denied';
  }
}

/** Bouton retour Android : quitte la séance ou l'onglet, puis l'appli. */
export function initBackButton(): void {
  if (!isNative()) return;
  try {
    void App.addListener('backButton', () => { if (!handleBack()) void App.exitApp(); });
  } catch { /* ignoré */ }
}
