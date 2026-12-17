import type { ShopItem } from './types';
import SHOP_JSON from '../data/shop.json';
import { load } from './store';

export type Mood = 'happy' | 'sad' | 'neutral';
export const SHOP = SHOP_JSON as ShopItem[];

export interface Look { hat?: string; color?: string; shades?: boolean }

/** Tenue choisie en boutique. */
export function myLook(): Look {
  const s = load();
  return { hat: SHOP.find(i => i.id === s.hat)?.emoji, color: SHOP.find(i => i.id === s.color)?.color };
}

/** La croche pressée, mascotte de l'appli (tenue de la boutique par défaut). */
export function mascot(mood: Mood = 'neutral', size = 96, look: Look = myLook()): string {
  const noteColor = look.color ?? '#ff4f6d';
  const hat = look.hat ? (look.hat === '🎀'
    ? `<text x="56" y="109" font-size="20" text-anchor="middle" class="hat">🎀</text>`
    : `<text x="${look.hat === '🎧' ? 56 : 50}" y="${look.hat === '🎧' ? 84 : 56}" font-size="${look.hat === '🎧' ? 48 : 34}" text-anchor="middle" transform="rotate(-17 52 56)" class="hat">${look.hat}</text>`) : '';

  const brows = mood === 'sad'
    ? `<path d="M42 70l7-3M69 67l7 3" fill="none" stroke="#6d1730" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`
    : `<path d="M43 68q4-2.8 8-.5M61 67q4-2.6 8 0" fill="none" stroke="#6d1730" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>`;

  const mouth = mood === 'happy'
    ? `<path d="M51 87c3.5 1 8.5 1 12 0 .8 4.4-2.2 7.6-6 7.6s-6.8-3.2-6-7.6z" fill="#5e1328"/><path d="M53.7 92.8q3.3-2.5 6.6 0-3.3 2.3-6.6 0z" fill="#ff7891"/>`
    : mood === 'sad'
      ? `<path d="M51 94q6-6 13 0" fill="none" stroke="#5e1328" stroke-width="2.8" stroke-linecap="round"/>`
      : `<path d="M52 89q5.5 4 12-.8" fill="none" stroke="#5e1328" stroke-width="2.8" stroke-linecap="round"/>`;

  return `<svg class="mascot ${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <ellipse cx="58" cy="105" rx="23" ry="4" fill="#000" opacity=".1"/>
  <path class="stem" d="M76 77V23c0-3.5 4.2-4.8 6.4-2.4 7 7.6 21.6 14 21.6 27.6 0 7.5-3.4 13.4-7.4 16.5-1.5 1.1-3.3-.2-2.6-2 2.4-6.4 1.6-15.2-9.8-20.4V77z" fill="var(--mascot-ink, #1e2746)"/>
  <path d="M78.5 26v40" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".24"/>
  <g transform="rotate(-16 58 81)">
    <ellipse cx="58" cy="81" rx="26" ry="21" fill="${noteColor}" stroke="var(--mascot-ink, #1e2746)" stroke-width="3.6"/>
    <ellipse cx="51" cy="68.5" rx="13.5" ry="4.4" transform="rotate(-8 51 68.5)" fill="#fff" opacity=".32"/>
    <path d="M35 88c5 8 18 11 31 7 6-1.8 11-5 14-9-4 9-14 14-25 14-10 0-17-4.5-20-12z" fill="#000" opacity=".1"/>
  </g>
  <g transform="rotate(-8 58 81)">
    <circle cx="41" cy="85" r="4.8" fill="#ffb3c1" opacity=".58"/>
    <circle cx="73" cy="83" r="4.8" fill="#ffb3c1" opacity=".58"/>
    ${brows}
    <ellipse cx="49" cy="78.5" rx="5.3" ry="5.9" fill="#fff"/>
    <ellipse cx="65" cy="77.5" rx="5.3" ry="5.9" fill="#fff"/>
    <circle cx="49.8" cy="78.9" r="3.4" fill="#192344"/>
    <circle cx="65.8" cy="77.9" r="3.4" fill="#192344"/>
    <circle cx="48.3" cy="77.1" r="1.4" fill="#fff"/>
    <circle cx="64.3" cy="76.1" r="1.4" fill="#fff"/>
    <circle cx="51.2" cy="80.5" r=".75" fill="#fff"/>
    <circle cx="67.2" cy="79.5" r=".75" fill="#fff"/>
    ${mouth}
  </g>
  ${look.shades ? '<g class="shades"><path d="M40 74l36-8" stroke="#192344" stroke-width="3" stroke-linecap="round"/><rect x="40" y="72" width="16" height="10.5" rx="4.2" transform="rotate(-13 48 77)" fill="#192344"/><rect x="59" y="67.5" width="16" height="10.5" rx="4.2" transform="rotate(-13 67 72.5)" fill="#192344"/><path d="M43 74.5l5-1.2M62 70l5-1.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></g>' : ''}
  ${mood === 'sad' ? '<path d="M39 78q-5 7.5 0 11.5t4.5-4q0-4.5-4.5-7.5z" fill="#38bdf8"/>' : ''}
  ${hat}
</svg>`;
}
