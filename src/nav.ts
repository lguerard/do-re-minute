// Barre d'onglets du bas et petits utilitaires d'écran.
export type Tab = 'learn' | 'progress' | 'badges' | 'friends' | 'shop';
export type Go = (tab: Tab) => void;

const TABS: [Tab, string, string][] = [
  ['learn', '🎵', 'Leçons'],
  ['progress', '📈', 'Progrès'],
  ['badges', '🏅', 'Badges'],
  ['friends', '👥', 'Amis'],
  ['shop', '🛍️', 'Boutique'],
];

export function tabbar(active: Tab): string {
  return `<nav class="tabbar" aria-label="Navigation">${TABS.map(([t, ico, lbl]) =>
    `<button class="tab${t === active ? ' on' : ''}" data-tab="${t}" ${t === active ? 'aria-current="page"' : ''}><span>${ico}</span><small>${lbl}</small></button>`).join('')}</nav>`;
}

export function bindTabs(root: HTMLElement, go: Go): void {
  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => b.addEventListener('click', () => go(b.dataset.tab as Tab)));
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Petit message éphémère en bas de l'écran. */
export function toast(html: string, ms = 2600): void {
  document.querySelectorAll('.toast').forEach(x => x.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.setAttribute('role', 'status');
  t.innerHTML = html;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

/** Action du bouton retour Android : renvoie true si elle a été traitée (sinon on quitte l'appli). */
let backHandler: (() => boolean) | null = null;
export function setBack(fn: (() => boolean) | null): void { backHandler = fn; }
export function handleBack(): boolean { return backHandler ? backHandler() : false; }
