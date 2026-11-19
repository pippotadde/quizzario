// Fisica 2, chapter f05 Elettrodinamica, sections 6–10: mutual induction (§6), the self-inductance of a solenoid and of
// a coaxial cable by flux and by energy (§7), the displacement current in a charging capacitor (§8), gauge
// transformations (§9) and a wave f(x − ct) in free space (§10). Drawings follow slides 5.1 (pages cited in the captions)
// and the formulas of the chapter text. Captions are plain text with Unicode symbols: figure files are not converted from
// LaTeX at build time.
import type { FigCtl, FigDef, FigVals } from "./types";
import { arrow, circ, dotCross, ell, head, ln, poly, tx } from "./phys";
import { num } from "./f03a";

type Pt = [number, number];
const r1 = (x: number): number => Math.round(x * 10) / 10;
const MU0 = 4 * Math.PI * 1e-7, C2 = 9e16; // c = 3 × 10⁸ m/s, as in the slides
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const pow10 = (e: number): string => "10" + String(e).split("").map(c => SUP[c]).join("");
/** Scientific notation with an Italian comma and a times sign: 2,51 × 10⁻⁴ (up to two decimals). */
function sciX(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + " × " + pow10(e);
}
/** Scientific notation with two significant digits, as the slides print it: 5,6 × 10⁻⁹. */
function sci2(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = Math.round(x / 10 ** e * 10) / 10;
  if (Math.abs(m) >= 10) { m /= 10; e += 1; }
  return num(m) + " × " + pow10(e);
}
/** Three significant digits with an Italian comma and a real minus sign. */
const g3 = (x: number): string => Math.abs(x) < 1e-12 ? "0" : String(Number(x.toPrecision(3))).replace(".", ",").replace("-", "−");
/** Small filled dot. */
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;
/** Screen heading of a visually anticlockwise (ccw) or clockwise motion on a circle, at math angle a (y up). */
const tang = (a: number, ccw: boolean): number => ccw ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(Math.cos(a), Math.sin(a));
/** Circle with arrowheads: a circulation, anticlockwise as seen when ccw is true. */
function ring(c: Pt, R: number, ccw: boolean, cls = "ph-hl", marks = 4, ph = 0.4): string {
  let s = circ(c[0], c[1], R, cls);
  for (let k = 0; k < marks; k++) { const a = ph + 2 * Math.PI * k / marks; s += head(c[0] + R * Math.cos(a), c[1] - R * Math.sin(a), tang(a, ccw), 8, cls.replace(" ph-dash", "")); }
  return s;
}
/** A ±1 switch on a slider. */
const sw = (k: string, lab: string): FigCtl => [k, lab, -1, 1, 2, 1];
/** Axes of a small graph: origin (x0, y0), ends x1 and yTop, labels (the x label above the end of the axis). */
const axes = (x0: number, y0: number, x1: number, yTop: number, xl: string, yl: string): string =>
  arrow(x0, y0, x1, y0, "ph-mut") + arrow(x0, y0 + 6, x0, yTop, "ph-mut") + tx(x1, y0 - 8, xl, "ph-mut", "end", 11) + tx(x0 + 6, yTop + 8, yl, "ph-mut", "start", 11);

/* ------------------------------------------------------------------ Mutual induction (§6, slides pp. 80–91, MNV 10.8) */

const N1 = 1000, LEN = 0.5, SM = 1e-3; // turns, length (m), cross-section (m²) of the solenoid
const mOf = (N2: number): number => MU0 * N1 * N2 * SM / LEN;
/** Side view of the long solenoid (coil 1) with the coil 2 wound around its middle; b scales the B₁ arrows. */
function coils(b: number, i2: number): string {
  const x0 = 30, x1 = 330, T = 62, Bt = 138, yc = (T + Bt) / 2;
  let s = "";
  for (let x = x0; x <= x1; x += 15) s += ell(x, yc, 5, (Bt - T) / 2, "ph-mut");
  s += ln(x0, T, x1, T, "ph-ink") + ln(x0, Bt, x1, Bt, "ph-ink");
  // coil 2: a few larger turns in the middle
  for (let x = 150; x <= 210; x += 12) s += ell(x, yc, 6, (Bt - T) / 2 + 14, "ph-pos");
  s += tx(220, T - 22, "bobina 2 (N₂)", "ph-pos ph-b", "start", 11) + tx(x0, T - 22, "solenoide (N₁, ℓ, S)", "ph-ink ph-b", "start", 11);
  // B₁ along the axis, longer when b is larger
  const L = Math.max(0, Math.min(70, 30 * b));
  if (L > 4) for (const x of [60, 250]) s += arrow(x, yc, x + L, yc, "ph-mut ph-thick");
  if (L > 4) s += tx(60, yc - 8, "B₁", "ph-mut ph-b", "start", 12);
  // induced field in coil 2: opposite to the change of B₁ (Lenz)
  if (i2) s += arrow(180 - 26 * i2, yc, 180 + 26 * i2, yc, "ph-hl ph-thick") + tx(138, Bt + 16, "B₂ indotto", "ph-hl ph-b", "end", 11);
  return s + tx(x1, Bt + 30, "ℓ = 0,5 m, S = 10 cm², N₁ = 1000", "ph-mut", "end", 10);
}
/** Ramp of I₁: 0 → 2 A in 1 s, then constant. */
const iRamp = (t: number): number => t < 1 ? 2 * t : 2;
const diRamp = (t: number): number => t < 1 ? 2 : 0;
const eLine2 = (M: number, di: number): string => di ? "ℰ₂ = −M dI₁/dt = " + sciX(-M * di) + " V" : "I₁ costante: ℰ₂ = 0";

const mutua: FigDef = {
  id: "f05Mutua", title: "L'induzione mutua", sub: "Solenoide e bobina avvolta: ℰ₂ = −M dI₁/dt, M = μ₀N₁N₂S/ℓ",
  steps: [
    {
      title: "Il flusso nella bobina 2",
      ctl: [["I1", "I₁ (A)", 0, 4, 0.5, 2], ["N2", "N₂ (spire)", 50, 200, 50, 100]],
      text: "Un solenoide lungo (bobina 1) con N₁ spire, lunghezza ℓ e sezione S; dentro **B₁ = μ₀N₁I₁/ℓ**, uniforme. Attorno è avvolta la bobina 2 con N₂ spire: il suo flusso concatenato è **Φ₂₁ = N₂SB₁ = MI₁**.|Cambia I₁: il flusso cambia in proporzione, M no. **M = μ₀N₁N₂S/ℓ** dipende solo dalla geometria e si misura in henry. Slide 5.1 pp. 80–86.",
      draw: v => {
        const B1 = MU0 * N1 * v.I1 / LEN, M = mOf(v.N2);
        return coils(v.I1 / 2, 0) +
          tx(10, 214, "B₁ = μ₀N₁I₁/ℓ = " + sciX(B1) + " T", "ph-ink ph-b", "start", 12) +
          tx(10, 236, "Φ₂₁ = N₂SB₁ = " + sciX(v.N2 * SM * B1) + " Wb", "ph-pos ph-b", "start", 12) +
          tx(10, 258, "M = μ₀N₁N₂S/ℓ = " + sciX(M) + " H", "ph-hl ph-b", "start", 13) +
          tx(10, 280, "M = Φ₂₁/I₁: non dipende da I₁", "ph-mut", "start", 11);
      },
    },
    {
      title: "Una rampa di corrente",
      ctl: [["t", "tempo t (s)", 0, 2, 0.1, 0.5]],
      text: "La corrente I₁ sale da 0 a 2 A in un secondo, poi resta costante. Finché sale, nella bobina 2 c'è **ℰ₂ = −M dI₁/dt**, costante perché la rampa è una retta. Appena I₁ si ferma, **ℰ₂ = 0**: conta come **cambia** la corrente, non quanto vale.|Muovi il tempo (N₂ è quello scelto al passo 1). Con N₂ = 100, M = 2,51 × 10⁻⁴ H e dI₁/dt = 2 A/s: ℰ₂ = −5,03 × 10⁻⁴ V. Slide 5.1 pp. 86–88.",
      draw: v => {
        const M = mOf(v.N2), X = (t: number): number => 50 + t * 125;
        let s = axes(50, 100, 340, 18, "t (s)", "I₁") + axes(50, 165, 340, 128, "", "ℰ₂") + ln(50, 165, 50, 200, "ph-mut");
        for (const t of [1, 2]) s += ln(X(t), 96, X(t), 104, "ph-mut") + tx(X(t), 114, String(t), "ph-mut", "middle", 10);
        s += poly([[X(0), 100], [X(1), 40], [X(2), 40]], "ph-pos ph-thick") + tx(X(2), 34, "2 A", "ph-pos", "end", 10);
        s += poly([[X(0), 165], [X(0), 188], [X(1), 188], [X(1), 165], [X(2), 165]], "ph-hl ph-thick") + tx(X(1) + 8, 186, "−M dI₁/dt", "ph-hl", "start", 10);
        s += ln(X(v.t), 22, X(v.t), 196, "ph-mut ph-dash") + dot(X(v.t), 100 - iRamp(v.t) * 30, "ph-pos", 4.5) + dot(X(v.t), diRamp(v.t) ? 188 : 165, "ph-hl", 4.5);
        return s + tx(10, 236, "I₁ = " + num(iRamp(v.t)) + " A,  dI₁/dt = " + num(diRamp(v.t)) + " A/s,  N₂ = " + v.N2, "ph-ink", "start", 12) +
          tx(10, 258, eLine2(M, diRamp(v.t)), "ph-hl ph-b", "start", 13) +
          tx(10, 280, diRamp(v.t) ? "I₁ cresce: ℰ₂ si oppone (Lenz)" : "conta dI₁/dt, non I₁", "ph-mut", "start", 11);
      },
    },
    {
      title: "Prova tu: dI₁/dt",
      ctl: [["di", "dI₁/dt (A/s)", -4, 4, 1, 2]],
      text: "Scegli quanto in fretta cambia I₁, e in che verso. **ℰ₂ = −M dI₁/dt** è proporzionale a dI₁/dt e ha il segno opposto: se I₁ cresce, il campo indotto nella bobina 2 è **opposto** a B₁; se cala è **concorde** (Lenz). Con **dI₁/dt = 0**, cioè I₁ costante, **ℰ₂ = 0**.|Nel caso opposto, corrente nella bobina 2 e f.e.m. nel solenoide, si trova lo stesso M (M₁₂ = M₂₁). Slide 5.1 pp. 86–91.",
      draw: v => {
        const M = mOf(v.N2);
        return coils(1, -Math.sign(v.di)) +
          tx(10, 214, v.di > 0 ? "I₁ cresce: B₂ opposto a B₁" : v.di < 0 ? "I₁ cala: B₂ concorde con B₁" : "I₁ costante: nessun campo indotto", "ph-ink ph-b", "start", 12) +
          tx(10, 236, "M = " + sciX(M) + " H (N₂ = " + v.N2 + ")", "ph-mut", "start", 11) +
          tx(10, 258, eLine2(M, v.di), "ph-hl ph-b", "start", 13);
      },
    },
  ],
};

/* ------------------------------------------------------------------ L of a solenoid, by flux and by energy (§7, slides pp. 137–138) */

const ctlN: FigCtl = ["n", "n (spire/m)", 500, 3000, 500, 1000], ctlI: FigCtl = ["I", "I (A)", 1, 5, 1, 1];
const ctlSolAll: FigCtl[] = [ctlN, ["r", "r (cm)", 1, 5, 1, 2], ["l", "ℓ (m)", 0.2, 1, 0.1, 0.5], ctlI];
/** B, flux, U and the two L of the solenoid in SI (r in cm). */
const solVals = (v: FigVals) => {
  const r = v.r / 100, A = Math.PI * r * r, B = MU0 * v.n * v.I, N = v.n * v.l, Phi = N * A * B, U = B * B / (2 * MU0) * A * v.l;
  return { B, Phi, U, Lf: Phi / v.I, Le: 2 * U / (v.I * v.I) };
};
/** Side view of the solenoid: length ∝ ℓ, height ∝ r, the inside shaded when shade is true. */
function solSide(v: FigVals, shade: boolean): string {
  const w = 100 + 200 * (v.l - 0.2) / 0.8, h = 20 + 16 * v.r, x0 = 180 - w / 2, yc = 100, T = yc - h / 2, Bt = yc + h / 2;
  let s = shade ? poly([[x0, T], [x0 + w, T], [x0 + w, Bt], [x0, Bt]], "ph-pos ph-fill", true) : "";
  const turns = Math.max(4, Math.round(v.n / 250));
  for (let k = 0; k <= turns; k++) s += ell(x0 + w * k / turns, yc, 4, h / 2, "ph-mut");
  s += ln(x0, T, x0 + w, T, "ph-ink") + ln(x0, Bt, x0 + w, Bt, "ph-ink");
  for (const y of [yc - h / 4, yc + h / 4]) s += arrow(x0 + 14, y, x0 + w - 14, y, "ph-pos");
  s += tx(x0 + w - 12, yc - h / 4 - 6, "B", "ph-pos ph-b", "end", 12);
  s += ln(x0, Bt + 16, x0 + w, Bt + 16, "ph-mut") + ln(x0, Bt + 11, x0, Bt + 21, "ph-mut") + ln(x0 + w, Bt + 11, x0 + w, Bt + 21, "ph-mut") + tx(180, Bt + 32, "ℓ", "ph-mut ph-b", "middle", 12);
  s += ln(x0 - 10, yc, x0 - 10, T, "ph-mut") + tx(x0 - 14, yc - h / 4 + 4, "r", "ph-mut ph-b", "end", 12);
  return s + tx(10, 20, "B = μ₀nI dentro, uniforme", "ph-mut", "start", 11);
}
const lPair = (o: ReturnType<typeof solVals>): string =>
  tx(10, 262, "L dal flusso = " + sciX(o.Lf) + " H", "ph-hl ph-b", "start", 13) + tx(10, 284, "L dall'energia = " + sciX(o.Le) + " H", "ph-hl ph-b", "start", 13);

const energiaSol: FigDef = {
  id: "f05EnergiaSol", title: "L del solenoide in due modi", sub: "Con il flusso Φ = LI e con l'energia U = ½LI²",
  steps: [
    {
      title: "Il campo dentro",
      ctl: [ctlN, ctlI],
      text: "Un solenoide lungo con **n = N/ℓ** spire per metro e corrente I. Dentro il campo è uniforme, **B = μ₀nI** (visto in f04), fuori è circa zero.|Raddoppia n o I: raddoppia B. Slide 5.1 p. 137.",
      draw: v => { const o = solVals(v); return solSide(v, false) + tx(10, 262, "B = μ₀nI = " + sciX(o.B) + " T", "ph-pos ph-b", "start", 13); },
    },
    {
      title: "L con il flusso",
      ctl: ctlSolAll,
      text: "Ogni spira concatena **πr²B**, le spire sono **N = nℓ**: **Φ = nℓ · πr² · μ₀nI = LI**. Quindi **L = μ₀n²πr²ℓ**.|L cresce come n², come r² e come ℓ, e non dipende da I: cambia I e guarda. Slide 5.1 p. 137.",
      draw: v => {
        const o = solVals(v);
        return solSide(v, false) + tx(10, 218, "Φ = Nπr²B, N = nℓ = " + Math.round(v.n * v.l), "ph-ink", "start", 12) +
          tx(10, 240, "Φ = " + sciX(o.Phi) + " Wb", "ph-pos ph-b", "start", 12) + tx(10, 262, "L dal flusso = " + sciX(o.Lf) + " H", "ph-hl ph-b", "start", 13) +
          tx(10, 284, "L = Φ/I = μ₀n²πr²ℓ", "ph-mut", "start", 11);
      },
    },
    {
      title: "L con l'energia",
      ctl: ctlSolAll,
      text: "L'energia sta nel campo, con densità **u = B²/2μ₀**, uniforme nel volume **πr²ℓ** (in colore). Quindi **U = (μ₀nI)²/2μ₀ · πr²ℓ = ½ μ₀n²πr²ℓ I²**, e da **U = ½LI²** si ricava **L = 2U/I²**.|Le due righe in basso sono calcolate in modo diverso e vengono sempre uguali. Prova con altri valori. Slide 5.1 pp. 137–138.",
      draw: v => {
        const o = solVals(v);
        return solSide(v, true) + tx(10, 218, "u = B²/2μ₀ = " + sciX(o.B * o.B / (2 * MU0)) + " J/m³", "ph-pos", "start", 12) +
          tx(10, 240, "U = u · πr²ℓ = " + sciX(o.U) + " J", "ph-pos ph-b", "start", 12) + lPair(o);
      },
    },
    {
      title: "Corrente doppia, energia quadrupla",
      ctl: ctlSolAll,
      text: "L è un fattore geometrico: cambiando I non cambia. L'energia invece va come **I²**: con corrente doppia è quattro volte tanto, con corrente tripla nove volte.|Il grafico è U(I) = ½LI² per il solenoide scelto, il punto è la corrente attuale. Slide 5.1 pp. 137–138.",
      draw: v => {
        const o = solVals(v), Umax = 0.5 * o.Lf * 25, X = (i: number): number => 50 + i * 56, Y = (u: number): number => 200 - u / Umax * 170;
        let s = axes(50, 200, 340, 18, "I (A)", "U");
        for (const i of [1, 2, 3, 4, 5]) s += ln(X(i), 196, X(i), 204, "ph-mut") + tx(X(i), 214, String(i), "ph-mut", "middle", 10);
        const pts: Pt[] = [];
        for (let i = 0; i <= 5.0001; i += 0.1) pts.push([X(i), Y(0.5 * o.Lf * i * i)]);
        s += poly(pts, "ph-hl ph-thick") + dot(X(v.I), Y(o.U), "ph-hl", 5);
        return s + tx(10, 240, "U = ½LI² = " + sciX(o.U) + " J", "ph-pos ph-b", "start", 12) + lPair(o);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Coaxial cable (§7, slides pp. 139–143, MNV Esempio 10.5) */

const R1C = 0.01, IC = 10; // inner radius 1 cm, current 10 A
const ctlK: FigCtl = ["k", "R₂/R₁", 1.5, 6, 0.01, 2.72];
const bCoax = (r: number, k: number): number => r < R1C || r > k * R1C ? 0 : MU0 * IC / (2 * Math.PI * r);
const lOverA = (k: number): number => MU0 / (2 * Math.PI) * Math.log(k);
/** Graph of B(r) for r from 0 to 6 R₁, the area between R₁ and R₂ shaded when area is true; cursor at u = r/R₁ when given. */
function coaxGraph(k: number, area: boolean, u = -1): string {
  const X = (q: number): number => 44 + q * 48, Y = (b: number): number => 196 - b / bCoax(R1C, 2) * 150;
  let s = axes(44, 196, 344, 24, "r/R₁", "B");
  for (const q of [1, 2, 3, 4, 5, 6]) s += ln(X(q), 192, X(q), 200, "ph-mut") + tx(X(q), 210, String(q), "ph-mut", "middle", 10);
  const pts: Pt[] = [];
  for (let q = 1; q <= k + 1e-9; q += 0.02) pts.push([X(q), Y(bCoax(q * R1C, k))]);
  pts.push([X(k), Y(bCoax(k * R1C, k))]);
  if (area) s += poly([[X(1), 196], ...pts, [X(k), 196]], "ph-pos ph-fill", true);
  s += ln(X(0), 196, X(1), 196, "ph-hl ph-thick") + ln(X(1), 196, X(1), Y(bCoax(R1C, k)), "ph-hl ph-dash") + poly(pts, "ph-hl ph-thick");
  s += ln(X(k), Y(bCoax(k * R1C, k)), X(k), 196, "ph-hl ph-dash") + ln(X(k), 196, X(6.2), 196, "ph-hl ph-thick");
  s += tx(X(1), 222, "R₁", "ph-ink ph-b", "middle", 11) + (k < 5.6 ? tx(X(k), 222, "R₂", "ph-ink ph-b", "middle", 11) : "");
  if (u >= 0) s += dot(X(u), Y(bCoax(u * R1C, k)), "ph-hl", 5);
  return s;
}

const coassiale: FigDef = {
  id: "f05Coassiale", title: "Il cavo coassiale", sub: "B solo fra i cilindri, L/a = (μ₀/2π) ln(R₂/R₁)",
  steps: [
    {
      title: "Il campo solo fra i cilindri",
      ctl: [["u", "r/R₁", 0, 6, 0.25, 1.5], ctlK],
      text: "Due superfici cilindriche coassiali di raggi R₁ < R₂: la corrente i va in un verso in quella interna (⊙) e torna in quella esterna (⊗). Ampère su una circonferenza di raggio r: dentro (r < R₁) non c'è corrente concatenata, fuori (r > R₂) è i − i = 0. **B = μ₀i/2πr solo fra i cilindri**.|Muovi la circonferenza. Qui R₁ = 1 cm, i = 10 A. Slide 5.1 pp. 139–140.",
      draw: v => {
        const c: Pt = [180, 120], k1 = Math.min(30, 92 / v.k), r = v.u * R1C, B = bCoax(r, v.k);
        let s = circ(c[0], c[1], k1, "ph-ink") + circ(c[0], c[1], k1 * v.k, "ph-ink");
        for (let a = 0; a < 4; a++) { const t = Math.PI / 4 + a * Math.PI / 2; s += dotCross(c[0] + k1 * Math.cos(t), c[1] - k1 * Math.sin(t), true, "ph-pos", 3.5); }
        for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4; s += dotCross(c[0] + k1 * v.k * Math.cos(t), c[1] - k1 * v.k * Math.sin(t), false, "ph-neg", 4); }
        // the circle of radius r (drawn at most 96 px: beyond R₂ only its B = 0 matters)
        if (v.u > 0) s += B ? ring(c, v.u * k1, true, "ph-hl", 4, 0.3) : circ(c[0], c[1], Math.min(v.u * k1, 96), "ph-mut ph-dash");
        return s + tx(10, 20, "⊙ i nel cilindro interno", "ph-pos", "start", 11) + tx(350, 20, "⊗ i torna nell'esterno", "ph-neg", "end", 11) +
          tx(10, 240, v.u < 1 ? "r < R₁: corrente concatenata 0" : v.u > v.k ? "r > R₂: corrente concatenata i − i = 0" : "R₁ < r < R₂: corrente concatenata i", "ph-ink", "start", 12) +
          tx(10, 262, B ? "B = μ₀i/2πr = " + sciX(B) + " T" : "B = 0", "ph-hl ph-b", "start", 13) +
          tx(10, 284, "R₂/R₁ = " + num(v.k), "ph-mut", "start", 11);
      },
    },
    {
      title: "Il flusso: strisce a dr",
      ctl: [["u", "r/R₁ della striscia", 1, 6, 0.25, 1.5], ctlK],
      text: "Per il flusso si prende un rettangolo lungo **a** (lungo il cavo), fra R₁ e R₂. Le linee di B sono circonferenze attorno all'asse, quindi attraversano il rettangolo. Su una striscia alta **dr** il campo è costante: **dΦ = B a dr = μ₀ia dr/2πr**.|Sposta la striscia: vicino al cilindro interno B è più grande. Sommando le strisce: **Φ = (μ₀ia/2π) ln(R₂/R₁)**. Slide 5.1 pp. 141–142.",
      draw: v => {
        const ax = 200, P = Math.min(30, 150 / v.k), Y = (q: number): number => ax - q * P, k = Math.min(v.k, 6), xa = 70, xb = 290;
        let s = ln(20, ax, 340, ax, "ph-mut ph-dash") + tx(340, ax + 14, "asse", "ph-mut", "end", 10);
        s += ln(20, Y(1), 340, Y(1), "ph-ink ph-thick") + ln(20, Y(k), 340, Y(k), "ph-ink ph-thick");
        // currents: i to the left in the inner cylinder (so B ⊗ above the axis), back to the right in the outer one
        s += arrow(338, Y(1) + 10, 304, Y(1) + 10, "ph-pos ph-thick") + tx(298, Y(1) + 14, "i", "ph-pos ph-b", "end", 12);
        s += arrow(304, Y(k) - 8, 338, Y(k) - 8, "ph-neg ph-thick") + tx(321, Y(k) - 14, "i", "ph-neg ph-b", "middle", 12);
        s += tx(22, Y(1) - 5, "R₁", "ph-ink ph-b", "start", 10) + tx(22, Y(k) - 5, "R₂", "ph-ink ph-b", "start", 10);
        s += poly([[xa, Y(1)], [xb, Y(1)], [xb, Y(k)], [xa, Y(k)]], "ph-pos ph-fill", true);
        for (let q = 1.5; q < k - 0.2; q += 1) for (let x = 90; x <= 270; x += 45) s += dotCross(x, Y(q), false, "ph-mut", Math.max(2.5, 6 / q + 1));
        const d = 0.25, u = Math.min(Math.max(v.u, 1), k - d);
        s += poly([[xa, Y(u)], [xb, Y(u)], [xb, Y(u + d)], [xa, Y(u + d)]], "ph-hl ph-fill", true);
        s += ln(xa, Y(u), xb, Y(u), "ph-hl ph-thick");
        s += ln(xa, Y(k) - 10, xb, Y(k) - 10, "ph-mut") + tx(180, Y(k) - 14, "a", "ph-mut ph-b", "middle", 12) + tx(xb + 6, Y(u) - 2, "dr", "ph-hl ph-b", "start", 11);
        return s + tx(10, 20, "i ← dentro, → fuori: B ⊗ nel rettangolo", "ph-mut", "start", 11) +
          tx(10, 240, "striscia a r = " + num(u) + " R₁: B = " + sciX(bCoax(u * R1C, 1e9)) + " T", "ph-hl", "start", 12) +
          tx(10, 262, "dΦ = B a dr = μ₀ia dr/2πr", "ph-ink ph-b", "start", 13) +
          tx(10, 284, "Φ = (μ₀ia/2π) ln(R₂/R₁)", "ph-pos ph-b", "start", 13);
      },
    },
    {
      title: "L/a dipende solo da R₂/R₁",
      ctl: [ctlK],
      text: "Dal flusso **Φ = Li**: **L/a = (μ₀/2π) ln(R₂/R₁)**, l'induttanza per unità di lunghezza. Non dipende dai raggi ma solo dal loro **rapporto**. Nel grafico l'area colorata sotto B(r), fra R₁ e R₂, è proporzionale a ln(R₂/R₁).|Con R₂/R₁ = e ≈ 2,72 il logaritmo vale 1 e **L/a = μ₀/2π = 2 × 10⁻⁷ H/m**. Slide 5.1 pp. 142–143.",
      draw: v => coaxGraph(v.k, true) +
        tx(10, 242, "R₂/R₁ = " + num(v.k) + ",  ln(R₂/R₁) = " + num(Math.log(v.k)), "ph-ink", "start", 12) +
        tx(10, 266, "L/a = " + sciX(lOverA(v.k)) + " H/m", "ph-hl ph-b", "start", 14) +
        tx(10, 288, "= (μ₀/2π) ln(R₂/R₁)", "ph-mut", "start", 11),
    },
    {
      title: "Lo stesso con l'energia",
      ctl: [ctlK],
      text: "Secondo modo: l'energia sta nel campo, **u = B²/2μ₀**, solo fra i cilindri. Sul guscio di raggio r, spessore dr e lunghezza a il volume è 2πra dr; integrando da R₁ a R₂: **U/a = (μ₀i²/4π) ln(R₂/R₁)**, cioè **½(L/a)i²**.|Le due righe in basso sono calcolate in modo diverso (la seconda integrando u gusci per gusci) e coincidono. Slide 5.1 p. 143.",
      draw: v => {
        const La = lOverA(v.k), n = 400, dr = (v.k - 1) * R1C / n;
        let Ua = 0;
        for (let j = 0; j < n; j++) { const r = R1C + (j + 0.5) * dr, B = bCoax(r, v.k); Ua += B * B / (2 * MU0) * 2 * Math.PI * r * dr; }
        return coaxGraph(v.k, true) +
          tx(10, 244, "con l'induttanza: ½(L/a)i² = " + sciX(0.5 * La * IC * IC) + " J/m", "ph-hl ph-b", "start", 12) +
          tx(10, 266, "con la densità u: U/a = " + sciX(Ua) + " J/m", "ph-pos ph-b", "start", 12) +
          tx(10, 288, "i = 10 A, R₂/R₁ = " + num(v.k), "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Charging capacitor (§8, slides pp. 150–163, MNV Esempio 10.12) */

const RCAP = 15; // plate radius (cm)
const ctlR: FigCtl = ["r", "r (cm)", 1, 30, 1, 10];
const ctlW: FigCtl = ["w", "ω (10⁷ rad/s)", 0.5, 2, 0.5, 1];
const ctlCap: FigCtl[] = [ctlR, ["E0", "E₀ (V/m)", 500, 2000, 500, 1000], ctlW];
/** Amplitude of B at r (cm): rωE₀/2c² inside, R²ωE₀/2c²r outside. */
const bCap = (r: number, v: FigVals): number => { const w = v.w * 1e7, E0 = v.E0 || 1000, R = RCAP / 100, x = r / 100; return x < R ? x * w * E0 / (2 * C2) : R * R * w * E0 / (2 * C2 * x); };

const condensatore: FigDef = {
  id: "f05Condensatore", title: "La corrente di spostamento", sub: "Condensatore che si carica: I_c nel filo, I_s fra le armature",
  steps: [
    {
      title: "Due superfici, stessa curva",
      ctl: [sw("s", "superficie (+1 piatta, −1 a sacco)")],
      text: "Un condensatore si carica: nel filo passa la corrente **I_c**, fra le armature non passa nessuna carica ma **E** cresce. La curva C attorno al filo è la stessa; per Ampère conta la corrente che attraversa una superficie con bordo C.|La superficie **piatta** è attraversata dal filo: dà **I_c**. Quella **a sacco** passa fra le armature e nessun filo la attraversa: con Ampère statico darebbe zero. Con il termine di Maxwell conta **I_s = ε₀ dΦ(E)/dt**, che è proprio uguale a I_c. **Stessa circuitazione**. Slide 5.1 pp. 150–158.",
      draw: v => {
        const y = 120, p1 = 180, p2 = 220;
        let s = "";
        if (v.s > 0) s += ell(100, y, 10, 40, "ph-pos ph-fill");
        else s += poly([[100, 80], [200, 44], [200, 196], [100, 160]], "ph-pos ph-fill", true) + poly([[100, 80], [200, 44], [200, 196], [100, 160]], "ph-pos ph-dash");
        s += ln(10, y, p1 - 3, y, "ph-ink ph-thick") + ln(p2 + 3, y, 350, y, "ph-ink ph-thick");
        s += ln(p1, 60, p1, 180, "ph-ink ph-thick") + ln(p2, 60, p2, 180, "ph-ink ph-thick") + tx(p1 - 4, 56, "+", "ph-pos ph-b", "end", 13) + tx(p2 + 4, 56, "−", "ph-neg ph-b", "start", 13);
        for (const yy of [72, 96, 144, 168]) s += arrow(p1 + 4, yy, p2 - 4, yy, "ph-hl");
        s += tx(p2 + 6, 100, "E", "ph-hl ph-b", "start", 12);
        s += arrow(30, y - 12, 60, y - 12, "ph-ink ph-thick") + tx(30, y - 18, "I_c", "ph-ink ph-b", "start", 12) + arrow(270, y - 12, 300, y - 12, "ph-ink ph-thick");
        // C: the circle around the wire, seen edge-on, with the sense of B on it
        s += ell(100, y, 10, 40, "ph-hl") + dotCross(100, y - 40, true, "ph-hl", 5) + dotCross(100, y + 40, false, "ph-hl", 5) + tx(86, y - 46, "C", "ph-hl ph-b", "end", 13);
        s += tx(v.s > 0 ? 112 : 140, v.s > 0 ? y + 62 : 214, v.s > 0 ? "S piatta" : "S a sacco", "ph-pos ph-b", "start", 12);
        return s + tx(10, 20, "E cresce fra le armature", "ph-hl", "start", 11) +
          tx(10, 244, v.s > 0 ? "S piatta: la attraversa il filo" : "S a sacco: passa fra le armature, nessun filo", "ph-ink ph-b", "start", 12) +
          tx(10, 266, v.s > 0 ? "∮B·ds = μ₀ I_c" : "∮B·ds = μ₀ I_s,  I_s = ε₀ dΦ(E)/dt", "ph-hl ph-b", "start", 13) +
          tx(10, 288, "I_s = I_c: stessa circuitazione", "ph-pos ph-b", "start", 12) +
          tx(10, 306, "I_s non è un moto di cariche", "ph-mut", "start", 11);
      },
    },
    {
      title: "Fra le armature: B ∝ r",
      ctl: ctlCap,
      text: "Armature circolari di raggio R = 15 cm viste di fronte; **E = E₀ sin ωt** è uniforme ed esce dal foglio. Su una circonferenza di raggio **r < R** conta solo il flusso di E, **πr²E**: 2πrB = μ₀ε₀πr² ∂E/∂t, quindi **B(r) = rωE₀/2c² · cos ωt**, che cresce come r, come dentro un filo.|Fuori (**r > R**) il flusso è tutto, πR²E, e **B = R²ωE₀/2c²r · cos ωt** cala come 1/r. Con r = 10 cm, E₀ = 10³ V/m, ω = 10⁷ rad/s: **B = 5,6 × 10⁻⁹ T**. Slide 5.1 pp. 160–162.",
      draw: v => {
        const c: Pt = [180, 120], K = 3.2, R = RCAP * K, inside = v.r < RCAP; // r = 30 cm → 96 px, clear of the top labels
        let s = circ(c[0], c[1], R, "ph-ink ph-thick");
        for (let x = -40; x <= 40; x += 20) for (let y = -40; y <= 40; y += 20) if (Math.hypot(x, y) < R - 6 && Math.abs(Math.hypot(x, y) - v.r * K) > 7) s += dotCross(c[0] + x, c[1] + y, true, "ph-mut", 4);
        s += circ(c[0], c[1], Math.min(v.r, RCAP) * K, "ph-pos ph-fill");
        s += ring(c, v.r * K, true, "ph-hl", 4, 0.3) + tx(c[0] + v.r * K * 0.71 + 6, c[1] - v.r * K * 0.71 - 4, "B", "ph-hl ph-b", "start", 12);
        return s + tx(10, 20, "E ⊙ cresce (ωt = 0)", "ph-mut", "start", 11) + tx(350, 20, "R = 15 cm", "ph-ink", "end", 11) +
          tx(10, 242, inside ? "r < R: B = rωE₀/2c² · cos ωt" : "r > R: B = R²ωE₀/2c²r · cos ωt", "ph-ink", "start", 12) +
          tx(10, 266, "ampiezza B = " + sci2(bCap(v.r, v)) + " T", "ph-hl ph-b", "start", 14) +
          tx(10, 288, inside ? "flusso di E: πr²E, cresce come r" : "flusso di E: πR²E, B cala come 1/r", "ph-pos", "start", 11) +
          tx(10, 306, "c = 3 × 10⁸ m/s", "ph-mut", "start", 10);
      },
    },
    {
      title: "Il grafico B(r)",
      ctl: ctlCap,
      text: "L'ampiezza di B in funzione di r: una **retta** fra le armature e un ramo di **iperbole** fuori, con il massimo sul bordo. È lo stesso grafico di B attorno a un filo spesso percorso da corrente, con **J_s = ε₀ ∂E/∂t** al posto di j.|L'effetto è piccolo: il termine di Maxwell ha il fattore μ₀ε₀ = 1/c², e solo un ω grande lo rende misurabile. Raddoppia ω: raddoppia B. Slide 5.1 pp. 162–163.",
      draw: v => {
        const X = (r: number): number => 44 + r * 9.6, Y = (b: number): number => 210 - b / 3.4e-8 * 180;
        let s = axes(44, 210, 344, 18, "r (cm)", "B");
        for (const r of [10, 20, 30]) s += ln(X(r), 206, X(r), 214, "ph-mut") + tx(X(r), 224, String(r), "ph-mut", "middle", 10);
        s += ln(X(RCAP), 210, X(RCAP), 30, "ph-ink ph-dash") + tx(X(RCAP) + 4, 40, "R", "ph-ink ph-b", "start", 12);
        const pts: Pt[] = [];
        for (let r = 0; r <= 30.0001; r += 0.5) pts.push([X(r), Y(bCap(r, v))]);
        s += poly(pts, "ph-hl ph-thick") + ln(X(v.r), 210, X(v.r), Y(bCap(v.r, v)), "ph-hl ph-dash") + dot(X(v.r), Y(bCap(v.r, v)), "ph-hl", 5);
        return s + tx(10, 248, "r = " + v.r + " cm: B = " + sci2(bCap(v.r, v)) + " T", "ph-hl ph-b", "start", 13) +
          tx(10, 270, "massimo sul bordo: " + sci2(bCap(RCAP - 1e-9, v)) + " T", "ph-ink", "start", 12) +
          tx(10, 290, "dentro ∝ r, fuori ∝ 1/r", "ph-mut", "start", 11);
      },
    },
    {
      title: "La f.e.m. in un toroide",
      ctl: [["rt", "raggio medio r (cm)", 1, 14, 1, 10], ctlW],
      text: "Un solenoide toroidale di **N = 600** spire, sezione **Σ' = 3 cm²** e raggio medio **r < R**, coassiale alle armature. Ogni spira concatena Σ'B; con Faraday, in modulo, **ℰi = NΣ' ∂B/∂t = NΣ'rω²E₀/2c² · sin ωt**.|Con r = 10 cm, E₀ = 10³ V/m e ω = 10⁷ rad/s: **ℰi = 0,01 V**. Va come ω²: un ω doppio dà una f.e.m. quattro volte più grande. Slide 5.1 p. 163.",
      draw: v => {
        const c: Pt = [180, 120], K = 3.5, R = RCAP * K, w = v.w * 1e7, Ei = 600 * 3e-4 * (v.rt / 100) * w * w * 1000 / (2 * C2);
        let s = circ(c[0], c[1], R, "ph-ink ph-thick");
        for (let a = 0; a < 16; a++) { const t = a * Math.PI / 8; s += circ(c[0] + v.rt * K * Math.cos(t), c[1] - v.rt * K * Math.sin(t), 5, "ph-pos"); }
        s += ring(c, v.rt * K, true, "ph-hl ph-dash", 3, 0.2);
        return s + tx(10, 20, "toroide coassiale, N = 600, Σ' = 3 cm²", "ph-pos", "start", 11) + tx(350, 40, "E₀ = 10³ V/m", "ph-mut", "end", 10) +
          tx(10, 242, "B = " + sci2(bCap(v.rt, { ...v, E0: 1000 })) + " T · cos ωt", "ph-hl", "start", 12) +
          tx(10, 266, "ℰi = " + g3(Number(Ei.toPrecision(2))) + " V · sin ωt", "ph-hl ph-b", "start", 14) +
          tx(10, 288, "ℰi = NΣ'rω²E₀/2c²", "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Gauge transformations (§9, slides pp. 192–197) */

// Start: φ = −E₀x (E₀ = 1 V/m along x), A = B₀x ŷ (B₀ = 1 T along z). Gauge function ψ = s·x·t, so ∇ψ = s t x̂ and ∂ψ/∂t = s x.
type Pot = { phi: (x: number, y: number, t: number) => number; A: (x: number, y: number, t: number) => [number, number] };
const pot = (s: number, phiToo: boolean): Pot => ({
  phi: (x) => -x - (phiToo ? s * x : 0),
  A: (x, _y, t) => [s * t, x],
});
/** E = −∇φ − ∂A/∂t and B_z = ∂A_y/∂x − ∂A_x/∂y, by finite differences at (0,5; 0,3) and time t. */
function fields(p: Pot, t: number): [number, number, number] {
  const x = 0.5, y = 0.3, h = 1e-3;
  const Ex = -(p.phi(x + h, y, t) - p.phi(x - h, y, t)) / (2 * h) - (p.A(x, y, t + h)[0] - p.A(x, y, t - h)[0]) / (2 * h);
  const Ey = -(p.phi(x, y + h, t) - p.phi(x, y - h, t)) / (2 * h) - (p.A(x, y, t + h)[1] - p.A(x, y, t - h)[1]) / (2 * h);
  const Bz = (p.A(x + h, y, t)[1] - p.A(x - h, y, t)[1]) / (2 * h) - (p.A(x, y + h, t)[0] - p.A(x, y - h, t)[0]) / (2 * h);
  return [Ex, Ey, Bz];
}
const fv = (x: number): string => num(Math.round(x * 100) / 100);
/** Graph of φ(x) (dashed: the start) and the arrows of A at a few points, at time t. */
function gaugeDraw(p: Pot, t: number, changed: boolean, phiChanged = changed): string {
  const X = (x: number): number => 180 + x * 70, Yp = (f: number): number => 70 - f * 8;
  let s = arrow(30, 70, 340, 70, "ph-mut") + tx(352, 86, "x (m)", "ph-mut", "end", 10) + ln(180, 18, 180, 122, "ph-mut");
  // tick labels on the side of the axis that the falling lines of φ leave free
  for (const x of [-2, -1, 1, 2]) s += ln(X(x), 67, X(x), 73, "ph-mut") + tx(X(x), x < 0 ? 84 : 62, num(x), "ph-mut", "middle", 9);
  s += ln(X(-2), Yp(2), X(2), Yp(-2), phiChanged ? "ph-mut ph-dash" : "ph-pos ph-thick");
  if (phiChanged) s += ln(X(-2), Yp(p.phi(-2, 0, t)), X(2), Yp(p.phi(2, 0, t)), "ph-pos ph-thick");
  s += tx(186, 22, phiChanged ? "φ' (φ tratteggiato)" : changed ? "φ = −E₀x, non cambiato" : "φ = −E₀x", "ph-pos ph-b", "start", 11);
  // A at a row of points
  for (const x of [-1.5, -0.75, 0, 0.75, 1.5]) {
    const [ax, ay] = p.A(x, 0, t), x0 = X(x), y0 = 182, k = 11;
    s += dot(x0, y0, "ph-mut", 2);
    if (Math.hypot(ax, ay) > 0.05) s += arrow(x0, y0, x0 + ax * k, y0 - ay * k, "ph-hl ph-thick");
  }
  return s + tx(10, 140, changed ? "A' = A + ∇ψ" : "A = B₀x ŷ", "ph-hl ph-b", "start", 11);
}
const ctlS: FigCtl = ["s", "ampiezza di ψ = s·x·t", 0, 2, 0.5, 1];
const ctlTg: FigCtl = ["t", "tempo t (s)", 0, 2, 0.5, 1];
const ebLines = (f: [number, number, number], bad = false): string =>
  tx(10, 266, "E = (" + fv(f[0]) + "; " + fv(f[1]) + "; 0) V/m", bad ? "ph-neg ph-b" : "ph-ink ph-b", "start", 13) +
  tx(10, 288, "B = (0; 0; " + fv(f[2]) + ") T", "ph-ink ph-b", "start", 13);

const gauge: FigDef = {
  id: "f05Gauge", title: "Trasformazioni di gauge", sub: "A' = A + ∇ψ, φ' = φ − ∂ψ/∂t: cambiano i potenziali, non i campi",
  steps: [
    {
      title: "I potenziali di partenza",
      text: "Un esempio semplice: **φ = −E₀x** e **A = B₀x ŷ**, con E₀ = 1 V/m e B₀ = 1 T. Dalle formule **E = −∇φ − ∂A/∂t** e **B = ∇ × A** escono un campo elettrico uniforme lungo x e un campo magnetico uniforme lungo z.|Le righe in basso sono calcolate dai potenziali disegnati, con le derivate fatte numericamente. Slide 5.1 pp. 192–193.",
      draw: () => { const p = pot(0, true); return gaugeDraw(p, 1, false) + tx(10, 244, "E = −∇φ − ∂A/∂t,  B = ∇ × A", "ph-mut", "start", 11) + ebLines(fields(p, 1)); },
    },
    {
      title: "Solo A: E cambierebbe",
      ctl: [ctlS],
      text: "Si cambia solo A: **A' = A + ∇ψ** con **ψ = s·x·t**, quindi ∇ψ = st x̂. B non cambia, perché il rotore di un gradiente è zero. Ma se φ resta lo stesso, **E cambia**: ha un termine in più, **−∂(∇ψ)/∂t = −s x̂**.|Sposta s: E si sposta da 1 V/m, B resta 1 T. Per questo con campi che variano nel tempo A da solo non basta. Slide 5.1 pp. 194–195.",
      draw: v => { const p = pot(v.s, false), f = fields(p, 1); return gaugeDraw(p, 1, true, false) + tx(10, 244, v.s ? "✗ φ non cambiato: E cambia" : "s = 0: nessuna trasformazione", v.s ? "ph-neg ph-b" : "ph-mut", "start", 12) + ebLines(f, !!v.s); },
    },
    {
      title: "A e φ insieme",
      ctl: [ctlS, ctlTg],
      text: "La trasformazione di gauge cambia tutti e due: **A' = A + ∇ψ** e **φ' = φ − ∂ψ/∂t**. Qui ∂ψ/∂t = s x, quindi φ' = −(E₀ + s)x: la retta di φ diventa più ripida e A ha un pezzo in più lungo x che cresce con t.|I due termini nuovi in E si cancellano, **+s − s = 0**: **E e B restano gli stessi**, per ogni s e ogni t. Le grandezze misurabili sono i campi, i potenziali si possono scegliere. Slide 5.1 pp. 195–197.",
      draw: v => {
        const p = pot(v.s, true);
        return gaugeDraw(p, v.t, true) +
          tx(10, 222, "φ' = −(1 + " + num(v.s) + ")x,  A'ₓ = " + num(v.s * v.t), "ph-pos", "start", 11) +
          tx(10, 244, "−∇φ' ha +s, −∂A'/∂t ha −s: si cancellano", "ph-mut", "start", 11) + ebLines(fields(p, v.t));
      },
    },
  ],
};

/* ------------------------------------------------------------------ A wave in free space (§10, slides pp. 212–223) */

const CW = 0.3; // c in m/ns
const XW = (x: number): number => 30 + x * 125, YW = 170, AW = 90;
const pulse = (x: number): number => Math.exp(-((x / 0.14) ** 2));
/** The curve of y(x) on [0; 2,5] m. */
function curve(f: (x: number) => number, cls: string): string {
  const p: Pt[] = [];
  for (let x = 0; x <= 2.5001; x += 0.01) p.push([XW(x), YW - AW * f(x)]);
  return poly(p, cls);
}
const xAxis = (): string => arrow(20, YW, 350, YW, "ph-mut") + tx(350, YW + 16, "x (m)", "ph-mut", "end", 10) +
  [0.5, 1, 1.5, 2].map(x => ln(XW(x), YW - 3, XW(x), YW + 3, "ph-mut") + tx(XW(x), YW + 16, num(x), "ph-mut", "middle", 9)).join("");
const ctlTw: FigCtl = ["t", "tempo t (ns)", 0, 4, 0.25, 1];
const F0 = 0.4, G0 = 2.1; // peaks at t = 0 (m)

const onda: FigDef = {
  id: "f05Onda", title: "Un'onda nello spazio libero", sub: "f(x − ct) trasla senza deformarsi con velocità c",
  steps: [
    {
      title: "f(x − ct) trasla",
      ctl: [ctlTw],
      text: "Nello spazio libero ogni componente di E e di B soddisfa **∂²E/∂x² = (1/c²) ∂²E/∂t²**. La risolve qualsiasi funzione della forma **f(x − ct)**: la stessa forma, spostata di **ct** verso destra.|Muovi il tempo: l'impulso avanza di 0,3 m ogni nanosecondo senza cambiare forma. Il tratteggio è l'impulso a t = 0. Slide 5.1 pp. 212–219.",
      draw: v => {
        const xp = F0 + CW * v.t;
        return xAxis() + curve(x => pulse(x - F0), "ph-mut ph-dash") + curve(x => pulse(x - xp), "ph-hl ph-thick") +
          arrow(XW(xp) + 6, YW - AW - 12, XW(xp) + 46, YW - AW - 12, "ph-hl ph-thick") + tx(XW(xp) + 50, YW - AW - 8, "c", "ph-hl ph-b", "start", 13) +
          tx(10, 20, "c = 1/√(μ₀ε₀) = 3 × 10⁸ m/s = 0,3 m/ns", "ph-mut", "start", 11) +
          tx(10, 230, "picco in x = " + num(F0) + " + ct = " + num(xp) + " m", "ph-hl ph-b", "start", 13) +
          tx(10, 252, "spostamento ct = " + num(CW * v.t) + " m in " + num(v.t) + " ns", "ph-ink", "start", 12) +
          tx(10, 274, "stessa forma: f dipende solo da x − ct", "ph-mut", "start", 11);
      },
    },
    {
      title: "Verso destra o verso sinistra",
      ctl: [sw("d", "+1 f(x − ct), −1 g(x + ct)"), ctlTw],
      text: "Anche **g(x + ct)** risolve l'equazione: è una forma che trasla con velocità c **verso sinistra**. L'equazione delle onde contiene ∂²/∂t², che non cambia invertendo il tempo: i due versi sono ugualmente possibili.|Cambia il verso e muovi il tempo. Slide 5.1 pp. 212–219.",
      draw: v => {
        const right = v.d > 0, x0 = right ? F0 : G0, xp = x0 + (right ? 1 : -1) * CW * v.t, sg = right ? 1 : -1;
        return xAxis() + curve(x => pulse(x - x0), "ph-mut ph-dash") + curve(x => pulse(x - xp), (right ? "ph-hl" : "ph-pos") + " ph-thick") +
          arrow(XW(xp) + 6 * sg, YW - AW - 12, XW(xp) + 46 * sg, YW - AW - 12, (right ? "ph-hl" : "ph-pos") + " ph-thick") +
          tx(XW(xp) + 50 * sg, YW - AW - 8, "c", (right ? "ph-hl" : "ph-pos") + " ph-b", right ? "start" : "end", 13) +
          tx(10, 230, right ? "f(x − ct): verso destra" : "g(x + ct): verso sinistra", (right ? "ph-hl" : "ph-pos") + " ph-b", "start", 13) +
          tx(10, 252, "picco in x = " + num(xp) + " m", "ph-ink", "start", 12);
      },
    },
    {
      title: "Due impulsi insieme",
      ctl: [["g", "aggiungi g(x + ct) (0 no, 1 sì)", 0, 1, 1, 1], ctlTw],
      text: "L'equazione è **lineare**: la somma di due soluzioni è ancora una soluzione. Con f che va a destra e g che va a sinistra, l'onda è **f(x − ct) + g(x + ct)**: i due impulsi si sommano dove si sovrappongono e poi proseguono come prima.|Muovi il tempo fino a t ≈ 2,8 ns, quando si incontrano. Senza la corrente di spostamento non ci sarebbe nessuna di queste onde. Slide 5.1 pp. 219–223.",
      draw: v => {
        const xf = F0 + CW * v.t, xg = G0 - CW * v.t, sum = (x: number): number => pulse(x - xf) + (v.g ? 0.6 * pulse(x - xg) : 0);
        let s = xAxis();
        if (v.g) s += curve(x => pulse(x - xf), "ph-hl ph-dash") + curve(x => 0.6 * pulse(x - xg), "ph-pos ph-dash");
        s += curve(sum, "ph-ink ph-thick");
        return s + tx(10, 230, v.g ? "f(x − ct) + g(x + ct)" : "solo f(x − ct)", "ph-ink ph-b", "start", 13) +
          tx(10, 252, "f in x = " + num(xf) + " m" + (v.g ? ",  g in x = " + num(xg) + " m" : ""), "ph-hl", "start", 12) +
          tx(10, 274, "equazione lineare: la somma è un'onda", "ph-mut", "start", 11);
      },
    },
  ],
};

export const F05B: Record<string, FigDef> = {
  f05Mutua: mutua, f05EnergiaSol: energiaSol, f05Coassiale: coassiale, f05Condensatore: condensatore, f05Gauge: gauge, f05Onda: onda,
};
