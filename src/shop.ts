// Boutique : dépenser ses ♪ croches en tenues pour la mascotte et en gels de série.
import { buy, equip, load } from './store';
import { mascot, myLook, SHOP } from './mascot';
import { bindTabs, tabbar, toast, type Go } from './nav';
import { sfx } from './audio';

export const MAX_FREEZES = 2;

export function renderShop(root: HTMLElement, go: Go): void {
  const s = load();
  const card = (i: (typeof SHOP)[number]) => {
    const owned = i.kind !== 'freeze' && s.owned.includes(i.id);
    const worn = (i.kind === 'hat' && s.hat === i.id) || (i.kind === 'color' && s.color === i.id);
    const full = i.kind === 'freeze' && s.freezes >= MAX_FREEZES;
    const btn = owned
      ? `<button class="btn small${worn ? '' : ' ghost'}" data-equip="${i.id}">${worn ? '✓ Porté' : 'Porter'}</button>`
      : `<button class="btn small" data-buy="${i.id}" ${s.coins < i.price || full ? 'disabled' : ''}>${full ? 'Max' : `♪ ${i.price}`}</button>`;
    const preview = i.kind === 'freeze' ? `<span class="be">${i.emoji}</span>`
      : mascot('happy', 64, { ...myLook(), ...(i.kind === 'hat' ? { hat: i.emoji } : { color: i.color }) });
    return `<div class="item${worn ? ' on' : ''}" data-item="${i.id}">${preview}<b>${i.title}</b>${i.desc ? `<small>${i.desc}</small>` : ''}${i.kind === 'freeze' ? `<small>En réserve : ${s.freezes}/${MAX_FREEZES}</small>` : ''}${btn}</div>`;
  };
  const section = (title: string, kind: string) => `<h2 class="shoph">${title}</h2><div class="shop">${SHOP.filter(i => i.kind === kind).map(card).join('')}</div>`;
  root.innerHTML = `
  <section class="screen">
    <h1 class="title">Boutique 🛍️</h1>
    <div class="wallet">${mascot('happy', 90)}<div><b data-coins>♪ ${s.coins}</b><small>croches à dépenser</small><small>Gagne-les en finissant des leçons (+3 sans faute), des révisions et des défis.</small></div></div>
    ${section('Protège ta série', 'freeze')}${section('Chapeaux', 'hat')}${section('Couleurs', 'color')}
  </section>${tabbar('shop')}`;
  bindTabs(root, go);
  root.querySelectorAll<HTMLButtonElement>('[data-buy]').forEach(b => b.addEventListener('click', () => {
    const i = SHOP.find(x => x.id === b.dataset.buy)!;
    if (i.kind === 'freeze' && load().freezes >= MAX_FREEZES) return;
    if (!buy(i.id, i.price, i.kind === 'freeze')) { toast('Pas assez de croches ♪'); return; }
    sfx('win');
    if (i.kind === 'hat' || i.kind === 'color') equip(i.kind, i.id);
    toast(`${i.emoji} ${i.title} : acheté !`);
    renderShop(root, go);
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach(b => b.addEventListener('click', () => {
    const i = SHOP.find(x => x.id === b.dataset.equip)!;
    if (i.kind === 'hat' || i.kind === 'color') equip(i.kind, i.id);
    renderShop(root, go);
  }));
}
