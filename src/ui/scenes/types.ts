// Data model of the animated scenes, as read by the engine (engine.ts).
import type { SceneLink, SceneOpt } from "../../../shared/content-types";

/** OSI layer drawn in the stacks and used for colours. */
export type Layer = 1 | 2 | 3 | 4 | 7;

/** One header (or trailer) of the packet shown in the strip and in the detail panel. */
export interface Header {
  /** Short key, also used to highlight it ("IP", "IP.ttl"). */
  k: string;
  L: number;
  /** Size in bytes (drawing width). */
  b: number;
  name: string;
  sum: string;
  /** Fields: [key, label, value]. */
  f: string[][];
  /** Trailer (FCS). */
  tr?: number;
}

/** A packet moving along a path of nodes in the network view. */
export interface Move {
  p: string[];
  /** Packet kind, a key of PK. */
  c: string;
  drop?: boolean | number;
  lost?: boolean | number;
}

/** A row of the Packet Flow (sniffer) and an arrow of the sequence view. */
export interface Frame {
  from: string;
  to: string;
  c: string;
  t: string;
  src: string;
  dst: string;
  proto: string;
  info: string;
  mac?: string[];
  bc?: boolean | number;
  lost?: boolean;
  seen?: string[];
  /** Link the frame travels on (for the sniffer filter). */
  on?: string;
}

/** A small table shown after the step: rows are label, value, "new in this step". */
export interface StepTable {
  id?: string;
  t: string;
  /** Rows: [label, value] or [label, value, true] when the row is new in this step. */
  r: (readonly (string | boolean)[])[];
}

/** Sliding-window drawing (ARQ scene). */
export interface WinBox { s: string; l: string; ix?: string | number }
export interface Win { tx: WinBox[]; rx: WinBox[]; txw: number[]; rxw: number[] }

/** Interactive part of a step: HTML in the caption, then event wiring. */
export interface StepUi { html(): string; bind(): void }

/** Panel state: its shape belongs to the scene that draws it (each panel reads its own fields). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type PanelData = Record<string, any>;

export interface Step {
  title: string;
  /** Short label for the sequence view. */
  sl: string;
  /** Caption; "|" separates paragraphs, **bold** allowed. */
  text: string;
  /** Where the action is: a node, or [node, layer] in stack scenes. */
  at?: string | [string, number];
  /** Stack scenes: the link the packet is on, and its direction. */
  wire?: string | false;
  dir?: string[];
  pkt: Header[];
  add?: string[];
  rm?: string[];
  ch?: string[];
  /** PCI/SDU brackets over the strip: first, last, label. */
  br?: [number, number, string][];
  tb?: StepTable[];
  fr?: Frame;
  moves?: Move[];
  win?: Win;
  /** Text shown instead of the strip when no packet travels. */
  sx?: string;
  ui?: StepUi;
  pn?: PanelData;
  /** Scene-specific values read by the scene's own helpers and panel. */
  flood?: boolean;
  /** MAC scene: time window to shade [from, to, label]. */
  span?: [number, number, string];
  i?: number;
  k?: number;
}

export interface SceneNode {
  id: string;
  name: string;
  sub?: string;
  short?: string;
  x: number;
  /** Not used by stack scenes (fixed rows). */
  y?: number;
  icon: string;
  /** Stack scenes: layers the node has. */
  L?: number[];
  /** Bus: vertical extent. */
  y1?: number;
  y2?: number;
}

export interface SceneLinkDef { id: string; a: string; b: string; name?: string }

export interface Sniffer { id: string; label: string; test(fr: Frame): boolean }

/** A variant switch: option key, label, [value, text] choices. */
export type SceneVar = [key: string, label: string, choices: [value: string, text: string][]];

/** What the engine draws: a scene with its options already applied. */
export interface ResolvedScene {
  id: string;
  title: string;
  tag: string;
  sub: string;
  nodes: SceneNode[];
  links: SceneLinkDef[];
  steps: Step[];
  lanes?: string[];
  sniff: Sniffer[];
  defSniff?: string;
  stack?: boolean;
  topo?: boolean;
  arq?: boolean;
  lossy?: boolean;
  panel?: (st: Step) => string;
  vars?: SceneVar[];
  opt?: SceneOpt;
}

/** The part of a scene that depends on its options. */
export type SceneBody = Omit<ResolvedScene, "id" | "title" | "tag" | "sub" | "vars" | "opt">;

/** A scene with variants: build() makes the body for the chosen options. */
export interface BuildableScene {
  id: string;
  title: string;
  tag: string;
  sub: string;
  vars: SceneVar[];
  def: SceneOpt;
  build(o: SceneOpt): SceneBody;
}

export type SceneDef = ResolvedScene | BuildableScene;

/** Step to highlight when a scene is opened from a quiz (or step -1 from a chapter: nothing). */
export type SceneFocus = Omit<SceneLink, "id">;

/** State of the open scene. */
export interface SceneState {
  sc: ResolvedScene;
  i: number;
  view: "rete" | "seq" | "pf";
  speed: number;
  raf: number;
  sniff: string;
  link: SceneFocus | null;
}

/** Input of the step helpers that fill in defaults (at, pkt, sx). */
export type StepIn = Omit<Step, "pkt" | "at"> & Partial<Pick<Step, "pkt" | "at">>;
