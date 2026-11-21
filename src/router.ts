import { renderHome } from './home';
import { renderProgress } from './progress';
import { renderBadges } from './badges';
import { renderFriends } from './friends';
import { renderShop } from './shop';
import { setBack, type Tab } from './nav';

let root: HTMLElement;

export function initRouter(el: HTMLElement): void { root = el; go('learn'); }

export function go(tab: Tab): void {
  window.scrollTo?.(0, 0);
  // retour : d'un onglet vers les leçons ; depuis les leçons, on quitte
  setBack(tab === 'learn' ? null : () => { go('learn'); return true; });
  if (tab === 'progress') renderProgress(root, go);
  else if (tab === 'badges') renderBadges(root, go);
  else if (tab === 'friends') renderFriends(root, go);
  else if (tab === 'shop') renderShop(root, go);
  else renderHome(root, go);
}
