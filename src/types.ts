export type Clef = 'treble' | 'bass';

export interface StaffSpec {
  clef?: Clef;
  /** notes en notation scientifique : "E4", "F#4"… */
  notes: string[];
}

export interface QcmExercise {
  type: 'qcm';
  prompt: string;
  choices: string[];
  answer: number;
  staff?: StaffSpec;
  /** notes à jouer au clic sur 🔊 */
  play?: string[];
}

export interface EarExercise {
  type: 'ear';
  prompt: string;
  play: string[];
  choices: string[];
  answer: number;
}

/** « Touche la note X » : plusieurs notes sur la portée, une seule est la bonne. */
export interface TapNoteExercise {
  type: 'tapnote';
  prompt: string;
  clef?: Clef;
  notes: string[];
  answer: number;
}

export interface RhythmExercise {
  type: 'rhythm';
  prompt: string;
  bpm: number;
  /** durées en temps (1 = noire, 2 = blanche, 0.5 = croche) */
  pattern: number[];
}

export type Exercise = QcmExercise | EarExercise | TapNoteExercise | RhythmExercise;

export interface Lesson {
  id: string;
  title: string;
  emoji: string;
  unit: string;
  exercises: Exercise[];
}

export interface Badge {
  id: string;
  emoji: string;
  title: string;
  desc: string;
  /** statistique suivie : lessons, perfect, bestStreak, xp, goalDays, rhythm, correct, friends, level, ou « unit:<début du nom d'unité> » */
  stat: string;
  min: number;
}

export interface Challenge {
  id: string;
  emoji: string;
  title: string;
  /** compteur du jour : lessons, perfect, maxCombo, rhythm, correct, xp */
  stat: 'lessons' | 'perfect' | 'maxCombo' | 'rhythm' | 'correct' | 'xp';
  goal: number;
}

/** Duel de vitesse : lire un maximum de notes avant la fin du chrono. */
export interface Duel {
  id: string;
  title: string;
  emoji: string;
  clef: Clef;
  notes: string[];
  count: number;
  seconds: number;
  /** id de la leçon à terminer pour débloquer le duel */
  unlockAfter?: string;
}
