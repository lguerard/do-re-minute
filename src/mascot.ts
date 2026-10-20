export type Mood = 'happy' | 'sad' | 'neutral';

/** La croche pressée, mascotte de l'appli. */
export function mascot(mood: Mood = 'neutral', size = 96): string {
  const mouth = mood === 'happy' ? 'M55 90q8 9 17-2' : mood === 'sad' ? 'M55 96q8 -8 17 0' : 'M56 92q8 4 15-1';
  return `<svg class="mascot ${mood}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <g class="speed" stroke="#3ab0ff" stroke-width="4" stroke-linecap="round" opacity=".7"><path d="M6 58h14M4 70h16M8 82h12"/></g>
  <path d="M82 80V26c0 0 6 22 22 30" fill="none" stroke="#1f2a44" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <ellipse cx="62" cy="84" rx="26" ry="21" transform="rotate(-18 62 84)" fill="#ff5d73" stroke="#1f2a44" stroke-width="5"/>
  <circle cx="54" cy="80" r="4.5" fill="#fff" stroke="#1f2a44" stroke-width="2"/><circle cx="70" cy="76" r="4.5" fill="#fff" stroke="#1f2a44" stroke-width="2"/>
  <circle cx="55" cy="81" r="2" fill="#1f2a44"/><circle cx="71" cy="77" r="2" fill="#1f2a44"/>
  <path d="${mouth}" fill="none" stroke="#1f2a44" stroke-width="3" stroke-linecap="round"/>
  ${mood === 'sad' ? '<path d="M44 66q-4 6 0 10" fill="#3ab0ff" stroke="#3ab0ff" stroke-width="3" stroke-linecap="round"/>' : ''}
</svg>`;
}
