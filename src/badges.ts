// Écran « Badges » : tous les succès, débloqués ou non, avec leur progression.
import { BADGES, statValue } from './achievements';
import { load } from './store';
import { bindTabs, tabbar, type Go } from './nav';

export function renderBadges(root: HTMLElement, go: Go): void {
  const s = load();
  const got = BADGES.filter(b => s.badges[b.id]).length;
  root.innerHTML = `
  <section class="screen">
    <h1 class="title">Badges 🏅</h1>
    <p class="sub">${got} sur ${BADGES.length} débloqués</p>
    <div class="badges">${BADGES.map(b => {
      const on = Boolean(s.badges[b.id]);
      const v = Math.min(statValue(b.stat, s), b.min);
      return `<div class="badge${on ? ' on' : ''}" data-badge="${b.id}">
        <span class="be">${on ? b.emoji : '🔒'}</span><b>${b.title}</b><small>${b.desc}</small>
        ${on ? `<em>✓ ${s.badges[b.id].split('-').reverse().join('/')}</em>` : b.min > 1 ? `<div class="gbar"><i style="width:${(v / b.min) * 100}%"></i></div><em>${v}/${b.min}</em>` : ''}
      </div>`;
    }).join('')}</div>
  </section>${tabbar('badges')}`;
  bindTabs(root, go);
}
