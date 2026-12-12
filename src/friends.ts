// Écran « Amis » : pseudo, code ami à partager, ajout d'amis et classement.
import { load, removeFriend, setName, upsertFriend, currentStreak, weekStart, weekXp, questProgress, claimQuest, QUEST_COINS } from './store';
import { bindTabs, esc, setBack, tabbar, toast, type Go } from './nav';
import { qrSvg, scanQr } from './qr';
import { myCode, parseCode } from './friendcode';
import { checkBadges } from './achievements';
import { DUELS, duelUnlocked, startDuel } from './duel';

/** classement affiché : de la semaine (ligue) ou depuis le début */
let weekly = true;
/** ami comparé avec moi (panneau « Toi vs … ») */
let compareId = '';
/** QR code du code ami affiché */
let showQr = false;

type Row = { name: string; xp: number; streak: number; badges: number; lessons: number; duel?: number; weekXp?: number; week?: string };

/** Panneau de comparaison : une barre par statistique, la meilleure valeur en couleur. */
function compareCard(me: Row, f: Row, wk: string): string {
  const rows: [string, number, number][] = [
    ['✨ XP', me.xp, f.xp],
    ['🏆 XP cette semaine', me.weekXp ?? 0, f.week === wk ? f.weekXp ?? 0 : 0],
    ['🔥 Série', me.streak, f.streak],
    ['📚 Leçons', me.lessons, f.lessons],
    ['🏅 Badges', me.badges, f.badges],
    ['⚡ Record de duel', me.duel ?? 0, f.duel ?? 0],
  ];
  const wins = rows.filter(([, a, b]) => a > b).length, losses = rows.filter(([, a, b]) => b > a).length;
  const verdict = wins > losses ? 'Tu mènes ! 💪' : wins < losses ? `${esc(f.name)} mène… à toi de jouer ! 🎯` : 'Égalité parfaite ! 🤝';
  return `<div class="card compare" data-compare>
    <h2>Toi vs ${esc(f.name)}</h2>
    <p class="legend"><span class="dot me"></span> Toi <span class="dot"></span> ${esc(f.name)}</p>
    ${rows.map(([lbl, a, b]) => {
      const m = Math.max(a, b, 1);
      return `<div class="cmp"><small>${lbl}</small>
        <div class="cbar me${a >= b ? ' lead' : ''}"><i style="width:${(a / m) * 100}%"></i><b>${a}</b></div>
        <div class="cbar${b >= a ? ' lead' : ''}"><i style="width:${(b / m) * 100}%"></i><b>${b}</b></div></div>`;
    }).join('')}
    <p class="verdict">${verdict} <small>(${wins} – ${losses})</small></p>
    <button class="btn small ghost" data-act="uncompare">Fermer</button>
  </div>`;
}

export function renderFriends(root: HTMLElement, go: Go): void {
  const s = load();
  const wk = weekStart();
  const me = { id: s.id, name: s.name || 'Moi', xp: s.xp, weekXp: weekXp(), week: wk, streak: currentStreak(), badges: Object.keys(s.badges).length, lessons: Object.keys(s.done).length, duel: Math.max(0, ...Object.values(s.records)), at: '', me: true };
  const duel = DUELS[0];
  const canDuel = duel !== undefined && duelUnlocked(duel);
  // XP de la semaine d'un ami : seulement si son code date de cette semaine
  const score = (f: { xp: number; weekXp?: number; week?: string }) => (weekly ? (f.week === wk ? f.weekXp ?? 0 : 0) : f.xp);
  const board = [me, ...s.friends.map(f => ({ ...f, me: false }))].sort((a, b) => score(b) - score(a));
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
      <div class="row"><button class="btn small ghost" data-act="copy">📋 Copier</button><button class="btn small ghost" data-act="share">📤 Partager</button><button class="btn small ghost" data-act="qr" aria-pressed="${showQr}">🔳 QR</button></div>
      ${showQr ? `<div class="qrbox">${qrSvg(code, 'QR code de mon code ami')}<small class="hint">Ton ami le scanne avec 📷 dans son onglet Amis.</small></div>` : ''}
    </div>
    <div class="card">
      <label class="lbl" for="fcode">Ajouter un ami</label>
      <div class="row"><input id="fcode" placeholder="Colle son code DRM1-…"><button class="btn small" data-act="add">Ajouter</button><button class="btn small ghost" data-act="scan" aria-label="Scanner un QR code">📷</button></div>
      <small class="hint">Pas de serveur : pour voir ses derniers progrès, demande-lui un nouveau code et colle-le ici.</small>
    </div>
    ${(q => s.friends.length ? `<div class="card quest" data-quest>
      <h2>Quête d'équipe 🤝</h2>
      <p class="hint">Ensemble, gagnez ${q.goal} XP cette semaine (${q.members} musicien${q.members > 1 ? 's' : ''} avec un code de cette semaine) : ${QUEST_COINS} ♪ pour toi !</p>
      <div class="gbar"><i style="width:${Math.min(100, Math.round((q.team / q.goal) * 100))}%"></i></div>
      <small>${Math.min(q.team, q.goal)}/${q.goal} XP</small>
      ${q.claimed ? '<p class="hint">✅ Récompense récupérée : rendez-vous lundi pour une nouvelle quête !</p>' : q.done && q.members > 1 ? `<button class="btn" data-act="quest">Récupérer ${QUEST_COINS} ♪</button>` : q.members < 2 ? '<p class="hint">Échangez vos codes de cette semaine pour lancer la quête.</p>' : ''}
    </div>` : '')(questProgress())}
    <div class="card">
      <h2>${weekly ? 'Ligue de la semaine 🏆' : 'Classement ✨'}</h2>
      <div class="board-tabs" role="group" aria-label="Type de classement"><button data-board="week" aria-pressed="${weekly}">Cette semaine</button><button data-board="all" aria-pressed="${!weekly}">Depuis le début</button></div>
      <ol class="board">${board.map((f, i) => `<li class="${f.me ? 'me' : ''}" data-friend="${esc(f.id)}">
        <span class="rk">${medal(i)}</span>
        <span class="who"><b>${esc(f.name)}${f.me && s.name ? ' (moi)' : ''}</b><small>🔥 ${f.streak} · 🏅 ${f.badges} · 📚 ${f.lessons} · ⚡ ${f.duel ?? 0}${f.at ? ` · code du ${f.at.split('-').reverse().join('/')}` : ''}</small></span>
        <span class="xp">${score(f)} XP</span>
        ${f.me ? '' : `<button class="btn small ghost cmpbtn" data-cmp="${esc(f.id)}" aria-label="Comparer avec ${esc(f.name)}">📊</button>`}
        ${!f.me && canDuel && (f.duel ?? 0) > 0 ? `<button class="btn small ghost defy" data-defy="${esc(f.id)}" aria-label="Défier ${esc(f.name)}">⚔️</button>` : ''}
        ${f.me ? '' : `<button class="rm" data-rm="${esc(f.id)}" aria-label="Retirer ${esc(f.name)}">✕</button>`}
      </li>`).join('')}</ol>
      ${s.friends.length === 0 ? '<p class="hint">Ajoute un ami pour vous comparer et vous motiver ! 🎶</p>' : ''}
      ${weekly && s.friends.length > 0 ? '<p class="hint">La ligue repart de zéro chaque lundi. Les codes d\'une autre semaine comptent pour 0 : échangez vos codes !</p>' : ''}
    </div>
    ${(c => (c ? compareCard(me, c, wk) : ''))(s.friends.find(f => f.id === compareId))}
  </section>${tabbar('friends')}`;
  bindTabs(root, go);
  root.querySelector('[data-act=quest]')?.addEventListener('click', () => { const c = claimQuest(); if (c) toast(`Quête réussie ! +${c} ♪ 🎉`); renderFriends(root, go); });
  root.querySelectorAll<HTMLButtonElement>('[data-cmp]').forEach(b => b.addEventListener('click', () => {
    compareId = b.dataset.cmp!;
    renderFriends(root, go);
    root.querySelector('[data-compare]')?.scrollIntoView({ block: 'nearest' });
  }));
  root.querySelector('[data-act=uncompare]')?.addEventListener('click', () => { compareId = ''; renderFriends(root, go); });
  root.querySelectorAll<HTMLButtonElement>('[data-board]').forEach(b => b.addEventListener('click', () => { weekly = b.dataset.board === 'week'; renderFriends(root, go); }));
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
  $('[data-act=qr]').addEventListener('click', () => { showQr = !showQr; renderFriends(root, go); });
  $('[data-act=scan]').addEventListener('click', () => {
    const ov = document.createElement('div');
    ov.className = 'scan';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-label', 'Scanner le QR code d\'un ami');
    ov.innerHTML = `<div class="cam"><video muted playsinline></video><div class="frame" aria-hidden="true"></div></div><p>Vise le QR code de ton ami 🎯</p><button class="btn" data-act="close">Fermer</button>`;
    document.body.append(ov);
    const close = () => { sc.stop(); ov.remove(); setBack(() => { go('learn'); return true; }); };
    const sc = scanQr(ov.querySelector('video')!, text => {
      if (!parseCode(text)) return false;
      close();
      addFriend(text);
      return true;
    }, msg => { close(); toast(msg); });
    ov.querySelector('[data-act=close]')!.addEventListener('click', close);
    setBack(() => { close(); return true; });
  });
  const addFriend = (text: string) => {
    const f = parseCode(text);
    if (!f) { toast('Code invalide 🤔'); return; }
    const r = upsertFriend(f);
    if (r === 'self') { toast("C'est ton propre code 😄"); return; }
    const badges = checkBadges();
    toast(r === 'added' ? `${esc(f.name)} ajouté·e 🤝` : `${esc(f.name)} mis·e à jour 🔄`);
    badges.forEach((b, i) => setTimeout(() => toast(`${b.emoji} Badge débloqué : <b>${esc(b.title)}</b>`), 2700 * (i + 1)));
    renderFriends(root, go);
  };
  $('[data-act=add]').addEventListener('click', () => addFriend($<HTMLInputElement>('#fcode').value));
  root.querySelectorAll<HTMLButtonElement>('[data-defy]').forEach(b => b.addEventListener('click', () => {
    const f = s.friends.find(x => x.id === b.dataset.defy)!;
    startDuel(duel, root, () => go('friends'), { name: f.name, score: f.duel ?? 0 });
  }));
  root.querySelectorAll<HTMLButtonElement>('[data-rm]').forEach(b => b.addEventListener('click', () => {
    if (!confirm('Retirer cet ami ?')) return;
    removeFriend(b.dataset.rm!);
    renderFriends(root, go);
  }));
}
