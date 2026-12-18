// Apparence : clair / sombre / système, et couleur de l'appli (boutique) ou Material You (Android 12+).
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SHOP } from './mascot';
import { load } from './store';

/** Couleurs dynamiques du téléphone : plugin natif android/app/…/DynamicColorPlugin.java */
interface Palette { primary: string; dark: string }
interface DynamicColorPlugin { get(): Promise<{ available: boolean; light?: Palette; dark?: Palette }> }
const DynamicColor = registerPlugin<DynamicColorPlugin>('DynamicColor');

let you: { light: Palette; dark: Palette } | null = null;

/** Material You disponible (appli Android, Android 12+). */
export function youAvailable(): boolean { return you !== null; }

const DEFAULT: [string, string] = ['#d49b1a', '#9c6e0a'];
const DEFAULT_DARK: [string, string] = ['#ebb83a', '#b58415'];
const media = (): MediaQueryList | null => { try { return window.matchMedia('(prefers-color-scheme: dark)'); } catch { return null; } };

export function isDark(): boolean {
  const t = load().theme;
  return t === 'dark' || (t === 'auto' && Boolean(media()?.matches));
}

/** Applique le thème et la couleur choisis à toute l'appli. */
export function applyTheme(): void {
  const s = load();
  const dark = isDark();
  const root = document.documentElement;
  root.dataset.theme = dark ? 'dark' : 'light';
  const item = SHOP.find(i => i.kind === 'accent' && i.id === s.accent);
  let [main, shadow] = item?.accent ?? (dark ? DEFAULT_DARK : DEFAULT);
  if (dark && s.accent === 'vert') [main, shadow] = DEFAULT_DARK;
  if (s.accent === 'you' && you) ({ primary: main, dark: shadow } = dark ? you.dark : you.light);
  root.style.setProperty('--accent', main);
  root.style.setProperty('--accent-d', shadow);
  root.style.setProperty('--on-accent', item?.darkText || (!item && s.accent !== 'you') || s.accent === 'vert' ? '#1d1507' : '#fff');
  const bg = dark ? '#1d1714' : '#efe7d8';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', bg);
  if (Capacitor.isNativePlatform()) void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {});
}

/** Au démarrage : couleurs Material You (si le téléphone les fournit), suivi du thème du système. */
export async function initTheme(): Promise<void> {
  applyTheme();
  media()?.addEventListener?.('change', () => { if (load().theme === 'auto') applyTheme(); });
  if (Capacitor.getPlatform() !== 'android') return;
  try {
    const r = await DynamicColor.get();
    if (r.available && r.light && r.dark) { you = { light: r.light, dark: r.dark }; applyTheme(); }
  } catch { /* plugin absent : pas de Material You */ }
}
