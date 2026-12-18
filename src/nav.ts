// Barre d'onglets du bas et petits utilitaires d'écran.
export type Tab = 'learn' | 'progress' | 'badges' | 'friends' | 'shop';
export type Go = (tab: Tab) => void;

const TABS: [Tab, string, string][] = [
  ['learn', `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="5" width="4" height="14" rx="1.6" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2"/><rect x="10" y="7" width="4" height="12" rx="1.6" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2"/><rect x="16.5" y="9.5" width="4" height="9.5" rx="1.6" fill="currentColor" opacity=".25" stroke="currentColor" stroke-width="2"/></svg>`, 'Leçons'],
  ['progress', `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 17l5-5 4 3 7-8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="7" r="2" fill="currentColor"/><path d="M4 20h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"/></svg>`, 'Progrès'],
  ['badges', `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="9.5" r="5.5" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="2"/><path d="M9 14.3 7.5 21l4.5-2.2L16.5 21 15 14.3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`, 'Badges'],
  ['friends', `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="9" cy="8.5" r="3.2" fill="currentColor" opacity=".2" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="9.5" r="2.5" stroke="currentColor" stroke-width="2"/><path d="M3.5 19c1-2.8 3-4 5.5-4s4.5 1.2 5.5 4M14.5 15.5c2 0 4.2 1 5 3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`, 'Amis'],
  ['shop', `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 8.5h14l-1.2 10.5a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8.5Z" fill="currentColor" opacity=".22" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 8.5V6.5a3 3 0 0 1 6 0v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`, 'Boutique'],
];

export function tabbar(active: Tab): string {
  return `<nav class="tabbar" aria-label="Navigation">${TABS.map(([t, ico, lbl]) =>
    `<button class="tab${t === active ? ' on' : ''}" data-tab="${t}" ${t === active ? 'aria-current="page"' : ''}><span class="tico">${ico}</span><small>${lbl}</small></button>`).join('')}</nav>`;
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
