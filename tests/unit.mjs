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

// Rythme : notation des taps simulés (src/rhythm.ts)
const rh = await import('../src/rhythm.ts');

test('rythme : dates attendues, silences ignorés', () => {
  assert.deepEqual(rh.expectedOnsets([1, 1, 2], 500), [0, 500, 1000]);
  assert.deepEqual(rh.expectedOnsets([1, -1, 0.5, 0.5, 1], 600), [0, 1200, 1500, 1800]);
});

test('rythme : taps parfaits et taps légèrement décalés réussis', () => {
  const beat = 750, exp = rh.expectedOnsets([1, 1, 1, 1], beat);
  assert.equal(rh.scoreTaps(exp, exp, beat).ok, true);
  const jitter = [40, -60, 120, -150];
  const s = rh.scoreTaps(exp.map((e, i) => e + jitter[i]), exp, beat);
  assert.equal(s.ok, true);
  assert.equal(s.good, 4);
  assert.deepEqual(s.hits.slice(0, 2), ['ok', 'ok']);
});

test('rythme : une note ratée sur 8 passe, trois non', () => {
  const beat = 500, exp = rh.expectedOnsets([0.5, 0.5, 1, 0.5, 0.5, 1, 1, 1], beat);
  const oneMiss = exp.filter((_, i) => i !== 3);
  const s1 = rh.scoreTaps(oneMiss, exp, beat);
  assert.equal(s1.ok, true);
  assert.equal(s1.hits[3], 'miss');
  const s3 = rh.scoreTaps(exp.filter((_, i) => i % 3 !== 0), exp, beat);
  assert.equal(s3.ok, false);
});

test('rythme : taps en trop (silences) et taps tous décalés d\'un temps refusés', () => {
  const beat = 600, pattern = [1, -1, 1, 1], exp = rh.expectedOnsets(pattern, beat);
  const s = rh.scoreTaps([0, 600, 1200, 1800], exp, beat);
  assert.equal(s.extra, 1);
  assert.equal(s.ok, false);
  assert.equal(rh.scoreTaps(exp.map(e => e + beat / 2), exp, beat).ok, false);
  assert.equal(rh.scoreTaps([], exp, beat).ok, false);
});

test('rythme : double tap rapide sur une note compté en trop', () => {
  const beat = 500, exp = rh.expectedOnsets([2, 2], beat);
  const s = rh.scoreTaps([0, 30, 1000], exp, beat);
  assert.equal(s.good, 2);
  assert.equal(s.extra, 1);
  assert.equal(s.ok, false);
});

test('rythme : latence Bluetooth compensée par le calibrage', () => {
  const beat = 750, exp = rh.expectedOnsets([1, 1, 1, 1, 1, 1, 1, 1], beat);
  const late = exp.map(e => e + 250);
  assert.equal(rh.scoreTaps(late, exp, beat).ok, false);
  const off = rh.calibrationOffset(late.map((t, i) => t - exp[i] + (i % 2 ? 10 : -10)));
  assert.equal(off, 250);
  assert.equal(rh.scoreTaps(late.map(t => t - off), exp, beat).ok, true);
  assert.equal(rh.calibrationOffset([NaN, 5]), 0);
});

test('rythme : tolérance bornée par l\'écart entre doubles croches', () => {
  const exp = rh.expectedOnsets([0.25, 0.25, 0.25, 0.25], 750);
  assert.ok(rh.tolerance(exp, 750) < 187.5 / 2 + 1);
  assert.equal(rh.allowedErrors(3), 0);
  assert.equal(rh.allowedErrors(8), 1);
  assert.equal(rh.allowedErrors(12), 2);
});

// Théorie et exercices générés (src/theory.ts, src/drill.ts)
const th = await import('../src/theory.ts');
const dr = await import('../src/drill.ts');

test('théorie : intervalles bien orthographiés', () => {
  assert.deepEqual(th.intervalNotes('C4', '3M'), ['C4', 'E4']);
  assert.deepEqual(th.intervalNotes('D4', '3M'), ['D4', 'F#4']);
  assert.deepEqual(th.intervalNotes('E4', '3m'), ['E4', 'G4']);
  assert.deepEqual(th.intervalNotes('B3', '5J'), ['B3', 'F#4']);
  assert.deepEqual(th.intervalNotes('B3', '5d'), ['B3', 'F4']);
  assert.deepEqual(th.intervalNotes('F4', '4A'), ['F4', 'B4']);
  assert.deepEqual(th.intervalNotes('A4', '8J'), ['A4', 'A5']);
  assert.equal(th.intervalOf('E4', 'C5').code, '6m');
  assert.equal(th.intervalOf('C4', 'G4').number, 5);
});

test('théorie : accords, renversements, armures, gammes', () => {
  assert.deepEqual(th.chordNotes('C4', 'M'), ['C4', 'E4', 'G4']);
  assert.deepEqual(th.chordNotes('D4', 'm'), ['D4', 'F4', 'A4']);
  assert.deepEqual(th.chordNotes('B3', 'dim'), ['B3', 'D4', 'F4']);
  assert.deepEqual(th.chordNotes('C4', 'aug'), ['C4', 'E4', 'G#4']);
  assert.deepEqual(th.chordNotes('G4', '7'), ['G4', 'B4', 'D5', 'F5']);
  assert.deepEqual(th.chordNotes('C4', 'M', 1), ['E4', 'G4', 'C5']);
  assert.deepEqual(th.chordNotes('C4', 'M', 2), ['G4', 'C5', 'E5']);
  assert.equal(th.keyName(0), 'Do majeur');
  assert.equal(th.keyName(2), 'Ré majeur');
  assert.equal(th.keyName(-3), 'Mi♭ majeur');
  assert.equal(th.keyName(1, true), 'Mi mineur');
  assert.equal(th.keyName(-1, true), 'Ré mineur');
  assert.equal(th.keyName(3, true), 'Fa♯ mineur');
  assert.deepEqual(th.scaleNotes('D4', 'major'), ['D4', 'E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5']);
  assert.deepEqual(th.scaleNotes('A4', 'harmonic'), ['A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G#5', 'A5']);
  assert.deepEqual(th.naturalRange('A3', 'D4'), ['A3', 'B3', 'C4', 'D4']);
});

test('drill : séries valides, bonne réponse toujours présente', () => {
  const rnd = dr.seeded(42);
  const specs = [
    { type: 'drill', kind: 'name', count: 30, clef: 'treble', range: ['C4', 'G5'] },
    { type: 'drill', kind: 'tap', count: 30, clef: 'bass', range: ['E2', 'C4'] },
    { type: 'drill', kind: 'place', count: 10, clef: 'treble', range: ['C4', 'G5'] },
    { type: 'drill', kind: 'interval', count: 30, range: ['C4', 'C5'], quality: true, intervals: ['2m', '2M', '3m', '3M', '4J', '5J', '6m', '6M', '8J'] },
    { type: 'drill', kind: 'ear-interval', count: 20, range: ['C4', 'G4'] },
    { type: 'drill', kind: 'chord', count: 30, qualities: ['M', 'm', 'dim', 'aug'] },
    { type: 'drill', kind: 'chord', count: 20, inversions: true, ask: 'inversion' },
    { type: 'drill', kind: 'key', count: 20, keys: [0, 1, 2, -1, -2], minor: true },
    { type: 'drill', kind: 'scale', count: 10, scales: ['major', 'minor', 'harmonic'] },
  ];
  for (const sp of specs) {
    const list = dr.drillSeries(sp, rnd);
    assert.equal(list.length, sp.count);
    for (const ex of list) {
      assert.ok(ex.skill, 'compétence suivie');
      if (ex.type === 'qcm' || ex.type === 'ear') {
        assert.ok(ex.answer >= 0 && ex.answer < ex.choices.length, ex.prompt);
        assert.equal(new Set(ex.choices).size, ex.choices.length, 'choix distincts');
      }
      if (ex.type === 'tapnote') assert.ok(ex.notes[ex.answer]);
    }
    // jamais deux fois de suite la même question
    for (let i = 1; i < list.length; i++) if (sp.kind !== 'scale' && sp.kind !== 'chord') assert.notEqual(list[i].skill, list[i - 1].skill);
  }
  // nom de note : la réponse correspond bien à la note affichée
  for (const ex of dr.drillSeries(specs[0], rnd)) assert.equal(ex.choices[ex.answer], th.pitchName(ex.staff.notes[0]));
  // intervalle : la réponse correspond aux deux notes
  for (const ex of dr.drillSeries(specs[3], rnd)) {
    const [a, b] = ex.staff.notes;
    assert.equal(ex.choices[ex.answer], th.INTERVALS[th.intervalOf(a, b).code][2]);
  }
});

test('drill : rythmes générés qui remplissent la mesure', () => {
  const rnd = dr.seeded(7);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'rhythm', count: 20, beats: 4, bars: 2, cells: [[1], [2], [0.5, 0.5], [-1], [1.5, 0.5]] }, rnd)) {
    assert.equal(ex.pattern.reduce((a, b) => a + Math.abs(b), 0), 8);
    assert.ok(ex.pattern[0] > 0);
  }
});

test('drill : la pondération ressort les points faibles', () => {
  const rnd = dr.seeded(3);
  const sp = { type: 'drill', kind: 'name', count: 400, clef: 'treble', notes: ['C4', 'E4', 'G4', 'B4'] };
  const w = sk => (sk === 'note:treble:E4' ? 10 : 1);
  const list = dr.drillSeries(sp, rnd, w);
  const e4 = list.filter(x => x.skill === 'note:treble:E4').length;
  assert.ok(e4 > 150, `E4 tiré ${e4} fois sur 400`);
});

test('store : statistiques par compétence et poids', () => {
  const s = store.load();
  store.recordSkill('note:treble:F5', false, 3000);
  store.recordSkill('note:treble:F5', false, 3000);
  for (let i = 0; i < 6; i++) store.recordSkill('note:treble:G4', true, 900);
  assert.equal(s.skills['note:treble:G4'].ok, 6);
  assert.ok(store.skillWeight('note:treble:F5') > store.skillWeight('note:treble:G4') * 4);
  assert.equal(store.skillWeight('note:treble:A9'), 2);
  assert.equal(store.weakest('note:treble:')[0][0], 'note:treble:F5');
});

test('leçons JSON : chaque série « drill » produit des exercices valides', async () => {
  const fs = await import('node:fs');
  const files = fs.readdirSync('lessons').filter(f => f.endsWith('.json'));
  const rnd = dr.seeded(11);
  let total = 0;
  for (const f of files) {
    const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
    const list = dr.expandLesson(l, rnd);
    total += list.length;
    for (const ex of list) {
      if (ex.type === 'qcm' || ex.type === 'ear') assert.ok(ex.answer >= 0 && ex.answer < ex.choices.length, `${l.id} : ${ex.prompt}`);
      if (ex.type === 'tapnote') assert.ok(ex.answer >= 0 && ex.answer < ex.notes.length, `${l.id} : ${ex.prompt}`);
      if (ex.type === 'rhythm') assert.ok(ex.pattern.length > 0);
      if (ex.playDur) assert.equal(ex.playDur.length, ex.play.length, `${l.id} : durées du thème`);
      if (ex.staff?.durations) assert.equal(ex.staff.durations.length, ex.staff.notes.length, `${l.id} : durées de la portée`);
    }
  }
  assert.ok(total > 100);
});

test('drill : dictées de rythme et de mélodie (choix en portées, réponse unique)', () => {
  const rnd = dr.seeded(9);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-rhythm', count: 12, cells: [[1], [2], [0.5, 0.5], [-1]] }, rnd)) {
    assert.equal(ex.type, 'ear');
    assert.ok(ex.choices.every(c => c.includes('<svg')));
    assert.equal(new Set(ex.choices).size, ex.choices.length);
    assert.equal(ex.play.length, ex.playDur.length);
    assert.equal(ex.playDur.reduce((a, b) => a + b, 0), 4);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-melody', count: 12, range: ['C4', 'G4'], length: 4 }, rnd)) {
    assert.equal(ex.play.length, 4);
    assert.ok(ex.choices.length >= 2 && ex.answer >= 0);
    assert.equal(new Set(ex.choices).size, ex.choices.length);
  }
});

test('théorie : degrés naturels et enharmonies', () => {
  assert.equal(th.natStep('D4', 2), 'F4');
  assert.equal(th.natStep('B4', 1), 'C5');
  assert.equal(th.natStep('C4', -1), 'B3');
  assert.equal(th.natStep('G4', 7), 'G5');
  assert.equal(th.enharmonic('C#4'), 'Db4');
  assert.equal(th.enharmonic('Bb3'), 'A#3');
  assert.equal(th.enharmonic('E4'), 'Fb4');
  assert.equal(th.enharmonic('B#3'), 'C4');
  assert.equal(th.enharmonic('Cb5'), 'B4');
});

test('drill : construire un intervalle (au-dessus, en dessous, octave)', () => {
  const rnd = dr.seeded(5);
  for (const down of [false, true]) {
    const list = dr.drillSeries({ type: 'drill', kind: 'build-interval', count: 40, range: ['C4', 'G4'], intervals: ['2M', '3M', '4J', '5J', '6M', '8J'], down }, rnd);
    for (const ex of list) {
      assert.equal(ex.type, 'place');
      assert.ok(ex.exact && ex.given.length === 1);
      const [lo, hi] = down ? [ex.answer, ex.given[0]] : [ex.given[0], ex.answer];
      const n = th.intervalOf(lo, hi).number;
      const word = n === 8 ? 'octave' : th.NUMBER_NAMES[n - 1];
      assert.ok(ex.prompt.includes(word), `${ex.prompt} → ${ex.answer}`);
      const r = th.naturalRange(ex.range[0], ex.range[1]);
      assert.ok(r.includes(ex.answer) && !r.includes(ex.given[0]), 'réponse dans la plage, pas la note donnée');
    }
  }
});

test('drill : octaves, gamme à corriger, enharmonies, armure + bécarre', () => {
  const rnd = dr.seeded(8);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'octave', count: 30, range: ['C4', 'C6'] }, rnd)) {
    const t = ex.notes[ex.answer];
    const twin = ex.notes.find(n => n !== t && th.pitchName(n) === th.pitchName(t));
    assert.ok(twin, 'deux notes de même nom');
    const higher = th.intervalOf(twin, t).semis > 0;
    assert.equal(ex.prompt.includes('aigu'), higher, ex.prompt);
    assert.equal(ex.notes.filter(n => th.pitchName(n) === th.pitchName(t)).length, 2);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'scale-fix', count: 40, scales: ['major', 'harmonic'], roots: ['C4', 'G4', 'D4', 'F4', 'A4'] }, rnd)) {
    const kind = ex.prompt.includes('harmonique') ? 'harmonic' : 'major';
    const tonic = ex.notes[0];
    const good = th.scaleNotes(tonic, kind);
    const diff = ex.notes.map((n, i) => (n !== good[i] ? i : -1)).filter(i => i >= 0);
    assert.deepEqual(diff, [ex.answer], ex.prompt);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'enharmonic', count: 20, notes: ['C#4', 'Db4', 'F#4', 'Gb4', 'A#4', 'Bb4', 'E4', 'B4'] }, rnd)) {
    const [n] = ex.staff.notes;
    const e = th.enharmonic(n);
    assert.equal(ex.staff.notes.length, 1, 'la réponse n\'est pas affichée');
    assert.equal(ex.choices[ex.answer], th.pitchName(e));
    assert.equal(new Set(ex.choices).size, ex.choices.length);
    // un seul choix sonne comme la note
    const audio = ex.choices.filter(c => c === th.pitchName(e));
    assert.equal(audio.length, 1, `${n} ${ex.choices}`);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'name', count: 20, key: 1, notes: ['F4', 'F#4', 'G4', 'C5'] }, rnd)) {
    assert.equal(ex.staff.key, 1);
    assert.equal(ex.choices[ex.answer], th.pitchName(ex.staff.notes[0]));
  }
});

test('drill : rythmes en 6/8 (pulsation croche) et triolets', () => {
  const rnd = dr.seeded(4);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'rhythm', count: 20, beats: 6, pulse: 0.5, meter: [6, 8], bars: 1, cells: [[1.5], [1, 0.5], [0.5, 0.5, 0.5]] }, rnd)) {
    assert.ok(Math.abs(ex.pattern.reduce((a, b) => a + Math.abs(b), 0) - 3) < 1e-6);
    assert.deepEqual([ex.pulse, ex.meter], [0.5, [6, 8]]);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'rhythm', count: 20, beats: 2, cells: [[1], [0.3333, 0.3333, 0.3334], [0.5, 0.5]] }, rnd)) {
    assert.ok(Math.abs(ex.pattern.reduce((a, b) => a + Math.abs(b), 0) - 2) < 1e-3);
  }
});

test('entraînement : chaque notion de data/practice.json produit des exercices valides', async () => {
  const fs = await import('node:fs');
  const topics = JSON.parse(fs.readFileSync('data/practice.json', 'utf8'));
  const ids = new Set(fs.readdirSync('lessons').map(f => JSON.parse(fs.readFileSync('lessons/' + f, 'utf8')).id));
  const rnd = dr.seeded(21);
  for (const t of topics) {
    assert.ok(!t.unlockAfter || ids.has(t.unlockAfter), `${t.id} : leçon ${t.unlockAfter} introuvable`);
    for (const d of t.drills) for (const ex of dr.drillSeries({ ...d, count: 15 }, rnd)) {
      assert.ok(ex.skill, t.id);
      if (ex.type === 'qcm' || ex.type === 'ear') assert.ok(ex.answer >= 0 && ex.answer < ex.choices.length, t.id);
      if (ex.type === 'tapnote') assert.ok(ex.answer >= 0 && ex.answer < ex.notes.length, t.id);
    }
  }
});

test('store : série parfaite, record par notion', () => {
  const s = store.load();
  assert.equal(store.recordSeries('p-x', 7), true);
  assert.equal(store.recordSeries('p-x', 5), false);
  assert.equal(s.series['p-x'], 7);
});

test('leçons : pas plus de 3 exercices générés de la même forme d\'affilée quand la leçon mélange les formes', async () => {
  const fs = await import('node:fs');
  const rnd = dr.seeded(13);
  for (const f of fs.readdirSync('lessons')) {
    const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
    if (l.mix === false) continue;
    const gen = dr.expandLesson(l, rnd).filter(e => e.gen);
    const forms = gen.map(dr.formOf);
    const counts = {};
    forms.forEach(x => (counts[x] = (counts[x] ?? 0) + 1));
    const top = Math.max(0, ...Object.values(counts));
    // possible seulement si la forme dominante laisse assez d'autres exercices pour l'entrecouper
    if (top > 3 * (gen.length - top + 1)) continue;
    let run = 1;
    for (let i = 1; i < forms.length; i++) { run = forms[i] === forms[i - 1] ? run + 1 : 1; assert.ok(run <= 3, `${l.id} : ${forms.slice(Math.max(0, i - 4), i + 1)}`); }
  }
});

test('théorie : accords des degrés, toniques des tonalités', () => {
  assert.deepEqual(th.degreeChord('C4', 'V'), { notes: ['G4', 'B4', 'D5'], quality: 'M' });
  assert.deepEqual(th.degreeChord('C4', 'VI'), { notes: ['A4', 'C5', 'E5'], quality: 'm' });
  assert.deepEqual(th.degreeChord('G4', 'IV'), { notes: ['C5', 'E5', 'G5'], quality: 'M' });
  assert.equal(th.degreeChord('C4', 'VII').quality, 'dim');
  assert.equal(th.keyTonic(1), 'G4');
  assert.equal(th.keyTonic(0, true), 'A4');
  assert.equal(th.keyTonic(1, true), 'E4');
  assert.equal(th.keyOfTonic('Bb3'), -2);
});

test('drill : tonalité d\'une mélodie, accord d\'une mesure, lecture rythmique', () => {
  const rnd = dr.seeded(17);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'tonality', count: 40, keys: [0, 1, -1, 2], minor: true }, rnd)) {
    const right = ex.choices[ex.answer];
    const minor = right.includes('mineur');
    const k = [0, 1, -1, 2].find(k => th.keyName(k, minor) === right);
    const tonic = th.keyTonic(k, minor);
    const scale = th.scaleNotes(tonic, minor ? 'harmonic' : 'major').map(th.pitchName);
    for (const n of ex.staff.notes) assert.ok(scale.includes(th.pitchName(n)), `${n} hors de ${right}`);
    assert.equal(th.pitchName(ex.staff.notes.at(-1)), th.pitchName(tonic), 'finit sur la tonique');
    // la mélodie n'appartient à aucune autre tonalité proposée
    for (const c of ex.choices) if (c !== right) {
      const mi = c.includes('mineur'); const kk = [0, 1, -1, 2].find(x => th.keyName(x, mi) === c);
      const other = th.scaleNotes(th.keyTonic(kk, mi), mi ? 'harmonic' : 'major').map(th.pitchName);
      const fits = ex.staff.notes.every(n => other.includes(th.pitchName(n))) && th.pitchName(ex.staff.notes.at(-1)) === other[0];
      assert.ok(!fits, `${ex.staff.notes} ambiguë : ${right} / ${c}`);
    }
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'harmonize', count: 30, roots: ['C4', 'G4', 'F4'], degrees: ['I', 'IV', 'V'] }, rnd)) {
    const deg = ex.choices[ex.answer].match(/\((\w+)\)/)[1];
    const tonic = { 0: 'C4', 1: 'G4', [-1]: 'F4' }[ex.staff.key];
    const tones = th.degreeChord(tonic, deg).notes.map(th.pitchName);
    assert.ok(ex.staff.notes.every(n => tones.includes(th.pitchName(n))));
    assert.equal(ex.staff.notes.length, 4);
    assert.equal(new Set(ex.choices).size, ex.choices.length);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'read-rhythm', count: 15, range: ['E4', 'E5'], cells: [[1], [2], [0.5, 0.5], [-1]] }, rnd)) {
    assert.equal(ex.type, 'rhythm');
    assert.equal(ex.notes.length, ex.pattern.length);
    ex.pattern.forEach((d, i) => assert.equal(d < 0, ex.notes[i] === 'r'));
  }
});

test('drill : dictée à placer (note jouée, référence donnée)', () => {
  const rnd = dr.seeded(23);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-place', count: 20, range: ['C4', 'C5'], ref: 'C4' }, rnd)) {
    assert.equal(ex.type, 'place');
    assert.deepEqual(ex.play, ['C4', ex.answer]);
    assert.deepEqual(ex.given, ['C4']);
    assert.ok(th.naturalRange(...ex.range).includes(ex.answer) && ex.answer !== 'C4');
  }
});

test('drill : notes en lettres et chiffrages d\'accords (C, Am, G7)', () => {
  assert.equal(th.chordSymbol('A3', 'm'), 'Am');
  assert.equal(th.chordSymbol('G4', '7'), 'G7');
  assert.equal(th.chordSymbol('Bb3', 'M'), 'B♭');
  assert.equal(th.chordSymbol('F#4', 'm7'), 'F♯m7');
  const rnd = dr.seeded(29);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'name', count: 20, letters: true, range: ['C4', 'A5'] }, rnd)) {
    assert.equal(ex.choices[ex.answer], th.letterName(ex.staff.notes[0]));
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'chord', ask: 'symbol', count: 30, qualities: ['M', 'm', '7'], roots: ['C4', 'D4', 'F4', 'G4', 'A4'] }, rnd)) {
    const notes = ex.staff.notes[0].split('+');
    const third = th.intervalOf(notes[0], notes[1]).semis;
    const q = notes.length === 4 ? '7' : third === 4 ? 'M' : 'm';
    assert.equal(ex.choices[ex.answer], th.chordSymbol(notes[0], q));
    assert.equal(new Set(ex.choices).size, ex.choices.length);
  }
});

test('drill : construire un intervalle qualifié et une gamme degré par degré', () => {
  const rnd = dr.seeded(31);
  for (const down of [false, true]) for (const ex of dr.drillSeries({ type: 'drill', kind: 'build-interval', quality: true, down, count: 40, range: ['C4', 'A4'], intervals: ['2m', '3M', '3m', '4J', '4A', '5J', '6m', '7M', '8J'] }, rnd)) {
    assert.ok(ex.accidentals && ex.exact);
    const [lo, hi] = down ? [ex.answer, ex.given[0]] : [ex.given[0], ex.answer];
    const code = th.intervalOf(lo, hi).code;
    assert.ok(code && ex.prompt.includes(th.INTERVALS[code][2]), `${ex.prompt} → ${ex.answer}`);
    assert.ok(Math.abs((ex.answer.length === 4 ? 1 : 0)) <= 1 && !/##|bb/.test(ex.answer.slice(1)));
    const r = th.naturalRange(ex.range[0], ex.range[1]);
    assert.ok(r.includes(ex.answer[0] + ex.answer.slice(-1)), 'lettre dans la plage');
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'build-scale', count: 30, scales: ['major', 'harmonic'], roots: ['C4', 'G4', 'D4', 'F4', 'A4'] }, rnd)) {
    const kind = ex.prompt.includes('harmonique') ? 'harmonic' : 'major';
    const sc = th.scaleNotes(ex.given[0], kind);
    assert.deepEqual([...ex.given, ex.answer], sc.slice(0, ex.given.length + 1));
    assert.ok(ex.prompt.includes(`${ex.given.length + 1}e note`));
  }
});

test('drill : signes dessinés (nuances, articulations, reprises)', async () => {
  const { staffSvg } = await import('../src/staff.ts');
  const rnd = dr.seeded(37);
  const signs = { p: 'doux', mf: 'moyennement fort', stacc: 'piqué', fermata: 'tenir', repeat: 'rejouer' };
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'sign', count: 20, range: ['E4', 'D5'], signs }, rnd)) {
    const k = ex.skill.split(':')[1];
    assert.equal(ex.choices[ex.answer], signs[k]);
    assert.equal(ex.staff.repeat, k === 'repeat');
    if (k !== 'repeat') assert.ok(ex.staff.marks.includes(k));
    const svg = staffSvg(ex.staff.notes, 'treble', { durations: ex.staff.durations, time: ex.staff.time, marks: ex.staff.marks, repeat: ex.staff.repeat });
    assert.ok(svg.includes('<svg') && !svg.includes('NaN'));
  }
});

test('drill : dictée note après note et grilles d\'accords à l\'oreille', () => {
  const rnd = dr.seeded(41);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-dictation', count: 20, range: ['C4', 'C5'], length: 5 }, rnd)) {
    assert.equal(ex.type, 'place');
    assert.deepEqual([...ex.given, ex.answer], ex.play.slice(0, ex.given.length + 1));
    assert.ok(ex.prompt.includes(`${ex.given.length + 1}e note`));
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-progression', count: 20, roots: ['C4', 'G4'] }, rnd)) {
    assert.equal(ex.play.length, 4);
    const right = ex.choices[ex.answer].split(' – ');
    // chaque accord joué : sa basse porte la lettre du chiffrage
    ex.play.forEach((ch, i) => assert.equal(th.letterName(ch.split('+')[0]), right[i].replace(/m$/, '')));
    assert.equal(new Set(ex.choices).size, ex.choices.length);
  }
});

test('théorie : pentatoniques et gamme blues', () => {
  assert.deepEqual(th.scaleNotes('C4', 'pentatonic'), ['C4', 'D4', 'E4', 'G4', 'A4', 'C5']);
  assert.deepEqual(th.scaleNotes('A3', 'minorpent'), ['A3', 'C4', 'D4', 'E4', 'G4', 'A4']);
  assert.deepEqual(th.scaleNotes('E4', 'minorpent'), ['E4', 'G4', 'A4', 'B4', 'D5', 'E5']);
  assert.deepEqual(th.scaleNotes('A3', 'blues'), ['A3', 'C4', 'D4', 'Eb4', 'E4', 'G4', 'A4']);
  assert.deepEqual(th.scaleNotes('C4', 'blues'), ['C4', 'Eb4', 'F4', 'Gb4', 'G4', 'Bb4', 'C5']);
});

test('drill : gamme blues à corriger sans ambiguïté, grille blues en 7e', () => {
  const rnd = dr.seeded(43);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'scale-fix', count: 40, scales: ['blues', 'minorpent'], roots: ['A4', 'E4', 'D4'] }, rnd)) {
    const w = ex.notes[ex.answer];
    const others = ex.notes.filter((_, i) => i !== ex.answer).map(n => th.pitchName(n));
    assert.ok(!ex.notes.some((n, i) => i !== ex.answer && Math.abs(th.intervalOf(n, w).semis) % 12 === 0), `${ex.notes}`);
    assert.ok(others.length > 0);
  }
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-progression', count: 10, roots: ['C4'], sevenths: true, progressions: [['I', 'I', 'I', 'I'], ['IV', 'IV', 'I', 'I'], ['V', 'IV', 'I', 'V']] }, rnd)) {
    assert.ok(ex.choices[ex.answer].split(' – ').every(c => c.endsWith('7')));
    assert.ok(ex.play.every(ch => ch.split('+').length === 5));
  }
});

test('théorie : power chords', () => {
  assert.deepEqual(th.chordNotes('E3', '5'), ['E3', 'B3', 'E4']);
  assert.deepEqual(th.chordNotes('A3', '5'), ['A3', 'E4', 'A4']);
  assert.equal(th.chordSymbol('E3', '5'), 'E5');
  const rnd = dr.seeded(47);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-chord', count: 10, qualities: ['5', 'M', 'm'], roots: ['E3', 'A3', 'D4'] }, rnd)) assert.ok(ex.answer >= 0);
});

test('théorie : accords de 7e des degrés (jazz)', () => {
  const q = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'].map(d => th.degreeSeventh('C4', d)).map(c => th.chordSymbol(c.notes[0], c.quality));
  assert.deepEqual(q, ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);
  assert.deepEqual(th.degreeSeventh('F4', 'II').notes, ['G4', 'Bb4', 'D5', 'F5']);
  const rnd = dr.seeded(53);
  for (const ex of dr.drillSeries({ type: 'drill', kind: 'ear-progression', count: 10, jazz: true, roots: ['C4', 'F4'], progressions: [['II', 'V', 'I'], ['I', 'VI', 'II', 'V']] }, rnd)) {
    assert.ok(ex.play.every(ch => ch.split('+').length === 5));
    assert.ok(/7/.test(ex.choices[ex.answer]));
  }
});

test('théorie : modes', () => {
  assert.deepEqual(th.scaleNotes('D4', 'dorian'), ['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5']);
  assert.deepEqual(th.scaleNotes('E4', 'phrygian'), ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5']);
  assert.deepEqual(th.scaleNotes('F4', 'lydian'), ['F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5']);
  assert.deepEqual(th.scaleNotes('G4', 'mixolydian'), ['G4', 'A4', 'B4', 'C5', 'D5', 'E5', 'F5', 'G5']);
  assert.deepEqual(th.scaleNotes('A4', 'phrygian'), ['A4', 'Bb4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5']);
});

test('quête d\'équipe : XP de la bande cette semaine, récompense une fois', () => {
  const s = store.load();
  const now = new Date('2026-12-09T12:00:00');
  const wk = store.weekStart(now);
  s.friends = [{ id: 'a', name: 'A', xp: 0, streak: 0, badges: 0, lessons: 0, weekXp: 500, week: wk }, { id: 'b', name: 'B', xp: 0, streak: 0, badges: 0, lessons: 0, weekXp: 900, week: '2026-11-30' }];
  s.history = { '2026-12-08': 50 };
  let q = store.questProgress(now);
  assert.deepEqual([q.team, q.goal, q.members, q.done], [550, 600, 2, false]);
  assert.equal(store.claimQuest(now), 0);
  s.history['2026-12-09'] = 60;
  q = store.questProgress(now);
  assert.ok(q.done);
  const coins = s.coins;
  assert.equal(store.claimQuest(now), store.QUEST_COINS);
  assert.equal(s.coins, coins + store.QUEST_COINS);
  assert.equal(store.claimQuest(now), 0);
  s.friends = [];
});

test('théorie : gamme par tons', () => {
  assert.deepEqual(th.scaleNotes('C4', 'wholetone'), ['C4', 'D4', 'E4', 'F#4', 'G#4', 'A#4', 'C5']);
  assert.deepEqual(th.scaleNotes('D4', 'wholetone'), ['D4', 'E4', 'F#4', 'G#4', 'A#4', 'B#4', 'D5']);
});

test('leçons : toutes les notes générées s\'écrivent sur la portée (20 tirages par leçon)', async () => {
  const fs = await import('node:fs');
  const { staffSvg } = await import('../src/staff.ts');
  const { parseNote } = await import('../src/audio.ts');
  const files = fs.readdirSync('lessons');
  for (let seed = 1; seed <= 20; seed++) {
    const rnd = dr.seeded(seed * 101);
    for (const f of files) {
      const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
      for (const ex of dr.expandLesson(l, rnd)) {
        const notes = [...(ex.staff?.notes ?? []), ...(ex.type === 'tapnote' ? ex.notes : []), ...(ex.type === 'place' ? [ex.answer, ...(ex.given ?? [])] : []), ...(ex.play ?? [])];
        for (const n of notes) for (const q of n.split('+')) if (q !== 'r') assert.doesNotThrow(() => parseNote(q), `${l.id} : ${q}`);
        if (ex.staff) staffSvg(ex.staff.notes, ex.staff.clef, { durations: ex.staff.durations, key: ex.staff.key });
      }
    }
  }
});

test('explications : position des notes, intervalles, armures, gammes, rythmes', async () => {
  const x = await import('../src/explain.ts');
  assert.equal(x.notePosition('E4'), '1re ligne');
  assert.equal(x.notePosition('F4'), '1er interligne');
  assert.equal(x.notePosition('B4'), '3e ligne');
  assert.equal(x.notePosition('D4'), 'juste sous la portée');
  assert.equal(x.notePosition('C4'), '1re ligne supplémentaire en dessous');
  assert.equal(x.notePosition('B3'), 'sous la 1re ligne supplémentaire');
  assert.equal(x.notePosition('G5'), 'juste au-dessus de la portée');
  assert.equal(x.notePosition('A5'), '1re ligne supplémentaire au-dessus');
  assert.equal(x.notePosition('G2', 'bass'), '1re ligne');
  assert.equal(x.notePosition('C4', 'alto'), '3e ligne');
  assert.match(x.explainNote('C4'), /Do central/);
  assert.match(x.explainNote('F#4', 'treble', 1), /armure/);
  assert.match(x.explainNote('F4', 'treble', 1), /bécarre annule le dièse/);
  const iv = x.explainInterval('C4', 'E4');
  assert.match(iv, /Do-Ré-Mi = 3 notes/); assert.match(iv, /4 demi-tons : tierce majeure/);
  assert.match(x.explainInterval('A4', 'A5'), /une octave ; 12 demi-tons/);
  assert.match(x.explainKey(2), /Fa♯, Do♯.*Ré majeur/);
  assert.match(x.explainKey(-3), /avant-dernier bémol, Mi♭, donne Mi♭ majeur/);
  assert.match(x.explainKey(1, true), /Mi mineur/);
  assert.match(x.explainScale('D4', 'major'), /Ré Mi Fa♯ Sol La Si Do♯ Ré \(T T ½ T T T ½\)/);
  assert.match(x.explainScale('A4', 'harmonic'), /½ 1½ ½/);
  assert.equal(x.explainRhythm([1, 0.5, 0.5, -1, 1]), 'noire (1) + croche (½) + croche (½) + soupir (1) + noire (1) = 4 temps (on ne tape pas les silences).');
  assert.match(x.explainChord(['C4', 'E4', 'G4'], 'M'), /Do-Mi tierce majeure \+ Mi-Sol tierce mineure → accord majeur/);
});

test('explications : (presque) chaque exercice des leçons en a une, juste ou fausse', async () => {
  const fs = await import('node:fs');
  const x = await import('../src/explain.ts');
  const rnd = dr.seeded(77);
  let n = 0, with_ = 0;
  const missing = new Map();
  for (const f of fs.readdirSync('lessons')) {
    const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
    for (const ex of dr.expandLesson(l, rnd)) {
      if (!ex.gen) continue;
      n++;
      const e = x.explainExercise(ex);
      if (e) { with_++; assert.ok(!/undefined|NaN/.test(e), `${l.id} : ${e}`); }
      else missing.set(ex.skill?.split(':')[0], (missing.get(ex.skill?.split(':')[0]) ?? 0) + 1);
    }
  }
  // seuls les signes (le sens est déjà la réponse) n'ont pas d'explication calculée
  assert.deepEqual([...missing.keys()].filter(k => k !== 'sign'), [], JSON.stringify([...missing]));
  assert.ok(with_ / n > 0.95, `${with_}/${n}`);
});

test('mémo : fiches valides (notes, tableaux, noms sous les notes)', async () => {
  const fs = await import('node:fs');
  const { parseNote } = await import('../src/audio.ts');
  const memo = JSON.parse(fs.readFileSync('data/memo.json', 'utf8'));
  assert.ok(memo.length >= 10);
  assert.equal(new Set(memo.map(m => m.id)).size, memo.length);
  for (const c of memo) for (const it of c.items) {
    assert.ok(it.text || it.staff || it.table, c.id);
    if (it.staff) {
      for (const n of it.staff.notes) for (const q of n.split('+')) if (q !== 'r') parseNote(q);
      if (Array.isArray(it.staff.labels)) assert.equal(it.staff.labels.length, it.staff.notes.length, c.id);
      if (it.staff.durations) assert.equal(it.staff.durations.length, it.staff.notes.length, c.id);
    }
    if (it.table) assert.ok(it.table.every(r => r.length === it.table[0].length), `${c.id} : tableau irrégulier`);
  }
});

test('explications : chaque exercice écrit à la main en a une', async () => {
  const fs = await import('node:fs');
  const x = await import('../src/explain.ts');
  const missing = [];
  for (const f of fs.readdirSync('lessons')) {
    const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
    l.exercises.forEach((ex, i) => { if (ex.type !== 'drill' && ex.type !== 'info' && !x.explainExercise(ex)) missing.push(`${l.id}#${i}`); });
  }
  assert.deepEqual(missing, []);
});

test('données et CSS : identifiants uniques, liens valides et variables CSS saines', async () => {
  const fs = await import('node:fs');
  const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  const lessons = fs.readdirSync('lessons').map(f => read('lessons/' + f));
  const lessonIds = new Set(lessons.map(l => l.id));
  assert.equal(lessonIds.size, lessons.length, 'identifiants de leçons uniques');
  for (const file of ['data/shop.json', 'data/badges.json', 'data/challenges.json', 'data/duels.json', 'data/practice.json', 'data/memo.json']) {
    const arr = read(file);
    assert.equal(new Set(arr.map(x => x.id)).size, arr.length, `identifiants uniques dans ${file}`);
  }
  for (const file of ['data/duels.json', 'data/practice.json']) {
    for (const item of read(file)) if (item.unlockAfter) assert.ok(lessonIds.has(item.unlockAfter), `${file} : ${item.id} -> ${item.unlockAfter}`);
  }
  for (const b of read('data/badges.json')) {
    if (b.stat.startsWith('unit:')) {
      assert.ok(lessons.some(l => l.unit.startsWith(b.stat.slice(5))), `badge ${b.id} : unité introuvable (${b.stat})`);
    }
  }
  const css = fs.readFileSync('src/style.css', 'utf8');
  for (const m of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    assert.ok(!m[2].includes(`var(${m[1]})`), `variable CSS auto-référentielle : ${m[0]}`);
  }
});

test('drill : cadences (oreille et portée) et noms des degrés', async () => {
  const dr = await import('../src/drill.ts');
  const ex = await import('../src/explain.ts');
  const rnd = dr.seeded(7);
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const e = dr.drillOne({ type: 'drill', kind: 'cadence', count: 1, roots: ['C4', 'G4', 'F4', 'D4'], see: i % 2 === 0 }, rnd);
    const k = e.skill.split(':')[1];
    seen.add(k);
    assert.ok(e.choices[e.answer].startsWith(k === 'demi' ? 'demi-cadence' : k));
    assert.equal(e.play.length, 4);
    if (e.type === 'qcm') assert.equal(e.staff.notes.length, 4);
    assert.ok(ex.explainExercise(e).includes('Cadence'));
  }
  assert.equal(seen.size, 4);
  // parfaite en Do : la dernière paire est Sol majeur → Do majeur, basse sur la fondamentale
  const p = dr.drillOne({ type: 'drill', kind: 'cadence', count: 1, cadences: ['parfaite'] }, rnd);
  assert.deepEqual(p.play.slice(2), ['G3+G4+B4+D5', 'C3+C4+E4+G4']);
  const g = dr.drillOne({ type: 'drill', kind: 'degree', count: 1, roots: ['G4'], degrees: ['V'] }, rnd);
  assert.equal(g.choices[g.answer], 'Ré');
  assert.equal(g.staff.key, 1);
  assert.ok(ex.explainExercise(g).includes('Ré'));
  const s = dr.drillOne({ type: 'drill', kind: 'degree', count: 1, roots: ['D4'], degrees: ['VII'], ask: 'root' }, rnd);
  assert.equal(s.choices[s.answer], 'sensible (VII)');
  assert.equal(s.staff.notes[0], 'C#5');
});

test('drill : synthèse (forme d\'onde, attaque, filtre)', async () => {
  const dr = await import('../src/drill.ts');
  const ex = await import('../src/explain.ts');
  const rnd = dr.seeded(3);
  const tim = { sine: 'sinus', square: 'carré', sawtooth: 'dent de scie' };
  for (const e of dr.drillSeries({ type: 'drill', kind: 'ear-synth', count: 12, range: ['C4', 'C5'], timbres: tim }, rnd)) {
    const k = e.skill.split(':')[2];
    assert.equal(e.synth.wave, k);
    assert.equal(e.choices[e.answer], tim[k]);
    assert.equal(e.play.length, 4);
    assert.ok(ex.explainExercise(e).includes(tim[k]));
  }
  const a = dr.drillOne({ type: 'drill', kind: 'ear-synth', count: 1, synthParam: 'attack', timbres: { '0.45': 'lente' } }, rnd);
  assert.equal(a.synth.attack, 0.45);
  const c = dr.drillOne({ type: 'drill', kind: 'ear-synth', count: 1, synthParam: 'cutoff', timbres: { '350': 'fermé' } }, rnd);
  assert.equal(c.synth.cutoff, 350);
});

test('portée : chiffrages à plusieurs chiffres (5/4, 7/4, 9/8, 12/8)', async () => {
  const { staffSvg } = await import('../src/staff.ts');
  for (const time of [[5, 4], [7, 4], [9, 8], [12, 8], [4, 4]]) {
    const svg = staffSvg(['C5', 'D5'], 'treble', { durations: [1, 1], time });
    const digits = String(time[0]).length + String(time[1]).length;
    assert.equal((svg.match(/class="acc"/g) ?? []).length, digits, `${time}`);
  }
});
