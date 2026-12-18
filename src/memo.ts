// Mémo : fiches de révision sans exercice (data/memo.json) — les notes de chaque clé, les durées, les intervalles…
// On touche une note de la portée pour l'entendre.
import type { StaffSpec } from './types';
import memoData from '../data/memo.json';
import { mascot } from './mascot';
import { setBack, type Go } from './nav';
import { playGlock, playNotes, unlockAudio } from './audio';
import { XYLO_SCALE, XYLO_SONGS } from './xylo';
import { staffOf } from './session';

export interface MemoItem { text?: string; staff?: StaffSpec; table?: string[][] }
export interface MemoCard { id: string; emoji: string; title: string; items: MemoItem[] }

export const MEMO = memoData as MemoCard[];

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function itemHtml(it: MemoItem, k: string): string {
  const table = it.table ? `<table class="mtable">${it.table.map((r, i) => `<tr>${r.map(c => (i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</table>` : '';
  return `${it.text ? `<p>${esc(it.text)}</p>` : ''}${it.staff ? `<div class="mstaff" data-staff="${k}">${staffOf(it.staff, it.staff.notes.length > 0)}</div>` : ''}${table}`;
}

export function renderMemo(root: HTMLElement, go: Go, open = ''): void {
  let timers: number[] = [];
  const clearSong = () => {
    timers.forEach(clearTimeout);
    timers = [];
    root.querySelectorAll<HTMLElement>('[data-xbar]').forEach(b => b.classList.remove('hot'));
  };
  setBack(() => { clearSong(); go('learn'); return true; });

  const xyloBars = XYLO_SCALE.map((bar, i) =>
    `<button class="choice" data-xbar="${i}" style="--bar-col:${bar.color};--bar-h:${bar.height}px"><span class="rivet" aria-hidden="true"></span><span class="clbl">${bar.name}</span><span class="rivet" aria-hidden="true"></span></button>`).join('');

  root.innerHTML = `<section class="screen memo">
    <header class="phead"><button class="x" data-act="back" aria-label="Retour">←</button><h1 class="title">Mémo &amp; Boîte à musique</h1></header>
    <div class="hero">${mascot('happy', 72)}<p class="bubble">Tout ce qu'il faut savoir pour réussir, plus un xylophone jouable à l'oreille !</p></div>
    <div class="card xylo-box">
      <div class="xylo-readout"><b data-xread>Touche une lame pour l'entendre</b><small data-xfreq>Do → Si · synthèse glockenspiel</small></div>
      <div class="choices xylo-bars xylo-memo" style="--cols:7">${xyloBars}</div>
      <div class="xylo-songs">${XYLO_SONGS.map((s, i) => `<button class="btn small ghost" data-xsong="${i}">▶ ${esc(s.title)}</button>`).join('')}</div>
    </div>
    ${MEMO.map(c => `<details class="card mcard" data-memo="${c.id}" ${c.id === open ? 'open' : ''}><summary><span>${c.emoji}</span><b>${esc(c.title)}</b></summary>
      ${c.items.map((it, i) => itemHtml(it, `${c.id}:${i}`)).join('')}</details>`).join('')}
  </section>`;

  root.querySelector('[data-act=back]')!.addEventListener('click', () => { clearSong(); go('learn'); });

  const xRead = root.querySelector<HTMLElement>('[data-xread]')!;
  const xFreq = root.querySelector<HTMLElement>('[data-xfreq]')!;
  const strikeBar = (idx: number) => {
    const bar = XYLO_SCALE[idx];
    playGlock(bar.freq, 0, 0.72, 0.19);
    root.querySelectorAll<HTMLElement>('[data-xbar]').forEach(b => b.classList.toggle('hot', Number(b.dataset.xbar) === idx));
    xRead.textContent = `Lame ${bar.name} (${bar.code})`;
    xFreq.textContent = `${bar.freq.toFixed(1)} Hz`;
  };

  root.querySelectorAll<HTMLButtonElement>('[data-xbar]').forEach(b => b.addEventListener('click', () => {
    unlockAudio();
    clearSong();
    strikeBar(Number(b.dataset.xbar));
  }));

  root.querySelectorAll<HTMLButtonElement>('[data-xsong]').forEach(b => b.addEventListener('click', () => {
    unlockAudio();
    clearSong();
    const song = XYLO_SONGS[Number(b.dataset.xsong)];
    song.seq.forEach((idx, step) => {
      timers.push(window.setTimeout(() => strikeBar(idx), step * 300));
    });
    timers.push(window.setTimeout(() => {
      root.querySelectorAll<HTMLElement>('[data-xbar]').forEach(el => el.classList.remove('hot'));
    }, song.seq.length * 300 + 260));
  }));

  // toucher une note de la portée : on l'entend (accords compris)
  root.querySelectorAll<HTMLElement>('.mstaff').forEach(box => {
    const [id, i] = box.dataset.staff!.split(':');
    const st = MEMO.find(c => c.id === id)!.items[Number(i)].staff!;
    box.querySelectorAll<SVGElement>('.hit').forEach(h => {
      const play = () => {
        unlockAudio();
        const n = st.notes[Number(h.dataset.idx)];
        if (n && n !== 'r') playNotes([n], 0.6);
        box.querySelectorAll('.n').forEach(x => x.classList.remove('play'));
        box.querySelector(`.n[data-n="${h.dataset.idx}"]`)?.classList.add('play');
      };
      h.addEventListener('click', play);
      h.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Enter' || (e as KeyboardEvent).key === ' ') play(); });
    });
  });
}
