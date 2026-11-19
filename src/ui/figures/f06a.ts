// Fisica 2, chapter f06 Onde elettromagnetiche, sections 2–6: the current sheet and its fronts (§2), the rectangles
// Γ₂ and Γ₁ that give v = c (§2), f(x − ct) and g(x + ct) (§3), the harmonic plane wave with E, B and S (§4),
// polarization (§6). Drawings follow slides 6.1 (pages cited in the captions) and the conventions of the chapter text.
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep, FigVals } from "./types";
import { arrow, dotCross, head, ln, poly, tx } from "./phys";
import { num } from "./f03a";

type Pt = [number, number];
type V3 = [number, number, number];
const C0 = 3e8; // the slides use c = 3 × 10⁸ m/s
const r1 = (x: number): number => Math.round(x * 10) / 10;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Scientific notation with an Italian comma and a times sign: 1,57 × 10⁷. */
function sciX(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + " × 10" + String(e).split("").map(c => SUP[c]).join("");
}
/** Three significant digits with an Italian comma and a real minus sign. */
const g3 = (x: number): string => Math.abs(x) < 1e-12 ? "0" : String(Number(x.toPrecision(3))).replace(".", ",").replace("-", "−");
/** Small filled dot. */
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;
/** Filled light rectangle. */
const box = (x0: number, y0: number, x1: number, y1: number, cls: string): string => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cls, true);
/** Cross product. */
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Name of an axis direction: +x, −y, … (the dominant component). */
function dirName(v: V3): string {
  const k = [0, 1, 2].reduce((m, i) => Math.abs(v[i]) > Math.abs(v[m]) ? i : m, 0);
  return (v[k] > 0 ? "+" : "−") + "xyz"[k];
}

/* ------------------------------------------------------------------ The current sheet and its fronts (§2, slides pp. 9–53) */

const SX = 180, PX = 36, FY0 = 40, FY1 = 200, CT = 1.5; // sheet x, px per unit of length, sheet ends, cT of the interrupted current
const ctlCt: FigCtl = ["t", "tempo: ct (unità di lunghezza)", 0, 4, 0.25, 2];
/** Field vectors on each side of the sheet (x > 0: s = +1): E along −y on both sides, B along −z for x > 0 and +z for x < 0. */
const sideE = (): V3 => [0, -1, 0];
const sideB = (s: number): V3 => [0, 0, -s];
/** Intervals of |x| (units) where the field is not zero at time ct; stop: the current is switched off at cT. */
const fieldBand = (ct: number, stop: boolean): [number, number] => [stop && ct > CT ? ct - CT : 0, ct];
function sheetDraw(v: FigVals, fields: boolean, stop = false): string {
  const ct = fields ? v.t : 0, [a, b] = fieldBand(ct, stop), on = !(stop && ct > CT);
  let s = "";
  for (const sd of [1, -1]) {
    if (b - a > 0.01) {
      const xa = SX + sd * a * PX, xb = SX + sd * b * PX;
      s += box(Math.min(xa, xb), FY0, Math.max(xa, xb), FY1, "ph-hl ph-fill");
      // B perpendicular to the page, E along −y (down), every 28 px inside the band
      const n = Math.max(1, Math.floor((b - a) * PX / 28));
      for (let k = 0; k < n; k++) {
        const x = SX + sd * (a * PX + (b - a) * PX * (k + 0.5) / n);
        s += dotCross(x, 62, sideB(sd)[2] > 0, "ph-neg", 6) + dotCross(x, 178, sideB(sd)[2] > 0, "ph-neg", 6);
        s += arrow(x, 96, x, 144, "ph-pos ph-thick");
      }
    }
    if (ct > 0) {
      const xf = SX + sd * ct * PX;
      s += ln(xf, FY0 - 8, xf, FY1 + 8, "ph-hl ph-dash") + arrow(xf, 26, xf + sd * 22, 26, "ph-hl") + tx(xf + sd * 26, 30, "c", "ph-hl ph-b", sd > 0 ? "start" : "end", 12);
      if (stop && ct > CT) s += ln(SX + sd * a * PX, FY0, SX + sd * a * PX, FY1, "ph-hl ph-dash");
    }
  }
  s += ln(SX, FY0 - 12, SX, FY1 + 12, "ph-ink ph-thick");
  s += on ? arrow(SX, 150, SX, 92, "ph-ink ph-thick") + tx(SX + 6, 90, "j", "ph-ink ph-b", "start", 13) : tx(SX + 6, 90, "j = 0", "ph-mut ph-b", "start", 12);
  // axes: x to the right, y up, z out of the page
  s += arrow(16, 232, 46, 232, "ph-mut") + arrow(16, 232, 16, 204, "ph-mut") + dotCross(16, 232, true, "ph-mut", 4);
  return s + tx(49, 236, "x", "ph-mut", "start", 11) + tx(21, 208, "y", "ph-mut", "start", 11) + tx(24, 246, "z ⊙", "ph-mut", "start", 10) +
    tx(352, 236, "E ↓ (−y)   B ⊙ ⊗", "ph-mut", "end", 10);
}
/** «x > 0: E −y, B −z, E × B verso +x», computed with the cross product. */
const sideLine = (sd: number): string => (sd > 0 ? "x > 0" : "x < 0") + ": E " + dirName(sideE()) + ", B " + dirName(sideB(sd)) + ", E × B verso " + dirName(cross(sideE(), sideB(sd)));

const fronte: FigDef = {
  id: "f06Fronte", title: "Il piano di corrente", sub: "Il campo parte dal piano e avanza a velocità c, da tutti e due i lati",
  steps: [
    {
      title: "Il piano si mette in moto",
      text: "Il piano yz, visto dall'alto, porta una carica σ che a t = 0 si mette in moto con velocità u lungo y: è una corrente superficiale **j = σu** (freccia sul piano). Una carica opposta ferma annulla il campo elettrostatico.|La magnetostatica direbbe **B = μ₀j/2** subito in tutto lo spazio. Ma allora B nascerebbe nello stesso istante anche lontanissimo, e per Faraday nascerebbe ovunque anche E: serve Maxwell. Slide 6.1 pp. 9–19.",
      draw: v => sheetDraw(v, false) +
        tx(10, 266, "j = σu lungo +y, parte a t = 0", "ph-ink ph-b", "start", 13) +
        tx(10, 286, "magnetostatica: B = μ₀j/2 subito ovunque?", "ph-neg", "start", 12) +
        tx(10, 304, "no: il campo deve arrivare con un ritardo", "ph-mut", "start", 11),
    },
    {
      title: "Il fronte avanza",
      ctl: [ctlCt],
      text: "La soluzione giusta: vicino al piano B = μ₀j/2, lontano B = 0. La zona con il campo (colorata) si allarga e il **fronte** avanza con velocità **c** da tutti e due i lati, fino a **x = ±ct**. Oltre il fronte E e B sono zero.|Il campo elettrico (frecce rosse) si comporta allo stesso modo ma è **perpendicolare** a B. Muovi il tempo. Slide 6.1 pp. 20–24.",
      draw: v => sheetDraw(v, true) +
        tx(10, 266, "fronti in x = +ct e x = −ct, ct = " + num(v.t), "ph-hl ph-b", "start", 13) +
        tx(10, 286, "|x| < ct: B = μ₀j/2, E = cB", "ph-ink", "start", 12) +
        tx(10, 304, "|x| > ct: E = 0, B = 0", "ph-mut", "start", 12),
    },
    {
      title: "Due lati, due versi",
      ctl: [ctlCt],
      text: "A destra del piano **B = −(μ₀j/2) z** (⊗) e **E = −E y**; a sinistra B ha il verso **opposto** (⊙), E è lo stesso. I segni delle slide valgono per x > 0.|Da tutti e due i lati **E ⊥ B**, entrambi perpendicolari a x, ed **E × B** punta dove va il fronte: verso +x a destra, verso −x a sinistra. Slide 6.1 pp. 20–24.",
      draw: v => sheetDraw(v, true) +
        tx(10, 266, sideLine(1), "ph-hl ph-b", "start", 12) +
        tx(10, 286, sideLine(-1), "ph-hl ph-b", "start", 12) +
        tx(10, 304, "E × B lungo il moto del fronte", "ph-mut", "start", 11),
    },
    {
      title: "Corrente interrotta a T",
      ctl: [ctlCt, ["stop", "interrompi a T (0 no, 1 sì)", 0, 1, 1, 1]],
      text: "Spegnere la corrente a t = T è come aggiungere un secondo piano, con corrente opposta, che parte a T e cancella il primo dietro di sé. Resta un **blocco di campo spesso cT** che si stacca dal piano e viaggia a velocità **c**.|La corrente non c'è più, ma il blocco va avanti: dove B cambia nasce E, dove E cambia nasce B. È un'**onda elettromagnetica**. Slide 6.1 pp. 36–53.",
      draw: v => {
        const stop = v.stop > 0;
        return sheetDraw(v, true, stop) +
          tx(10, 266, !stop ? "corrente sempre accesa" : v.t > CT ? "blocco spesso cT = " + num(CT) + " che viaggia a c" : "ct < cT = " + num(CT) + ": corrente ancora accesa", "ph-hl ph-b", "start", 12) +
          tx(10, 286, sideLine(1), "ph-ink", "start", 11) +
          tx(10, 304, sideLine(-1), "ph-ink", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Γ₂ and Γ₁: E = vB, c²B = vE, v = c (§2, slides pp. 25–35) */

const GX = 30, GP = 56, GA = 2, GB = 4, GT = 70, GBt = 170; // sheet, px per unit, rectangle from x = 2 to 4, top and bottom
const ctlS: FigCtl = ["s", "fronte: vt (unità di lunghezza)", 0, 5, 0.25, 3];
/** The x > 0 side, seen on the plane of the rectangle; g1: plane xz (E ⊙ across it, B down), else plane xy (B ⊗ across it, E down). */
function gammaDraw(g1: boolean, s: number): string {
  const xf = GX + GP * s, xa = GX + GP * GA, xb = GX + GP * GB;
  const across = g1 ? "ph-pos" : "ph-neg", along = g1 ? "ph-neg" : "ph-pos";
  let o = s > 0 ? box(GX, 30, xf, 210, "ph-hl ph-fill") : "";
  // the part of the rectangle with the field: the flux
  if (s > GA) o += box(xa, GT, Math.min(xf, xb), GBt, (g1 ? "ph-pos" : "ph-neg") + " ph-fill");
  for (let x = GX + 16; x < xf - 6; x += 28) for (const y of [46, 120, 194]) {
    if (Math.abs(x - xa) < 10 || Math.abs(x - xb) < 10 || (y === 120 && x > xa - 24 && x < xb + 24)) continue;
    o += dotCross(x, y, g1, across, 5);
  }
  if (xf > 76) o += arrow(60, 80, 60, 160, along + " ph-thick");
  o += poly([[xa, GT], [xb, GT], [xb, GBt], [xa, GBt]], "ph-ink", true) + tx(xb + 4, GT - 6, g1 ? "Γ₁" : "Γ₂", "ph-ink ph-b", "start", 14);
  o += ln(xb + 10, GT, xb + 10, GBt, "ph-mut") + tx(xb + 14, (GT + GBt) / 2 + 4, "L", "ph-mut ph-b", "start", 12);
  // the field along the edge inside the zone: the only part of the circulation
  if (s > GA) o += arrow(xa, GT + 12, xa, GBt - 12, along + " ph-thick") + tx(xa + 6, (GT + GBt) / 2 + 4, g1 ? "B" : "E", along + " ph-b", "start", 13);
  if (s > 0) o += ln(xf, 26, xf, 214, "ph-hl ph-dash") + arrow(xf, 22, xf + 26, 22, "ph-hl") + tx(xf + 30, 26, "v", "ph-hl ph-b", "start", 13);
  o += ln(GX, 22, GX, 218, "ph-ink ph-thick");
  return o + tx(352, 236, g1 ? "piano xz: E ⊙ (−y), B ↓ (−z)" : "piano xy: B ⊗ (−z), E ↓ (−y)", "ph-mut", "end", 10);
}
function gamma(o: SceneOpt): FigStep[] {
  const g1 = o.g === "G1", G = g1 ? "Γ₁" : "Γ₂", F = g1 ? "E" : "B";
  const status = (s: number): string => s <= GA ? "il fronte non è ancora arrivato: flusso 0" : s < GB ? "il fronte attraversa " + G + ": il flusso cresce" : G + " tutto nel campo: flusso costante";
  return [
    {
      title: "Il rettangolo " + G,
      ctl: [ctlS],
      text: g1
        ? "Il lato x > 0, visto nel piano **xz**: E = −E y esce dal foglio (⊙), B = −B z punta in giù. Il rettangolo **Γ₁**, di lato L, sta nel piano xz ed è attraversato da **E**.|Il fronte arriva da sinistra con velocità v, ancora da trovare. Muovi il fronte: prima di lui nessun campo, dopo di lui E e B uniformi. Slide 6.1 pp. 25–35."
        : "Il lato x > 0, visto nel piano **xy**: B = −B z entra nel foglio (⊗), E = −E y punta in giù. Il rettangolo **Γ₂**, di lato L, sta nel piano xy ed è attraversato da **B**.|Il fronte arriva da sinistra con velocità v, ancora da trovare. Muovi il fronte: prima di lui nessun campo, dopo di lui E e B uniformi. Slide 6.1 pp. 25–35.",
      draw: v => gammaDraw(g1, v.s) +
        tx(10, 266, G + " attraversato da " + F + ", fronte in x = vt = " + num(v.s), "ph-ink ph-b", "start", 12) +
        tx(10, 286, status(v.s), "ph-hl ph-b", "start", 12),
    },
    {
      title: "Il flusso cresce",
      ctl: [ctlS],
      text: "Mentre il fronte attraversa " + G + ", la parte del rettangolo con il campo (colorata) si allarga di **v Δt** in un tempo Δt. Il flusso di " + F + " cresce quindi di **" + F + " L v Δt**: la sua derivata è **" + F + "Lv**.|Prima che il fronte arrivi, e quando l'ha superato, il flusso non cambia. Slide 6.1 pp. 25–35.",
      draw: v => {
        const w = Math.max(0, Math.min(v.s, GB) - GA), a = "(a = " + GA + ", b = " + GB + ")";
        // vt − a only while the front is inside the rectangle; past b the whole width b − a has the field
        const [l1, l2] = v.s <= GA ? ["il fronte non è ancora in " + G + " " + a, "Φ(" + F + ") = 0"]
          : v.s < GB ? ["parte con campo: vt − a = " + num(w) + " " + a, "Φ(" + F + ") = " + F + "L(vt − a) = " + num(w) + " " + F + "L"]
            : ["parte con campo: b − a = " + num(w) + " (tutto " + G + ")", "Φ(" + F + ") = " + F + "L(b − a) = " + num(w) + " " + F + "L"];
        return gammaDraw(g1, v.s) +
          tx(10, 266, l1, "ph-ink", "start", 12) +
          tx(10, 286, l2, "ph-hl ph-b", "start", 13) +
          tx(10, 304, v.s > GA && v.s < GB ? "dΦ(" + F + ")/dt = " + F + "Lv" : "dΦ(" + F + ")/dt = 0", "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: g1 ? "Ampère–Maxwell: c²B = vE" : "Faraday: E = vB",
      ctl: [ctlS],
      text: g1
        ? "Su Γ₁ non passa corrente: conta solo il flusso di E. B è diverso da zero solo sul lato che sta nel campo, parallelo a lui: la circuitazione è **BL**. Ampère–Maxwell dà **BL = μ₀ε₀ ELv**, cioè **c²B = vE** (nella forma delle slide).|Slide 6.1 pp. 25–35."
        : "Sul bordo di Γ₂ c'è campo elettrico solo sul lato che sta nel campo, parallelo a lui: la circuitazione è **EL**. Faraday dà **EL = BLv**, cioè **E = vB**.|Il segno meno di Faraday fissa il verso di E; qui servono i moduli. Slide 6.1 pp. 25–35.",
      draw: v => gammaDraw(g1, Math.min(Math.max(v.s, GA + 0.5), GB - 0.25)) + (g1
        ? tx(10, 266, "∮B·ds = BL (solo il lato nel campo)", "ph-neg", "start", 12) +
          tx(10, 286, "dΦ(E)/dt = ELv, nessuna corrente", "ph-pos", "start", 12) +
          tx(10, 304, "BL = μ₀ε₀ ELv  →  c²B = vE", "ph-hl ph-b", "start", 13)
        : tx(10, 266, "∮E·ds = EL (solo il lato nel campo)", "ph-pos", "start", 12) +
          tx(10, 286, "dΦ(B)/dt = BLv", "ph-neg", "start", 12) +
          tx(10, 304, "EL = BLv  →  E = vB", "ph-hl ph-b", "start", 13)),
    },
    {
      title: "Insieme: v = c",
      text: "Le due leggi insieme: da Γ₂ **E = vB**, da Γ₁ **c²B = vE**. Sostituendo E: **c²B = v²B**, quindi **v = c**.|Il fronte viaggia alla velocità della luce, e i moduli dei campi sono legati da **E = cB**. Cambia rettangolo in alto: il risultato è lo stesso. Slide 6.1 pp. 33–35.",
      draw: () => gammaDraw(g1, 3) +
        tx(10, 254, "E = vB (Faraday, Γ₂)", "ph-ink", "start", 12) +
        tx(10, 272, "c²B = vE (Ampère–Maxwell, Γ₁)", "ph-ink", "start", 12) +
        tx(10, 292, "c²B = v²B  →  v = c = 3 × 10⁸ m/s", "ph-hl ph-b", "start", 13) +
        tx(10, 308, "e quindi E = cB", "ph-hl", "start", 12),
    },
  ];
}
const gammaFig: FigDef = {
  id: "f06Gamma", title: "Il fronte va a velocità c", sub: "Faraday su Γ₂ ed Ampère–Maxwell su Γ₁",
  vars: [["g", "Rettangolo", [["G2", "Γ₂ · Faraday"], ["G1", "Γ₁ · Ampère–Maxwell"]]]],
  def: { g: "G2" },
  build: gamma,
};

/* ------------------------------------------------------------------ f(x − ct) and g(x + ct) (§3, slides pp. 74–92) */

const IX = (u: number): number => 180 + 30 * u, IY0 = 170, IA = 110;
const fSh = (u: number): number => Math.exp(-((u + 2) ** 2) / 0.5);
const gSh = (u: number): number => 0.6 * Math.exp(-((u - 2) ** 2) / 1.2);
/** Curve of y = h(u) over the axis, u from −5.5 to 5.5. */
function prof(h: (u: number) => number, cls: string): string {
  const p: Pt[] = [];
  for (let u = -5.5; u <= 5.5001; u += 0.1) p.push([IX(u), IY0 - IA * h(u)]);
  return poly(p, cls);
}
function iAxis(): string {
  let s = arrow(10, IY0, 352, IY0, "ph-mut") + tx(350, IY0 + 16, "x", "ph-mut", "end", 11);
  for (let u = -5; u <= 5; u++) s += ln(IX(u), IY0 - 3, IX(u), IY0 + 3, "ph-mut");
  return s + tx(IX(0), IY0 + 16, "0", "ph-mut", "middle", 10);
}
const ctlCi: FigCtl = ["ct", "tempo: ct", 0, 4, 0.5, 1.5];

const impulso: FigDef = {
  id: "f06Impulso", title: "Onde che traslano", sub: "f(x − ct) va verso +x, g(x + ct) verso −x, la somma è ancora un'onda",
  steps: [
    {
      title: "f(x − ct) va verso destra",
      ctl: [ctlCi],
      text: "Un profilo qualsiasi **f(x − ct)**. A t = 0 è la curva tratteggiata; all'istante t è la stessa curva spostata di **ct** verso le x **crescenti**: trasla rigida, senza deformarsi, con velocità **c**.|Il meno inganna: f(x − ct) va verso **+x**. Muovi il tempo. Slide 6.1 pp. 74–81.",
      draw: v => iAxis() + prof(fSh, "ph-pos ph-dash") + prof(u => fSh(u - v.ct), "ph-pos ph-thick") +
        (v.ct ? arrow(IX(-2), IY0 - IA - 12, IX(-2 + v.ct), IY0 - IA - 12, "ph-hl ph-thick") : "") + tx(IX(-2 + v.ct) + 8, IY0 - IA + 8, "f", "ph-pos ph-b", "start", 13) +
        tx(10, 230, "f(x − ct): spostata di ct = " + num(v.ct) + " verso +x", "ph-pos ph-b", "start", 13) +
        tx(10, 252, "stessa forma: trasla rigida a velocità c", "ph-ink", "start", 12),
    },
    {
      title: "g(x + ct) va verso sinistra",
      ctl: [ctlCi],
      text: "Con il più, **g(x + ct)**, la derivata rispetto al tempo cambia segno ma la derivata seconda no: è ancora soluzione dell'equazione delle onde. Questa volta il profilo trasla verso le x **decrescenti**, sempre con velocità c.|Slide 6.1 pp. 82–92.",
      draw: v => iAxis() + prof(gSh, "ph-neg ph-dash") + prof(u => gSh(u + v.ct), "ph-neg ph-thick") +
        (v.ct ? arrow(IX(2), IY0 - 0.6 * IA - 14, IX(2 - v.ct), IY0 - 0.6 * IA - 14, "ph-hl ph-thick") : "") + tx(IX(2 - v.ct) - 8, IY0 - 0.6 * IA + 6, "g", "ph-neg ph-b", "end", 13) +
        tx(10, 230, "g(x + ct): spostata di ct = " + num(v.ct) + " verso −x", "ph-neg ph-b", "start", 13) +
        tx(10, 252, "stessa forma, velocità c, verso opposto", "ph-ink", "start", 12),
    },
    {
      title: "La somma f + g",
      ctl: [ctlCi, ["gon", "aggiungi g (0 no, 1 sì)", 0, 1, 1, 1]],
      text: "L'equazione delle onde è lineare: la somma di due soluzioni è una soluzione. La soluzione generale è **E_y = f(x − ct) + g(x + ct)**, onda progressiva più onda regressiva.|La curva gialla è la somma. Dove le due onde si incontrano i valori si sommano; poi ognuna prosegue con la sua forma. Togli g per vedere f da sola. Slide 6.1 pp. 88–92.",
      draw: v => {
        const f = (u: number): number => fSh(u - v.ct), g = (u: number): number => v.gon ? gSh(u + v.ct) : 0;
        return iAxis() + prof(f, "ph-pos") + (v.gon ? prof(g, "ph-neg") : "") + prof(u => f(u) + g(u), "ph-hl ph-thick") +
          tx(10, 230, v.gon ? "E_y = f(x − ct) + g(x + ct)" : "solo f(x − ct)", "ph-hl ph-b", "start", 13) +
          tx(10, 252, "f verso +x, g verso −x, ct = " + num(v.ct), "ph-ink", "start", 12) +
          tx(10, 272, "rosso f, blu g, giallo la somma", "ph-mut", "start", 11);
      },
    },
    {
      title: "Il valore in x₀",
      ctl: [["x0", "punto x₀", -4, 0, 0.5, -2.5], ctlCi],
      text: "Il valore che f ha in **x₀** all'istante 0 si ritrova dove x − ct = x₀, cioè in **x = x₀ + ct**. Ogni punto del profilo avanza della stessa quantità ct: per questo la forma non cambia.|Sposta x₀ e il tempo. Slide 6.1 pp. 78–81 e 107–108 (traslazione: x diventa x − x₀).",
      draw: v => {
        const h = fSh(v.x0), y = IY0 - IA * h, x1 = v.x0 + v.ct;
        return iAxis() + prof(fSh, "ph-pos ph-dash") + prof(u => fSh(u - v.ct), "ph-pos ph-thick") +
          dot(IX(v.x0), y, "ph-hl", 5) + dot(IX(x1), y, "ph-hl", 5) + (v.ct ? arrow(IX(v.x0) + 6, y, IX(x1) - 6, y, "ph-hl") : "") +
          ln(IX(v.x0), y, IX(v.x0), IY0, "ph-mut ph-dash") + ln(IX(x1), y, IX(x1), IY0, "ph-mut ph-dash") +
          tx(10, 230, "t = 0, x₀ = " + num(v.x0) + ": f = " + num(h), "ph-ink", "start", 12) +
          tx(10, 252, "stesso valore in x = x₀ + ct = " + num(x1), "ph-hl ph-b", "start", 13);
      },
    },
  ],
};

/* ------------------------------------------------------------------ The harmonic plane wave: E, B, S (§4, slides pp. 93–106 and 124–132) */

const OX = 66, OY = 124, AW = 56, LPX = 250, WL = 272; // origin, amplitude (px), px per μm of λ
/** Oblique projection of (x px, y, z): z comes towards the viewer, drawn down to the left. */
const P3 = (x: number, y: number, z: number): Pt => [OX + x - 0.55 * z, OY - y + 0.4 * z];
/** E_y and B_z (B drawn × c) at x px for a wave towards d·x: E_y = cos(kx − dωt), B = (1/c) n × E. */
function waveAt(x: number, lam: number, d: number, t: number): [number, number] {
  const ey = Math.cos(2 * Math.PI * (x / (LPX * lam) - d * t));
  return [ey, cross([d, 0, 0], [0, ey, 0])[2]];
}
function planeWave(lam: number, d: number, t: number): string {
  const L = WL;
  let s = arrow(OX, OY, OX + L + 14, OY, "ph-mut") + tx(OX + L + 14, OY + 14, "x", "ph-mut", "end", 11);
  s += arrow(OX, OY, OX, OY - AW - 22, "ph-mut") + tx(OX + 5, OY - AW - 18, "y", "ph-mut", "start", 11);
  const zt = P3(0, 0, AW + 26);
  s += arrow(OX, OY, zt[0], zt[1], "ph-mut") + tx(zt[0] - 4, zt[1] + 4, "z", "ph-mut", "end", 11);
  const pe: Pt[] = [], pb: Pt[] = [];
  let sticks = "";
  const dx = LPX * lam / 8;
  for (let x = 0; x <= L; x += 2) { const [e, b] = waveAt(x, lam, d, t); pe.push(P3(x, AW * e, 0)); pb.push(P3(x, 0, AW * b)); }
  for (let x = dx; x <= L; x += dx) {
    const [e, b] = waveAt(x, lam, d, t);
    sticks += ln(OX + x, OY, ...P3(x, AW * e, 0), "ph-pos") + ln(OX + x, OY, ...P3(x, 0, AW * b), "ph-neg");
  }
  s += sticks + poly(pb, "ph-neg") + poly(pe, "ph-pos");
  const [e0, b0] = waveAt(0, lam, d, t);
  if (Math.abs(e0) > 0.05) {
    const pE = P3(0, AW * e0, 0), pB = P3(0, 0, AW * b0);
    s += arrow(OX, OY, pE[0], pE[1], "ph-pos ph-thick") + tx(pE[0] - 6, pE[1] + 4, "E", "ph-pos ph-b", "end", 13);
    s += arrow(OX, OY, pB[0], pB[1], "ph-neg ph-thick") + tx(pB[0] + 4, pB[1] + 16, "cB", "ph-neg ph-b", "start", 12);
  }
  // S along E × B of the fields drawn
  const sx = sDir(lam, d, t) === "+x" ? 1 : -1;
  const xs = OX + L / 2;
  s += arrow(xs - 36 * sx, 26, xs + 36 * sx, 26, "ph-hl ph-thick") + tx(xs + 44 * sx, 30, "S, c", "ph-hl ph-b", sx > 0 ? "start" : "end", 13);
  return s;
}
/** Direction of S = E × B/μ₀ from the fields of the figure (sign of E_y B_z summed along x). */
function sDir(lam: number, d: number, t: number): string {
  let a = 0;
  for (let x = 0; x <= WL; x += 2) { const [e, b] = waveAt(x, lam, d, t); a += cross([0, e, 0], [0, 0, b])[0]; }
  return a > 0 ? "+x" : "−x";
}
const propLine = (v: FigVals, lam: number): string => "propagazione verso " + (v.d > 0 ? "+x" : "−x") + ", S = E × B/μ₀ verso " + sDir(lam, v.d, v.t);
function at0(v: FigVals, lam: number): string {
  const [e, b] = waveAt(0, lam, v.d, v.t);
  return Math.abs(e) < 1e-9 ? "in x = 0: E = 0, B = 0 in questo istante" : "in x = 0: E " + dirName([0, e, 0]) + ", B " + dirName([0, 0, b]);
}
/** λ in μm → the printed T, ν, k, ω. */
function harm(lam: number): string[] {
  const l = lam * 1e-6, nu = C0 / l;
  return ["λ = " + num(lam) + " μm, T = λ/c = " + sciX(l / C0) + " s", "ν = " + sciX(nu) + " Hz = c/λ", "k = " + sciX(2 * Math.PI / l) + " rad/m = 2π/λ", "ω = " + sciX(2 * Math.PI * nu) + " rad/s = 2πν"];
}
const ctlD: FigCtl = ["d", "verso: +1 verso +x, −1 verso −x", -1, 1, 2, 1];
const ctlTT: FigCtl = ["t", "tempo t/T", 0, 1, 0.125, 0];

const ondaPiana: FigDef = {
  id: "f06OndaPiana", title: "L'onda piana armonica", sub: "E lungo y, B lungo z, S lungo la propagazione",
  steps: [
    {
      title: "E lungo y, B lungo z",
      ctl: [ctlTT],
      text: "Un'onda armonica che va lungo x, in prospettiva: **E** (rosso) oscilla lungo **y**, **B** (blu, disegnato moltiplicato per c) lungo **z**. Sono in fase, **perpendicolari** fra loro e tutti e due perpendicolari a x: l'onda è **trasversale**.|In ogni punto e in ogni istante **E = cB**. Muovi il tempo: tutto il disegno trasla verso +x. Slide 6.1 pp. 93–106 e p. 125.",
      draw: v => planeWave(v.lam || 0.4, 1, v.t) +
        tx(10, 250, "E lungo y, B lungo z: E ⊥ B", "ph-ink ph-b", "start", 13) +
        tx(10, 270, "tutti e due ⊥ a x: onda trasversale", "ph-ink", "start", 12) +
        tx(10, 290, "E = cB in ogni punto (B disegnato × c)", "ph-mut", "start", 12),
    },
    {
      title: "Il verso di S = E × B/μ₀",
      ctl: [ctlD, ctlTT],
      text: "**B = (1/c) n × E**, con n il versore di propagazione. Per un'onda verso +x, E lungo +y dà B lungo +z; per un'onda verso **−x**, con lo stesso E, B è lungo **−z**: i segni si scambiano.|In tutti e due i casi **E × B**, cioè il vettore di Poynting **S = E × B/μ₀**, punta nel verso in cui va l'onda. Cambia il verso. Slide 6.1 pp. 93–106.",
      draw: v => planeWave(v.lam || 0.4, v.d, v.t) +
        tx(10, 250, at0(v, v.lam || 0.4), "ph-ink ph-b", "start", 12) +
        tx(10, 270, propLine(v, v.lam || 0.4), "ph-hl ph-b", "start", 12) +
        tx(10, 290, "B = (1/c) n × E, con n verso " + (v.d > 0 ? "+x" : "−x"), "ph-mut", "start", 12),
    },
    {
      title: "λ, T, ν, k, ω",
      ctl: [["lam", "λ (μm)", 0.2, 1, 0.1, 0.4], ctlD, ctlTT],
      text: "La distanza fra due creste è la **lunghezza d'onda λ**; in un periodo T l'onda avanza di λ, quindi **λ = cT** e **c = λν**. Il **numero d'onda** è **k = 2π/λ**, la **pulsazione** **ω = 2πν = kc**.|Cambia λ: a λ doppia k e ω si dimezzano. Il visibile va da 0,4 a 0,7 μm. Slide 6.1 pp. 126–132.",
      draw: v => {
        const h = harm(v.lam);
        return planeWave(v.lam, v.d, v.t) + h.map((l, i) => tx(10, 226 + 18 * i, l, i === 0 ? "ph-ink ph-b" : "ph-ink", "start", 12)).join("") +
          tx(10, 304, propLine(v, v.lam), "ph-hl ph-b", "start", 11);
      },
    },
    {
      title: "Esempio 13.1",
      ctl: [ctlTT],
      text: "L'onda dell'esempio 13.1 ha **ν = 7,5 × 10¹⁴ Hz**. Allora **λ = c/ν = 0,4 μm** (violetto), **k = 2π/λ = 1,57 × 10⁷ rad/m** e **ω = 2πν = 4,71 × 10¹⁵ rad/s**.|Le stesse formule servono nei quiz per passare da una grandezza all'altra. Slide 6.1 pp. 157–161 (MNV Esempio 13.1).",
      draw: v => {
        const nu = 7.5e14, lam = C0 / nu * 1e6; // the datum of the example, λ in μm from it
        const h = harm(lam);
        return planeWave(lam, 1, v.t) + tx(10, 226, "ν = " + sciX(nu) + " Hz (dato)", "ph-ink ph-b", "start", 12) +
          tx(10, 244, "λ = " + num(lam) + " μm = c/ν", "ph-hl ph-b", "start", 12) + tx(10, 262, h[2], "ph-hl ph-b", "start", 12) +
          tx(10, 280, h[3], "ph-hl ph-b", "start", 12) + tx(10, 298, "T = λ/c = " + sciX(lam * 1e-6 / C0) + " s", "ph-ink", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Polarization (§6, slides pp. 137–161) */

const PC: Pt = [180, 112], PR = 80;
/** Tip of E in x = 0: E_y = E0y sin(−ωt), E_z = E0z sin(δ − ωt), with E0y = 1, E0z = r; screen y to the right, z up. */
const tip = (u: number, dl: number, r: number): [number, number] => [-Math.sin(u), r * Math.sin(dl - u)];
const DEG = Math.PI / 180;
/** Kind of polarization from δ (degrees) and r = E0z/E0y. */
function kind(dDeg: number, r: number): "lineare" | "circolare" | "ellittica" {
  const sd = Math.sin(dDeg * DEG), cd = Math.cos(dDeg * DEG);
  if (r === 0 || Math.abs(sd) < 1e-9) return "lineare";
  return Math.abs(cd) < 1e-9 && Math.abs(r - 1) < 1e-9 ? "circolare" : "ellittica";
}
/** Sense of rotation of the tip seen with the wave coming towards the viewer (x out of the page): sign of E_y dE_z − E_z dE_y. */
function rotSense(dDeg: number, r: number): string {
  let a = 0;
  const n = 72;
  for (let k = 0; k < n; k++) {
    const u = 2 * Math.PI * k / n, [y0, z0] = tip(u, dDeg * DEG, r), [y1, z1] = tip(u + 2 * Math.PI / n, dDeg * DEG, r);
    a += y0 * z1 - z0 * y1;
  }
  return a > 0 ? "antiorario" : "orario";
}
function polAxes(): string {
  return arrow(PC[0] - 100, PC[1], PC[0] + 108, PC[1], "ph-mut") + arrow(PC[0], PC[1] + 96, PC[0], PC[1] - 104, "ph-mut") +
    tx(PC[0] + 108, PC[1] + 15, "y", "ph-mut", "end", 11) + tx(PC[0] + 6, PC[1] - 96, "z", "ph-mut", "start", 11) +
    dotCross(PC[0], PC[1], true, "ph-mut", 5) + tx(PC[0] - 8, PC[1] + 16, "x", "ph-mut", "end", 11) +
    tx(352, 226, "x verso di te: l'onda arriva", "ph-mut", "end", 10);
}
/** Path of the tip, the E arrow at phase ωt = ph (degrees) and arrowheads along the path. */
function polPath(dDeg: number, r: number, ph: number): string {
  const sc = PR / Math.max(1, r), S = ([y, z]: [number, number]): Pt => [PC[0] + sc * y, PC[1] - sc * z], dl = dDeg * DEG;
  const pts: Pt[] = [];
  for (let k = 0; k <= 96; k++) pts.push(S(tip(2 * Math.PI * k / 96, dl, r)));
  let s = poly(pts, "ph-pos", true);
  if (kind(dDeg, r) !== "lineare") for (const u0 of [0.6, 0.6 + Math.PI]) {
    const a = S(tip(u0, dl, r)), b = S(tip(u0 + 0.05, dl, r));
    s += head(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), 10, "ph-pos");
  }
  const e = S(tip(ph * DEG, dl, r));
  if (Math.hypot(e[0] - PC[0], e[1] - PC[1]) > 3) s += arrow(PC[0], PC[1], e[0], e[1], "ph-hl ph-thick") + tx(e[0] + 6, e[1] - 6, "E", "ph-hl ph-b", "start", 13);
  return s + dot(e[0], e[1], "ph-hl", 4);
}
/** Random δ: pieces of different ellipses, one after the other (fixed seed, the drawing does not flicker). */
function polRandom(r: number): string {
  let seed = 7, s = "";
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const sc = PR / Math.max(1, r);
  for (let k = 0; k < 14; k++) {
    const dl = 2 * Math.PI * rnd(), u0 = 2 * Math.PI * rnd(), pts: Pt[] = [];
    for (let j = 0; j <= 12; j++) { const [y, z] = tip(u0 + j * 0.15, dl, r); pts.push([PC[0] + sc * y, PC[1] - sc * z]); }
    s += poly(pts, "ph-pos");
  }
  return s;
}
function polLines(dDeg: number, r: number): string {
  const k = kind(dDeg, r), cd = Math.cos(dDeg * DEG);
  const d2 = k === "lineare" ? "E oscilla su un segmento, θ = " + Math.round(Math.atan2(Math.sign(Math.cos(dDeg * DEG)) * r, 1) / DEG) + "° dal piano xy"
    : "punta di E in senso " + rotSense(dDeg, r);
  const d3 = k === "lineare" ? "" : k === "circolare" ? "modulo di E costante" : Math.abs(cd) < 1e-9 ? "ellisse con gli assi lungo y e z" : "ellisse con gli assi inclinati";
  return tx(10, 250, "δ = " + Math.round(dDeg) + "°, E0z/E0y = " + num(r), "ph-ink", "start", 12) +
    tx(10, 270, "polarizzazione " + k, "ph-hl ph-b", "start", 14) +
    tx(10, 290, d2, "ph-pos ph-b", "start", 12) + (d3 ? tx(10, 308, d3, "ph-mut", "start", 11) : "");
}
const ctlR: FigCtl = ["r", "E0z/E0y", 0, 2, 0.25, 1];
const ctlPh: FigCtl = ["ph", "fase ωt (°)", 0, 360, 15, 30];
const ctlDl: FigCtl = ["d", "δ (°)", -180, 180, 15, 90];

const polarizzazione: FigDef = {
  id: "f06Polarizzazione", title: "La polarizzazione", sub: "La punta di E nel piano yz: lineare, ellittica, circolare",
  steps: [
    {
      title: "Lineare: δ = 0",
      ctl: [ctlR, ctlPh],
      text: "Si guarda l'onda che **arriva** (x verso di te, y a destra, z in alto) e si segue la punta di **E** in un punto fisso. Le due componenti sono **E0y sin(kx − ωt)** e **E0z sin(kx − ωt + δ)**.|Con **δ = 0** sono in fase: il rapporto E_z/E_y è costante ed E oscilla sempre sulla **stessa retta**, inclinata di θ con tan θ = E0z/E0y. Muovi la fase e il rapporto. Slide 6.1 pp. 138–148.",
      draw: v => polAxes() + polPath(0, v.r, v.ph) + polLines(0, v.r),
    },
    {
      title: "Ellittica e circolare",
      ctl: [ctlDl, ctlR, ctlPh],
      text: "Con **δ = ±90°** la punta disegna un'**ellisse** con gli assi lungo y e z; se anche **E0y = E0z** è una **circonferenza**: polarizzazione **circolare**. Con δ costante qualsiasi (non 0 né 180°) è un'ellisse inclinata.|Il **verso di rotazione** dipende dal segno di δ: con +90° antiorario, con −90° orario. Prova δ = 0 o 180°: torna lineare. Slide 6.1 pp. 149–156.",
      draw: v => polAxes() + polPath(v.d, v.r, v.ph) + polLines(v.d, v.r),
    },
    {
      title: "Non polarizzata",
      ctl: [["rnd", "δ casuale (0 no, 1 sì)", 0, 1, 1, 1], ctlDl, ctlR],
      text: "Se δ **cambia a caso** nel tempo (onde **non coerenti**) la punta di E non segue nessuna figura: l'onda è **non polarizzata**. È la luce del Sole o di una lampadina.|Un'onda polarizzata è invece la somma di due onde **coerenti**, con δ costante. Spegni «δ casuale» per tornare a δ fisso. Slide 6.1 p. 155.",
      draw: v => v.rnd
        ? polAxes() + polRandom(v.r) + tx(10, 250, "δ cambia a caso nel tempo", "ph-ink", "start", 12) +
          tx(10, 270, "non polarizzata", "ph-hl ph-b", "start", 14) + tx(10, 290, "nessuna figura fissa: onde non coerenti", "ph-pos", "start", 12)
        : polAxes() + polPath(v.d, v.r, 30) + polLines(v.d, v.r),
    },
    {
      title: "Esempio 13.1",
      ctl: [["th", "θ (°)", 0, 90, 5, 30]],
      text: "Onda polarizzata linearmente con **E0 = 10³ V/m** a **θ = 30°** dal piano xy. Le componenti sono **E0y = E0 cos θ** ed **E0z = E0 sin θ**. B è perpendicolare a E nel piano yz, con **B0y = E0z/c** e **B0z = E0y/c** (in modulo).|Le slide calcolano B0 dalle componenti arrotondate: **3,34 × 10⁻⁶ T**, mentre E0/c = 3,33 × 10⁻⁶ T. È solo l'arrotondamento. Slide 6.1 pp. 157–161 (MNV Esempio 13.1).",
      draw: v => {
        const th = v.th * DEG, E0 = 1000, ey = E0 * Math.cos(th), ez = E0 * Math.sin(th), by = Number((ez / C0).toPrecision(3)), bz = Number((ey / C0).toPrecision(3));
        const u: Pt = [Math.cos(th), -Math.sin(th)], w: Pt = [-Math.sin(th), -Math.cos(th)], L = 78; // E, and B = n × E/c (E turned by +90°)
        let s = polAxes() + ln(PC[0] - L * u[0], PC[1] - L * u[1], PC[0] + L * u[0], PC[1] + L * u[1], "ph-pos ph-dash");
        s += arrow(PC[0], PC[1], PC[0] + L * u[0], PC[1] + L * u[1], "ph-pos ph-thick") + tx(PC[0] + (L + 8) * u[0], PC[1] + (L + 8) * u[1] + 4, "E", "ph-pos ph-b", "start", 13);
        s += arrow(PC[0], PC[1], PC[0] + L * w[0], PC[1] + L * w[1], "ph-neg ph-thick") + tx(PC[0] + (L + 8) * w[0], PC[1] + (L + 8) * w[1], "cB", "ph-neg ph-b", "end", 12);
        return s + tx(10, 244, "E0 = 10³ V/m, θ = " + Math.round(v.th) + "°", "ph-ink ph-b", "start", 12) +
          tx(10, 260, "E0y = " + g3(ey) + " V/m, E0z = " + g3(ez) + " V/m", "ph-pos", "start", 12) +
          tx(10, 276, "B0y = " + sciX(by) + " T, B0z = " + sciX(bz) + " T", "ph-neg ph-b", "start", 12) +
          tx(10, 293, "B0 = √(B0y² + B0z²) = " + sciX(Math.hypot(by, bz)) + " T", "ph-hl ph-b", "start", 13) +
          tx(10, 308, "E0/c = " + sciX(E0 / C0) + " T (solo arrotondamento)", "ph-mut", "start", 11);
      },
    },
  ],
};

export const F06A: Record<string, FigDef> = {
  f06Fronte: fronte, f06Gamma: gammaFig, f06Impulso: impulso, f06OndaPiana: ondaPiana, f06Polarizzazione: polarizzazione,
};
