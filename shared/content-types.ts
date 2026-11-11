// Types of the course content (content/). Data only: no logic here.

export type TopicId = "T1" | "T2" | "T3" | "T4" | "T5" | "T6" | "T7" | "T8";
/** Layer colour of a topic: CSS variables --gen, --l1 ... --l7. */
export type LayerId = "gen" | "l1" | "l2" | "l3" | "l4" | "l7";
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
  /** Set at startup from SCLINK (not stored in content/quiz.json). */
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

/** Where the app gets its content: bundled in the build (claude.ai) or downloaded (web app, later). */
export interface ContentSource {
  quiz: Quiz[];
  topics: Record<TopicId, [short: string, long: string]>;
  topicLayer: Record<TopicId, LayerId>;
  mappaTitles: Record<string, string>;
  courseParts: Record<number, string>;
  course: CourseItem[];
  sceneLinks: Record<number, SceneLink>;
  sceneTodo: Partial<Record<TopicId, Record<string, number[]>>>;
}
