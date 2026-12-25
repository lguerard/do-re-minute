// Compte les répétitions par notion dans toutes les leçons (séries générées comprises) : node scripts/repetitions.mjs
import fs from 'node:fs';
const dr = await import('../src/drill.ts');
const NOTIONS = [
  ['Notes clé de sol', s => s.startsWith('note:treble:') && !/^note:treble:.[#b]/.test(s)],
  ['Notes clé de fa', s => s.startsWith('note:bass:')],
  ["Notes clé d'ut", s => s.startsWith('note:alto:')],
  ['Altérations, armures en contexte', s => /^note:treble:.[#b]/.test(s) || s.startsWith('enh:')],
  ['Octaves', s => s.startsWith('octave:') || s.startsWith('build:8')],
  ['Tons, demi-tons, intervalles', s => s.startsWith('interval:') || s.startsWith('step')],
  ['Construire des intervalles', s => s.startsWith('build:') && !s.startsWith('build:8')],
  ['Armures et tonalités', s => s.startsWith('key:') || s.startsWith('tonality:')],
  ['Gammes et modes', s => s.startsWith('scale:') || s.startsWith('scalefix:') || s.startsWith('buildscale:')],
  ['Accords, renversements, power chords', s => s.startsWith('chord:')],
  ['Degrés, cadences, accompagnement', s => s.startsWith('harmo:') || s.startsWith('cadence') || s.startsWith('degre:')],
  ['Rythmes à taper', s => s.startsWith('rhythm:')],
  ['Dictées (rythme, mélodie, notes)', s => s.startsWith('dictee:')],
  ['Œuvres classiques et époques', s => s.startsWith('work:') || s.startsWith('era:')],
  ['Signes (nuances, articulations, reprises)', s => s.startsWith('sign:')],
  ['Chiffrages et notes en lettres', s => s.startsWith('symbol:') || s.startsWith('letter:')],
  ["Grilles d'accords (pop, blues, jazz…)", s => s.startsWith('grille:')],
];
const count = Object.fromEntries(NOTIONS.map(([n]) => [n, { ex: 0, lessons: new Set() }]));
let other = 0;
for (const f of fs.readdirSync('lessons').sort()) {
  const l = JSON.parse(fs.readFileSync('lessons/' + f, 'utf8'));
  for (const ex of dr.expandLesson(l, dr.seeded(1))) {
    if (ex.type === 'info') continue;
    const n = NOTIONS.find(([, t]) => t(ex.skill ?? ''));
    if (n) { count[n[0]].ex++; count[n[0]].lessons.add(l.id); } else other++;
  }
}
for (const [n, c] of Object.entries(count)) console.log(`| ${n} | ${c.lessons.size} | ${c.ex} |`);
console.log(`| Autres (théorie écrite, guitare, signes…) | – | ${other} |`);
