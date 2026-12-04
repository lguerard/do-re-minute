// Boutique : dépenser ses ♪ croches en bonus (gel, cœurs, double XP), tenues pour la mascotte et couleurs de l'appli.
import { boostActive, buy, equip, hearts, load, MAX_HEARTS, setAccent, type Effect } from './store';
import { mascot, myLook, SHOP } from './mascot';
import { bindTabs, tabbar, toast, type Go } from './nav';
import { sfx } from './audio';
import { applyTheme, youAvailable } from './theme';
import type { ShopItem } from './types';

export const MAX_FREEZES = 2;

const EFFECT: Partial<Record<ShopItem['kind'], Effect>> = { freeze: 'freeze', hearts: 'hearts', boost: 'boost' };
const consumable = (i: ShopItem) => EFFECT[i.kind] !== undefined;

export function renderShop(root: HTMLElement, go: Go): void {
  const s = load();
  const boostMin = Math.ceil((s.boostUntil - Date.now()) / 60000);
  const card = (i: ShopItem) => {
    const owned = !consumable(i) && (s.owned.includes(i.id) || i.price === 0);
    const worn = (i.kind === 'hat' && s.hat === i.id) || (i.kind === 'color' && s.color === i.id)
      || (i.kind === 'accent' && (s.accent || 'vert') === i.id);
    const full = (i.kind === 'freeze' && s.freezes >= MAX_FREEZES) || (i.kind === 'hearts' && hearts() >= MAX_HEARTS);
    const wearLbl = i.kind === 'accent' ? (worn ? '✓ Choisie' : 'Choisir') : (worn ? '✓ Porté' : 'Porter');
    const btn = owned
      ? `<button class="btn small${worn ? '' : ' ghost'}" data-equip="${i.id}">${wearLbl}</button>`
      : `<button class="btn small" data-buy="${i.id}" ${s.coins < i.price || full ? 'disabled' : ''}>${full ? (i.kind === 'hearts' ? 'Plein' : 'Max') : `♪ ${i.price}`}</button>`;
    const sw = i.kind === 'accent'
      ? (i.id === 'you' ? 'conic-gradient(#ff4b4b, #ffc800, #58cc02, #1cb0f6, #ce82ff, #ff4b4b)' : i.accent![0])
      : '';
    const preview = consumable(i) ? `<span class="be">${i.emoji}</span>`
      : i.kind === 'accent' ? `<span class="swatch" style="--sw:${sw};--sw-d:${i.accent?.[1] ?? '#777'}">${i.emoji}</span>`
      : mascot('happy', 64, { ...myLook(), ...(i.kind === 'hat' ? { hat: i.emoji } : { color: i.color }) });
    const info = i.kind === 'freeze' ? `<small>En réserve : ${s.freezes}/${MAX_FREEZES}</small>`
      : i.kind === 'hearts' ? `<small>Cœurs : ${hearts()}/${MAX_HEARTS}</small>`
      : i.kind === 'boost' && boostMin > 0 ? `<small class="on">Actif encore ${boostMin} min</small>` : '';
    return `<div class="item${worn ? ' on' : ''}" data-item="${i.id}">${preview}<b>${i.title}</b>${i.desc ? `<small>${i.desc}</small>` : ''}${info}${btn}</div>`;
  };
  const visible = (i: ShopItem) => i.id !== 'you' || youAvailable();
  const section = (title: string, kinds: ShopItem['kind'][]) =>
    `<h2 class="shoph">${title}</h2><div class="shop">${SHOP.filter(i => kinds.includes(i.kind) && visible(i)).map(card).join('')}</div>`;
  root.innerHTML = `
  <section class="screen">
    <h1 class="title">Boutique 🛍️</h1>
    <div class="wallet">${mascot('happy', 90)}<div><b data-coins>♪ ${s.coins}</b><small>croches à dépenser</small><small>Gagne-les en finissant des leçons (+3 sans faute), des révisions, des défis, des coffres et des séries.</small></div></div>
    ${boostActive() ? `<p class="boostbar">⚡ Double XP actif encore ${boostMin} min</p>` : ''}
    ${section('Bonus', ['freeze', 'hearts', 'boost'])}${section('Chapeaux', ['hat'])}${section('Couleurs de la croche', ['color'])}${section('Couleurs de l\'appli', ['accent'])}
  </section>${tabbar('shop')}`;
  bindTabs(root, go);
  root.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(b => b.addEventListener('click', () => {
    const i = SHOP.find(x => x.id === b.dataset.buy)!;
    if (i.kind === 'freeze' && load().freezes >= MAX_FREEZES) return;
    if (i.kind === 'hearts' && hearts() >= MAX_HEARTS) return;
    if (!buy(i.id, i.price, EFFECT[i.kind] ?? 'own')) { toast('Pas assez de croches ♪'); return; }
    sfx('win');
    if (i.kind === 'hat' || i.kind === 'color') equip(i.kind, i.id);
    if (i.kind === 'accent') { setAccent(i.id); applyTheme(); }
    toast(i.kind === 'boost' ? '⚡ Double XP activé pour 15 min !' : i.kind === 'hearts' ? '❤️ Cœurs rechargés !' : `${i.emoji} ${i.title} : acheté !`);
    renderShop(root, go);
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach(b => b.addEventListener('click', () => {
    const i = SHOP.find(x => x.id === b.dataset.equip)!;
    if (i.kind === 'hat' || i.kind === 'color') equip(i.kind, i.id);
    if (i.kind === 'accent') { setAccent(i.id === 'vert' ? '' : i.id); applyTheme(); }
    renderShop(root, go);
  }));
}
