// Écran « Amis » : pseudo, code ami à partager, ajout d'amis et classement.
import { load, removeFriend, setName, upsertFriend, currentStreak } from './store';
import { bindTabs, esc, tabbar, toast, type Go } from './nav';
import { myCode, parseCode } from './friendcode';
import { checkBadges } from './achievements';
import { DUELS, duelUnlocked, startDuel } from './duel';

export function renderFriends(root: HTMLElement, go: Go): void {
  const s = load();
  const me = { id: s.id, name: s.name || 'Moi', xp: s.xp, streak: currentStreak(), badges: Object.keys(s.badges).length, lessons: Object.keys(s.done).length, duel: Math.max(0, ...Object.values(s.records)), at: '', me: true };
  const duel = DUELS[0];
  const canDuel = duel !== undefined && duelUnlocked(duel);
  const board = [me, ...s.friends.map(f => ({ ...f, me: false }))].sort((a, b) => b.xp - a.xp);
  const medal = (i: number) => ['🥇', '🥈', '🥉'][i] ?? `${i + 1}.`;
  const code = myCode(s);
  root.innerHTML = `
  <section class="screen">
    <h1 class="title">Mes amis 👥</h1>
    <div class="card">
      <label class="lbl" for="pseudo">Mon pseudo</label>
      <div class="row"><input id="pseudo" maxlength="20" placeholder="Ton pseudo" value="${esc(s.name)}"><button class="btn small" data-act="name">OK</button></div>
      <label class="lbl">Mon code ami</label>
      <div class="code" data-code>${code}</div>
      <div class="row"><button class="btn small ghost" data-act="copy">📋 Copier</button><button class="btn small ghost" data-act="share">📤 Partager</button></div>
    </div>
    <div class="card">
      <label class="lbl" for="fcode">Ajouter un ami</label>
      <div class="row"><input id="fcode" placeholder="Colle son code DRM1-…"><button class="btn small" data-act="add">Ajouter</button></div>
      <small class="hint">Pas de serveur : pour voir ses derniers progrès, demande-lui un nouveau code et colle-le ici.</small>
    </div>
    <div class="card">
      <h2>Classement ✨</h2>
      <ol class="board">${board.map((f, i) => `<li class="${f.me ? 'me' : ''}" data-friend="${esc(f.id)}">
        <span class="rk">${medal(i)}</span>
        <span class="who"><b>${esc(f.name)}${f.me ? ' (moi)' : ''}</b><small>🔥 ${f.streak} · 🏅 ${f.badges} · 📚 ${f.lessons} · ⚡ ${f.duel ?? 0}${f.at ? ` · code du ${f.at.split('-').reverse().join('/')}` : ''}</small></span>
        <span class="xp">${f.xp} XP</span>
        ${!f.me && canDuel && (f.duel ?? 0) > 0 ? `<button class="btn small ghost defy" data-defy="${esc(f.id)}" aria-label="Défier ${esc(f.name)}">⚔️</button>` : ''}
        ${f.me ? '' : `<button class="rm" data-rm="${esc(f.id)}" aria-label="Retirer ${esc(f.name)}">✕</button>`}
      </li>`).join('')}</ol>
      ${s.friends.length === 0 ? '<p class="hint">Ajoute un ami pour vous comparer et vous motiver ! 🎶</p>' : ''}
    </div>
  </section>${tabbar('friends')}`;
  bindTabs(root, go);
  const $ = <T extends HTMLElement>(q: string) => root.querySelector<T>(q)!;
  $('[data-act=name]').addEventListener('click', () => { setName($<HTMLInputElement>('#pseudo').value); toast('Pseudo enregistré ✅'); renderFriends(root, go); });
  $('[data-act=copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code); toast('Code copié 📋'); } catch { toast('Sélectionne le code pour le copier'); }
  });
  $('[data-act=share]').addEventListener('click', async () => {
    const text = `Ajoute-moi sur Do Ré Minute 🎵 : ${code}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast('Message copié 📋'); }
    } catch { /* partage annulé */ }
  });
  $('[data-act=add]').addEventListener('click', () => {
    const f = parseCode($<HTMLInputElement>('#fcode').value);
    if (!f) { toast('Code invalide 🤔'); return; }
    const r = upsertFriend(f);
    if (r === 'self') { toast("C'est ton propre code 😄"); return; }
    const badges = checkBadges();
    toast(r === 'added' ? `${esc(f.name)} ajouté·e 🤝` : `${esc(f.name)} mis·e à jour 🔄`);
    badges.forEach((b, i) => setTimeout(() => toast(`${b.emoji} Badge débloqué : <b>${esc(b.title)}</b>`), 2700 * (i + 1)));
    renderFriends(root, go);
  });
  root.querySelectorAll<HTMLButtonElement>('[data-defy]').forEach(b => b.addEventListener('click', () => {
    const f = s.friends.find(x => x.id === b.dataset.defy)!;
    startDuel(duel, root, () => renderFriends(root, go), { name: f.name, score: f.duel ?? 0 });
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-rm]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Retirer cet ami ?')) return;
    removeFriend(b.dataset.rm!);
    renderFriends(root, go);
  }));
}
