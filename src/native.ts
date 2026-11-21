// Fonctions natives (Capacitor) : vibrations et rappel quotidien. Sans effet sur le web si indisponibles.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';
import { App } from '@capacitor/app';
import { handleBack } from './nav';

export const isNative = (): boolean => { try { return Capacitor.isNativePlatform(); } catch { return false; } };

export function buzz(kind: 'ok' | 'ko' | 'tap' | 'win'): void {
  try {
    if (isNative()) {
      if (kind === 'tap') void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
      else void Haptics.notification({ type: kind === 'ko' ? NotificationType.Error : NotificationType.Success }).catch(() => {});
    } else if (kind === 'ko') navigator.vibrate?.(60);
  } catch { /* ignoré */ }
}

const REMINDER_ID = 1;
const MESSAGES = ['Ta séance de 5 min t\'attend 🎵', 'La croche pressée s\'impatiente ! 🎶', 'Ta série 🔥 compte sur toi aujourd\'hui !'];

/** Programme (ou annule si hour < 0) le rappel quotidien. Renvoie false si refusé. */
export async function setReminder(hour: number): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
    if (hour < 0) return true;
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display !== 'granted') return false;
    await LocalNotifications.schedule({
      notifications: [{
        id: REMINDER_ID,
        title: 'Do Ré Minute',
        body: MESSAGES[new Date().getDate() % MESSAGES.length],
        schedule: { on: { hour, minute: 0 }, allowWhileIdle: true },
        isExactNotification: false,
      }],
    });
    return true;
  } catch {
    return false;
  }
}

/** Bouton retour Android : quitte la séance ou l'onglet, puis l'appli. */
export function initBackButton(): void {
  if (!isNative()) return;
  try {
    void App.addListener('backButton', () => { if (!handleBack()) void App.exitApp(); });
  } catch { /* ignoré */ }
}
