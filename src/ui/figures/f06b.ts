// Fisica 2, chapter f06 Onde elettromagnetiche, sections 7–10: E(t) and S(t) in a point, maximum and average of S (§7),
// the Poynting vector of a resistor and of a battery–lamp circuit (§8), radiation pressure (§9), plane, cylindrical and
// spherical waves and the oscillating dipole (§10). Drawings follow slides 6.1 (pages cited in the captions) and the
// conventions of the chapter text (μ₀ form, intensity I, Pr = βI/c). Captions are plain text with Unicode symbols:
// figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep, FigVals } from "./types";
import { arrow, circ, dotCross, ell, head, ln, poly, tx } from "./phys";
import { num } from "./f03a";

type Pt = [number, number];
type V3 = [number, number, number];
const C0 = 3e8, MU0 = 4 * Math.PI * 1e-7; // the slides use c = 3 × 10⁸ m/s; ε₀c = 1/(μ₀c)
const r1 = (x: number): number => Math.round(x * 10) / 10;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Scientific notation with an Italian comma and a times sign: 2,65 × 10³. */
function sciX(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + " × 10" + String(e).split("").map(c => SUP[c]).join("");
}
/** Filled light rectangle. */
const box = (x0: number, y0: number, x1: number, y1: number, cls: string): string => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cls, true);
/** Cross product. */
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Name of an axis direction: +x, −y, … (the dominant component). */
function dirName(v: V3): string {
  const k = [0, 1, 2].reduce((m, i) => Math.abs(v[i]) > Math.abs(v[m]) ? i : m, 0);
  return (v[k] > 0 ? "+" : "−") + "xyz"[k];
}
const DEG = Math.PI / 180;
/** A ratio with at most two decimals, with «≈» when the rounding drops digits: 16, 2,25, ≈ 0,06. */
const ratio = (x: number): string => (Math.abs(x - Math.round(x * 100) / 100) > 1e-9 ? "≈ " : "") + num(x);
/** « = 0,5» or « ≈ 0,71» after a written fraction. */
const eq = (x: number): string => (Math.abs(x - Math.round(x * 100) / 100) > 1e-9 ? " ≈ " : " = ") + num(x);

/* ------------------------------------------------------------------ E(t), S(t), maximum and average (§7, slides pp. 162–205) */

/** S max = ε₀cE₀² = E₀²/(μ₀c), in W/m². */
const sMax = (E0: number): number => E0 * E0 / (MU0 * C0);
const TX0 = 40, TX1 = 292, EY = 66, SY = 204; // time axis ends, axis of E(t), base of S(t)
/** Graph of E(t) (amplitude ea px) and S(t) (height sh px) over two periods, with the average of S dashed. */
function intGraph(ea: number, sh: number, mean: boolean, ghost?: [number, number]): string {
  const X = (u: number): number => TX0 + (TX1 - TX0) * u / 2; // u = t/T from 0 to 2
  const pe: Pt[] = [], ps: Pt[] = [], ge: Pt[] = [], gs: Pt[] = [];
  for (let u = 0; u <= 2.0001; u += 0.02) {
    const s = Math.sin(2 * Math.PI * u);
    pe.push([X(u), EY - ea * s]); ps.push([X(u), SY - sh * s * s]);
    if (ghost) { ge.push([X(u), EY - ghost[0] * s]); gs.push([X(u), SY - ghost[1] * s * s]); }
  }
  let o = arrow(TX0, EY, TX1 + 12, EY, "ph-mut") + arrow(TX0, EY + 48, TX0, EY - 52, "ph-mut") + tx(TX0 - 4, EY - 42, "E", "ph-pos ph-b", "end", 12) +
    arrow(TX0, SY, TX1 + 12, SY, "ph-mut") + arrow(TX0, SY, TX0, SY - 90, "ph-mut") + tx(TX0 - 4, SY - 80, "S", "ph-hl ph-b", "end", 12) +
    tx(TX1 + 10, EY + 14, "t", "ph-mut", "end", 11) + tx(TX1 + 10, SY + 14, "t", "ph-mut", "end", 11) +
    tx(X(1) + 3, EY + 14, "T", "ph-mut", "start", 10) + ln(X(1), EY - 3, X(1), EY + 3, "ph-mut") + ln(X(1), SY - 3, X(1), SY + 3, "ph-mut");
  if (ghost) o += poly(ge, "ph-pos ph-dash") + poly(gs, "ph-hl ph-dash");
  o += poly(pe, "ph-pos") + poly(ps, "ph-hl ph-thick");
  if (mean) o += ln(TX0, SY - sh / 2, TX1, SY - sh / 2, "ph-ink ph-dash") + tx(TX1 + 16, SY - sh / 2 + 4, "⟨S⟩ = I", "ph-ink", "start", 10);
  return o;
}
const ctlE0: FigCtl = ["E0", "E₀ (V/m)", 200, 2000, 100, 1000];
/** The two values side by side: maximum and average. */
const maxAvg = (E0: number, y: number): string =>
  tx(10, y, "S max = " + sciX(sMax(E0)) + " W/m²", "ph-hl ph-b", "start", 12) + tx(196, y, "I = " + sciX(sMax(E0) / 2) + " W/m²", "ph-ink ph-b", "start", 12);

const intensita: FigDef = {
  id: "f06Intensita", title: "Intensità di un'onda", sub: "S oscilla fra 0 e il massimo: l'intensità è la media, la metà",
  steps: [
    {
      title: "E e S in un punto",
      ctl: [ctlE0],
      text: "In un punto fisso il campo di un'onda armonica oscilla, **E = E₀ sin ωt** (rosso). In un'onda piana **S = ε₀cE²**: è sempre positivo e oscilla fra **0** e **S max = ε₀cE₀²** (giallo), con frequenza doppia.|Per la luce ω ≈ 10¹⁵ rad/s: nessuno strumento segue S istante per istante. Slide 6.1 pp. 162–205.",
      draw: v => intGraph(44, 84, false) +
        tx(10, 248, "E₀ = " + num(v.E0) + " V/m, E = E₀ sin ωt", "ph-pos ph-b", "start", 12) +
        tx(10, 268, "S = ε₀cE² = E²/(μ₀c), fra 0 e S max", "ph-ink", "start", 12) +
        tx(10, 288, "S max = " + sciX(sMax(v.E0)) + " W/m²", "ph-hl ph-b", "start", 13),
    },
    {
      title: "La media: I = S max/2",
      ctl: [ctlE0],
      text: "Si misura la **media nel tempo** di S, l'**intensità**. La media di sin² su un periodo è **½**, quindi **I = ½ε₀cE₀²**: la **metà** di S max (linea tratteggiata).|Nei quiz attenzione a quale dei due dà il testo. I va con il **quadrato** di E₀. Slide 6.1 pp. 162–205.",
      draw: v => intGraph(44, 84, true) +
        tx(10, 248, "⟨sin²ωt⟩ = ½  →  I = ⟨S⟩ = ½ε₀cE₀²", "ph-ink", "start", 12) +
        maxAvg(v.E0, 270) +
        tx(10, 292, "E₀ = " + num(v.E0) + " V/m: I = S max/2", "ph-mut", "start", 11),
    },
    {
      title: "E₀ doppio, I quattro volte",
      ctl: [ctlE0],
      text: "Le curve tratteggiate sono per **E₀ = 10³ V/m**. Con E₀ moltiplicato per k, S e I vengono moltiplicati per **k²**: con E₀ doppio l'intensità è **quattro volte**.|Anche l'energia media per unità di volume segue: **⟨u⟩ = I/c**. Muovi E₀. Slide 6.1 pp. 162–205.",
      draw: v => {
        const k = v.E0 / 1000; // the dashed reference is E₀ = 10³ V/m
        return intGraph(22 * k, 21 * k * k, true, [22, 21]) +
          tx(10, 248, "rispetto a E₀ = 10³ V/m: E₀ × " + ratio(k) + ", I × " + ratio(k * k), "ph-ink ph-b", "start", 12) +
          maxAvg(v.E0, 270) +
          tx(10, 292, "⟨u⟩ = I/c = " + sciX(sMax(v.E0) / 2 / C0) + " J/m³", "ph-mut", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ The resistor: S enters from the side (§8, slides pp. 206–219) */

const RCY = 112; // axis of the cylinder
/** Cylinder of radius a (mm) and length l (m), side view: x along the axis, y up, z out of the page. */
function resDraw(v: FigVals, showE: boolean, showB: boolean, showS: boolean): string {
  const R = 12 + 7 * v.a, L = Math.min(250, 120 * v.l), x0 = 180 - L / 2, x1 = 180 + L / 2, top = RCY - R, bot = RCY + R;
  let s = box(x0, top, x1, bot, "ph-mut ph-fill") + ln(x0, top, x1, top, "ph-ink") + ln(x0, bot, x1, bot, "ph-ink") +
    ell(x0, RCY, R * 0.3, R, "ph-ink") + ell(x1, RCY, R * 0.3, R, "ph-ink");
  s += ln(8, RCY, x0 - R * 0.3, RCY, "ph-ink") + ln(x1 + R * 0.3, RCY, 352, RCY, "ph-ink");
  s += tx(12, RCY - 8, "+", "ph-pos ph-b", "start", 14) + tx(348, RCY - 8, "−", "ph-neg ph-b", "end", 14);
  if (v.I > 0) s += arrow(14, RCY + 14, 50, RCY + 14, "ph-ink") + tx(54, RCY + 18, "I", "ph-ink ph-b", "start", 12);
  if (showE && v.V > 0) {
    s += arrow(180 - L * 0.3, RCY, 180 + L * 0.1, RCY, "ph-pos ph-thick") + tx(180 + L * 0.1 + 4, RCY + 4, "E", "ph-pos ph-b", "start", 13);
    for (const y of [top + 4, bot - 4]) s += arrow(180 - L * 0.25, y, 180 + L * 0.25, y, "ph-pos");
  }
  if (showB && v.I > 0) {
    // B around the axis: out of the page on top (+z), into it below (−z), as I × r for a current along +x
    for (const f of [-0.35, 0, 0.35]) {
      s += dotCross(180 + f * L, top - 9, cross([1, 0, 0], [0, 1, 0])[2] > 0, "ph-neg", 6);
      s += dotCross(180 + f * L, bot + 9, cross([1, 0, 0], [0, -1, 0])[2] > 0, "ph-neg", 6);
    }
    s += tx(180 + 0.35 * L + 10, top - 14, "B", "ph-neg ph-b", "start", 12);
  }
  if (showS && v.I > 0 && v.V > 0) {
    for (const f of [-0.2, 0.2]) {
      s += arrow(180 + f * L, top - 44, 180 + f * L, top - 9, "ph-hl ph-thick") + arrow(180 + f * L, bot + 44, 180 + f * L, bot + 9, "ph-hl ph-thick");
    }
    s += tx(180 + 0.2 * L + 8, top - 30, "S", "ph-hl ph-b", "start", 13);
  }
  return s + tx(352, 222, "x →, y ↑, z ⊙ fuori dal foglio", "ph-mut", "end", 10);
}
/** «sopra: E +x, B +z, S −y (verso l'asse)», from the cross product. */
function sideS(sd: number): string {
  const E: V3 = [1, 0, 0], B = cross(E, [0, sd, 0]), S = cross(E, B);
  return (sd > 0 ? "sopra" : "sotto") + ": E " + dirName(E) + ", B " + dirName(B) + ", S " + dirName(S) + (S[1] * sd < 0 ? " (verso l'asse)" : " (in fuori)");
}
const ctlV: FigCtl = ["V", "V (volt)", 0, 20, 1, 10];
const ctlI: FigCtl = ["I", "I (ampere)", 0, 5, 0.5, 2];
const ctlA: FigCtl = ["a", "a (mm)", 0.5, 5, 0.5, 1];
const ctlL: FigCtl = ["l", "ℓ (m)", 0.5, 2, 0.25, 1];
/** Fields of the resistor in SI units. */
const resF = (v: FigVals): { E: number; B: number; S: number } => {
  const E = v.V / v.l, B = MU0 * v.I / (2 * Math.PI * v.a * 1e-3);
  return { E, B, S: E * B / MU0 };
};
const noS = (v: FigVals): string => v.I === 0 ? "I = 0: niente B, quindi S = 0" : "V = 0: niente E, quindi S = 0";

const resistore: FigDef = {
  id: "f06Resistore", title: "Il resistore", sub: "L'energia entra dalla superficie laterale, non dai fili",
  steps: [
    {
      title: "E lungo l'asse",
      ctl: [ctlV, ctlL],
      text: "Un cilindro di lunghezza **ℓ** e raggio **a** con la tensione **V** ai capi. Dentro c'è il campo che spinge le cariche, **E = V/ℓ**, lungo l'asse nel verso della corrente. Il campo tangente alla superficie è lo stesso appena fuori.|Slide 6.1 pp. 206–219.",
      draw: v => resDraw(v, true, false, false) +
        tx(10, 256, "E = V/ℓ = " + num(resF(v).E) + " V/m" + (v.V > 0 ? ", lungo +x" : ": nessun campo"), "ph-pos ph-b", "start", 13) +
        tx(10, 278, "V = " + num(v.V) + " V, ℓ = " + num(v.l) + " m", "ph-ink", "start", 12),
    },
    {
      title: "B attorno all'asse",
      ctl: [ctlI, ctlA],
      text: "La corrente **I** crea sulla superficie un campo magnetico che gira attorno all'asse, come per un filo: **B = μ₀I/2πa**. Sopra il cilindro esce dal foglio (⊙), sotto entra (⊗).|Slide 6.1 pp. 206–219 (capitolo 4 per il filo).",
      draw: v => resDraw(v, true, true, false) +
        tx(10, 256, v.I > 0 ? "B = μ₀I/2πa = " + sciX(resF(v).B) + " T" : "I = 0: B = 0", "ph-neg ph-b", "start", 13) +
        tx(10, 278, "I = " + num(v.I) + " A, a = " + num(v.a) + " mm", "ph-ink", "start", 12),
    },
    {
      title: "S entra dal lato",
      ctl: [ctlV, ctlI],
      text: "**S = E × B/μ₀**: con E lungo l'asse e B attorno, S è **radiale** e punta **verso l'asse**, da sopra e da sotto. L'energia entra nel resistore **dalla superficie laterale**, non dai fili.|Se manca la corrente o la tensione, S è zero. Slide 6.1 pp. 206–219.",
      draw: v => resDraw(v, true, true, true) + (v.I > 0 && v.V > 0
        ? tx(10, 256, sideS(1), "ph-hl ph-b", "start", 12) + tx(10, 276, sideS(-1), "ph-hl ph-b", "start", 12) +
          tx(10, 296, "S ⊥ alla superficie laterale, verso dentro", "ph-mut", "start", 11)
        : tx(10, 256, noS(v), "ph-hl ph-b", "start", 12)),
    },
    {
      title: "S · 2πaℓ = VI",
      ctl: [ctlV, ctlI, ctlA, ctlL],
      text: "Il modulo è **S = EB/μ₀ = VI/2πaℓ**. L'area laterale del cilindro è **2πaℓ**, quindi la potenza che entra dal lato è **S · 2πaℓ = VI**: proprio la potenza dissipata per effetto Joule.|Cambia a e ℓ: S cambia, la potenza no. Slide 6.1 pp. 206–219.",
      draw: v => {
        const f = resF(v), P = f.S * 2 * Math.PI * v.a * 1e-3 * v.l;
        return resDraw(v, true, true, true) +
          tx(10, 250, "S = EB/μ₀ = VI/2πaℓ = " + sciX(f.S) + " W/m²", "ph-hl ph-b", "start", 12) +
          tx(10, 270, "S · 2πaℓ = " + num(P) + " W", "ph-hl ph-b", "start", 13) +
          tx(196, 270, "VI = " + num(v.V * v.I) + " W", "ph-ink ph-b", "start", 13) +
          tx(10, 290, P > 0 ? "potenza Joule: entra tutta dal lato" : noS(v), "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Battery and lamp: current vs energy (§8, slides pp. 220–231) */

const WT = 70, WB = 170, BX = 50, LX = 306, LR = 16, SW = 266; // top and bottom wire, battery and lamp x, lamp radius, switch x
/** The circuit; the switch sits on the top wire next to the lamp (x 266–290), open when off. */
function circuit(on: boolean): string {
  let s = ln(BX, WT, on ? LX : SW, WT, "ph-ink ph-thick") + ln(BX, WB, LX, WB, "ph-ink ph-thick");
  if (!on) s += ln(SW, WT, SW + 20, WT - 16, "ph-ink ph-thick") + ln(SW + 24, WT, LX, WT, "ph-ink ph-thick") + tx(SW - 4, WT - 14, "aperto", "ph-mut", "end", 10);
  s += ln(BX, WT, BX, 112, "ph-ink") + ln(BX, 126, BX, WB, "ph-ink") + ln(BX - 16, 112, BX + 16, 112, "ph-ink ph-thick") + ln(BX - 8, 126, BX + 8, 126, "ph-ink ph-thick");
  s += tx(BX - 20, 110, "+", "ph-pos ph-b", "end", 13) + tx(BX - 20, 132, "−", "ph-neg ph-b", "end", 13) + tx(BX - 30, WB + 20, "batteria", "ph-mut", "start", 10);
  s += ln(LX, WT, LX, 120 - LR, "ph-ink") + ln(LX, 120 + LR, LX, WB, "ph-ink") + circ(LX, 120, LR, on ? "ph-hl ph-fill" : "ph-ink");
  s += ln(LX - 10, 110, LX + 10, 130, "ph-ink") + ln(LX - 10, 130, LX + 10, 110, "ph-ink") + tx(LX - 16, WT - 8, "lampadina", "ph-mut", "start", 10);
  return s;
}
/** E between the wires (down; both arrows on the battery side of the switch) and B ⊗ between, ⊙ outside (current on). */
function circFields(on: boolean): string {
  let s = "";
  for (const x of [96, 196]) s += arrow(x, WT + 10, x, WB - 10, "ph-pos");
  s += tx(100, 124, "E", "ph-pos ph-b", "start", 12);
  if (on) {
    for (const x of [140, 246]) s += dotCross(x, 120, false, "ph-neg", 6) + dotCross(x, 42, true, "ph-neg", 5) + dotCross(x, 198, true, "ph-neg", 5);
    s += tx(254, 124, "B", "ph-neg ph-b", "start", 12);
  }
  return s;
}
/** The current going round the loop. */
const currentLoop = (): string =>
  arrow(110, WT - 10, 190, WT - 10, "ph-ink ph-thick") + arrow(LX + 12, 80, LX + 12, 100, "ph-ink ph-thick") +
  arrow(250, WB + 10, 170, WB + 10, "ph-ink ph-thick") + arrow(BX - 26, 160, BX - 26, 140, "ph-ink ph-thick") + tx(196, WT - 6, "I", "ph-ink ph-b", "start", 12);
/** Lines of S from the battery to the lamp, along both wires and in the space around them. */
function sLines(): string {
  let s = "";
  for (const y of [34, 92, 148, 206]) {
    const yl = 120 + (y - 120) * 0.25;
    s += arrow(74, y, 262, y, "ph-hl") + arrow(262, y, LX - LR - 2, yl, "ph-hl");
  }
  return s + tx(168, 30, "S", "ph-hl ph-b", "middle", 13);
}
/** Direction of E × B at a point: E and B as drawn. */
const ebLine = (where: string, E: V3, B: V3): string => where + ": E " + dirName(E) + ", B " + dirName(B) + ", E × B verso " + dirName(cross(E, B));

function circuito(o: SceneOpt): FigStep[] {
  const en = o.c === "S", over = (on: boolean): string => !on ? "" : en ? sLines() : currentLoop();
  return [
    {
      title: "Batteria e lampadina",
      text: en
        ? "Una batteria accesa su una lampadina. In giallo il **flusso di energia**, le linee di **S**: escono dalla batteria, vanno **nello spazio attorno ai fili**, parallele a loro, e finiscono nella lampadina.|Cambia vista in alto per vedere la corrente. Slide 6.1 pp. 220–231."
        : "Una batteria accesa su una lampadina. Le frecce sono la **corrente**: esce dal polo +, attraversa la lampadina e **torna alla batteria** dal polo −.|Cambia vista in alto per vedere dove va l'energia. Slide 6.1 pp. 220–231.",
      draw: () => circuit(true) + over(true) +
        tx(10, 250, en ? "vista: flusso di energia (S)" : "vista: corrente (I)", "ph-hl ph-b", "start", 13) +
        tx(10, 272, en ? "S dalla batteria alla lampadina" : "la corrente fa il giro del circuito", "ph-ink", "start", 12),
    },
    {
      title: "Fra i fili: E e B",
      text: "I due fili sono a potenziali diversi: fra loro c'è un campo **E** dal filo di andata (+) a quello di ritorno (−). Attorno a ogni filo c'è il campo **B** della corrente: fra i fili entra nel foglio, fuori dai fili esce.|Il prodotto **E × B** punta dalla batteria verso la lampadina, fra i fili e anche fuori. Slide 6.1 pp. 220–231.",
      draw: () => circuit(true) + circFields(true) + over(true) +
        tx(10, 250, ebLine("fra i fili", [0, -1, 0], [0, 0, -1]), "ph-hl ph-b", "start", 12) +
        tx(10, 270, ebLine("sopra il filo +", [0, 1, 0], [0, 0, 1]), "ph-ink", "start", 12) +
        tx(10, 290, "x →, y ↑, z ⊙ fuori dal foglio", "ph-mut", "start", 10),
    },
    en
      ? {
        title: "L'energia va dalla batteria al carico",
        text: "L'energia va **solo dalla batteria alla lampadina**, lungo il filo di andata **e** lungo quello di ritorno, nello spazio attorno ai fili. Non la portano le cariche: la deriva è circa 0,01 mm/s e la lampadina si accende subito.|«I metalli conducono corrente ma lo spazio conduce energia». Slide 6.1 pp. 220–231.",
        draw: () => circuit(true) + circFields(true) + sLines() +
          tx(10, 250, "energia: dalla batteria alla lampadina", "ph-hl ph-b", "start", 13) +
          tx(10, 270, "lungo tutti e due i fili, nello spazio", "ph-ink", "start", 12) +
          tx(10, 290, "non torna indietro: non gira in tondo", "ph-mut", "start", 11),
      }
      : {
        title: "La corrente fa il giro",
        text: "La corrente fa **tutto il giro** e torna alla batteria. Le cariche sono lente: la velocità di deriva è circa **0,01 mm/s**, servirebbero ore per arrivare alla lampadina, che invece si accende subito.|Quindi non sono le cariche a portare l'energia. Cambia vista in alto. Slide 6.1 pp. 220–231.",
        draw: () => circuit(true) + currentLoop() +
          tx(10, 250, "corrente: giro chiuso, torna alla batteria", "ph-ink ph-b", "start", 13) +
          tx(10, 270, "deriva ≈ 0,01 mm/s: troppo lenta", "ph-ink", "start", 12) +
          tx(10, 290, "l'energia non viaggia con le cariche", "ph-mut", "start", 11),
      },
    {
      title: "Senza corrente niente potenza",
      ctl: [["on", "interruttore (0 aperto, 1 chiuso)", 0, 1, 1, 0]],
      text: "L'interruttore, vicino alla lampadina, è aperto: la corrente si ferma. Dalla parte della batteria i fili restano a potenziali diversi, quindi lì **E c'è ancora**, ma senza corrente **B = 0** e quindi **S = 0**: dalla batteria non esce energia.|Chiudi l'interruttore per riaccendere. Slide 6.1 pp. 220–231.",
      draw: v => {
        const on = v.on > 0;
        return circuit(on) + circFields(on) + over(on) +
          tx(10, 250, on ? "chiuso: I ≠ 0, B ≠ 0, S ≠ 0" : "aperto: I = 0, quindi B = 0 e S = 0", "ph-hl ph-b", "start", 13) +
          tx(10, 270, on ? "la lampadina riceve energia" : "dalla parte della batteria E c'è, ma S = 0", "ph-ink", "start", 12);
      },
    },
  ];
}
const circuitoFig: FigDef = {
  id: "f06Circuito", title: "Il circuito", sub: "La corrente fa il giro, l'energia va dalla batteria al carico",
  vars: [["c", "Vista", [["I", "corrente"], ["S", "flusso di energia"]]]],
  def: { c: "I" },
  build: circuito,
};

/* ------------------------------------------------------------------ Radiation pressure (§9, slides pp. 232–246) */

const SFX = 236; // the surface
/** Wave arriving from the left on the surface; beta: 1 absorbs, 2 reflects; the force on the surface grows with β. */
function presDraw(beta: number): string {
  let s = box(SFX, 30, SFX + 16, 200, "ph-mut ph-fill") + ln(SFX, 30, SFX, 200, "ph-ink ph-thick") + tx(SFX + 8, 22, "Σ", "ph-ink ph-b", "middle", 13);
  for (const y of [64, 112, 160]) s += arrow(28, y, SFX - 8, y, "ph-hl ph-thick");
  s += tx(30, 52, "onda, S verso +x", "ph-hl", "start", 11);
  const R = beta - 1; // fraction reflected
  if (R > 0.001) {
    for (const y of [88, 136]) s += arrow(SFX - 8, y, SFX - 8 - 150 * R, y, "ph-hl ph-dash");
    s += tx(SFX - 12, 186, "riflessa", "ph-hl", "end", 10);
  }
  s += arrow(SFX + 20, 112, SFX + 20 + 40 * beta, 112, "ph-neg ph-thick") + tx(SFX + 24 + 40 * beta, 104, "F", "ph-neg ph-b", "start", 13);
  return s;
}
/** Kind of surface for β. */
const surf = (b: number): string => b <= 1.0001 ? "assorbente (β = 1)" : b >= 1.9999 ? "riflettente (β = 2)" : "in parte riflettente: R = β − 1 = " + num(b - 1);
/** Pr and F for intensity I (W/m²) on area A (mm²). */
function presLines(beta: number, I: number, A: number, y0: number): string {
  const pr = beta * I / C0, F = pr * A * 1e-6;
  return tx(10, y0, "Pr = " + sciX(pr) + " Pa", "ph-hl ph-b", "start", 13) + tx(196, y0, "= " + (beta === 1 ? "" : num(beta) + " ") + "I/c", "ph-mut", "start", 12) +
    tx(10, y0 + 20, "F = " + sciX(F) + " N", "ph-neg ph-b", "start", 13) + tx(196, y0 + 20, "= Pr A", "ph-mut", "start", 12);
}
const ctlIn: FigCtl = ["I", "I (W/m²)", 100, 1500, 100, 300];
const ctlAr: FigCtl = ["A", "A (mm²)", 1, 10, 1, 2];

const pressione: FigDef = {
  id: "f06Pressione", title: "La pressione di radiazione", sub: "Pr = βI/c: β = 1 se assorbe, β = 2 se riflette",
  steps: [
    {
      title: "Superficie assorbente",
      ctl: [ctlIn, ctlAr],
      text: "Un'onda di intensità **I** arriva perpendicolare su una superficie che **assorbe** tutto. In un secondo, su un metro quadrato, l'onda cede l'energia I e quindi l'impulso **I/c**: la pressione è **Pr = I/c**.|La forza sull'area A è **F = Pr A**. Slide 6.1 pp. 232–246.",
      draw: v => presDraw(1) + tx(10, 228, "I = " + num(v.I) + " W/m², A = " + num(v.A) + " mm², " + surf(1), "ph-ink", "start", 11) + presLines(1, v.I, v.A, 252),
    },
    {
      title: "Superficie riflettente",
      ctl: [ctlIn, ctlAr],
      text: "Se la superficie **riflette** tutto, l'onda torna indietro: il suo impulso cambia verso e la variazione è **doppia**. La pressione è **Pr = 2I/c**.|Il fattore 2 va con la superficie riflettente, non con quella assorbente. Slide 6.1 pp. 232–246.",
      draw: v => presDraw(2) + tx(10, 228, "I = " + num(v.I) + " W/m², A = " + num(v.A) + " mm², " + surf(2), "ph-ink", "start", 11) + presLines(2, v.I, v.A, 252),
    },
    {
      title: "In mezzo: 1 ≤ β ≤ 2",
      ctl: [["b", "β", 1, 2, 0.1, 1.5], ctlIn, ctlAr],
      text: "Una superficie che riflette la frazione **R** dell'energia e assorbe il resto ha **β = 1 + R**, e **Pr = βI/c** sta fra I/c e 2I/c.|Agli estremi: β = 1 assorbente, β = 2 riflettente. I è l'intensità, la **media** di S, non il massimo. Slide 6.1 pp. 232–246.",
      draw: v => presDraw(v.b) + tx(10, 228, "β = " + num(v.b) + ", " + surf(v.b), "ph-ink ph-b", "start", 11) + presLines(v.b, v.I, v.A, 252),
    },
    {
      title: "Il puntatore laser",
      ctl: [["W", "W (mW)", 0.2, 5, 0.2, 0.6], ctlAr],
      text: "L'esempio delle slide (p. 246): un puntatore laser di potenza **W** illumina un punto di area **A** su una superficie **riflettente**. L'intensità è **I = W/A** e **Pr = 2I/c**.|Con i numeri di un quiz d'esame, 300 W/m² su 2 mm² (W = 0,6 mW): Pr = 2 × 10⁻⁶ Pa e F = 4 × 10⁻¹² N, pochi μPa. Slide 6.1 p. 246.",
      draw: v => {
        const I = v.W * 1e-3 / (v.A * 1e-6);
        return presDraw(2) + tx(10, 228, "W = " + num(v.W) + " mW, A = " + num(v.A) + " mm², I = W/A = " + num(I) + " W/m²", "ph-ink", "start", 11) + presLines(2, I, v.A, 252) +
          tx(10, 296, "riflettente: β = 2", "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Plane, cylindrical, spherical waves (§10, slides pp. 247–270) */

const QX = 40, QY = 78, QR = 52, HALF = 17 * DEG, PY = 186, PA = 20; // source, r₀ in px, cone half-angle, profile axis and amplitude at r₀
/** Amplitude relative to r₀ at distance r (units of r₀). */
const ampAt = (w: string, r: number): number => w === "P" ? 1 : w === "C" ? 1 / Math.sqrt(r) : 1 / r;
/** Source, fronts every r₀/2 with the fronts at r₀ and r highlighted; below, the profile along a ray from r₀ on. */
function wavesDraw(w: string, r: number): string {
  let s = "";
  const front = (rr: number, cls: string): string => {
    const R = QR * rr;
    if (w === "P") return ln(QX + R, QY - 30, QX + R, QY + 30, cls);
    const p: Pt[] = [];
    for (let a = -HALF; a <= HALF + 1e-9; a += HALF / 10) p.push([QX + R * Math.cos(a), QY + R * Math.sin(a)]);
    return poly(p, cls);
  };
  // the tube (plane) or the cone (cylinder, sphere) that carries the same power
  if (w === "P") s += ln(QX, QY - 30, QX + QR * 4.4, QY - 30, "ph-mut ph-dash") + ln(QX, QY + 30, QX + QR * 4.4, QY + 30, "ph-mut ph-dash") + ln(QX - 8, QY - 50, QX - 8, QY + 50, "ph-ink ph-thick");
  else {
    for (const sg of [-1, 1]) s += ln(QX, QY, QX + QR * 4.4 * Math.cos(HALF), QY + sg * QR * 4.4 * Math.sin(HALF), "ph-mut ph-dash");
    s += w === "C" ? dotCross(QX, QY, true, "ph-ink", 6) : `<circle class="ph-ink" cx="${QX}" cy="${QY}" r="5" fill="currentColor"/>`;
  }
  for (let k = 1; k <= 8; k++) if (k !== 2 && Math.abs(k / 2 - r) > 0.01) s += front(k / 2, "ph-mut");
  s += front(1, "ph-ink ph-thick") + front(r, "ph-hl ph-thick");
  // the profile along a ray, from r₀ on, inside its envelope ± amplitude
  const p: Pt[] = [], eu: Pt[] = [], ed: Pt[] = [];
  for (let x = QR; x <= QR * 4.3; x += 2) {
    const A = PA * ampAt(w, x / QR);
    p.push([QX + x, PY - A * Math.sin(2 * Math.PI * (x - QR) / 26)]); eu.push([QX + x, PY - A]); ed.push([QX + x, PY + A]);
  }
  s += ln(QX + QR - 6, PY, QX + QR * 4.4, PY, "ph-mut") + poly(eu, "ph-mut ph-dash") + poly(ed, "ph-mut ph-dash") + poly(p, "ph-pos");
  s += tx(10, PY + 4, "profilo", "ph-mut", "start", 10);
  const x0 = QX + QR, xr = QX + QR * r;
  s += ln(x0, QY + 34, x0, PY + 24, "ph-ink ph-dash") + ln(xr, QY + 34, xr, PY + 24, "ph-hl ph-dash");
  if (r !== 1) s += tx(x0 - 3, PY + 36, "r₀", "ph-ink ph-b", "end", 12);
  return s + tx(r === 1 ? x0 : xr + 3, PY + 36, r === 1 ? "r = r₀" : "r = " + num(r) + " r₀", "ph-hl ph-b", r === 1 ? "middle" : "start", 12);
}
/** «ampiezza × 1/2 = 0,5», with the ratio written as the law gives it; no ratio for plane waves or at r = r₀. */
function ratios(w: string, r: number): [string, string] {
  if (w === "P") return ["ampiezza × 1 (costante)", "intensità × 1 (costante)"];
  if (r === 1) return ["ampiezza × 1", "intensità × 1"];
  const a = ampAt(w, r);
  return [
    "ampiezza × 1/" + (w === "C" ? "√" : "") + num(r) + eq(a),
    "intensità × 1/" + num(w === "C" ? r : r * r) + eq(a * a),
  ];
}
const NAME: Record<string, string> = { P: "piana", C: "cilindrica", S: "sferica" };
const LAW: Record<string, [string, string]> = { P: ["costante", "costante"], C: ["∝ 1/√r", "∝ 1/r"], S: ["∝ 1/r", "∝ 1/r²"] };
const ctlRr: FigCtl = ["r", "distanza r (in unità di r₀)", 1, 4, 0.5, 2];

function sferiche(o: SceneOpt): FigStep[] {
  const w = String(o.w), nm = NAME[w];
  const area = w === "P" ? "sezione del tubo costante" : w === "C" ? "area 2πrh, cresce come r" : "area 4πr², cresce come r²";
  return [
    {
      title: "I fronti d'onda",
      text: w === "P"
        ? "Un'**onda piana**: i fronti sono piani paralleli (visti di taglio). La potenza che passa in un tubo resta sempre sulla **stessa sezione**: ampiezza e intensità **non cambiano** con la distanza.|Cambia onda in alto. Slide 6.1 pp. 247–270."
        : w === "C"
          ? "Un'**onda cilindrica**: la sorgente è un filo (⊙, visto di punta) e i fronti sono **cilindri** attorno al filo. La stessa potenza si distribuisce su un'area **2πrh** che cresce come **r**.|La curva rossa è il profilo lungo un raggio. Slide 6.1 pp. 247–270."
          : "Un'**onda sferica**: la sorgente è puntiforme e i fronti sono **sfere**. Nel cono, la stessa potenza si distribuisce su un'area che cresce come **r²**. La soluzione è **ψ = f(r − ct)/r**.|La curva rossa è il profilo lungo un raggio. Slide 6.1 pp. 247–270.",
      draw: () => wavesDraw(w, 2) +
        tx(10, 246, "onda " + nm + ": " + area, "ph-ink ph-b", "start", 12) +
        tx(10, 266, "ampiezza " + LAW[w][0] + ", intensità " + LAW[w][1], "ph-hl ph-b", "start", 12),
    },
    {
      title: "Ampiezza e intensità",
      ctl: [ctlRr],
      text: "Sposta **r**: il fronte giallo è a distanza r, quello bianco a **r₀**. L'intensità va con il **quadrato** dell'ampiezza, quindi le due leggi sono diverse.|Sferica: ampiezza **1/r**, intensità **1/r²**. Cilindrica: ampiezza **1/√r**, intensità **1/r**. Piana: tutte e due costanti. Slide 6.1 pp. 247–270.",
      draw: v => {
        const [a, i] = ratios(w, v.r);
        return wavesDraw(w, v.r) +
          tx(10, 246, "onda " + nm + ", da r₀ a " + (v.r === 1 ? "r₀" : num(v.r) + " r₀"), "ph-ink", "start", 12) +
          tx(10, 268, a, "ph-pos ph-b", "start", 13) +
          tx(10, 290, i, "ph-hl ph-b", "start", 13);
      },
    },
    {
      title: "Perché: l'energia si conserva",
      ctl: [ctlRr],
      text: "In un secondo la stessa energia attraversa ogni fronte: **I · area = costante**. Se l'area cresce come r² (sfera) l'intensità cala come 1/r²; se cresce come r (cilindro) cala come 1/r.|L'ampiezza è la radice dell'intensità. Per una sorgente isotropa di potenza P: **I = P/4πr²**. Slide 6.1 pp. 247–270.",
      draw: v => {
        const fa = w === "P" ? 1 : w === "C" ? v.r : v.r * v.r;
        return wavesDraw(w, v.r) +
          tx(10, 246, "area del fronte × " + num(fa) + ", I × area = costante", "ph-ink ph-b", "start", 12) +
          tx(10, 268, "intensità " + LAW[w][1] + ", ampiezza ∝ √I " + LAW[w][0], "ph-hl ph-b", "start", 12) +
          tx(10, 290, w === "S" ? "sorgente isotropa: I = P/4πr²" : w === "C" ? "per un tratto h di filo: I = P/2πrh" : "niente si allarga: I costante", "ph-mut", "start", 12);
      },
    },
  ];
}
const sfericheFig: FigDef = {
  id: "f06Sferiche", title: "Onde piane, cilindriche, sferiche", sub: "Come calano ampiezza e intensità con la distanza",
  vars: [["w", "Onda", [["P", "piane"], ["C", "cilindriche"], ["S", "sferiche"]]]],
  def: { w: "S" },
  build: sferiche,
};

/* ------------------------------------------------------------------ The oscillating dipole (§10, MNV 13.6, slides pp. 271–277) */

const DC: Pt = [180, 112], DV = 120, DR0 = 34; // dipole centre, px per period of the loops, distance of a loop just released
/** Moment at t (units of T) from an instant with p = +p₀: p/p₀ = cos 2πt. */
const pAt = (t: number): number => Math.cos(2 * Math.PI * t);
/** A closed loop of E on both sides at distance R; pos: released after a half period with p > 0 (E down on the outside). */
function lobe(R: number, pos: boolean): string {
  if (R > 160) return "";
  const rx = 13, ry = 20 + 0.32 * (R - DR0);
  let s = "";
  for (const sd of [1, -1]) {
    const cx = DC[0] + sd * R;
    s += ell(cx, DC[1], rx, ry, "ph-pos");
    // outside edge: down for pos, inside edge: the opposite
    s += head(cx + sd * rx, DC[1] + (pos ? 4 : -4), pos ? Math.PI / 2 : -Math.PI / 2, 8, "ph-pos");
    s += head(cx - sd * rx, DC[1] + (pos ? -4 : 4), pos ? -Math.PI / 2 : Math.PI / 2, 8, "ph-pos");
  }
  return s;
}
/** Lines still attached to the charges, grown for s periods since p was zero; top: sign of the upper charge. */
function attached(s: number, top: number): string {
  let o = "";
  for (const k of [0.5, 1]) {
    const bulge = k * (10 + 44 * s), h = 12 + 0.5 * bulge;
    for (const sd of [1, -1]) {
      const p: Pt[] = [[DC[0], DC[1] - 12]];
      for (let u = 0; u <= 1.0001; u += 0.05) p.push([DC[0] + sd * bulge * Math.sin(Math.PI * u), DC[1] - h * Math.cos(Math.PI * u)]);
      p.push([DC[0], DC[1] + 12]);
      o += poly(p, "ph-pos") + head(DC[0] + sd * bulge, DC[1] + (top > 0 ? 3 : -3), top > 0 ? Math.PI / 2 : -Math.PI / 2, 7, "ph-pos");
    }
  }
  return o;
}
function dipoleDraw(t: number): string {
  const q = pAt(t);
  let s = ln(DC[0], 8, DC[0], 214, "ph-mut ph-dash") + tx(DC[0] + 4, 14, "z", "ph-mut", "start", 11);
  // loops released at the zeros of p: τ = 1/4 + n/2, before t
  for (let n = -6; n < 4; n++) {
    const tau = 0.25 + n / 2;
    if (tau <= t + 1e-9) s += lobe(DR0 + DV * (t - tau), n % 2 === 0);
  }
  if (Math.abs(q) > 0.05) {
    const last = Math.floor((t - 0.25) * 2 + 1e-9) / 2 + 0.25; // last zero of p, at or before t
    s += attached(t - last, Math.sign(q));
    s += `<circle class="${q > 0 ? "ph-pos" : "ph-neg"}" cx="${DC[0]}" cy="${DC[1] - 12}" r="6" fill="currentColor"/>` +
      `<circle class="${q > 0 ? "ph-neg" : "ph-pos"}" cx="${DC[0]}" cy="${DC[1] + 12}" r="6" fill="currentColor"/>`;
    s += arrow(DC[0] + 16, DC[1] + 10 * Math.sign(q), DC[0] + 16, DC[1] - 10 * Math.sign(q), "ph-hl ph-thick") + tx(DC[0] + 22, DC[1] + 4, "p", "ph-hl ph-b", "start", 12);
  } else s += `<circle class="ph-mut" cx="${DC[0]}" cy="${DC[1] - 12}" r="4" fill="currentColor"/><circle class="ph-mut" cx="${DC[0]}" cy="${DC[1] + 12}" r="4" fill="currentColor"/>`;
  return s;
}
/** A far point at θ = 40°: E along e_θ (tangent), S along r (outwards). */
function farPoint(): string {
  const th = 40 * DEG, R = 98, P: Pt = [DC[0] + R * Math.sin(th), DC[1] - R * Math.cos(th)];
  const et: Pt = [Math.cos(th), Math.sin(th)], er: Pt = [Math.sin(th), -Math.cos(th)];
  return `<circle class="ph-ink" cx="${r1(P[0])}" cy="${r1(P[1])}" r="3" fill="currentColor"/>` +
    arrow(P[0], P[1], P[0] + 24 * et[0], P[1] + 24 * et[1], "ph-pos ph-thick") + tx(P[0] + 28 * et[0], P[1] + 28 * et[1] + 8, "Eθ", "ph-pos ph-b", "start", 11) +
    arrow(P[0], P[1], P[0] + 20 * er[0], P[1] + 20 * er[1], "ph-hl ph-thick") + tx(P[0] + 20 * er[0] + 6, P[1] + 20 * er[1] + 6, "S", "ph-hl ph-b", "start", 12);
}
/** «t + T/4: p = 0, le linee si chiudono», for t in quarters of a period. */
function phaseLine(t: number): [string, string] {
  const k = Math.round(t * 4);
  return [
    ["t: p = p₀ verso +z, dipolo statico", "t + T/4: p = 0, le linee si chiudono", "t + T/2: p = p₀ verso −z, linee opposte", "t + 3T/4: p = 0, si chiudono anche loro", "t + T: p = p₀ verso +z, si ricomincia"][k] ?? "",
    k === 0 || k === 2 || k === 4 ? "le linee hanno gli estremi sulle cariche" : "anelli chiusi che si allontanano",
  ];
}
const ctlTd: FigCtl = ["t", "istante: t + … (in periodi T)", 0, 1, 0.25, 0];
/** Polar plot of sin²θ around the vertical dipole, with the direction θ. */
function polarDraw(th: number): string {
  const Rm = 96, p: Pt[] = [];
  for (let a = 0; a <= 360; a += 3) { const r = Rm * Math.sin(a * DEG) ** 2; p.push([DC[0] + r * Math.sin(a * DEG), DC[1] - r * Math.cos(a * DEG)]); }
  let s = ln(DC[0], 10, DC[0], 214, "ph-mut ph-dash") + tx(DC[0] + 4, 212, "asse del dipolo (z)", "ph-mut", "start", 10) + poly(p, "ph-hl ph-fill", true) + poly(p, "ph-hl", true);
  s += arrow(DC[0] - 14, DC[1] + 10, DC[0] - 14, DC[1] - 10, "ph-ink ph-thick") + tx(DC[0] - 20, DC[1] + 4, "p", "ph-ink ph-b", "end", 12);
  const u: Pt = [Math.sin(th * DEG), -Math.cos(th * DEG)], r = Rm * Math.sin(th * DEG) ** 2;
  s += ln(DC[0], DC[1], DC[0] + 108 * u[0], DC[1] + 108 * u[1], "ph-ink");
  if (r > 3) s += arrow(DC[0], DC[1], DC[0] + r * u[0], DC[1] + r * u[1], "ph-pos ph-thick");
  return s + `<circle class="ph-pos" cx="${r1(DC[0] + r * u[0])}" cy="${r1(DC[1] + r * u[1])}" r="4" fill="currentColor"/>` +
    tx(DC[0] + 112 * u[0], DC[1] + 112 * u[1] + 4, "θ", "ph-ink ph-b", u[0] >= 0 ? "start" : "end", 12);
}
/** Unit squares: the power for ω × w compared with one square for ω. */
function powerSquares(w: number): string {
  const n = w ** 4, Q = 14, cols = 9, x0 = 150, y0 = 190;
  let s = box(40, y0 - Q, 40 + Q, y0, "ph-mut ph-fill") + tx(46, y0 + 16, "ω", "ph-mut", "middle", 11);
  for (let k = 0; k < Math.ceil(n - 1e-9); k++) {
    const f = Math.min(1, n - k), c = k % cols, rw = Math.floor(k / cols), x = x0 + c * (Q + 2), y = y0 - (rw + 1) * (Q + 2);
    s += box(x, y, x + Q * f, y + Q, "ph-hl ph-fill");
  }
  return s + tx(x0, y0 + 16, "ω × " + num(w), "ph-hl", "start", 11) + tx(10, 20, "potenza irradiata: un quadretto per ω", "ph-mut", "start", 11);
}

const dipolo: FigDef = {
  id: "f06Dipolo", title: "Il dipolo oscillante", sub: "Le linee di E si staccano: I ∝ ω⁴ sin²θ/r², niente lungo l'asse",
  steps: [
    {
      title: "Le linee si staccano",
      ctl: [ctlTd],
      text: "Le cariche del dipolo oscillano e **p = p₀ sin ωt**. Partiamo da un istante t in cui p = p₀ verso +z. A **t** le linee di E sono quelle di un dipolo statico. A **t + T/4** p = 0: le linee si **chiudono** su se stesse e si allontanano.|A **t + T/2** nascono linee opposte, che a **t + 3T/4** si chiudono e partono anche loro. Il dipolo emette anelli chiusi con verso alterno. Slide 6.1 pp. 275–277 (MNV 13.6).",
      draw: v => {
        const [a, b] = phaseLine(v.t);
        return dipoleDraw(v.t) + tx(10, 250, a, "ph-hl ph-b", "start", 12) + tx(10, 270, b, "ph-ink", "start", 12);
      },
    },
    {
      title: "Lontano: un'onda sferica",
      ctl: [ctlTd],
      text: "**Vicino** il campo è quello del dipolo statico, ∝ **1/r³**. **Lontano** resta un'**onda sferica trasversale**: Er = 0, **Eθ ∝ p₀ω² sin θ / r** e **Bφ = Eθ/c**, con E × B in fuori lungo r.|Gli anelli si allontanano a velocità c. Slide 6.1 pp. 271–277 (MNV 13.6).",
      draw: v => dipoleDraw(v.t) + farPoint() +
        tx(10, 236, "vicino: dipolo statico, E ∝ 1/r³", "ph-ink", "start", 12) +
        tx(10, 256, "lontano: Eθ ∝ ω² sin θ / r, Bφ = Eθ/c", "ph-pos ph-b", "start", 12) +
        tx(10, 276, "E × B lungo r, in fuori: onda sferica", "ph-hl ph-b", "start", 12) +
        tx(10, 296, phaseLine(v.t)[0], "ph-mut", "start", 11),
    },
    {
      title: "Il diagramma sin²θ",
      ctl: [["th", "θ dall'asse (°)", 0, 180, 5, 30]],
      text: "L'intensità va come **ω⁴ sin²θ / r²**. A r fisso, la lunghezza della freccia è **sin²θ**: zero **lungo l'asse** (θ = 0 e 180°), massima nel **piano equatoriale** (θ = 90°).|Un dipolo non irradia lungo il suo asse. Muovi θ. MNV 13.6.",
      draw: v => {
        const s2 = Math.sin(v.th * DEG) ** 2;
        return polarDraw(v.th) +
          tx(10, 246, "θ = " + Math.round(v.th) + "°", "ph-ink ph-b", "start", 12) +
          tx(10, 268, "I/I max = sin²θ = " + num(s2), "ph-pos ph-b", "start", 13) +
          tx(10, 290, s2 < 0.005 ? "lungo l'asse: niente radiazione" : s2 > 0.995 ? "piano equatoriale: il massimo" : "fra asse e piano equatoriale", "ph-mut", "start", 12);
      },
    },
    {
      title: "Potenza ∝ ω⁴",
      ctl: [["w", "ω moltiplicata per", 0.5, 3, 0.5, 2]],
      text: "L'ampiezza del campo va come **ω²**, l'intensità è il suo quadrato: **ω⁴**. Integrando su una sfera l'r² dell'area si semplifica con l'1/r²: la **potenza totale** non dipende da r e va come **ω⁴**.|A frequenza doppia la potenza è **2⁴ = 16** volte (16 quadretti). MNV 13.6.",
      draw: v => powerSquares(v.w) +
        tx(10, 236, "ω × " + num(v.w) + ": ampiezza × " + ratio(v.w ** 2) + " (ω²)", "ph-pos ph-b", "start", 12) +
        tx(10, 258, "potenza × " + ratio(v.w ** 4) + " (ω⁴)", "ph-hl ph-b", "start", 14) +
        tx(10, 280, "la potenza non dipende da r: r² · 1/r²", "ph-mut", "start", 11),
    },
  ],
};

export const F06B: Record<string, FigDef> = {
  f06Intensita: intensita, f06Resistore: resistore, f06Circuito: circuitoFig, f06Pressione: pressione, f06Sferiche: sfericheFig, f06Dipolo: dipolo,
};
