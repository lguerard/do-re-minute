// Tests unitaires de la logique de progression (src/store.ts), sans navigateur.
import assert from 'node:assert/strict';
import { test } from 'node:test';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };

const store = await import('../src/store.ts');
const D = (s) => new Date(`${s}T12:00:00`);

test('niveaux : 0, 50, 150, 300 XP', () => {
  assert.equal(store.levelOf(0).level, 1);
  assert.equal(store.levelOf(49).level, 1);
  assert.equal(store.levelOf(50).level, 2);
  assert.equal(store.levelOf(150).level, 3);
  assert.deepEqual([store.levelOf(300).from, store.levelOf(300).to], [300, 500]);
});

test('série : +1 le lendemain, remise à 1 après un trou, gels consommés', () => {
  const s = store.load();
  store.touchStreak(D('2026-11-01'));
  store.touchStreak(D('2026-11-01'));
  assert.equal(s.streak, 1);
  store.touchStreak(D('2026-11-02'));
  assert.equal(s.streak, 2);
  assert.equal(store.currentStreak(D('2026-11-03')), 2);
  assert.equal(store.currentStreak(D('2026-11-04')), 0);
  s.freezes = 1;
  assert.equal(store.currentStreak(D('2026-11-04')), 2);
  assert.equal(store.pendingFreezes(D('2026-11-04')), 1);
  store.touchStreak(D('2026-11-04'));
  assert.deepEqual([s.streak, s.freezes], [3, 0]);
  store.touchStreak(D('2026-11-07'));
  assert.equal(s.streak, 1);
  assert.equal(s.bestStreak, 3);
});

test('objectif du jour : atteint une seule fois', () => {
  const s = store.load();
  const before = s.goalDays;
  assert.equal(store.addXp(20, D('2026-11-10')), false);
  assert.equal(store.addXp(15, D('2026-11-10')), true);
  assert.equal(store.addXp(15, D('2026-11-10')), false);
  assert.equal(s.goalDays, before + 1);
  assert.equal(s.history['2026-11-10'], 50);
});

test('révision : erreur → demain, puis 3, 7, 14 jours, puis sue', () => {
  const s = store.load();
  store.reviewAnswer('l', 2, false, false, D('2026-11-10'));
  assert.deepEqual(s.review['l#2'], { lesson: 'l', idx: 2, box: 0, due: '2026-11-11' });
  assert.equal(store.dueReviews(D('2026-11-10')).length, 0);
  assert.equal(store.dueReviews(D('2026-11-11')).length, 1);
  store.reviewAnswer('l', 2, true, false, D('2026-11-11'));
  assert.equal(s.review['l#2'].box, 0, 'une bonne réponse hors révision ne promeut pas');
  for (const [box, due] of [[1, '2026-11-14'], [2, '2026-11-18'], [3, '2026-11-25']]) {
    store.reviewAnswer('l', 2, true, true, D('2026-11-11'));
    assert.deepEqual([s.review['l#2'].box, s.review['l#2'].due], [box, due]);
  }
  store.reviewAnswer('l', 2, true, true, D('2026-11-11'));
  assert.equal(s.review['l#2'], undefined);
});

test('boutique : achat refusé sans croches, gel cumulé', () => {
  const s = store.load();
  s.coins = 12;
  assert.equal(store.buy('couronne', 80, false), false);
  assert.equal(store.buy('gel', 10, true), true);
  assert.deepEqual([s.coins, s.freezes], [2, 1]);
  store.equip('hat', 'casquette');
  assert.equal(s.hat, 'casquette');
  store.equip('hat', 'casquette');
  assert.equal(s.hat, '');
});

test('amis : ajout, mise à jour, refus de son propre code', () => {
  const s = store.load();
  const f = { id: 'x1', name: 'Ana', xp: 10, streak: 1, badges: 0, lessons: 1, at: '2026-11-01' };
  assert.equal(store.upsertFriend(f), 'added');
  assert.equal(store.upsertFriend({ ...f, xp: 99 }), 'updated');
  assert.equal(s.friends.length, 1);
  assert.equal(s.friends[0].xp, 99);
  assert.equal(store.upsertFriend({ ...f, id: s.id }), 'self');
});

test('semaine : lundi, XP depuis lundi, coffre par paliers', () => {
  const s = store.load();
  assert.equal(store.weekStart(D('2026-11-29')), '2026-11-23'); // dimanche → lundi précédent
  assert.equal(store.weekStart(D('2026-11-23')), '2026-11-23');
  s.history = { '2026-11-22': 500, '2026-11-23': 60, '2026-11-25': 60 };
  const wed = D('2026-11-25');
  assert.equal(store.weekXp(wed), 120);
  assert.equal(store.chestReady(wed), 1);
  const coins = s.coins;
  assert.equal(store.openChest(wed), 5);
  assert.equal(s.coins, coins + 5);
  assert.equal(store.openChest(wed), 0);
  s.history['2026-11-26'] = 400;
  const thu = D('2026-11-26');
  assert.equal(store.chestReady(thu), 2);
  assert.equal(store.openChest(thu), 30);
  assert.equal(s.chests, 3);
  // nouvelle semaine : tout repart de zéro
  assert.equal(store.chestOpened(D('2026-11-30')), 0);
  assert.equal(store.chestReady(D('2026-11-30')), 0);
});

test('paliers de série : croches à 3 et 7 jours, une seule fois par jour', () => {
  const s = store.load();
  s.lastDay = ''; s.streak = 0;
  const c0 = s.coins;
  assert.equal(store.touchStreak(D('2026-12-01')), 0);
  assert.equal(store.touchStreak(D('2026-12-02')), 0);
  assert.equal(store.touchStreak(D('2026-12-03')), 3);
  assert.equal(store.touchStreak(D('2026-12-03')), 0);
  assert.equal(s.coins, c0 + store.STREAK_REWARDS[3]);
  for (const d of ['04', '05', '06']) store.touchStreak(D(`2026-12-${d}`));
  assert.equal(store.touchStreak(D('2026-12-07')), 7);
  assert.equal(s.coins, c0 + store.STREAK_REWARDS[3] + store.STREAK_REWARDS[7]);
});

test('sauvegarde relue depuis localStorage', () => {
  const raw = JSON.parse(mem.get('doreminute.save.v1'));
  assert.equal(raw.friends[0].name, 'Ana');
});

test('QR code du code ami : relu à l\'identique par jsQR', async () => {
  const { qrMatrix, qrSvg } = await import('../src/qr.ts');
  const { default: jsQR } = await import('jsqr');
  const text = 'DRM1-' + Buffer.from(JSON.stringify({ i: 'abc', n: 'Ana 🎻', x: 1234, s: 5, b: 3, l: 7, r: 9, d: '2026-11-28', w: 120, k: '2026-11-23' })).toString('base64url');
  const m = qrMatrix(text);
  const k = 4, pad = 4 * k, n = m.length * k + 2 * pad;
  const px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, r) => row.forEach((dark, c) => {
    if (!dark) return;
    for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) {
      const i = ((pad + r * k + y) * n + pad + c * k + x) * 4;
      px[i] = px[i + 1] = px[i + 2] = 0;
    }
  }));
  assert.equal(jsQR(px, n, n)?.data, text);
  assert.match(qrSvg(text), /^<svg class="qr"/);
});

test('rappels : heure choisie, aujourd\'hui sauté si déjà joué ou passé', async () => {
  const r = await import('../src/reminders.ts');
  assert.equal(r.parseTime('07:05'), 425);
  assert.equal(r.parseTime('24:00'), null);
  assert.equal(r.parseTime(''), null);
  const now = new Date(2026, 11, 5, 9, 0);
  const plan = r.planReminders(now, '18:30', false, 4);
  assert.equal(plan.length, r.REMINDER_DAYS);
  assert.equal(plan[0].at.getTime(), new Date(2026, 11, 5, 18, 30).getTime());
  assert.match(plan[0].title, /série de 4 jours/);
  assert.equal(new Set(plan.map(p => p.id)).size, plan.length);
  // déjà joué aujourd'hui : premier rappel demain, qui parle de la série
  const played = r.planReminders(now, '18:30', true, 5);
  assert.equal(played.length, r.REMINDER_DAYS - 1);
  assert.equal(played[0].at.getDate(), 6);
  assert.match(played[0].title, /série de 5 jours/);
  // heure déjà passée : demain
  assert.equal(r.planReminders(new Date(2026, 11, 5, 19, 0), '18:30', false, 0)[0].at.getDate(), 6);
  // changement de mois
  assert.equal(r.planReminders(new Date(2026, 11, 31, 20, 0), '08:00', false, 0)[0].at.getMonth(), 0);
  assert.deepEqual(r.planReminders(now, 'n\'importe quoi', false, 0), []);
});

test('boutique : recharge de cœurs, double XP cumulable', () => {
  const s = store.load();
  s.coins = 100; s.hearts = 1;
  assert.equal(store.buy('coeurs', 15, 'hearts', 1000), true);
  assert.equal(s.hearts, store.MAX_HEARTS);
  assert.equal(store.buy('double-xp', 30, 'boost', 1000), true);
  assert.equal(store.boostActive(1000 + store.BOOST_MS - 1), true);
  store.buy('double-xp', 30, 'boost', 2000);
  assert.equal(s.boostUntil, 1000 + 2 * store.BOOST_MS);
  assert.equal(s.coins, 25);
  assert.equal(s.owned.includes('coeurs'), false);
});

test('rappel des anciennes versions (heure pile) repris en « HH:00 »', async () => {
  mem.set('doreminute.save.v1', JSON.stringify({ reminder: 8 }));
  const fresh = await import('../src/store.ts?migration');
  assert.equal(fresh.load().reminderAt, '08:00');
});
