export type Clef = 'treble' | 'bass' | 'alto';

export interface StaffSpec {
  clef?: Clef;
  /** notes en notation scientifique : "E4", "F#4"… ; accord : "C4+E4+G4" ; silence : "r" (avec durations) */
  notes: string[];
  /** durées en temps (1 = noire…) : la portée dessine les vraies figures */
  durations?: number[];
  /** chiffrage, ex. [3, 4] */
  time?: [number, number];
  /** armure : dièses (> 0) ou bémols (< 0) */
  key?: number;
  /** signes par note : nuances (p, mp, mf, f, ff, pp) dessous, stacc, accent, tenuto, fermata dessus */
  marks?: (string | null)[];
  /** barres de reprise au début et à la fin */
  repeat?: boolean;
  /** noms écrits sous les notes (« auto » : Do, Ré, Mi…) */
  labels?: string[] | 'auto';
}

/** Champs communs : compétence suivie (statistiques, entraînement) et exercice généré. */
interface Common {
  /** compétence travaillée, ex. « note:treble:E4 », « interval:3M » */
  skill?: string;
  /** produit par un « drill » : pas de révision Leitner (l'entraînement s'en charge) */
  gen?: boolean;
  /** œuvre utilisée (musique classique du domaine public) */
  work?: string;
  /** explication montrée après la réponse, juste ou fausse (sinon calculée, voir src/explain.ts) */
  explain?: string;
  /** timbre de synthé pour les sons joués (forme d'onde, attaque en s, filtre passe-bas en Hz) */
  synth?: { wave?: 'sine' | 'square' | 'sawtooth' | 'triangle'; attack?: number; cutoff?: number };
}

/** Position sur le manche : corde 1 = Mi aigu … 6 = Mi grave ; case 0 = corde à vide, -1 = corde non jouée. */
export interface FretPos { string: number; fret: number }

export interface QcmExercise extends Common {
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
  /** durées des notes jouées (en temps) et tempo */
  playDur?: number[];
  bpm?: number;
}

export interface EarExercise extends Common {
  type: 'ear';
  prompt: string;
  play: string[];
  playDur?: number[];
  bpm?: number;
  choices: string[];
  answer: number;
}

/** « Touche la note X » : plusieurs notes sur la portée, une seule est la bonne. */
export interface TapNoteExercise extends Common {
  type: 'tapnote';
  prompt: string;
  clef?: Clef;
  notes: string[];
  answer: number;
  /** armure de la portée */
  key?: number;
  /** 🔊 modèle à écouter (ex. le vrai thème pour trouver la fausse note) */
  play?: string[];
  playDur?: number[];
  bpm?: number;
}

export interface RhythmExercise extends Common {
  type: 'rhythm';
  prompt: string;
  bpm: number;
  /** durées en temps (1 = noire, 2 = blanche, 0.5 = croche, 1.5 = noire pointée) ; négatif = silence */
  pattern: number[];
  /** temps par mesure (décompte) : 4 par défaut, 3 pour une valse */
  beats?: number;
  /** durée d'un temps en noires (1 par défaut ; 0.5 : on compte les croches, ex. 6/8 à 6 temps) */
  pulse?: number;
  /** chiffrage affiché (ex. [6, 8]) */
  meter?: [number, number];
  /** lecture rythmique : mélodie dessinée sur la portée (une note ou « r » par élément de pattern) */
  notes?: string[];
  /** portée à une ligne (rythme seul) */
  oneLine?: boolean;
  clef?: Clef;
  /** guitare : accord gratté à chaque note (un nom par élément de pattern, voir data/chords.json) */
  chords?: string[];
}

/** « Touche la case X » sur un manche de guitare. */
export interface FretExercise extends Common {
  type: 'fret';
  prompt: string;
  /** nombre de cases affichées (5 par défaut) */
  frets?: number;
  answer: FretPos;
}

/** « Place la note » : on monte ou descend une note sur la portée avec ▲ ▼ puis on valide. */
export interface PlaceExercise extends Common {
  type: 'place';
  prompt: string;
  clef?: Clef;
  answer: string;
  /** plage autorisée [grave, aigu] (notes naturelles) */
  range?: [string, string];
  /** notes fixes affichées avant la note à placer (ex. la 1re note d'un intervalle à construire) */
  given?: string[];
  /** l'octave compte (sinon tout Ré convient) */
  exact?: boolean;
  /** dictée : notes jouées (au début et sur 🔊) */
  play?: string[];
  /** boutons ♭ ♮ ♯ pour placer une note altérée (réponse exacte, ex. « F#4 ») */
  accidentals?: boolean;
}

/** Petite explication (non notée) : un texte court, un exemple sur la portée, un son. */
export interface InfoExercise extends Common {
  type: 'info';
  title: string;
  text: string;
  staff?: StaffSpec;
  play?: string[];
  playDur?: number[];
  bpm?: number;
}

export type DrillKind = 'name' | 'tap' | 'place' | 'ear-note' | 'interval' | 'ear-interval' | 'chord' | 'ear-chord' | 'key' | 'scale' | 'ear-scale' | 'rhythm' | 'ear-rhythm' | 'ear-melody' | 'build-interval' | 'octave' | 'scale-fix' | 'enharmonic' | 'tonality' | 'harmonize' | 'read-rhythm' | 'ear-place' | 'build-scale' | 'sign' | 'ear-dictation' | 'ear-progression' | 'cadence' | 'degree' | 'ear-synth';

/** Série générée (voir src/drill.ts) : la description reste en JSON, les questions sont tirées au sort. */
export interface DrillSpec {
  type: 'drill';
  kind: DrillKind;
  /** nombre d'exercices produits */
  count: number;
  prompt?: string;
  clef?: Clef;
  /** notes possibles ; sinon `range` : toutes les notes naturelles de [grave, aigu] */
  notes?: string[];
  range?: [string, string];
  /** nombre de choix (4 par défaut) */
  choices?: number;
  /** ear-note : note de référence jouée d'abord */
  ref?: string;
  /** intervalles : codes « 2m », « 3M », « 4J », « 5d »… ; quality : demander le nom complet (majeure, juste…) */
  intervals?: string[];
  quality?: boolean;
  /** accords : qualités (M, m, dim, aug, 7, M7, m7), fondamentales, renversements, question posée */
  qualities?: string[];
  roots?: string[];
  inversions?: boolean;
  ask?: 'quality' | 'root' | 'inversion' | 'symbol';
  /** name : réponses en lettres (C, D, E…) */
  letters?: boolean;
  /** armures : nombres d'altérations ; minor : tonalité mineure relative */
  keys?: number[];
  minor?: boolean;
  /** gammes : major, minor, harmonic, melodic */
  scales?: string[];
  /** rythme : cellules à assembler (durées), tempo, temps par mesure, nombre de mesures */
  cells?: number[][];
  bpm?: number;
  beats?: number;
  bars?: number;
  /** dictée de mélodie : nombre de notes */
  length?: number;
  /** armure de la portée (name : bécarres et altérations de l'armure à lire en contexte) */
  key?: number;
  /** harmonize : degrés proposés (I, IV, V…) */
  degrees?: string[];
  /** ear-progression : grilles proposées (suites de degrés) ; sevenths : accords de 7e (blues) */
  progressions?: string[][];
  sevenths?: boolean;
  /** cadence : cadences proposées (parfaite, plagale, demi, rompue) ; see : accords écrits sur la portée (sinon à l'oreille) */
  cadences?: string[];
  /** ear-synth : timbres proposés (clé → réponse affichée, ex. { "sawtooth": "dent de scie : brillant" }) et réglage comparé */
  timbres?: Record<string, string>;
  synthParam?: 'wave' | 'attack' | 'cutoff';
  see?: boolean;
  /** ear-progression : accords de 4 sons de la gamme (Dm7 – G7 – Cmaj7) */
  jazz?: boolean;
  /** sign : signe dessiné → sens (ex. { "stacc": "piqué, très court" }) */
  signs?: Record<string, string>;
  /** read-rhythm : portée à une ligne (percussions) */
  oneLine?: boolean;
  /** build-interval : construire l'intervalle en dessous */
  down?: boolean;
  /** rythme : durée d'un temps en noires et chiffrage affiché (6/8 : pulse 0.5, beats 6) */
  pulse?: number;
  meter?: [number, number];
}

export type Exercise = QcmExercise | EarExercise | TapNoteExercise | RhythmExercise | FretExercise | PlaceExercise | InfoExercise;
export type LessonItem = Exercise | DrillSpec;

export interface Lesson {
  id: string;
  title: string;
  emoji: string;
  unit: string;
  exercises: LessonItem[];
  /** false : garder l'ordre des séries générées */
  mix?: boolean;
  /** mini-boss de fin d'unité */
  boss?: boolean;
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
  /** compteur du jour : lessons, perfect, maxCombo, rhythm, correct, xp, practiced */
  stat: 'lessons' | 'perfect' | 'maxCombo' | 'rhythm' | 'correct' | 'xp' | 'practiced';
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
  /** duel de théorie : nommer des intervalles (codes « 3M »…, 1re note tirée dans `notes`) ou des armures */
  kind?: 'interval' | 'key';
  intervals?: string[];
  keys?: number[];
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
