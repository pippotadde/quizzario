// Types of the course content (content/<subject>/). Data only: no logic here.

/** Quiz topic id, unique within a subject (Reti T1–T8, Fisica 2 F1–F9). */
export type TopicId = string;
/** Colour of a topic: name of a CSS variable (--gen, --l1 ... --l7). */
export type LayerId = string;
export type OptionKey = "A" | "B" | "C" | "D" | "E";

/** Options that select a variant of a scene (e.g. { p: "gbn" }). */
export type SceneOpt = Record<string, string>;

/** Link from a quiz to one step of a scene, with the fields to highlight and a note. */
export interface SceneLink {
  id: string;
  step: number;
  hl: string[];
  note: string;
  opt?: SceneOpt;
}

export interface Quiz {
  /** Number in the original collection. */
  n: number;
  /** Collection the quiz comes from, when a subject has more than one. */
  src?: string;
  t: TopicId;
  /** Question text. */
  q: string;
  /** Options by letter. */
  o: Partial<Record<OptionKey, string>>;
  /** Right answer. Never change it: where sources disagree, flag it instead. */
  a: OptionKey;
  /** 0 verified, 1 to be checked, 2 not verified. */
  v: 0 | 1 | 2;
  /** Comment from the collection. */
  c: string;
  /** Explanation. */
  e: string;
  /** Number of the quiz this one duplicates, if any. */
  dup: number | null;
  /** Simulation it comes from (0 = none). */
  sim: number;
  /** Why each option is right or wrong. */
  x: Partial<Record<OptionKey, string>>;
  /** Mappa page id. */
  mp: string;
  /** Labels for the "why yes / why no" columns, when the question is negative. */
  ng?: [string, string];
  /** Seen at an exam: "esame" or a date. */
  ex?: string;
  /** Set at startup from SCLINK (not stored in quiz.json). */
  sc?: SceneLink;
}

/** Blocks of a chapter body. `md` strings support **bold**. */
export type Block =
  | ["h", string]
  | ["p", string]
  | ["def", string, string]
  | ["ul", string[]]
  | ["trap" | "warn", string]
  | ["tip", string | string[]]
  | ["f", string, string]
  | ["tbl", string[], string[][]]
  | ["scene", string, number, SceneOpt | null, string];

export interface Chapter {
  id: string;
  n: number;
  part: number;
  t: string;
  sum: string;
  src: string;
  maps: string[];
  /** Section tags: tag listed in `maps` (used as a quiz's `mp`) → index in body of its section heading ("h" block). */
  sec?: Record<string, number>;
  scenes: string[];
  body: Block[];
}

export interface Checkpoint {
  id: string;
  ck: string;
  part: number;
  t: string;
  topics: TopicId[];
  /** Number of quizzes. */
  k: number;
  exam?: boolean;
}

export type CourseItem = Chapter | Checkpoint;

/** Where the app gets the content of one subject: bundled in the build (claude.ai) or downloaded (web app, later).
 *  mappaTitles and sceneTodo may be empty (Fisica 2 has no Mappa). */
export interface ContentSource {
  quiz: Quiz[];
  topics: Record<TopicId, [short: string, long: string]>;
  topicLayer: Record<TopicId, LayerId>;
  mappaTitles: Record<string, string>;
  courseParts: Record<number, string>;
  course: CourseItem[];
  sceneLinks: Record<number, SceneLink>;
  sceneTodo: Partial<Record<TopicId, Record<string, number[]>>>;
  /** Names of the colour groups in Oggi and in the chapter header, in order; missing = Reti's network levels. */
  levels?: [LayerId, string][];
  /** Class exercises (Fisica 2 only). */
  exercises?: Exercise[];
}

/** Slide deck an exercise comes from. */
export type Deck = "3.2" | "4.2" | "5.2" | "6.2";

/** One question of an exercise. ans null = the result is a formula (shown, self-assessed). */
export interface ExPart { k: string; q: string; ans: number | null; unit: string; show: string; tol?: number }

export interface ExStep { t: string; body: Block[]; why: string[] }

export interface Exercise {
  id: string; deck: Deck; page: number; ch: string; sec?: string; t: string; q: string; fig?: string;
  parts: ExPart[]; hint: string; steps: ExStep[]; src: string;
}
