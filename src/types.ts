export type Clef = 'treble' | 'bass' | 'alto';

export interface StaffSpec {
  clef?: Clef;
  /** notes en notation scientifique : "E4", "F#4"… */
  notes: string[];
}

/** Position sur le manche : corde 1 = Mi aigu … 6 = Mi grave ; case 0 = corde à vide, -1 = corde non jouée. */
export interface FretPos { string: number; fret: number }

export interface QcmExercise {
  type: 'qcm';
  prompt: string;
  choices: string[];
  answer: number;
  staff?: StaffSpec;
  /** points affichés sur un manche de guitare */
  fretboard?: FretPos[];
  /** 🔊 gratte les positions du manche (accord) */
  strum?: boolean;
  /** tablature à lire (positions jouées l'une après l'autre) */
  tab?: FretPos[];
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
  /** durées en temps (1 = noire, 2 = blanche, 0.5 = croche, 1.5 = noire pointée) ; négatif = silence */
  pattern: number[];
  /** temps par mesure (décompte) : 4 par défaut, 3 pour une valse */
  beats?: number;
  /** guitare : accord gratté à chaque note (un nom par élément de pattern, voir data/chords.json) */
  chords?: string[];
}

/** « Touche la case X » sur un manche de guitare. */
export interface FretExercise {
  type: 'fret';
  prompt: string;
  /** nombre de cases affichées (5 par défaut) */
  frets?: number;
  answer: FretPos;
}

export type Exercise = QcmExercise | EarExercise | TapNoteExercise | RhythmExercise | FretExercise;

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
  /** statistique suivie : lessons, perfect, bestStreak, xp, goalDays, rhythm, correct, friends, level, chests, ou « unit:<début du nom d'unité> » */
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
  /** duel sur portée : clé et notes possibles */
  clef?: Clef;
  notes?: string[];
  /** duel sur le manche : positions possibles (notes naturelles) */
  positions?: FretPos[];
  count: number;
  seconds: number;
  /** id de la leçon à terminer pour débloquer le duel */
  unlockAfter?: string;
}

export interface ShopItem {
  id: string;
  /** freeze : gel de série · hearts : recharge des cœurs · boost : double XP · hat / color : tenue de la mascotte · accent : couleur de l'appli */
  kind: 'freeze' | 'hearts' | 'boost' | 'hat' | 'color' | 'accent';
  emoji: string;
  title: string;
  desc?: string;
  /** couleur du corps de la mascotte (kind = color) */
  color?: string;
  /** couleur de l'appli (kind = accent) : [principale, ombre] ; « you » = couleurs Material You du téléphone */
  accent?: [string, string];
  /** texte sombre sur cette couleur (couleurs claires comme l'or) */
  darkText?: boolean;
  price: number;
}
