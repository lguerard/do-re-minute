import type { Lesson } from './types';

// Les leçons sont des fichiers JSON déclaratifs dans lessons/, triés par nom.
const files = import.meta.glob<Lesson>('../lessons/*.json', { eager: true, import: 'default' });

export const LESSONS: Lesson[] = Object.keys(files).sort().map(k => files[k]);
