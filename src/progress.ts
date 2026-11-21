// Écran « Progrès » : niveau, objectif du jour, 7 derniers jours, statistiques.
import { LESSONS } from './lessons';
import { currentStreak, DAILY_GOAL, levelOf, load, today } from './store';
import { bindTabs, tabbar, type Go } from './nav';
import { BADGES } from './achievements';

const DAYS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];

export function renderProgress(root: HTMLElement, go: Go): void {
  const s = load();
  const lvl = levelOf(s.xp);
  const pct = Math.round(((s.xp - lvl.from) / (lvl.to - lvl.from)) * 100);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return { label: DAYS[d.getDay()], xp: s.history[today(d)] ?? 0, isToday: i === 6 };
  });
  const max = Math.max(DAILY_GOAL, ...week.map(w => w.xp));
  const weekXp = week.reduce((a, w) => a + w.xp, 0);
  const acc = s.stats.answers ? Math.round((s.stats.correct / s.stats.answers) * 100) : 0;
  const lessonsDone = LESSONS.filter(l => s.done[l.id]).length;
  const goalTop = 100 - (DAILY_GOAL / max) * 100;
  root.innerHTML = `
  <section class="screen">
    <h1 class="title">Mes progrès 📈</h1>
    <div class="card level">
      <div class="lvnum">${lvl.level}</div>
      <div class="lvinfo"><b>${lvl.name}</b>
        <div class="gbar"><i style="width:${pct}%"></i></div>
        <small>${s.xp - lvl.from}/${lvl.to - lvl.from} XP avant le niveau ${lvl.level + 1}</small></div>
    </div>
    <div class="card">
      <h2>Cette semaine · ${weekXp} XP</h2>
      <div class="week" role="img" aria-label="XP des 7 derniers jours : ${week.map(w => `${w.label} ${w.xp}`).join(', ')}">
        <span class="goalline" style="top:${goalTop}%" title="Objectif ${DAILY_GOAL} XP"></span>
        ${week.map(w => `<div class="day${w.isToday ? ' today' : ''}${w.xp >= DAILY_GOAL ? ' ok' : ''}"><div class="col"><i style="height:${(w.xp / max) * 100}%"></i></div><small>${w.label}</small><em>${w.xp || ''}</em></div>`).join('')}
      </div>
    </div>
    <div class="grid">
      <div class="card stat"><b>🔥 ${currentStreak()}</b><span>série actuelle</span></div>
      <div class="card stat"><b>🏔️ ${s.bestStreak}</b><span>meilleure série</span></div>
      <div class="card stat"><b>📚 ${lessonsDone}/${LESSONS.length}</b><span>leçons terminées</span></div>
      <div class="card stat"><b>🎯 ${acc}%</b><span>précision</span></div>
      <div class="card stat"><b>💎 ${s.stats.perfect}</b><span>leçons sans faute</span></div>
      <div class="card stat"><b>🏅 ${Object.keys(s.badges).length}/${BADGES.length}</b><span>badges</span></div>
    </div>
  </section>${tabbar('progress')}`;
  bindTabs(root, go);
}
