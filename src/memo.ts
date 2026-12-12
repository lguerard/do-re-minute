// Mémo : fiches de révision sans exercice (data/memo.json) — les notes de chaque clé, les durées, les intervalles…
// On touche une note de la portée pour l'entendre.
import type { StaffSpec } from './types';
import memoData from '../data/memo.json';
import { mascot } from './mascot';
import { setBack, type Go } from './nav';
import { playNotes, unlockAudio } from './audio';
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
  setBack(() => { go('learn'); return true; });
  root.innerHTML = `<section class="screen memo">
    <header class="phead"><button class="x" data-act="back" aria-label="Retour">←</button><h1 class="title">Mémo 📖</h1></header>
    <div class="hero">${mascot('happy', 72)}<p class="bubble">Tout ce qu'il faut savoir pour réussir les exercices. Touche une note pour l'entendre !</p></div>
    ${MEMO.map(c => `<details class="card mcard" data-memo="${c.id}" ${c.id === open ? 'open' : ''}><summary><span>${c.emoji}</span><b>${esc(c.title)}</b></summary>
      ${c.items.map((it, i) => itemHtml(it, `${c.id}:${i}`)).join('')}</details>`).join('')}
  </section>`;
  root.querySelector('[data-act=back]')!.addEventListener('click', () => go('learn'));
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
