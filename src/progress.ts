// Écran « Progrès » : niveau, objectif du jour, 7 derniers jours, statistiques.
import { LESSONS } from './lessons';
import { chestOpened, chestReady, currentStreak, setRhythmOffset, DAILY_GOAL, levelOf, load, openChest, setReminderTime, setTheme, today, WEEK_CHEST, weekXp } from './store';
import { isNative, syncReminders, testReminder, type ReminderResult } from './native';
import { parseTime } from './reminders';
import { applyTheme } from './theme';
import { SHOP } from './mascot';
import { toast } from './nav';
import { bindTabs, tabbar, type Go } from './nav';
import { BADGES, checkBadges } from './achievements';
import { click, sfx, unlockAudio } from './audio';
import { calibrationOffset } from './rhythm';
import { esc } from './nav';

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
  const last7 = week.reduce((a, w) => a + w.xp, 0);
  const acc = s.stats.answers ? Math.round((s.stats.correct / s.stats.answers) * 100) : 0;
  const lessonsDone = LESSONS.filter(l => s.done[l.id]).length;
  const goalTop = 100 - (DAILY_GOAL / max) * 100;
  const wxp = weekXp();
  const opened = chestOpened();
  const ready = chestReady();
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
      <h2>7 derniers jours · ${last7} XP</h2>
      <div class="week" role="img" aria-label="XP des 7 derniers jours : ${week.map(w => `${w.label} ${w.xp}`).join(', ')}">
        <span class="goalline" style="top:${goalTop}%" title="Objectif ${DAILY_GOAL} XP"></span>
        ${week.map(w => `<div class="day${w.isToday ? ' today' : ''}${w.xp >= DAILY_GOAL ? ' ok' : ''}"><div class="col"><i style="height:${(w.xp / max) * 100}%"></i></div><small>${w.label}</small><em>${w.xp || ''}</em></div>`).join('')}
      </div>
    </div>
    <div class="card chest${ready ? ' ready' : ''}" aria-label="Coffre de la semaine">
      <h2>🎁 Coffre de la semaine · ${wxp} XP depuis lundi</h2>
      <div class="tiers">${WEEK_CHEST.map((t, i) => `<div class="tier${i < opened ? ' open' : wxp >= t.xp ? ' got' : ''}"><span>${i < opened ? '✅' : wxp >= t.xp ? '🎁' : '🔒'}</span><b>${t.xp} XP</b><small>+${t.coins} ♪</small></div>`).join('')}</div>
      ${ready ? `<button class="btn" data-act="chest">Ouvrir le coffre 🎉</button>` : `<small class="hint">${opened >= WEEK_CHEST.length ? 'Tous les coffres sont ouverts : bravo ! Nouveaux coffres lundi.' : `Encore ${WEEK_CHEST[opened + Math.max(0, ready)].xp - wxp} XP pour le prochain palier.`}</small>`}
    </div>
    <div class="grid">
      <div class="card stat"><b>🔥 ${currentStreak()}</b><span>série actuelle</span></div>
      <div class="card stat"><b>🏔️ ${s.bestStreak}</b><span>meilleure série</span></div>
      <div class="card stat"><b>📚 ${lessonsDone}/${LESSONS.length}</b><span>leçons terminées</span></div>
      <div class="card stat"><b>🎯 ${acc}%</b><span>précision</span></div>
      <div class="card stat"><b>💎 ${s.stats.perfect}</b><span>leçons sans faute</span></div>
      <div class="card stat"><b>🏅 ${Object.keys(s.badges).length}/${BADGES.length}</b><span>badges</span></div>
    </div>
    <div class="card appearance" aria-label="Apparence">
      <h2>🎨 Apparence</h2>
      <div class="seg" role="group" aria-label="Thème">${([['auto', '📱 Auto'], ['light', '☀️ Clair'], ['dark', '🌙 Sombre']] as const).map(([t, l]) => `<button data-theme-set="${t}" aria-pressed="${s.theme === t}">${l}</button>`).join('')}</div>
      <div class="remrow accentrow"><span>Couleur : <b>${SHOP.find(i => i.id === (s.accent || 'vert'))?.title ?? 'Vert'}</b></span><button class="btn small ghost" data-act="accents">🛍️ Changer</button></div>
    </div>
    <div class="card calib" aria-label="Calibrage du rythme">
      <h2>🥁 Calibrage du rythme</h2>
      <p class="hint" id="calmsg">${s.rhythmOffset ? `Décalage enregistré : ${s.rhythmOffset > 0 ? '+' : ''}${s.rhythmOffset} ms` : 'Automatique (latence du téléphone)'}. Tes taps semblent toujours en retard ? Calibre : tape sur chacun des 8 clics.</p>
      <button class="tap small" data-act="caltap" disabled>TAP</button>
      <div class="remrow"><button class="btn small" data-act="calib">▶ Calibrer</button>${s.rhythmOffset ? '<button class="btn small ghost" data-act="calreset">Réinitialiser</button>' : ''}</div>
    </div>
    <div class="card reminder" aria-label="Rappel quotidien">
      <h2>⏰ Rappel quotidien</h2>
      <div class="remrow">
        <label class="switch"><input type="checkbox" id="remon" ${s.reminderAt ? 'checked' : ''}><span></span> ${s.reminderAt ? 'Activé' : 'Désactivé'}</label>
        <input type="time" id="remat" value="${s.reminderAt || '18:00'}" ${s.reminderAt ? '' : 'disabled'} aria-label="Heure du rappel">
      </div>
      <small class="hint">${isNative()
        ? 'Une notification chaque jour à cette heure, sauf si tu as déjà joué. Pour l\'heure exacte, autorise « Alarmes et rappels ».'
        : 'Les notifications arrivent dans l\'appli Android.'}</small>
      ${isNative() ? '<button class="btn small ghost" data-act="remtest">🔔 Tester (dans 5 s)</button>' : ''}
    </div>
  </section>${tabbar('progress')}`;
  bindTabs(root, go);
  root.querySelector('[data-act=chest]')?.addEventListener('click', () => {
    const coins = openChest();
    if (!coins) return;
    sfx('win');
    const badges = checkBadges();
    toast(`🎁 +${coins} ♪ croches !`);
    badges.forEach((b, i) => setTimeout(() => toast(`${b.emoji} Badge débloqué : <b>${esc(b.title)}</b>`), 2700 * (i + 1)));
    renderProgress(root, go);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-theme-set]').forEach(b => b.addEventListener('click', () => {
    setTheme(b.dataset.themeSet as 'auto' | 'light' | 'dark');
    applyTheme();
    renderProgress(root, go);
  }));
  root.querySelector('[data-act=accents]')?.addEventListener('click', () => go('shop'));
  bindCalibration(root, () => renderProgress(root, go));
  const on = root.querySelector<HTMLInputElement>('#remon')!;
  const at = root.querySelector<HTMLInputElement>('#remat')!;
  const say = (r: ReminderResult, t: string) => toast(
    r === 'ok' ? `Rappel chaque jour à ${t.replace(':', ' h ')} ⏰` : r === 'off' ? 'Rappel désactivé'
      : r === 'denied' ? 'Notifications refusées 🙁 (Réglages Android → Applis → Do Ré Minute)' : 'Rappel enregistré : il sonnera dans l\'appli Android 📱');
  const apply = async () => {
    const t = on.checked && parseTime(at.value) !== null ? at.value : '';
    setReminderTime(t);
    const r = await syncReminders(true);
    if (r === 'denied') { setReminderTime(''); on.checked = false; }
    say(r, t);
    renderProgress(root, go);
  };
  on.addEventListener('change', () => { void apply(); });
  at.addEventListener('change', () => { if (on.checked) void apply(); });
  root.querySelector('[data-act=remtest]')?.addEventListener('click', async () => {
    const r = await testReminder();
    toast(r === 'ok' ? 'Notification de test dans 5 secondes 🔔' : 'Notifications refusées 🙁');
  });
}

/** Calibrage : 8 clics à 90 BPM, l'écart médian des taps devient le décalage du rythme. */
function bindCalibration(root: HTMLElement, rerender: () => void): void {
  const btn = root.querySelector<HTMLButtonElement>('[data-act=calib]');
  const tap = root.querySelector<HTMLButtonElement>('[data-act=caltap]');
  const msg = root.querySelector<HTMLElement>('#calmsg');
  root.querySelector('[data-act=calreset]')?.addEventListener('click', () => { setRhythmOffset(0); toast('Calibrage remis en automatique'); rerender(); });
  if (!btn || !tap || !msg) return;
  const N = 8, beat = 60000 / 90, LEAD = 0.2;
  let t0 = 0;
  const taps: number[] = [];
  btn.addEventListener('click', () => {
    unlockAudio();
    btn.disabled = true;
    taps.length = 0;
    for (let i = 0; i < N + 2; i++) click(i < 2, LEAD + (i * beat) / 1000);
    // les 2 premiers clics servent de décompte
    t0 = performance.now() + LEAD * 1000 + 2 * beat;
    tap.disabled = false;
    tap.dataset.start = String(Date.now() + (t0 - performance.now()));
    msg.textContent = '1, 2… puis tape sur chaque clic !';
    setTimeout(() => {
      tap.disabled = true;
      const deltas = taps.map(t => { const k = Math.round(t / beat); return k >= 0 && k < N ? t - k * beat : NaN; });
      const ok = deltas.filter(Number.isFinite).length >= 5;
      if (ok) { setRhythmOffset(calibrationOffset(deltas) || 1); toast(`Calibré : ${calibrationOffset(deltas)} ms 🥁`); }
      else toast('Pas assez de taps : réessaie 🙂');
      rerender();
    }, LEAD * 1000 + (N + 2) * beat + 400);
  });
  tap.addEventListener('pointerdown', e => { e.preventDefault(); if (!tap.disabled) taps.push(performance.now() - t0); tap.classList.add('hot'); setTimeout(() => tap.classList.remove('hot'), 90); });
}
