// Test de bout en bout : l'accueil s'affiche, chaque leçon se lance et se termine sans erreur console.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const dist = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let p = path.join(dist, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
  if (!p.startsWith(dist) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}/`;

const lessonDir = path.resolve('lessons');
const lessons = fs.readdirSync(lessonDir).sort().map(f => JSON.parse(fs.readFileSync(path.join(lessonDir, f), 'utf8')));

// Caméra simulée : une vidéo Y4M qui montre le QR code d'un ami (scan de bout en bout)
const { qrMatrix } = await import('../src/qr.ts');
const scanned = { i: 'ami99', n: 'Scanné 📷', x: 10, s: 1, b: 0, l: 1, r: 0, d: '2026-11-28' };
const scannedCode = 'DRM1-' + Buffer.from(JSON.stringify(scanned)).toString('base64url');
fs.mkdirSync('test-results', { recursive: true });
{
  const m = qrMatrix(scannedCode), W = 640, k = Math.floor(W * 0.8 / m.length), off = Math.floor((W - m.length * k) / 2);
  const y = Buffer.alloc(W * W, 235);
  m.forEach((row, r) => row.forEach((dark, c) => {
    if (dark) for (let dy = 0; dy < k; dy++) y.fill(16, (off + r * k + dy) * W + off + c * k, (off + r * k + dy) * W + off + (c + 1) * k);
  }));
  const uv = Buffer.alloc((W / 2) * (W / 2) * 2, 128);
  fs.writeFileSync('test-results/qr.y4m', Buffer.concat([Buffer.from(`YUV4MPEG2 W${W} H${W} F10:1 Ip A1:1 C420jpeg\nFRAME\n`), y, uv]));
}
const executablePath = process.env.CHROMIUM_PATH || undefined;
const browser = await chromium.launch({ executablePath, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-video-capture=${path.resolve('test-results/qr.y4m')}`] });
// animations coupées (prefers-reduced-motion) : clics stables et chemin « mouvement réduit » vérifié
const page = await browser.newPage({ viewport: { width: 390, height: 780 }, reducedMotion: 'reduce' });
await page.addInitScript(() => { window.__DRM_TEST__ = true; });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

const fail = msg => { console.error('ÉCHEC :', msg); process.exitCode = 1; };

await page.goto(url);
await page.waitForSelector('.home .node');
if (!(await page.$('[data-duel][disabled]'))) fail('duel accessible avant le solfège');
if (!(await page.textContent('.title')).includes('Do Ré Minute')) fail('titre absent');
fs.mkdirSync('test-results', { recursive: true });
await page.screenshot({ path: 'test-results/home.png' });

// Mémo : fiches dépliables, une note de la portée se touche pour l'entendre
await page.click('[data-act=memo]');
await page.waitForSelector('.memo [data-memo]');
if ((await page.$$('.memo [data-memo]')).length < 10) fail('mémo : fiches manquantes');
await page.click('[data-memo="cle-sol"] summary');
await page.click('[data-memo="cle-sol"] .mstaff .hit[data-idx="0"]', { force: true });
if (!(await page.$('[data-memo="cle-sol"] .n.play'))) fail('mémo : la note touchée n\'est pas mise en avant');
if (!(await page.textContent('[data-memo="cle-sol"]')).includes('Mi')) fail('mémo : noms des notes absents');
await page.screenshot({ path: 'test-results/memo.png' });
await page.click('[data-act=back]');
await page.waitForSelector('.home .node');
console.log('✔ mémo');

/** Répond juste à l'exercice affiché (lu dans data-ex, exposé en mode test). */
async function answerCurrent(lesson) {
  await page.waitForSelector('.ex[data-ex]');
  const ex = JSON.parse(await page.getAttribute('.ex', 'data-ex'));
  if (ex.type === 'info') {
    if (!fs.existsSync('test-results/info.png')) await page.screenshot({ path: 'test-results/info.png' });
    await page.click('[data-act=next]');
    return ex;
  }
  if (ex.type === 'qcm' || ex.type === 'ear') await page.click(`.choice[data-idx="${ex.answer}"]`);
  else if (ex.type === 'tapnote') await page.click(`.hit[data-idx="${ex.answer}"]`, { force: true });
  else if (ex.type === 'place') {
    if (!fs.existsSync('test-results/place.png')) await page.screenshot({ path: 'test-results/place.png' });
    if (ex.given && !fs.existsSync('test-results/build-interval.png')) await page.screenshot({ path: 'test-results/build-interval.png' });
    const order = n => 'CDEFGAB'.indexOf(n[0]) + 7 * Number(n.slice(-1));
    const nat = n => n[0] + n.slice(-1);
    for (let k = 0; k < 30; k++) {
      const cur = await page.getAttribute('[data-place]', 'data-note');
      if (nat(cur) === nat(ex.answer)) break;
      await page.click(order(cur) < order(ex.answer) ? '[data-act=up]' : '[data-act=down]');
    }
    // note altérée : bouton ♯ ou ♭
    if (ex.accidentals) {
      if (!fs.existsSync('test-results/place-alt.png')) await page.screenshot({ path: 'test-results/place-alt.png' });
      await page.click(`[data-alt="${ex.answer.includes('#') ? 1 : ex.answer[1] === 'b' ? -1 : 0}"]`);
    }
    if (await page.getAttribute('[data-place]', 'data-note') !== ex.answer) fail(`placer : ${await page.getAttribute('[data-place]', 'data-note')} au lieu de ${ex.answer}`);
    await page.click('[data-act=check]');
  }
  else if (ex.type === 'fret') {
    if (!fs.existsSync('test-results/fret.png')) await page.screenshot({ path: 'test-results/fret.png' });
    await page.click(`.fhit[data-s="${ex.answer.string}"][data-f="${ex.answer.fret}"]`, { force: true });
  }
  else if (ex.type === 'rhythm') {
    if (lesson.id === 'sol-lignes') await page.screenshot({ path: 'test-results/rhythm.png' });
    // durée d'une noire (en 6/8, le tempo compte les croches : pulse 0.5)
    const beat = 60000 / ex.bpm / (ex.pulse ?? 1);
    if (ex.meter && !fs.existsSync('test-results/rhythm-68.png')) await page.screenshot({ path: 'test-results/rhythm-68.png' });
    // 1er exercice de rythme : tutoriel, puis écoute du modèle
    if (await page.$('[data-act=tuto]')) {
      await page.screenshot({ path: 'test-results/rhythm-tuto.png' });
      await page.click('[data-act=tuto]');
      await page.click('[data-act=listen]');
      await page.waitForSelector('[data-act=go]:not([disabled])', { timeout: 15000 });
    }
    await page.click('[data-act=go]');
    // horloge absolue : chaque tap est calé sur la date annoncée par l'appli, sans dérive cumulée
    await page.waitForSelector('[data-act=tap][data-start]');
    const start = Number(await page.getAttribute('[data-act=tap]', 'data-start'));
    let at = 0;
    for (const d of ex.pattern) {
      if (d > 0) {
        await page.waitForTimeout(Math.max(0, start + at * beat - Date.now()));
        await page.dispatchEvent('[data-act=tap]', 'pointerdown');
      }
      at += Math.abs(d);
    }
  }
  if (ex.strum && !fs.existsSync('test-results/chord.png')) await page.screenshot({ path: 'test-results/chord.png' });
  if (ex.staff?.clef === 'bass' && !fs.existsSync('test-results/bass.png')) await page.screenshot({ path: 'test-results/bass.png' });
  if (ex.type === 'rhythm' && ex.pattern.some(d => d < 0) && !fs.existsSync('test-results/rests.png')) await page.screenshot({ path: 'test-results/rests.png' });
  if (ex.tab && !fs.existsSync('test-results/tab.png')) await page.screenshot({ path: 'test-results/tab.png' });
  if (ex.work && !fs.existsSync('test-results/classique.png')) await page.screenshot({ path: 'test-results/classique.png' });
  if (lesson.id === 'sol-lignes' && ex.type === 'qcm' && !fs.existsSync('test-results/staff.png')) await page.screenshot({ path: 'test-results/staff.png' });
  await page.waitForSelector('.feedback:not([hidden]) [data-act=next]', { timeout: 15000 });
  // chaque exercice généré explique la réponse (sauf les signes, dont le sens est la réponse)
  if (ex.gen && !ex.skill?.startsWith('sign:') && !(await page.$('.feedback .explain'))) fail(`explication absente : ${ex.skill}`);
  if (ex.gen && !fs.existsSync('test-results/explain.png') && ex.type === 'qcm') await page.screenshot({ path: 'test-results/explain.png' });
  const good = await page.$('.feedback.good');
  if (!good) fail(`réponse refusée dans ${lesson.id} : ${ex.prompt}`);
  if (ex.type === 'rhythm' && !fs.existsSync('test-results/rhythm-result.png')) await page.screenshot({ path: 'test-results/rhythm-result.png' });
  await page.click('[data-act=next]');
  return ex;
}

async function playLesson(lesson, first = false) {
  await page.click(`[data-lesson="${lesson.id}"]`);
  let guard = 0;
  while (guard++ < 80) {
    await page.waitForSelector('.ex[data-ex], .end h1');
    if (await page.$('.end h1')) break;
    await answerCurrent(lesson);
  }
  await page.waitForSelector('.end h1');
  if (!(await page.textContent('.end h1')).includes('terminée')) fail('fin de séance inattendue : ' + lesson.id);
  if (first) {
    if (!(await page.$('.rewards .newbadge'))) fail('aucun badge annoncé après la 1re leçon');
    await page.screenshot({ path: 'test-results/end.png' });
  }
  await page.click('[data-act=home]');
  await page.waitForSelector('.home .node');
}

for (const lesson of lessons) {
  await playLesson(lesson, lesson === lessons[0]);
  console.log('✔ leçon', lesson.id);
}
await page.screenshot({ path: 'test-results/home-done.png' });

// Entraînement illimité : 22 questions sur les notes en clé de sol, bilan, statistiques par note
await page.click('[data-act=practice]');
await page.waitForSelector('.practice [data-practice="p-sol"]:not([disabled])');
await page.screenshot({ path: 'test-results/practice.png' });
await page.click('[data-practice="p-sol"]');
for (let i = 0; i < 22; i++) {
  const ex = await answerCurrent({ id: 'entrainement' });
  if (ex.gen !== true || !ex.skill?.startsWith('note:treble:')) fail('entraînement : exercice inattendu ' + JSON.stringify(ex));
}
// une erreur volontaire : la question revient bientôt
await page.waitForSelector('.ex[data-ex]');
const wrong = JSON.parse(await page.getAttribute('.ex', 'data-ex'));
if (wrong.type === 'qcm') await page.click(`.choice:not([data-idx="${wrong.answer}"])`);
else if (wrong.type === 'tapnote') await page.click(`.hit:not([data-idx="${wrong.answer}"])`, { force: true });
else { await page.click('[data-act=up]'); await page.click('[data-act=check]'); }
await page.waitForSelector('.feedback [data-act=next]');
if (!(await page.textContent('[data-pstat]')).includes('/ 23')) fail('compteur d\'entraînement');
await page.click('[data-act=next]');
await page.click('[data-act=stop]');
await page.waitForSelector('.end h1');
if (!(await page.textContent('.end')).includes('Entraînement terminé')) fail('bilan d\'entraînement absent');
await page.screenshot({ path: 'test-results/practice-end.png' });
await page.click('[data-act=home]');
await page.waitForSelector('.practice .chips .chip');
const prac = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')));
if (prac.practiced < 22 || Object.keys(prac.skills).filter(k => k.startsWith('note:treble:')).length < 5) fail('statistiques par note non enregistrées');
// Série parfaite : 10 bonnes réponses (construire des intervalles, gammes), puis une erreur arrête la série
await page.click('[data-sudden="p-construire"]');
for (let i = 0; i < 10; i++) await answerCurrent({ id: 'serie' });
{
  await page.waitForSelector('.ex[data-ex]');
  const w = JSON.parse(await page.getAttribute('.ex', 'data-ex'));
  if (w.type === 'tapnote') await page.click(`.hit:not([data-idx="${w.answer}"])`, { force: true });
  else if (w.type === 'place') {
    if (await page.getAttribute('[data-place]', 'data-note') === w.answer) await page.click('[data-act=up]');
    await page.click('[data-act=check]');
  } else await page.click(`.choice:not([data-idx="${w.answer}"])`);
  await page.waitForSelector('.feedback.bad [data-act=next]');
  if (!(await page.textContent('.feedback')).includes('10 d\'affilée')) fail('série parfaite : compteur');
  await page.click('[data-act=next]');
  await page.waitForSelector('.end h1');
  if (!(await page.textContent('.end h1')).includes('record')) fail('série parfaite : record absent');
  await page.screenshot({ path: 'test-results/serie-end.png' });
  await page.click('[data-act=home]');
  await page.waitForSelector('[data-sudden="p-construire"]');
  if (!(await page.textContent('[data-sudden="p-construire"]')).includes('· 10')) fail('série parfaite : record non affiché');
  if (!(await page.$('.practice .heat .n.h-good'))) fail('carte de chaleur des notes absente');
  await page.screenshot({ path: 'test-results/practice-heat.png', fullPage: true });
}
// Chrono qui accélère : 5 bonnes réponses, puis on laisse filer le temps
await page.click('[data-chrono="p-sol"]');
for (let i = 0; i < 5; i++) await answerCurrent({ id: 'chrono' });
await page.waitForSelector('.qtimer');
await page.screenshot({ path: 'test-results/chrono.png' });
await page.waitForSelector('.feedback.bad [data-act=next]', { timeout: 12000 });
if (!(await page.textContent('.feedback')).includes('Temps écoulé')) fail('chrono : temps écoulé non signalé');
await page.click('[data-act=next]');
await page.waitForSelector('.end h1');
await page.click('[data-act=home]');
await page.waitForSelector('[data-chrono="p-sol"]');
if (!(await page.textContent('[data-chrono="p-sol"]')).includes('· 5')) fail('chrono : record non affiché');
await page.click('[data-act=back]');
await page.waitForSelector('.home .node');
console.log('✔ entraînement');
const xp = await page.textContent('.stats-bar .pill:nth-child(2)');
console.log('XP :', xp.trim());
if (!(await page.textContent('.goal')).includes('atteint')) fail('objectif du jour non atteint');
if (!(await page.$('.challenge.ok'))) fail('défi du jour non réussi');

// Duel de vitesse : verrouillé au départ, débloqué après le solfège
const duels = JSON.parse(fs.readFileSync('data/duels.json', 'utf8'));
const duel = duels[0];
for (const d of duels) {
  await page.click(`[data-duel="${d.id}"]`);
  await page.waitForSelector('[data-staff][data-note]');
  // la note change parfois de position sans changer de nom : on attend le compteur
  for (let i = 0; i < d.count; i++) {
    const n = await page.getAttribute('[data-staff]', 'data-note');
    if (i === 0 && d.positions) await page.screenshot({ path: 'test-results/duel-manche.png' });
    if (i === 0 && d === duel) await page.screenshot({ path: 'test-results/duel.png' });
    // duel de théorie : la réponse est un mot (« tierce », « Ré majeur »), sinon une lettre
    await page.click(d.kind ? `[data-l="${n}"]` : `[data-l="${n[0]}"]`);
    if (i === 0 && d.kind && !fs.existsSync(`test-results/duel-${d.kind}.png`)) await page.screenshot({ path: `test-results/duel-${d.kind}.png` });
    if (i < d.count - 1) await page.waitForFunction(k => document.querySelector('[data-score]')?.textContent.includes(`${k}/`), i + 1);
  }
  await page.waitForSelector('.end h1');
  if (!(await page.textContent('.end')).includes('Nouveau record')) fail('record de duel non enregistré : ' + d.id);
  if (d === duel) await page.screenshot({ path: 'test-results/duel-end.png' });
  await page.click('[data-act=home]');
  await page.waitForSelector('.home .node');
  if (!(await page.textContent(`[data-duel="${d.id}"]`)).includes(`record ${d.count}`)) fail('record absent de l\'accueil : ' + d.id);
}
console.log('✔ duel de vitesse');

// Révision : on simule deux exercices ratés hier, à revoir aujourd'hui
await page.evaluate(() => {
  const k = 'doreminute.save.v1';
  const s = JSON.parse(localStorage.getItem(k));
  const d = new Date(); d.setDate(d.getDate() - 1);
  const y = d.toISOString().slice(0, 10);
  s.review = { 'decouverte#0': { lesson: 'decouverte', idx: 0, box: 0, due: y }, 'sol-lignes#1': { lesson: 'sol-lignes', idx: 1, box: 2, due: y } };
  localStorage.setItem(k, JSON.stringify(s));
});
await page.reload();
await page.waitForSelector('[data-act=review]');
if (!(await page.textContent('[data-act=review]')).includes('2 exercices')) fail('révision : 2 exercices attendus');
await page.click('[data-act=review]');
for (const [lid, idx] of [['decouverte', 0], ['sol-lignes', 1]]) {
  const ex = lessons.find(l => l.id === lid).exercises[idx];
  await page.waitForSelector('.ex');
  if (ex.type === 'qcm' || ex.type === 'ear') await page.click(`.choice[data-idx="${ex.answer}"]`);
  else if (ex.type === 'tapnote') await page.click(`.hit[data-idx="${ex.answer}"]`, { force: true });
  else fail('type inattendu en révision : ' + ex.type);
  await page.waitForSelector('.feedback.good [data-act=next]');
  await page.click('[data-act=next]');
}
await page.waitForSelector('.end h1');
await page.click('[data-act=home]');
await page.waitForSelector('.home .node');
if (await page.$('[data-act=review]')) fail('révision encore proposée après réussite');
const rev = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')).review);
if (rev['decouverte#0']?.box !== 1 || rev['sol-lignes#1']?.box !== 3) fail('boîtes de Leitner incorrectes : ' + JSON.stringify(rev));
if (Object.keys(JSON.parse(await page.evaluate(() => localStorage.getItem('doreminute.save.v1'))).done).includes('revision')) fail('la révision compte comme une leçon');
console.log('✔ révision du jour');

// Boutique : acheter et porter une casquette, acheter un gel de série
await page.click('[data-tab=shop]');
await page.waitForSelector('.shop');
const coins = Number((await page.textContent('[data-coins]')).replace(/\D/g, ''));
if (coins < 30) fail('pas assez de croches gagnées : ' + coins);
await page.click('[data-buy="casquette"]');
await page.waitForSelector('[data-item="casquette"].on');
await page.click('[data-buy="gel"]');
await page.waitForSelector('[data-item="gel"]');
if (!(await page.textContent('[data-item="gel"]')).includes('1/2')) fail('gel non acheté');
if (Number((await page.textContent('[data-coins]')).replace(/\D/g, '')) !== coins - 30) fail('prix mal débité');
await page.screenshot({ path: 'test-results/shop.png' });
await page.click('[data-tab=learn]');
if (!(await page.innerHTML('.hero')).includes('🧢')) fail('casquette non portée');

// Gel de série : un jour manqué, la série de 5 est protégée puis continue
await page.evaluate(() => {
  const k = 'doreminute.save.v1';
  const s = JSON.parse(localStorage.getItem(k));
  const d = new Date(); d.setDate(d.getDate() - 2);
  const p = n => String(n).padStart(2, '0');
  s.lastDay = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  s.streak = 5;
  localStorage.setItem(k, JSON.stringify(s));
});
await page.reload();
await page.waitForSelector('.home .node');
if ((await page.textContent('.stats-bar .pill:first-child')).trim() !== '🔥 5') fail('série non protégée par le gel');
if (!(await page.textContent('.bubble')).includes('gel')) fail('message du gel absent');
await playLesson(lessons[0]);
const after = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')));
if (after.streak !== 6 || after.freezes !== 0) fail(`gel : série ${after.streak}, gels ${after.freezes}`);
console.log('✔ boutique et gel de série');

if (!(await page.$('[data-act=chest]'))) fail('raccourci du coffre absent de l\'accueil');
// Progrès
await page.click('[data-tab=progress]');
await page.waitForSelector('.level .lvnum');
if (Number(await page.textContent('.lvnum')) < 2) fail('niveau attendu ≥ 2');
if (!(await page.textContent('.screen')).includes(`${lessons.length}/${lessons.length}`)) fail('leçons terminées non comptées');
await page.screenshot({ path: 'test-results/progress.png' });
// Coffre de la semaine : tous les paliers atteints, ouverts d'un coup
const coinsBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')).coins);
await page.click('[data-act=chest]');
await page.waitForSelector('.chest .tier.open');
const afterChest = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')));
if (afterChest.coins !== coinsBefore + 35 || afterChest.chests !== 3) fail(`coffre : ${afterChest.coins - coinsBefore} ♪, ${afterChest.chests} coffres`);
if (await page.$('[data-act=chest]')) fail('coffre encore ouvrable');
console.log('✔ coffre de la semaine');
// Rappel quotidien : heure libre, enregistrée (la notification elle-même n'existe que sur Android)
// case à cocher masquée (interrupteur) : clic direct sur l'élément
await page.$eval('#remon', el => el.click());
await page.waitForSelector('#remat:not([disabled])');
await page.fill('#remat', '07:45');
await page.dispatchEvent('#remat', 'change');
await page.waitForFunction(() => JSON.parse(localStorage.getItem('doreminute.save.v1')).reminderAt === '07:45');
console.log('✔ rappel quotidien');
// Calibrage du rythme : taps simulés 120 ms après chaque clic → décalage ≈ 120 ms
await page.click('[data-act=calib]');
await page.waitForSelector('[data-act=caltap][data-start]:not([disabled])');
{
  const start = Number(await page.getAttribute('[data-act=caltap]', 'data-start'));
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(Math.max(0, start + i * (60000 / 90) + 120 - Date.now()));
    await page.dispatchEvent('[data-act=caltap]', 'pointerdown');
  }
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('doreminute.save.v1')).rhythmOffset !== 0, null, { timeout: 8000 });
  const off = await page.evaluate(() => JSON.parse(localStorage.getItem('doreminute.save.v1')).rhythmOffset);
  if (off < 70 || off > 200) fail('calibrage inattendu : ' + off);
  await page.click('[data-act=calreset]');
  console.log('✔ calibrage du rythme (' + off + ' ms)');
}
// Apparence : thème sombre, puis couleur de l'appli achetée en boutique
await page.click('[data-theme-set=dark]');
if (await page.getAttribute('html', 'data-theme') !== 'dark') fail('thème sombre non appliqué');
await page.screenshot({ path: 'test-results/dark.png' });
await page.click('[data-theme-set=light]');
if (await page.getAttribute('html', 'data-theme') !== 'light') fail('thème clair non appliqué');
await page.click('[data-tab=shop]');
await page.click('[data-buy="ocean"]');
await page.waitForSelector('[data-item="ocean"].on');
if ((await page.evaluate(() => document.documentElement.style.getPropertyValue('--accent'))) !== '#1cb0f6') fail('couleur Océan non appliquée');
if (await page.$('[data-item="you"]')) fail('Material You proposé hors Android');
await page.click('[data-equip="vert"]');
await page.click('[data-tab=progress]');
console.log('✔ apparence');

// Badges
await page.click('[data-tab=badges]');
await page.waitForSelector('.badges');
for (const id of ['revision-1', 'eclair', 'defi-1', 'premiere-note', 'sans-faute', 'solfege-1', 'rythme-1', 'oreille-1', 'guitare-1', 'guitare-2', 'solfege-2', 'alterations', 'rythme-2', 'objectif-1', 'xp-100', 'guitare-3', 'oreille-2', 'rythme-3', 'solfege-3', 'guitare-4', 'coffre-1', 'solfege-4', 'intervalles', 'tonalites', 'harmonie', 'rythme-4', 'classique', 'dictees', 'boss-1']) {
  if (!(await page.$(`.badge.on[data-badge="${id}"]`))) fail('badge non débloqué : ' + id);
}
if (await page.$('.badge.on[data-badge="ami-1"]')) fail('badge ami débloqué trop tôt');
await page.screenshot({ path: 'test-results/badges.png' });

// Amis : pseudo, code perso refusé, ami ajouté puis classé
await page.click('[data-tab=friends]');
await page.fill('#pseudo', 'Testeur');
await page.click('[data-act=name]');
await page.waitForSelector('.board li.me');
const myCode = (await page.textContent('[data-code]')).trim();
await page.fill('#fcode', myCode);
await page.click('[data-act=add]');
if (await page.$('[data-rm]')) fail('son propre code a été accepté');
await page.fill('#fcode', 'n\'importe quoi');
await page.click('[data-act=add]');
if (await page.$('[data-rm]')) fail('code invalide accepté');
// lundi de la semaine en cours (heure locale du navigateur = celle de Node ici)
const now = new Date(); const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const friend = { i: 'ami42', n: 'Mélodie 🎻', x: 999999, s: 12, b: 7, l: 5, r: 6, d: '2026-11-20', w: 500000, k: ymd(mon) };
const code = 'DRM1-' + Buffer.from(JSON.stringify(friend)).toString('base64url');
// code d'une ancienne semaine : 0 XP dans la ligue, mais 1er depuis le début
const old = { i: 'ami7', n: 'Vieux code', x: 9999999, s: 1, b: 1, l: 1, r: 0, d: '2026-01-05', w: 9999, k: '2026-01-05' };
const oldCode = 'DRM1-' + Buffer.from(JSON.stringify(old)).toString('base64url');
await page.fill('#fcode', `Ajoute-moi sur Do Ré Minute 🎵 : ${code}`);
await page.click('[data-act=add]');
await page.waitForSelector('[data-friend="ami42"]');
await page.fill('#fcode', oldCode);
await page.click('[data-act=add]');
await page.waitForSelector('[data-friend="ami7"]');
if (!(await page.textContent('.board li:first-child')).includes('Mélodie')) fail('ligue : Mélodie devrait être 1re');
if (!(await page.textContent('.board li:last-child')).includes('Vieux code')) fail('ligue : le vieux code devrait être dernier');
await page.click('[data-board=all]');
if (!(await page.textContent('.board li:first-child')).includes('Vieux code')) fail('classement général : vieux code 1er');
await page.click('[data-board=week]');
page.once('dialog', d => d.accept());
await page.click('[data-rm="ami7"]');
await page.waitForSelector('[data-friend="ami7"]', { state: 'detached' });
if (!(await page.textContent('.board li.me')).includes('Testeur')) fail('pseudo absent du classement');
await page.screenshot({ path: 'test-results/friends.png' });
// quête d'équipe : affichée avec des amis ; récompense récupérable une seule fois
if (!(await page.$('[data-quest]'))) fail('quête d\'équipe absente');
if (await page.$('[data-act=quest]')) {
  await page.click('[data-act=quest]');
  await page.waitForSelector('[data-quest]');
  if (!(await page.textContent('[data-quest]')).includes('Récompense récupérée')) fail('quête d\'équipe : récompense non récupérée');
}
await page.click('[data-cmp="ami42"]');
await page.waitForSelector('[data-compare]');
if (!(await page.textContent('[data-compare]')).includes('Mélodie')) fail('comparaison : nom absent');
if ((await page.$$('[data-compare] .cmp')).length !== 6) fail('comparaison : 6 lignes attendues');
await page.screenshot({ path: 'test-results/compare.png', fullPage: true });
await page.click('[data-act=uncompare]');
if (await page.$('[data-compare]')) fail('comparaison non fermée');
// QR code : affiché, puis un ami ajouté en scannant la caméra (simulée)
await page.click('[data-act=qr]');
await page.waitForSelector('.qrbox svg.qr');
await page.click('[data-act=scan]');
await page.waitForSelector('[data-friend="ami99"]', { timeout: 15000 });
if (await page.$('.scan')) fail('scanner encore ouvert après lecture');
console.log('✔ QR code scanné');
page.once('dialog', d => d.accept());
await page.click('[data-rm="ami99"]');
await page.waitForSelector('[data-friend="ami99"]', { state: 'detached' });
await page.click('[data-tab=badges]');
if (!(await page.$('.badge.on[data-badge="ami-1"]'))) fail('badge Duo non débloqué');

// Défier un ami au duel
await page.click('[data-tab=friends]');
await page.click('[data-defy="ami42"]');
await page.waitForSelector('.rival');
for (let i = 0; i < duel.count; i++) {
  const n = await page.getAttribute('[data-staff]', 'data-note');
  await page.click(`[data-l="${n[0]}"]`);
  if (i < duel.count - 1) await page.waitForFunction(k => document.querySelector('[data-score]')?.textContent.includes(`${k}/`), i + 1);
}
await page.waitForSelector('.end h1');
if (!(await page.textContent('.end')).includes('Tu as battu Mélodie')) fail('victoire contre l\'ami non annoncée');
await page.click('[data-act=home]');
await page.waitForSelector('.board');
console.log('✔ défi entre amis');

// La progression survit au rechargement
await page.reload();
await page.click('[data-tab=friends]');
if (!(await page.$('[data-friend="ami42"]'))) fail('ami perdu au rechargement');
page.once('dialog', d => d.accept());
await page.click('[data-rm="ami42"]');
if (await page.$('[data-friend="ami42"]')) fail('ami non retiré');
console.log('✔ progrès, badges, amis');
if (errors.length) fail('erreurs console : ' + errors.join(' | '));
await browser.close();
server.close();
console.log(process.exitCode ? 'KO' : 'OK');
