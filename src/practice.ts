// Entraînement illimité par notion (data/practice.json) : tirage pondéré vers les points faibles.
import type { DrillSpec, Exercise } from './types';
import practiceData from '../data/practice.json';
import { drillNotes, drillOne } from './drill';
import { load, skillAccuracy, skillWeight, weakest } from './store';
import { LESSONS } from './lessons';
import { mascot } from './mascot';
import { staffSvg } from './staff';
import { startSession } from './session';
import { setBack, type Go } from './nav';
import { unlockAudio } from './audio';
import { CADENCES, CHORD_TYPES, DEGREE_NAMES, enharmonic, INTERVALS, keyName, NUMBER_NAMES, pitchName, SCALES } from './theory';

export interface PracticeTopic { id: string; title: string; emoji: string; prefix: string; unlockAfter?: string; drills: DrillSpec[] }

export const TOPICS = practiceData as PracticeTopic[];

const CLEF_FR: Record<string, string> = { treble: 'sol', bass: 'fa', alto: 'ut' };

/** Nom lisible d'une compétence : « Mi4 (clé de sol) », « tierce majeure », « accord mineur »… */
const SIGN_FR: Record<string, string> = { stacc: 'staccato', accent: 'accent', tenuto: 'tenuto', fermata: "point d'orgue", repeat: 'reprise', slur: 'legato', cresc: 'crescendo', decresc: 'decrescendo' };
const WAVE_FR: Record<string, string> = { sine: 'sinus', square: 'carrée', sawtooth: 'dent de scie', triangle: 'triangle' };

export function skillName(skill: string): string {
  const [kind, a, b] = skill.split(':');
  try {
    if (kind === 'note') return `${pitchName(b)}${b.slice(-1)} (clé de ${CLEF_FR[a] ?? a})`;
    if (kind === 'interval') return INTERVALS[a]?.[2] ?? Object.values(INTERVALS).find(v => v[0] === Number(a) - 1)?.[2].split(' ')[0] ?? a;
    if (kind === 'chord') return a === 'inv' ? ['état fondamental', '1er renversement', '2e renversement'][Number(b)] : a === 'root' ? 'fondamentale' : `accord ${CHORD_TYPES[a]?.name ?? a}`;
    if (kind === 'key') return keyName(Number(a.replace('m', '')), a.endsWith('m'));
    if (kind === 'scale') return `gamme ${SCALES[a]?.name ?? a}`;
    if (kind === 'rhythm') return `rythme ${a}`;
    if (kind === 'dictee') return a === 'rythme' ? 'dictée de rythme' : a === 'note' ? `dictée : ${pitchName(b)}` : a === 'suite' ? 'dictée note après note' : 'dictée de mélodie';
    if (kind === 'step') return a;
    if (kind === 'work') return 'thème classique';
    if (kind === 'build') return `construire une ${a.length === 3 ? INTERVALS[a.slice(0, 2)]?.[2] : a[0] === '8' ? 'octave' : NUMBER_NAMES[Number(a[0]) - 1]} ${a.endsWith('v') ? 'descendante' : 'ascendante'}`;
    if (kind === 'buildscale') return `construire une gamme ${SCALES[a]?.name ?? a}`;
    if (kind === 'tonality') return keyName(Number(a.replace('m', '')), a.endsWith('m'));
    if (kind === 'harmo') return `accord du degré ${a}`;
    if (kind === 'era') return `époque ${a.toLowerCase()}`;
    if (kind === 'grille') return `grille ${a}`;
    if (kind === 'sign') return `signe ${SIGN_FR[a] ?? a}`;
    if (kind === 'degre') return `degré ${a} (${DEGREE_NAMES[a] ?? ''})`;
    if (kind === 'cadence') return `cadence ${CADENCES[a]?.name ?? a}`;
    if (kind === 'synth') return a === 'wave' ? `onde ${WAVE_FR[b] ?? b}` : a === 'attack' ? `attaque ${Number(b) > 0.1 ? 'lente' : 'rapide'}` : `filtre ${Number(b) < 1000 ? 'fermé' : 'ouvert'}`;
    if (kind === 'jeu') return 'jingle de jeu vidéo';
    if (kind === 'inde') return `sargam ${b}`;
    if (kind === 'letter') return `${a} en lettre`;
    if (kind === 'symbol') return `chiffrage ${CHORD_TYPES[a]?.name ?? a}`;
    if (kind === 'octave') return `octave de ${pitchName(a)}`;
    if (kind === 'scalefix') return `corriger une gamme ${SCALES[a]?.name ?? a}`;
    if (kind === 'enh') return `${pitchName(a)} = ${pitchName(enharmonic(a) ?? a)}`;
  } catch { /* nom brut */ }
  return skill;
}

export function topicUnlocked(t: PracticeTopic): boolean {
  return !t.unlockAfter || Boolean(load().done[t.unlockAfter]) || !LESSONS.some(l => l.id === t.unlockAfter);
}

/** Exercice suivant : une des formes de la notion, notes tirées selon leur poids (erreurs, lenteur, nouveauté). */
export function practiceNext(t: PracticeTopic, last?: string): Exercise {
  const spec = t.drills[Math.floor(Math.random() * t.drills.length)];
  return drillOne(spec, Math.random, skill => skillWeight(skill), last);
}

const NOTE_KINDS = ['name', 'tap', 'place', 'ear-note'];

/** Compétences suivies d'une notion : les notes de ses séries, ou toutes celles qui commencent par un des préfixes de `prefix`. */
export function topicSkills(t: PracticeTopic): ReturnType<typeof weakest> {
  // plusieurs préfixes possibles : « octave:|build:8 »
  const all = t.prefix.split('|').flatMap(p => weakest(p)).sort((a, b) => skillWeight(b[0]) - skillWeight(a[0]));
  if (!t.drills.every(d => NOTE_KINDS.includes(d.kind))) return all;
  const keys = new Set(t.drills.flatMap(d => drillNotes(d).map(n => `note:${d.clef ?? 'treble'}:${n}`)));
  return all.filter(([k]) => keys.has(k));
}

/** Précision moyenne d'une notion et nombre de compétences vues. */
export function topicStats(t: PracticeTopic): { acc: number; seen: number } {
  const ks = topicSkills(t);
  if (!ks.length) return { acc: 0, seen: 0 };
  return { acc: Math.round((ks.reduce((a, [, k]) => a + k.ok / k.n, 0) / ks.length) * 100), seen: ks.length };
}

/** Carte de chaleur : toutes les notes de la notion sur une portée, colorées selon la précision. */
export function heatMap(t: PracticeTopic): string {
  if (!t.drills.every(d => NOTE_KINDS.includes(d.kind))) return '';
  const clefs = [...new Set(t.drills.map(d => d.clef ?? 'treble'))];
  if (clefs.length !== 1) return '';
  const clef = clefs[0];
  const notes = [...new Set(t.drills.flatMap(drillNotes))].filter(n => !/[#b]/.test(n.slice(1, -1)));
  const order = (n: string) => 'CDEFGAB'.indexOf(n[0]) + 7 * Number(n.slice(-1));
  notes.sort((a, b) => order(a) - order(b));
  if (notes.length < 3) return '';
  const skills = load().skills;
  const svg = staffSvg(notes, clef);
  // une classe par note : vue et réussie (good), moyenne (mid), ratée (bad), jamais vue (new)
  const cls = notes.map(n => { const k = skills[`note:${clef}:${n}`]; if (!k) return 'new'; const a = skillAccuracy(k); return a >= 0.8 ? 'good' : a >= 0.55 ? 'mid' : 'bad'; });
  let i = 0;
  return `<div class="heat" aria-label="Carte de chaleur des notes">${svg.replace(/<g class="n"/g, () => `<g class="n h-${cls[i++]}"`)}</div>`;
}

export function renderPractice(root: HTMLElement, go: Go): void {
  setBack(() => { go('learn'); return true; });
  root.innerHTML = `<section class="screen practice">
    <header class="phead"><button class="x" data-act="back" aria-label="Retour">←</button><h1 class="title">Entraînement 🏋️</h1></header>
    <div class="hero">${mascot('happy', 72)}<p class="bubble">Choisis une notion et entraîne-toi sans limite. Je ressors surtout ce que tu rates ou lis lentement !</p></div>
    ${TOPICS.map(t => {
      const open = topicUnlocked(t);
      const st = topicStats(t);
      const weak = topicSkills(t).slice(0, 6);
      return `<div class="card ptopic${open ? '' : ' locked'}" data-topic="${t.id}">
        <button class="pgo" data-practice="${t.id}" ${open ? '' : 'disabled'}><span>${open ? t.emoji : '🔒'}</span><b>${t.title}</b>
        <small>${open ? (st.seen ? `Précision ${st.acc} % · ${st.seen} élément${st.seen > 1 ? 's' : ''} suivi${st.seen > 1 ? 's' : ''}` : 'Pas encore commencé') : `Termine « ${LESSONS.find(l => l.id === t.unlockAfter)?.title ?? '…'} »`}</small></button>
        ${open && weak.length ? `<div class="chips">${weak.map(([k, v]) => {
          const acc = Math.round(skillAccuracy(v) * 100);
          return `<span class="chip ${acc >= 80 ? 'good' : acc >= 55 ? 'mid' : 'bad'}" title="${v.ok}/${v.n} · ${v.ms ? (v.ms / 1000).toFixed(1) + ' s' : '–'}">${skillName(k)} <em>${Math.round((v.ok / v.n) * 100)}%${v.ms ? ` · ${(v.ms / 1000).toFixed(1)} s` : ''}</em></span>`;
        }).join('')}</div>` : ''}
        ${open && topicStats(t).seen ? heatMap(t) : ''}
        ${open ? `<div class="pmodes"><button class="btn small ghost psudden" data-sudden="${t.id}">⚡ Série parfaite · ${load().series[t.id] ?? 0}</button>${t.drills.some(d => d.kind.includes('rhythm')) ? '' : `<button class="btn small ghost psudden" data-chrono="${t.id}">⏱️ Chrono · ${load().series[`${t.id}:chrono`] ?? 0}</button>`}</div>` : ''}
      </div>`;
    }).join('')}
  </section>`;
  root.querySelector('[data-act=back]')!.addEventListener('click', () => go('learn'));
  const start = (t: PracticeTopic, sudden?: string, timed = false) => {
    unlockAudio();
    let last: string | undefined;
    startSession({ id: 'entrainement', title: t.title, emoji: t.emoji, unit: 'Entraînement', exercises: [] }, {
      root,
      onExit: () => renderPractice(root, go),
      practice: { next: () => { const ex = practiceNext(t, last); last = ex.type === 'rhythm' ? ex.pattern.join() : ex.skill; return ex; }, skillName, sudden, timed },
    });
  };
  root.querySelectorAll<HTMLButtonElement>('[data-practice]:not([disabled])').forEach(b => b.addEventListener('click', () => start(TOPICS.find(x => x.id === b.dataset.practice)!)));
  // série parfaite : la première erreur arrête, record par notion
  root.querySelectorAll<HTMLButtonElement>('[data-sudden]').forEach(b => b.addEventListener('click', () => start(TOPICS.find(x => x.id === b.dataset.sudden)!, b.dataset.sudden)));
  // chrono qui accélère : série parfaite avec un temps limité par question
  root.querySelectorAll<HTMLButtonElement>('[data-chrono]').forEach(b => b.addEventListener('click', () => start(TOPICS.find(x => x.id === b.dataset.chrono)!, `${b.dataset.chrono}:chrono`, true)));
}
