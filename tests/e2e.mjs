// Test de bout en bout : l'accueil s'affiche, chaque leçon se lance et se termine sans erreur console.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const dist = path.resolve('dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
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

const executablePath = process.env.CHROMIUM_PATH || undefined;
const browser = await chromium.launch({ executablePath, args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 390, height: 780 } });
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push(String(e)));

const fail = msg => { console.error('ÉCHEC :', msg); process.exitCode = 1; };

await page.goto(url);
await page.waitForSelector('.home .node');
if (!(await page.textContent('.title')).includes('Do Ré Minute')) fail('titre absent');
fs.mkdirSync('test-results', { recursive: true });
await page.screenshot({ path: 'test-results/home.png' });

for (const lesson of lessons) {
  await page.click(`[data-lesson="${lesson.id}"]`);
  const queue = [...lesson.exercises];
  let guard = 0;
  while (queue.length && guard++ < 40) {
    const ex = queue.shift();
    await page.waitForSelector('.ex');
    if (ex.type === 'qcm' || ex.type === 'ear') await page.click(`.choice[data-idx="${ex.answer}"]`);
    else if (ex.type === 'tapnote') await page.click(`.hit[data-idx="${ex.answer}"]`, { force: true });
    else if (ex.type === 'rhythm') {
      if (lesson.id === 'sol-lignes') await page.screenshot({ path: 'test-results/rhythm.png' });
      const beat = 60000 / ex.bpm;
      await page.click('[data-act=go]');
      await page.waitForTimeout(4 * beat);
      let at = 0;
      for (const d of ex.pattern) {
        await page.dispatchEvent('[data-act=tap]', 'pointerdown');
        await page.waitForTimeout(d * beat);
        at += d;
      }
    }
    if (lesson.id === 'sol-lignes' && ex.type === 'qcm' && !fs.existsSync('test-results/staff.png')) await page.screenshot({ path: 'test-results/staff.png' });
    await page.waitForSelector('.feedback:not([hidden]) [data-act=next]', { timeout: 15000 });
    const good = await page.$('.feedback.good');
    if (!good) fail(`réponse refusée dans ${lesson.id} : ${ex.prompt}`);
    await page.click('[data-act=next]');
  }
  await page.waitForSelector('.end h1');
  if (!(await page.textContent('.end h1')).includes('terminée')) fail('fin de séance inattendue : ' + lesson.id);
  await page.click('[data-act=home]');
  await page.waitForSelector('.home .node');
  console.log('✔ leçon', lesson.id);
}
await page.screenshot({ path: 'test-results/home-done.png' });
const xp = await page.textContent('.stats-bar .pill:nth-child(2)');
console.log('XP :', xp.trim());
if (errors.length) fail('erreurs console : ' + errors.join(' | '));
await browser.close();
server.close();
console.log(process.exitCode ? 'KO' : 'OK');
