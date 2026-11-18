// Fisica 2, chapter f04 Corrente e magnetostatica, sections 8–12: the bar on the rails (§8), Ampère's law with three
// wires, the thick wire and the toroid (§9), the first law of Laplace (§10), the force between parallel wires (§11), the loop on its
// axis and the finite solenoid (§12). Drawings follow slides 4.1 (pages cited in the captions).
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep, FigVals } from "./types";
import { arrow, charge, circ, dotCross, ell, head, ln, poly, tx } from "./phys";
import { num, vec } from "./f03a";

type Pt = [number, number];
const DEG = Math.PI / 180;
const r1 = (x: number): number => Math.round(x * 10) / 10;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Scientific notation with an Italian comma and a times sign: 2 × 10⁻⁷. */
function sciX(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + " × 10" + String(e).split("").map(c => SUP[c]).join("");
}
/** Two decimals, always shown (0,50), with a real minus sign; −0,00 becomes 0,00. */
const f2 = (x: number): string => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2).replace(".", ",").replace("-", "−");
/** Three significant digits (0,00754). */
const g3 = (x: number): string => String(Number(x.toPrecision(3))).replace(".", ",");
/** Small filled dot. */
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;
/** Arrowhead along a polyline at point k (direction from point k−1). */
const tipOf = (p: Pt[], k: number, cls: string): string => head(p[k][0], p[k][1], Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]), 8, cls);
/** Grid of ⊙ / ⊗ for a uniform field perpendicular to the page. */
function bGrid(out: boolean, x0: number, y0: number, x1: number, y1: number, step = 40): string {
  let s = "";
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) s += dotCross(x, y, out, "ph-mut", 5);
  return s;
}
/** A ±1 switch on a slider. */
const sw = (k: string, lab: string): FigCtl => [k, lab, -1, 1, 2, 1];
/** Screen heading of a visually anticlockwise (ccw) or clockwise motion on a circle, at math angle a (y up). */
const tang = (a: number, ccw: boolean): number => ccw ? Math.atan2(-Math.cos(a), -Math.sin(a)) : Math.atan2(Math.cos(a), Math.sin(a));
/** Circle of B lines with arrowheads (ccw = anticlockwise as seen). */
function bCircle(c: Pt, R: number, ccw: boolean, cls = "ph-mut", marks = 4, ph = 0.4): string {
  let s = circ(c[0], c[1], R, cls);
  for (let k = 0; k < marks; k++) { const a = ph + 2 * Math.PI * k / marks; s += head(c[0] + R * Math.cos(a), c[1] - R * Math.sin(a), tang(a, ccw), 7, cls); }
  return s;
}

/* ------------------------------------------------------------------ Bar on the rails (§8, MNV Esempio 7.4) */

const RG = 40, RT = 80, RB = 200, BI = 5, BB = 0.2, BF = 0.5, BM = 0.1; // i = 5 A, b = 0,2 m, B = 0,5 T, m = 0,1 kg
const bxX = (x: number): number => RG + 200 * x;
/** Rails, generator, the bar PQ at x (m) and the current arrows for s = +1 (clockwise) or −1. */
function rails(x: number, s: number, ghosts: number[] = []): string {
  const X = bxX(x);
  let r = bGrid(false, 70, 60, 350, 220) + ln(RG, RT, 350, RT, "ph-ink") + ln(RG, RB, 350, RB, "ph-ink") + ln(RG, RT, RG, RB, "ph-ink");
  r += `<circle class="ph-ln ph-ink" cx="${RG}" cy="${(RT + RB) / 2}" r="13" stroke="currentColor" fill="var(--st-bg, none)"/>` + tx(RG, (RT + RB) / 2 + 4, "G", "ph-ink ph-b", "middle", 11);
  for (const g of ghosts) r += ln(bxX(g), RT - 6, bxX(g), RB + 6, "ph-mut ph-dash");
  r += poly([[X - 4, RT - 8], [X + 4, RT - 8], [X + 4, RB + 8], [X - 4, RB + 8]], "ph-ink ph-fill", true);
  // P, Q and i between the grid columns (at 70 + 40k, ±5 px), on the right of the bar or else on its left
  const free = (x0: number, w: number): boolean => { for (let c = 70; c <= 350; c += 40) if (x0 < c + 6 && x0 + w > c - 6) return false; return true; };
  const lx = (x0: number, w: number): number => free(x0, w) ? x0 : free(x0 - 2 * (x0 - X) - w, w) ? x0 - 2 * (x0 - X) - w : x0;
  const px = lx(X + 7, 9);
  r += tx(px, RT - 8, "P", "ph-ink ph-b", "start", 13) + tx(px, RB + 18, "Q", "ph-ink ph-b", "start", 13);
  // clockwise: right on the top rail, down in the bar (P → Q), left on the bottom rail
  const mid = (RG + X) / 2;
  r += head(mid + 6 * s, RT, s > 0 ? 0 : Math.PI, 9, "ph-ink") + head(mid - 6 * s, RB, s > 0 ? Math.PI : 0, 9, "ph-ink");
  r += arrow(X - 16, s > 0 ? 112 : 168, X - 16, s > 0 ? 168 : 112, "ph-ink") + tx(lx(X - 30, 6), 164, "i", "ph-ink ph-b", "start", 13);
  return r + tx(10, 22, "B ⊗ uniforme · b = 0,2 m · i = 5 A · B = 0,5 T", "ph-mut", "start", 11);
}
/** The force on the bar, marked data-f for the tests. */
const barForce = (x: number, s: number, y = 120): string => `<g data-f="1">` + arrow(bxX(x) + 8 * s, y, bxX(x) + 60 * s, y, "ph-hl ph-thick") + `</g>` + tx(bxX(x) + 66 * s, y + 5, "F", "ph-hl ph-b", s > 0 ? "start" : "end", 13);
const ctlS = sw("s", "verso di i (+1 orario, −1 antiorario)");

const barretta: FigDef = {
  id: "f04Barretta", title: "La barretta sui binari", sub: "Forza di Laplace e flusso che aumenta",
  steps: [
    {
      title: "Metodo 1: la forza di Laplace",
      ctl: [ctlS],
      text: "Un generatore tiene la corrente i **costante** in un circuito fatto da due binari fissi e da una barretta PQ lunga b, che scorre senza attrito. B è uniforme ed **entra nel foglio** (⊗).|Con la corrente in senso orario, nella barretta i va da P a Q (in giù) e **F = i PQ × B = ibB**, verso destra. Cambia il verso della corrente: la forza **si inverte**. Slide 4.1 pp. 109–110 (MNV Esempio 7.4).",
      draw: v => rails(v.x, v.s) + barForce(v.x, v.s) +
        tx(10, 268, "F = ibB verso " + (v.s > 0 ? "destra" : "sinistra"), "ph-hl ph-b", "start", 13) +
        tx(10, 290, "F = 5 · 0,2 · 0,5 = " + num(BI * BB * BF) + " N, costante", "ph-ink", "start", 12),
    },
    {
      title: "Metodo 2: il flusso",
      ctl: [["x", "posizione x (m)", 0.2, 1.2, 0.1, 0.8], ctlS],
      text: "La corrente oraria ha la normale **entrante**, concorde a B: il flusso concatenato è **Φ = bxB**, e cresce quando la barretta va a destra. A corrente costante **F = i dΦ/dx = ibB**: la stessa forza del metodo 1.|Con la corrente opposta la normale esce, **Φ = −bxB** e F = −ibB: la barretta va a sinistra. In entrambi i casi va nel verso che fa **aumentare** il flusso, con il segno. Slide 4.1 pp. 111–113.",
      draw: v => {
        const X = bxX(v.x), phi = v.s * BB * v.x * BF;
        let s = poly([[RG, RT], [X, RT], [X, RB], [RG, RB]], (v.s > 0 ? "ph-pos" : "ph-neg") + " ph-fill", true) + rails(v.x, v.s);
        // the normal between the grid symbols (columns at 70 + 40k, rows at 60 + 40k)
        const nx = Math.max(50, Math.min(X - 20, 50 + 40 * Math.round(((RG + X) / 2 - 50) / 40)));
        s += dotCross(nx, 160, v.s < 0, v.s > 0 ? "ph-pos" : "ph-neg", 9) + tx(nx + 22 < X ? nx + 13 : nx - 13, 165, "n", v.s > 0 ? "ph-pos ph-b" : "ph-neg ph-b", nx + 22 < X ? "start" : "end", 13);
        s += ln(RG, RB + 36, X, RB + 36, "ph-ink") + ln(RG, RB + 31, RG, RB + 41, "ph-ink") + ln(X, RB + 31, X, RB + 41, "ph-ink") + tx((RG + X) / 2, RB + 52, "x", "ph-ink ph-b", "middle", 12);
        return s + barForce(v.x, v.s) +
          tx(10, 266, (v.s > 0 ? "Φ = bxB = " : "Φ = −bxB = ") + num(phi) + " Wb", v.s > 0 ? "ph-pos ph-b" : "ph-neg ph-b", "start", 13) +
          tx(10, 286, "F = i dΦ/dx = " + (v.s > 0 ? "+" : "−") + "ibB", "ph-hl ph-b", "start", 13) +
          tx(10, 304, v.s > 0 ? "n entrante, concorde a B" : "n uscente, opposta a B", "ph-mut", "start", 11);
      },
    },
    {
      title: "Moto uniformemente accelerato",
      ctl: [["t", "tempo t (s)", 0, 0.45, 0.05, 0.3], ctlS],
      text: "La forza è costante, quindi la barretta (massa m = 0,1 kg) ha accelerazione costante **a = ibB/m = 5 m/s²**: le posizioni a intervalli di tempo uguali (tratteggiate) sono sempre più distanti.|Muovi il tempo e cambia il verso della corrente: il flusso Φ **aumenta sempre**. Con la corrente opposta Φ è negativo, e andando a sinistra si avvicina a zero, cioè cresce. Qui la corrente resta costante per ipotesi; la f.e.m. indotta del moto si vede nel capitolo dell'elettrodinamica. Slide 4.1 pp. 109–113.",
      draw: v => {
        const a = v.s * BI * BB * BF / BM, x = 0.8 + a * v.t * v.t / 2, gh: number[] = [];
        for (let t = 0; t < v.t - 1e-6; t += 0.05) gh.push(0.8 + a * t * t / 2);
        const phi = v.s * BB * x * BF;
        return rails(x, v.s, gh) + barForce(x, v.s, 40) +
          tx(10, 266, "x = " + num(x) + " m · v = at = " + num(Math.abs(a) * v.t) + " m/s", "ph-ink ph-b", "start", 12) +
          tx(10, 286, "Φ = " + num(phi) + " Wb (era " + num(v.s * BB * 0.8 * BF) + "): cresce", v.s > 0 ? "ph-pos ph-b" : "ph-neg ph-b", "start", 12) +
          tx(10, 304, "a = ibB/m = 5 m/s², verso " + (v.s > 0 ? "destra" : "sinistra"), "ph-hl", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Ampère's law (§9) */

interface Wire { p: Pt; I: number; name: string }
const WIRES: Wire[] = [{ p: [115, 120], I: 1, name: "I₁" }, { p: [250, 105], I: 1, name: "I₂" }, { p: [175, 200], I: -1, name: "I₃" }];
/** Closed paths, anticlockwise as seen (math angle growing, screen y down): 1 = around I₁, 2 = I₁ and I₃, 3 = all. */
function pathPts(k: number): Pt[] {
  const n = 144, out: Pt[] = [];
  if (k === 1) for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; out.push([115 + 42 * Math.cos(a), 120 - 42 * Math.sin(a)]); }
  else if (k === 3) for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; out.push([182 + 125 * Math.cos(a), 148 - 95 * Math.sin(a)]); }
  else {
    // capsule of radius 38 around the segment I₁–I₃, in math coordinates (y up)
    const P: Pt = [115, -120], Q: Pt = [175, -200], al = Math.atan2(Q[1] - P[1], Q[0] - P[0]), R = 38;
    for (let i = 0; i < n / 2; i++) { const a = al - Math.PI / 2 + Math.PI * i / (n / 2 - 1); out.push([Q[0] + R * Math.cos(a), -(Q[1] + R * Math.sin(a))]); }
    for (let i = 0; i < n / 2; i++) { const a = al + Math.PI / 2 + Math.PI * i / (n / 2 - 1); out.push([P[0] + R * Math.cos(a), -(P[1] + R * Math.sin(a))]); }
  }
  return out;
}
const inside = (p: Pt, poly0: Pt[]): boolean => {
  let c = false;
  for (let i = 0, j = poly0.length - 1; i < poly0.length; j = i++) {
    const [xi, yi] = poly0[i], [xj, yj] = poly0[j];
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
/** Field of the three wires at a screen point, in math components (x right, y up), units μ₀I/2π per px. */
function bWires(p: Pt): Pt {
  let bx = 0, by = 0;
  for (const w of WIRES) { const dx = p[0] - w.p[0], dy = -(p[1] - w.p[1]), r2 = dx * dx + dy * dy; bx += w.I * -dy / r2; by += w.I * dx / r2; }
  return [bx, by];
}
/** Circulation of B along the path (closed polygon, screen points traversed in order), in units of μ₀I. */
function circulation(pts: Pt[]): number {
  let c = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    for (let k = 0; k < 4; k++) {
      const t0 = k / 4, t1 = (k + 1) / 4, tm = (t0 + t1) / 2, m: Pt = [a[0] + (b[0] - a[0]) * tm, a[1] + (b[1] - a[1]) * tm];
      const [bx, by] = bWires(m);
      c += bx * (b[0] - a[0]) / 4 + by * -(b[1] - a[1]) / 4;
    }
  }
  return c / (2 * Math.PI);
}
/** Sum of the concatenated currents with sign, as text: μ₀(+I − I) = 0. */
function ampereSum(k: number, o: number): { inn: Wire[]; txt: string; tot: number } {
  const pts = pathPts(k), inn = WIRES.filter(w => inside(w.p, pts)), tot = o * inn.reduce((t, w) => t + w.I, 0);
  const terms = inn.map((w, i) => { const sg = o * w.I > 0 ? "+" : "−"; return i ? " " + sg + " I" : sg + "I"; }).join("");
  const res = tot === 0 ? "0" : (tot > 0 ? "+" : "−") + (Math.abs(tot) > 1 ? Math.abs(tot) : "") + "μ₀I";
  return { inn, tot, txt: "∮B·ds = μ₀(" + terms + ") = " + res };
}
function ampereScene(v: FigVals, field: boolean): string {
  const k = Math.round(v.p), o = v.o > 0 ? 1 : -1, pts0 = pathPts(k), pts = o > 0 ? pts0 : [...pts0].reverse(), { inn } = ampereSum(k, o);
  let s = poly(pts, "ph-hl", true);
  for (const i of [20, 56, 92, 128]) s += tipOf(pts, i, "ph-hl");
  if (field) {
    // about one arrow every 45 px along the line
    let run = 45;
    for (let i = 0; i < pts.length; i++) {
      run += Math.hypot(pts[i][0] - pts[(i + pts.length - 1) % pts.length][0], pts[i][1] - pts[(i + pts.length - 1) % pts.length][1]);
      if (run < 45) continue;
      run = 0;
      const [bx, by] = bWires(pts[i]), m = Math.hypot(bx, by), L = Math.min(24, 700 * m);
      if (m > 0) s += vec(pts[i][0], pts[i][1], L * bx / m, -L * by / m, "ph-ink");
    }
  }
  for (const w of WIRES) {
    const on = inn.includes(w), cls = on ? (w.I > 0 ? "ph-pos" : "ph-neg") : "ph-mut";
    s += dotCross(w.p[0], w.p[1], w.I > 0, cls, 9) + tx(w.p[0] + 11, w.p[1] - 9, w.name, cls + (on ? " ph-b" : ""), "start", 12);
  }
  return s + tx(10, 22, "I₁ = I₂ = +I (⊙) · I₃ = −I (⊗)", "ph-mut", "start", 11) + tx(350, 42, "Γ " + (o > 0 ? "antiorario: n ⊙" : "orario: n ⊗"), "ph-hl ph-b", "end", 12);
}
const ctlP: FigCtl = ["p", "linea chiusa Γ (1, 2, 3)", 1, 3, 1, 1];
const ctlO = sw("o", "verso di Γ (+1 antiorario, −1 orario)");

/** Toroid: inner radius a = 4 cm, outer b = 8 cm, N = 500, i = 2 A; 11 px per cm. */
const TC: Pt = [180, 135], TA = 4, TB = 8, TPX = 11;
const bTor = (r: number): number => r < TA || r > TB ? 0 : 20 / r; // mT: 2·10⁻⁷ · 500 · 2 / (r/100) T
function toroid(): string {
  const a = TA * TPX, b = TB * TPX, [cx, cy] = TC;
  let s = `<path class="ph-ln ph-mut ph-fill" fill-rule="evenodd" stroke="currentColor" fill="currentColor" d="M${cx - b},${cy} A${b},${b} 0 1,0 ${cx + b},${cy} A${b},${b} 0 1,0 ${cx - b},${cy} z M${cx - a},${cy} A${a},${a} 0 1,0 ${cx + a},${cy} A${a},${a} 0 1,0 ${cx - a},${cy} z"/>`;
  for (let k = 0; k < 16; k++) {
    const t = 2 * Math.PI * (k + 0.5) / 16, c = Math.cos(t), sn = Math.sin(t);
    s += ln(cx + a * c, cy - a * sn, cx + b * c, cy - b * sn, "ph-mut") + dotCross(cx + a * c, cy - a * sn, true, "ph-pos", 4.5) + dotCross(cx + b * c, cy - b * sn, false, "ph-neg", 4.5);
  }
  return s;
}

/** Thick wire: radius R = 56 px, uniform current I out of the page; r and B in units of R and B(R) = μ₀I/2πR. */
const WC: Pt = [180, 145], WR = 56;
const bWire = (r: number): number => r <= 1 ? r : 1 / r;
/** Cross-section with ⊙ marks, the concatenated disc (inside) and the dashed Ampère circle of radius r, sense o. */
function thickWire(r: number, o: number): string {
  const [cx, cy] = WC, R = r * WR;
  let s = circ(cx, cy, WR, "ph-mut ph-fill");
  if (r < 1) s += circ(cx, cy, R, "ph-hl ph-fill");
  for (const [dx, dy] of [[-0.57, -0.57], [0.57, -0.57], [-0.57, 0.57], [0.57, 0.57], [0, 0.8], [-0.8, 0], [-0.15, 0.1]]) s += dotCross(cx + dx * WR, cy + dy * WR, true, "ph-pos", 4.5);
  s += circ(cx, cy, R, "ph-hl ph-dash");
  for (const a of [0.5, 0.5 + Math.PI]) s += head(cx + R * Math.cos(a), cy - R * Math.sin(a), tang(a, o > 0), 8, "ph-hl");
  s += ln(cx, cy, cx + WR, cy, "ph-ink") + tx(cx + WR * 0.8, cy + 16, "R", "ph-ink ph-b", "middle", 13);
  // B is anticlockwise for a current out of the page (right hand), tangent to the circle
  const a = Math.PI / 2, P: Pt = [cx + R * Math.cos(a), cy - R * Math.sin(a)], t = tang(a, true), L = 34 * bWire(r);
  s += arrow(P[0], P[1], P[0] + L * Math.cos(t), P[1] + L * Math.sin(t), "ph-ink ph-thick") + tx(P[0] + 4, P[1] - 8, "B", "ph-ink ph-b", "start", 13);
  return s + tx(10, 22, "corrente I ⊙ uniforme sulla sezione", "ph-mut", "start", 11) + tx(350, 22, "r = " + f2(r) + " R", "ph-hl ph-b", "end", 12);
}
const ctlRw: FigCtl = ["r", "raggio r della linea (× R)", 0.25, 2, 0.25, 0.5];
const spesso = (): FigStep[] => [
  {
    title: "Il filo spesso: quanta corrente è concatenata",
    ctl: [ctlRw],
    text: "Un filo indefinito di raggio R porta la corrente I, **uniforme** sulla sezione (j = I/πR²), uscente dal foglio. Per simmetria le linee di B sono circonferenze intorno all'asse, e Ampère su una di raggio r dà **2πrB = μ₀ × corrente concatenata**.|**Dentro** (r < R) la linea concatena solo la corrente del disco colorato, la frazione **r²/R²** di I: B = μ₀Ir/2πR². **Fuori** concatena tutta I: B = μ₀I/2πr, come un filo sottile. Muovi r. Slide 4.2 pp. 4–5, MNV 8.4 (Esempio 8.5).",
    draw: v => {
      const r = v.r, inn = r < 1;
      return thickWire(r, 1) +
        tx(10, 276, inn ? "concatenata: I·r²/R² = " + f2(r * r) + " I" : "concatenata: tutta I", "ph-ink", "start", 12) +
        tx(10, 298, (inn ? "B = μ₀Ir/2πR² = " : "B = μ₀I/2πr = ") + f2(bWire(r)) + " B(R)", "ph-hl ph-b", "start", 14);
    },
  },
  {
    title: "B(r): lineare dentro, 1/r fuori",
    ctl: [ctlRw],
    text: "Il grafico di B in unità del valore sulla superficie, **B(R) = μ₀I/2πR = μ₀jR/2**. Dentro B **cresce linearmente** da zero sull'asse; fuori **cala come 1/r**.|B è **continuo** in r = R e lì è **massimo**. Dentro non è costante: a r = R/2 vale metà di B(R), e la stessa metà a r = 2R fuori. Slide 4.2 pp. 4–5, MNV 8.4 (Esempio 8.5).",
    draw: v => {
      const X = (r: number): number => 40 + r * 140, Y = (b: number): number => 240 - b * 170;
      let s = arrow(40, 240, 345, 240, "ph-mut") + arrow(40, 250, 40, 40, "ph-mut") + tx(345, 230, "r/R", "ph-mut", "end", 11) + tx(46, 48, "B/B(R)", "ph-mut", "start", 11);
      for (const r of [0.5, 1, 1.5, 2]) s += ln(X(r), 236, X(r), 244, "ph-mut") + tx(X(r), 256, f2(r).replace(/,?0+$/, ""), "ph-mut", "middle", 10);
      for (const b of [0.5, 1]) s += ln(36, Y(b), 44, Y(b), "ph-mut") + tx(32, Y(b) + 4, b === 1 ? "1" : "0,5", "ph-mut", "end", 10);
      s += poly([[X(0), 240], [X(0), Y(1.08)], [X(1), Y(1.08)], [X(1), 240]], "ph-mut ph-fill", true) + tx(X(0.6), Y(0.08), "dentro il filo", "ph-mut", "middle", 10);
      const curve: Pt[] = [];
      for (let r = 0; r <= 2.1 + 1e-6; r += 0.05) curve.push([X(r), Y(bWire(r))]);
      s += poly(curve, "ph-pos") + ln(X(1), 240, X(1), Y(1), "ph-ink ph-dash");
      s += tx(X(0.55), Y(0.62), "∝ r", "ph-pos", "end", 11) + tx(X(1.5), Y(0.75), "∝ 1/r", "ph-pos", "start", 11);
      s += `<circle class="ph-hl" cx="${r1(X(v.r))}" cy="${r1(Y(bWire(v.r)))}" r="5" fill="currentColor"/>`;
      return s + tx(10, 276, "r = " + f2(v.r) + " R: B = " + f2(bWire(v.r)) + " B(R)", "ph-hl ph-b", "start", 13) +
        tx(10, 298, "massimo e continuo sulla superficie, r = R", "ph-ink", "start", 12);
    },
  },
  {
    title: "La circuitazione, con il verso",
    ctl: [ctlRw, ctlO],
    text: "La circuitazione lungo la circonferenza è **μ₀ per la corrente concatenata**, con il segno: Γ antiorario dà la normale uscente, concorde con I, e la corrente conta +; Γ orario la conta −.|A r = R/2 la linea concatena **un quarto** di I: ∮B·ds = ±μ₀I/4. Fuori concatena tutta I, ±μ₀I, qualunque sia r. Slide 4.2 pp. 4–5, MNV 8.4 (Esempio 8.5).",
    draw: v => {
      const o = v.o > 0 ? 1 : -1, fr = Math.min(v.r * v.r, 1) * o;
      return thickWire(v.r, o) + tx(350, 42, "Γ " + (o > 0 ? "antiorario: n ⊙" : "orario: n ⊗"), "ph-hl ph-b", "end", 12) +
        tx(10, 276, (o > 0 ? "I concorde con n: conta +" : "I opposta a n: conta −"), "ph-ink", "start", 12) +
        tx(10, 298, "∮B·ds = " + (fr > 0 ? "+" : "") + f2(fr) + " μ₀I", "ph-hl ph-b", "start", 14);
    },
  },
];

function ampere(o: SceneOpt): FigStep[] {
  if (o.g === "spesso") return spesso();
  if (o.g === "toroide") {
    const ctlR: FigCtl = ["r", "raggio r della linea (cm)", 1, 11, 0.5, 6];
    return [
      {
        title: "Il toroide: N spire su una ciambella",
        text: "Un **toroide** è un solenoide chiuso ad anello: N spire avvolte su una ciambella di raggi a e b, con corrente i. Visto dall'alto, ogni spira passa nel buco (⊙, corrente uscente) e sul bordo esterno (⊗, entrante).|Per simmetria le linee di B sono **circonferenze** con centro sull'asse, e B ha lo stesso modulo lungo ciascuna. Con la corrente uscente nel buco, la mano destra dà B in senso antiorario. Slide 4.1 p. 177 (MNV Esempio 8.7).",
        draw: () => {
          let s = toroid() + bCircle(TC, 5.2 * TPX, true, "ph-hl", 4, 0.4) + bCircle(TC, 6.8 * TPX, true, "ph-hl", 4, 1.2);
          s += tx(TC[0], TC[1] + 4, "buco", "ph-mut", "middle", 11);
          return s + tx(10, 22, "a = 4 cm · b = 8 cm · N = 500 · i = 2 A", "ph-mut", "start", 11) +
            tx(10, 274, "⊙ nel buco (N fili) · ⊗ fuori (N fili)", "ph-ink", "start", 12) + tx(10, 294, "linee di B: circonferenze dentro la ciambella", "ph-hl ph-b", "start", 12);
        },
      },
      {
        title: "Ampère su una circonferenza di raggio r",
        ctl: [ctlR],
        text: "Si applica Ampère a una circonferenza di raggio r, percorsa in senso antiorario: **2πrB = μ₀ × corrente concatenata**.|**Nel buco** (r < a) non passa nessun filo: B = 0. **Dentro la ciambella** passano gli N fili ⊙: **B = μ₀Ni/2πr**. **Fuori** (r > b) passano N fili ⊙ e N fili ⊗: Ni − Ni = 0, quindi **B = 0**. Muovi r. Slide 4.1 p. 177.",
        draw: v => {
          const r = v.r, R = r * TPX, B = bTor(r);
          let s = toroid() + circ(TC[0], TC[1], R, "ph-hl ph-dash");
          for (const a of [0.4, 0.4 + Math.PI]) s += head(TC[0] + R * Math.cos(a), TC[1] - R * Math.sin(a), tang(a, true), 8, "ph-hl");
          if (B > 0) { const a = 1.9, p: Pt = [TC[0] + R * Math.cos(a), TC[1] - R * Math.sin(a)], t = tang(a, true); s += arrow(p[0], p[1], p[0] + 34 * Math.cos(t), p[1] + 34 * Math.sin(t), "ph-ink ph-thick") + tx(p[0] + 34 * Math.cos(t) - 4, p[1] + 34 * Math.sin(t) + 18, "B", "ph-ink ph-b", "middle", 13); }
          const where = r < TA ? "nel buco: nessun filo concatenato" : r > TB ? "fuori: N fili ⊙ e N fili ⊗, Ni − Ni = 0" : "dentro: N fili ⊙, corrente Ni";
          const res = B > 0 ? "B = μ₀Ni/2πr = " + num(B) + " mT" : "B = 0";
          return s + tx(10, 22, "r = " + num(r) + " cm (a = 4, b = 8)", "ph-ink", "start", 12) +
            tx(10, 276, where, "ph-ink", "start", 12) + tx(10, 298, res, "ph-hl ph-b", "start", 14);
        },
      },
      {
        title: "B(r): solo dentro, e non uniforme",
        ctl: [ctlR],
        text: "Il grafico di B in funzione di r: zero nel buco, poi **μ₀Ni/2πr** fra a e b, poi di nuovo **zero** fuori. Il campo è tutto dentro la ciambella.|Dentro **non è uniforme**: cala come 1/r dal bordo interno a quello esterno (qui da 5 a 2,5 mT). Se la ciambella è sottile, con n = N/2πr spire per metro si ritrova **μ₀ni**, il campo del solenoide. Slide 4.1 p. 177.",
        draw: v => {
          const X = (r: number): number => 40 + r * 26, Y = (b: number): number => 240 - b * 36;
          let s = arrow(40, 240, 345, 240, "ph-mut") + arrow(40, 250, 40, 40, "ph-mut") + tx(342, 258, "r (cm)", "ph-mut", "end", 11) + tx(46, 48, "B (mT)", "ph-mut", "start", 11);
          for (const r of [2, 4, 6, 8]) s += ln(X(r), 236, X(r), 244, "ph-mut") + tx(X(r), 256, String(r), "ph-mut", "middle", 10);
          for (const b of [1, 2, 3, 4, 5]) s += ln(36, Y(b), 44, Y(b), "ph-mut") + tx(32, Y(b) + 4, String(b), "ph-mut", "end", 10);
          s += poly([[X(TA), 240], [X(TA), Y(5)], [X(TB), Y(5)], [X(TB), 240]], "ph-mut ph-fill", true) + tx((X(TA) + X(TB)) / 2, Y(5) - 6, "ciambella", "ph-mut", "middle", 10);
          const curve: Pt[] = [];
          for (let r = TA; r <= TB + 1e-6; r += 0.1) curve.push([X(r), Y(bTor(r))]);
          s += ln(X(0), 240, X(TA), 240, "ph-pos") + poly(curve, "ph-pos") + ln(X(TB), 240, X(11.5), 240, "ph-pos");
          s += tx(X(2), 230, "buco: 0", "ph-pos", "middle", 10) + tx(X(10), 230, "fuori: 0", "ph-pos", "middle", 10);
          s += ln(X(TA), 240, X(TA), Y(5), "ph-ink ph-dash") + ln(X(TB), 240, X(TB), Y(2.5), "ph-ink ph-dash");
          const B = bTor(v.r);
          s += `<circle class="ph-hl" cx="${r1(X(v.r))}" cy="${r1(Y(B))}" r="5" fill="currentColor"/>`;
          return s + tx(10, 276, "r = " + num(v.r) + " cm: " + (B > 0 ? "B = μ₀Ni/2πr = " + num(B) + " mT" : "B = 0"), "ph-hl ph-b", "start", 13) +
            tx(10, 298, "dentro ∝ 1/r · nel buco e fuori zero", "ph-ink", "start", 12);
        },
      },
    ];
  }
  return [
    {
      title: "Solo le correnti concatenate",
      ctl: [ctlP],
      text: "Tre fili perpendicolari al foglio: I₁ e I₂ escono (⊙), I₃ entra (⊗), tutte di intensità I. La circuitazione di B lungo una linea chiusa Γ è **μ₀ per la somma delle correnti concatenate**: quelle che attraversano una superficie che ha Γ come bordo.|Scegli la linea: intorno a I₁ vale +μ₀I; intorno a I₁ e I₃ vale **zero**, perché le due correnti si compensano; intorno a tutti e tre di nuovo +μ₀I. I fili fuori dalla linea **non contano**. Slide 4.1 pp. 115–124.",
      draw: v => {
        const r = ampereSum(Math.round(v.p), v.o > 0 ? 1 : -1);
        return ampereScene(v, false) + tx(10, 276, "concatenate: " + r.inn.map(w => w.name).join(", "), "ph-ink", "start", 12) + tx(10, 298, r.txt, "ph-hl ph-b", "start", 14);
      },
    },
    {
      title: "Il verso di Γ fissa i segni",
      ctl: [ctlP, ctlO],
      text: "Il verso in cui si percorre Γ fissa la normale **n** con la mano destra: dita lungo Γ, pollice lungo n. Γ antiorario (come lo vedi) dà n uscente ⊙; orario dà n entrante ⊗.|Una corrente **concorde con n** conta +I, una opposta −I. Cambia il verso di Γ: tutti i segni si invertono, e la circuitazione cambia segno. Slide 4.1 pp. 115–124.",
      draw: v => {
        const r = ampereSum(Math.round(v.p), v.o > 0 ? 1 : -1);
        return ampereScene(v, false) + tx(10, 276, "concorde con n: +I · opposta: −I", "ph-ink", "start", 12) + tx(10, 298, r.txt, "ph-hl ph-b", "start", 14);
      },
    },
    {
      title: "Circuitazione zero, ma B non è zero",
      ctl: [ctlP, ctlO],
      text: "Le frecce sono il campo B dei **tre** fili sulla linea: non è zero da nessuna parte, anche dove la circuitazione è zero. Il campo delle correnti esterne c'è, ma lungo una linea chiusa il suo contributo **si annulla**.|La figura calcola anche l'integrale numericamente sul campo disegnato, e trova proprio μ₀ per la somma delle correnti concatenate. Circuitazione nulla non vuol dire **né** B = 0 sulla linea **né** nessuna corrente dentro. Slide 4.1 pp. 115–124.",
      draw: v => {
        const k = Math.round(v.p), o = v.o > 0 ? 1 : -1, pts0 = pathPts(k), c = circulation(o > 0 ? pts0 : [...pts0].reverse()), r = ampereSum(k, o);
        return ampereScene(v, true) + tx(10, 276, "circuitazione numerica: " + f2(c) + " μ₀I", "ph-ink ph-b", "start", 12) + tx(10, 298, r.txt, "ph-hl ph-b", "start", 13);
      },
    },
  ];
}

const ampereFig: FigDef = {
  id: "f04Ampere", title: "La legge di Ampère", sub: "Correnti concatenate con il segno; il toroide; il filo spesso",
  vars: [["g", "Caso", [["fili", "tre fili"], ["toroide", "toroide"], ["spesso", "filo spesso"]]]],
  def: { g: "fili" },
  build: ampere,
};

/* ------------------------------------------------------------------ First law of Laplace (§10) */

const BO: Pt = [170, 150];
const ctlI = sw("s", "verso della corrente (±1)");
/** dB at P = O + r(sin φ, cos φ) (math, φ from the current's direction, clockwise): z component of ds × e_r and its size sin θ/r². */
function dB(phi: number, r: number, s: number): { P: Pt; z: number; m: number; th: number } {
  const ex = Math.sin(phi * DEG), ey = Math.cos(phi * DEG), z = -s * ex; // ds = (0, s): ds × e_r = 0·ey − s·ex
  const th = Math.acos(Math.max(-1, Math.min(1, s * ey))) / DEG;
  const on = Math.abs(z) < 1e-9; // P on the line of ds (sin θ = 0 up to rounding)
  return { P: [BO[0] + 22 * r * ex, BO[1] - 22 * r * ey], z: on ? 0 : z, m: on ? 0 : Math.abs(ex) * (2 / r) ** 2, th };
}
/** The element ds on a dashed wire, with the current's arrow. */
const element = (s: number, label = true): string => ln(BO[0], 30, BO[0], 260, "ph-mut ph-dash") + arrow(BO[0], BO[1] + 20 * s, BO[0], BO[1] - 20 * s, "ph-ink ph-thick") +
  (label ? tx(BO[0] - 8, BO[1] + 4, "I ds", "ph-ink ph-b", "end", 12) : "");
const dirTxt = (z: number): string => z < 0 ? "dB entra nel foglio (⊗)" : z > 0 ? "dB esce dal foglio (⊙)" : "P sulla retta di ds: dB = 0";

const biotSavart: FigDef = {
  id: "f04BiotSavart", title: "La prima legge di Laplace", sub: "dB ∝ I ds × e_r / r², verso con la mano destra",
  steps: [
    {
      title: "Un tratto ds e un punto P",
      ctl: [["phi", "posizione di P (°)", 0, 360, 15, 60], ["r", "distanza r", 2, 5, 0.5, 3], ctlI],
      text: "Un tratto ds di filo, orientato come la corrente, dà in P il campo **dB = (μ₀I/4π) ds × e_r / r²**, con e_r il versore da ds a P. dB è **perpendicolare** sia a ds sia a e_r: qui, con ds ed e_r nel foglio, è perpendicolare al foglio.|Verso con la mano destra: con la corrente in su, a destra del filo dB **entra** (⊗), a sinistra **esce** (⊙). Inverti la corrente: il verso si inverte. Il modulo è ∝ sin θ/r²: zero se P è sulla retta di ds. Slide 4.1 pp. 126–134.",
      draw: v => {
        const d = dB(v.phi, v.r, v.s);
        let s = element(v.s) + ln(BO[0], BO[1], d.P[0], d.P[1], "ph-mut ph-dash") + vec(BO[0], BO[1], (d.P[0] - BO[0]) * 0.35, (d.P[1] - BO[1]) * 0.35, "ph-mut");
        // the label of e_r beside its arrow, on the side away from the dashed wire
        const L = Math.hypot(d.P[0] - BO[0], d.P[1] - BO[1]), ux = (d.P[0] - BO[0]) / L, uy = (d.P[1] - BO[1]) / L, side = ux >= 0 ? 1 : -1, off = Math.abs(ux) < 0.2 ? 24 : 14;
        s += tx(BO[0] + 0.3 * L * ux - off * uy * side, BO[1] + 0.3 * L * uy + off * ux * side + 4, "e_r", "ph-mut ph-b", "middle", 12);
        if (d.z) s += dotCross(d.P[0], d.P[1], d.z > 0, "ph-hl", 5 + 9 * Math.min(1, d.m / 1));
        else s += dot(d.P[0], d.P[1], "ph-hl", 3.5);
        s += tx(d.P[0] + 16, d.P[1] - 12, "P", "ph-ink ph-b", "start", 13);
        return s + tx(10, 22, "θ = " + num(d.th) + "° fra ds ed e_r · r = " + num(v.r), "ph-ink", "start", 12) +
          tx(10, 276, dirTxt(d.z), "ph-hl ph-b", "start", 13) + tx(10, 298, "modulo ∝ sin θ / r² = " + g3(d.m / 4), "ph-ink", "start", 12);
      },
    },
    {
      title: "Intorno al tratto: B gira",
      ctl: [ctlI],
      text: "Lo stesso dB in tanti punti intorno a ds, alla stessa distanza: **esce** da una parte, **entra** dall'altra, ed è più intenso a 90° dalla direzione di ds. Sulla retta di ds è zero.|Messi insieme, i dB descrivono campi che **girano intorno** al filo: è l'immagine della mano destra, con il pollice lungo la corrente e le dita che si chiudono come le linee di B. dB **non** punta verso P (come dE) né lungo la corrente. Slide 4.1 pp. 126–134.",
      draw: v => {
        let s = element(v.s, false) + tx(BO[0] + 8, BO[1] + 4, "ds", "ph-ink ph-b", "start", 11);
        for (const r of [2.5, 4.5]) for (let phi = 0; phi < 360; phi += 30) {
          const d = dB(phi, r, v.s);
          s += d.z ? dotCross(d.P[0], d.P[1], d.z > 0, d.z > 0 ? "ph-pos" : "ph-neg", 3 + 9 * Math.min(1, d.m / 0.64)) : dot(d.P[0], d.P[1], "ph-mut", 2.5);
        }
        return s + tx(10, 22, v.s > 0 ? "corrente in su" : "corrente in giù", "ph-ink ph-b", "start", 12) +
          tx(10, 276, v.s > 0 ? "a sinistra ⊙ esce · a destra ⊗ entra" : "a sinistra ⊗ entra · a destra ⊙ esce", "ph-ink ph-b", "start", 12) +
          tx(10, 298, "sulla retta del filo: dB = 0 (sin θ = 0)", "ph-mut", "start", 12);
      },
    },
    {
      title: "Tutto il filo: circonferenze",
      ctl: [ctlI],
      text: "Sommando i dB di tutti i tratti di un filo indefinito si trova **B = μ₀I/2πr**, tangente a circonferenze intorno al filo. Qui il filo è visto di punta: con la corrente verso di te (⊙) le linee girano in senso **antiorario**, con la corrente che si allontana (⊗) in senso orario.|Le circonferenze più lontane sono più rade: B cala come **1/r**, mentre il contributo di un singolo tratto cala come 1/r². Slide 4.1 pp. 126–134 e 152–153.",
      draw: v => {
        const C: Pt = [180, 140], ccw = v.s > 0;
        let s = dotCross(C[0], C[1], ccw, "ph-ink", 10);
        [30, 60, 100].forEach((R, i) => { s += bCircle(C, R, ccw, i ? "ph-mut" : "ph-hl", 4, 0.3 + i * 0.5); });
        const a = 0.3, t = tang(a, ccw), p: Pt = [C[0] + 30 * Math.cos(a), C[1] - 30 * Math.sin(a)];
        s += arrow(p[0], p[1], p[0] + 40 * Math.cos(t), p[1] + 40 * Math.sin(t), "ph-hl ph-thick") + tx(p[0] + 40 * Math.cos(t) + 8, p[1] + 40 * Math.sin(t), "B", "ph-hl ph-b", "start", 13);
        return s + tx(10, 22, ccw ? "corrente verso di te (⊙)" : "corrente che si allontana (⊗)", "ph-ink ph-b", "start", 12) +
          tx(10, 276, ccw ? "B in senso antiorario" : "B in senso orario", "ph-hl ph-b", "start", 13) + tx(10, 298, "B = μ₀I/2πr: cala come 1/r", "ph-ink", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Force between parallel wires (§11) */

const FX1 = 100, FY0 = 40, FY1 = 230;
const fx2 = (r: number): number => FX1 + 30 + 95 * r;
/** A vertical wire at x with the current going up (d = +1) or down. */
function vWire(x: number, d: number, name: string, I: number, dy = 0): string {
  return ln(x, FY0, x, FY1, "ph-ink") + head(x, d > 0 ? 70 : 90, d > 0 ? -Math.PI / 2 : Math.PI / 2, 10, "ph-ink") + head(x, d > 0 ? 200 : 220, d > 0 ? -Math.PI / 2 : Math.PI / 2, 10, "ph-ink") +
    tx(x, FY0 - 8 - dy, name + " = " + num(I) + " A", "ph-ink ph-b", "middle", 11);
}
const ctlFili: FigCtl[] = [["I1", "I₁ (A)", 1, 10, 1, 1], ["I2", "I₂ (A)", 1, 10, 1, 1], sw("d2", "verso di I₂ (±1)"), ["r", "distanza r (m)", 0.1, 2, 0.1, 1]];

const filiParalleli: FigDef = {
  id: "f04FiliParalleli", title: "Forza fra due fili paralleli", sub: "Concordi si attraggono, discordi si respingono",
  steps: [
    {
      title: "Il campo del filo 1 sul filo 2",
      ctl: [sw("d1", "verso di I₁ (±1)"), ["I1", "I₁ (A)", 1, 10, 1, 1], ["r", "distanza r (m)", 0.1, 2, 0.1, 1]],
      text: "Due fili paralleli indefiniti a distanza r. Il filo 1 crea intorno a sé il campo **B₁ = μ₀I₁/2πr**: con la corrente in su, a destra del filo **entra** nel foglio (⊗), a sinistra esce (⊙). Nel punto del filo 2, B₁ è perpendicolare al filo.|Cambia il verso di I₁: B₁ si inverte. Slide 4.1 pp. 148–149 (MNV 8.3).",
      draw: v => {
        const x2 = fx2(v.r), into = v.d1 > 0;
        let s = vWire(FX1, v.d1, "I₁", v.I1) + ln(x2, FY0, x2, FY1, "ph-mut ph-dash") + tx(x2, FY0 - 8 - (x2 - FX1 < 70 ? 16 : 0), "filo 2", "ph-mut", "middle", 11);
        for (const y of [80, 135, 190]) s += dotCross(FX1 - 26, y, into, "ph-mut", 6) + dotCross(x2, y, !into, "ph-hl", 8);
        s += tx(x2 + 14, 112, "B₁", "ph-hl ph-b", "start", 13);
        return s + tx(10, 268, "B₁ = μ₀I₁/2πr = " + sciX(2e-7 * v.I1 / v.r) + " T", "ph-hl ph-b", "start", 13) +
          tx(10, 290, "sul filo 2: B₁ " + (into ? "entra (⊗)" : "esce (⊙)"), "ph-ink", "start", 12);
      },
    },
    {
      title: "La forza: F/L = μ₀I₁I₂/2πr",
      ctl: ctlFili,
      text: "Sul filo 2 agisce la forza di Laplace **F = I₂ L × B₁**: per unità di lunghezza **F/L = μ₀I₁I₂/2πr**. Sul filo 1 la forza è **uguale e opposta**, anche se I₁ ≠ I₂.|Correnti **concordi** si **attraggono**, correnti **discordi** si **respingono**. Con 1 A, 1 A e 1 m la forza è 2 × 10⁻⁷ N per metro: è la definizione dell'ampere del 1960, che fissa μ₀ = 4π × 10⁻⁷ H/m. Slide 4.1 pp. 148–151 (MNV 8.3).",
      draw: v => {
        const x2 = fx2(v.r), d1 = v.d1 > 0 ? 1 : -1, d2 = v.d2 > 0 ? 1 : -1, att = d1 * d2 > 0;
        const L = att ? Math.min(44, (x2 - FX1) / 2 - 8) : 44, dir1 = att ? 1 : -1; // force on wire 1: to the right when they attract
        // close wires: the second label one line higher, so the two do not overlap
        let s = vWire(FX1, d1, "I₁", v.I1) + vWire(x2, d2, "I₂", v.I2, x2 - FX1 < 70 ? 16 : 0);
        s += `<g data-f="1">` + arrow(FX1 + 5 * dir1, 135, FX1 + (5 + L) * dir1, 135, "ph-hl ph-thick") + `</g>`;
        s += `<g data-f="2">` + arrow(x2 - 5 * dir1, 135, x2 - (5 + L) * dir1, 135, "ph-hl ph-thick") + `</g>`;
        s += tx(FX1 + (8 + L / 2) * dir1, 125, "F₂₁", "ph-hl ph-b", "middle", 11) + tx(x2 - (8 + L / 2) * dir1, 160, "F₁₂", "ph-hl ph-b", "middle", 11);
        return s + tx(10, 266, "F/L = μ₀I₁I₂/2πr = " + sciX(2e-7 * v.I1 * v.I2 / v.r) + " N/m", "ph-hl ph-b", "start", 13) +
          tx(10, 288, att ? "correnti concordi: si attraggono" : "correnti discordi: si respingono", "ph-ink ph-b", "start", 13) +
          tx(10, 306, "F₁₂ = −F₂₁ (azione e reazione) · r = " + num(v.r) + " m", "ph-mut", "start", 11);
      },
    },
    {
      title: "Al contrario delle cariche",
      text: "Attenzione al confronto con l'elettrostatica: **cariche** dello stesso segno si **respingono**, **correnti** nello stesso verso si **attraggono**.|E la forza fra i fili è **magnetica**: i fili sono neutri (sezione 5). Fra fili **perpendicolari** la forza è nulla, fra fili paralleli è massima. Slide 4.1 pp. 148–151.",
      draw: () => {
        const box = (x0: number): string => poly([[x0, 40], [x0 + 168, 40], [x0 + 168, 236], [x0, 236]], "ph-mut", true);
        let s = box(6) + box(186);
        for (const x of [60, 124]) s += ln(x, 70, x, 210, "ph-ink") + head(x, 90, -Math.PI / 2, 10, "ph-ink") + head(x, 190, -Math.PI / 2, 10, "ph-ink");
        s += arrow(66, 140, 86, 140, "ph-hl ph-thick") + arrow(118, 140, 98, 140, "ph-hl ph-thick");
        s += charge(240, 140, 1) + charge(300, 140, 1) + arrow(224, 140, 202, 140, "ph-hl ph-thick") + arrow(316, 140, 338, 140, "ph-hl ph-thick");
        return s + tx(90, 58, "correnti concordi", "ph-ink ph-b", "middle", 11) + tx(276, 58, "cariche uguali", "ph-ink ph-b", "middle", 11) +
          tx(90, 258, "si attraggono", "ph-hl ph-b", "middle", 13) + tx(276, 258, "si respingono", "ph-hl ph-b", "middle", 13) +
          tx(180, 296, "fili perpendicolari: forza nulla", "ph-mut", "middle", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Loop on its axis (§12) */

const LX = 80, LY = 150, LR = 85, LS = 55; // loop centre, radius on screen, px per R along the axis
const bAx = (u: number): number => (1 + u * u) ** -1.5; // B(z)/B(0), u = z/R
const ctlU: FigCtl = ["u", "distanza z/R", 0, 4.5, 0.25, 1];

const spiraAsse: FigDef = {
  id: "f04SpiraAsse", title: "La spira circolare sull'asse", sub: "Esatto e dipolo: lontano B ∝ 1/z³",
  steps: [
    {
      title: "Due tratti opposti: resta B lungo l'asse",
      ctl: [ctlU],
      text: "Una spira di raggio R vista di sbieco, con l'asse z orizzontale. Ogni tratto dà in P un **dB** perpendicolare alla congiungente; per due tratti **opposti** (in alto e in basso) le componenti trasverse si **annullano** e restano solo quelle lungo l'asse.|Sommando su tutta la spira: **B = μ₀IR²/2(z² + R²)^(3/2)**, lungo l'asse, nel verso di μ (mano destra). Al centro, z = 0, vale μ₀I/2R. Slide 4.1 pp. 158–162.",
      draw: v => {
        const P: Pt = [LX + LS * v.u, LY], T: Pt = [LX, LY - LR], D: Pt = [LX, LY + LR];
        let s = ln(14, LY, 346, LY, "ph-mut ph-dash") + tx(346, LY - 6, "z", "ph-mut ph-b", "end") + ell(LX, LY, 22, LR, "ph-ink");
        s += head(LX - 22, LY - 4, -Math.PI / 2, 9, "ph-ink") + head(LX + 22, LY + 4, Math.PI / 2, 9, "ph-ink");
        s += dotCross(T[0], T[1], true, "ph-pos", 7) + dotCross(D[0], D[1], false, "ph-neg", 7);
        s += ln(T[0], T[1], P[0], P[1], "ph-mut ph-dash") + ln(D[0], D[1], P[0], P[1], "ph-mut ph-dash");
        // dB = ẑ × e_r for the top element (current out of the page), −ẑ × e_r for the bottom one (math axes, y up)
        const r = Math.hypot(P[0] - T[0], P[1] - T[1]), L = 70 * (LR / r) ** 2;
        const eT: Pt = [(P[0] - T[0]) / r, -(P[1] - T[1]) / r], eD: Pt = [(P[0] - D[0]) / r, -(P[1] - D[1]) / r];
        const bT: Pt = [-eT[1] * L, eT[0] * L], bD: Pt = [eD[1] * L, -eD[0] * L];
        s += vec(P[0], P[1], bT[0], -bT[1], "ph-pos") + vec(P[0], P[1], bD[0], -bD[1], "ph-neg") + vec(P[0], P[1], bT[0] + bD[0], 0, "ph-hl ph-thick");
        s += tx(P[0] + bT[0] + 4, P[1] - bT[1] - 4, "dB", "ph-pos ph-b", "start", 11) + tx(P[0] + bD[0] + 4, P[1] - bD[1] + 12, "dB", "ph-neg ph-b", "start", 11);
        s += dot(P[0], P[1], "ph-ink", 3.5) + tx(P[0] - 4, P[1] + 18, "P", "ph-ink ph-b", "end", 13) + tx(LX, LY + LR + 22, "R", "ph-mut", "middle", 11);
        return s + tx(10, 22, "μ verso destra · z = " + num(v.u) + " R", "ph-ink", "start", 12) +
          tx(10, 284, "trasverse: si annullano · assiali: si sommano", "ph-ink", "start", 12) + tx(10, 304, "B = " + f2(bAx(v.u)) + " μ₀I/2R", "ph-hl ph-b", "start", 13);
      },
    },
    {
      title: "Esatto e dipolo",
      ctl: [ctlU],
      text: "In nero B(z) esatto, in rapporto al valore al centro: **(1 + z²/R²)^(−3/2)**. Tratteggiata l'approssimazione di **dipolo** per z ≫ R: **B ≃ (μ₀/4π) 2μ/z³**, con μ = IπR², cioè (R/z)³ in queste unità.|Vicino alla spira il dipolo sbaglia molto (al centro andrebbe all'infinito); a z = 3R il valore esatto è ancora il 15% sotto quello di dipolo, poi le due curve coincidono. Lontano la spira è un **dipolo magnetico**. Slide 4.1 pp. 158–162.",
      draw: v => {
        const X = (u: number): number => 40 + u * 64, Y = (b: number): number => 236 - b * 180;
        let s = arrow(40, 236, 344, 236, "ph-mut") + arrow(40, 246, 40, 24, "ph-mut") + tx(342, 254, "z/R", "ph-mut", "end", 11) + tx(46, 32, "B / (μ₀I/2R)", "ph-mut", "start", 11);
        for (const u of [1, 2, 3, 4]) s += ln(X(u), 232, X(u), 240, "ph-mut") + tx(X(u), 252, String(u), "ph-mut", "middle", 10);
        s += ln(36, Y(1), 44, Y(1), "ph-mut") + tx(32, Y(1) + 4, "1", "ph-mut", "end", 10);
        const ex: Pt[] = [], dp: Pt[] = [];
        for (let u = 0; u <= 4.5001; u += 0.05) { ex.push([X(u), Y(bAx(u))]); if (u ** -3 <= 1.15) dp.push([X(u), Y(u ** -3)]); }
        s += poly(dp, "ph-pos ph-dash") + poly(ex, "ph-ink") + tx(X(1.25), Y(0.75), "dipolo (R/z)³", "ph-pos", "start", 11) + tx(X(0.25), Y(0.8), "esatto", "ph-ink", "start", 11);
        const b = bAx(v.u);
        s += ln(X(v.u), 236, X(v.u), Y(b), "ph-hl ph-dash") + `<circle class="ph-hl" cx="${r1(X(v.u))}" cy="${r1(Y(b))}" r="5" fill="currentColor"/>`;
        if (v.u > 0.01) return s + tx(10, 270, "z = " + num(v.u) + " R: esatto " + g3(b) + " · dipolo " + g3(v.u ** -3), "ph-hl ph-b", "start", 12) +
          tx(10, 292, "esatto / dipolo = " + f2(b * v.u ** 3), "ph-ink", "start", 12);
        return s + tx(10, 270, "z = 0: B = μ₀I/2R (il massimo)", "ph-hl ph-b", "start", 13) + tx(10, 292, "il dipolo qui andrebbe all'infinito", "ph-ink", "start", 12);
      },
    },
    {
      title: "Lontano: 1/z³, non 1/z²",
      ctl: [["u", "distanza z/R", 0.25, 5, 0.25, 3]],
      text: "Scala logaritmica su tutti e due gli assi: una legge di potenza diventa una retta. Lontano dalla spira B segue la retta di pendenza **−3**, quella del dipolo, non quella di pendenza −2 (tratteggiata, 1/z²).|Il test: **raddoppia z** e guarda di quanto cala B. Lontano il rapporto tende a **2³ = 8**, non a 4. Vicino alla spira cala molto meno. Slide 4.1 pp. 158–162.",
      draw: v => {
        const X = (u: number): number => 40 + (Math.log10(u) + 1) * 145, Y = (b: number): number => 30 - Math.log10(b) * 64;
        let s = arrow(40, 230, 344, 230, "ph-mut") + arrow(40, 240, 40, 20, "ph-mut") + tx(262, 248, "z/R (log)", "ph-mut", "middle", 11) + tx(46, 18, "B (log)", "ph-mut", "start", 11);
        for (const u of [0.1, 1, 10]) s += ln(X(u), 226, X(u), 234, "ph-mut") + tx(X(u) + (u < 1 ? 4 : 0), 246, num(u), "ph-mut", u < 1 ? "start" : "middle", 10);
        const ex: Pt[] = [];
        for (let l = -1; l <= 1.0001; l += 0.02) ex.push([X(10 ** l), Y(bAx(10 ** l))]);
        s += poly([[X(1), Y(1)], [X(10), Y(0.01)]], "ph-mut ph-dash") + poly([[X(1), Y(1)], [X(10), Y(0.001)]], "ph-pos ph-dash") + poly(ex, "ph-ink");
        // legend under the flat part of the curve, away from the lines
        s += tx(56, 150, "tratteggiate:", "ph-mut", "start", 11) + tx(56, 166, "1/z² (pendenza −2)", "ph-mut", "start", 11) + tx(56, 182, "dipolo 1/z³ (pendenza −3)", "ph-pos", "start", 11);
        const a = bAx(v.u), b = bAx(2 * v.u);
        for (const [u, B, l] of [[v.u, a, "z"], [2 * v.u, b, "2z"]] as [number, number, string][]) s += `<circle class="ph-hl" cx="${r1(X(u))}" cy="${r1(Y(B))}" r="5" fill="currentColor"/>` + tx(X(u) + 7, Y(B) - 7, l, "ph-hl ph-b", "start", 12);
        return s + tx(10, 272, "B(z)/B(2z) = " + f2(a / b), "ph-hl ph-b", "start", 14) + tx(10, 294, "dipolo: 2³ = 8 · con 1/z² sarebbe 4", "ph-ink", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Finite solenoid (§12) */

/** Complete elliptic integrals K(m), E(m), m = k², by the arithmetic-geometric mean. */
function ellKE(m: number): [number, number] {
  let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), sum = m / 2, p = 1;
  for (let i = 0; i < 20 && Math.abs(c) > 1e-12; i++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; sum += p / 2 * c * c; }
  const K = Math.PI / (2 * a);
  return [K, K * (1 - sum)];
}
/** Field of a loop of radius a at axial position z0 at (z, ρ ≥ 0), in units μ₀I/2π: [Bz, Bρ]. */
function loopField(a: number, z0: number, z: number, rho: number): Pt {
  const dz = z - z0, Q = (a + rho) ** 2 + dz * dz, D = (a - rho) ** 2 + dz * dz, [K, E] = ellKE(4 * a * rho / Q), sq = Math.sqrt(Q);
  const bz = (K + (a * a - rho * rho - dz * dz) / D * E) / sq;
  const br = rho > 1e-9 ? dz / (rho * sq) * (-K + (a * a + rho * rho + dz * dz) / D * E) : 0;
  return [bz, br];
}
const NSOL = 24;
/** Field of the solenoid (length 1, radius R) at (z, ρ) with ρ signed. */
function solField(R: number, z: number, rho: number): Pt {
  let bz = 0, br = 0;
  for (let k = 0; k < NSOL; k++) { const [a, b] = loopField(R, -0.5 + (k + 0.5) / NSOL, z, Math.abs(rho)); bz += a; br += b; }
  return [bz, rho < 0 ? -br : br];
}
/** On the axis, in units of μ₀nI: B = ½[(ℓ+2x)/√((ℓ+2x)²+4R²) + (ℓ−2x)/√((ℓ−2x)²+4R²)] with ℓ = 1. */
const bSol = (R: number, x: number): number => ((1 + 2 * x) / Math.hypot(1 + 2 * x, 2 * R) + (1 - 2 * x) / Math.hypot(1 - 2 * x, 2 * R)) / 2;
const SCX = 180, SCY = 135, SPX = 180;
function solLines(R: number): string {
  const toS = (z: number, r: number): Pt => [SCX + z * SPX, SCY - r * SPX], h = 0.012;
  /** Field line from (0, r0) along B (dir = 1) or against it (−1), until it leaves the box or closes on itself. */
  const trace = (r0: number, dir: number): { pts: Pt[]; closed: boolean } => {
    let z = 0, r = r0;
    const pts: Pt[] = [toS(z, r)];
    for (let k = 0; k < 1400; k++) {
      const [a, b] = solField(R, z, r), m = Math.hypot(a, b);
      if (!m) break;
      const zm = z + dir * h / 2 * a / m, rm = r + dir * h / 2 * b / m, [c, d] = solField(R, zm, rm), n = Math.hypot(c, d);
      if (!n) break;
      z += dir * h * c / n; r += dir * h * d / n;
      const p = toS(z, r); pts.push(p);
      if (p[0] < 4 || p[0] > 356 || p[1] < 6 || p[1] > 252) break;
      if (k > 40 && Math.abs(z) < h && Math.abs(r - r0) < 2 * h) return { pts, closed: true };
    }
    return { pts, closed: false };
  };
  let s = "";
  [0.15, 0.4, 0.65, 0.88].forEach((f, fi) => { for (const sg of [1, -1]) {
    const fw = trace(sg * f * R, 1), back = fw.closed ? [] : trace(sg * f * R, -1).pts.slice(1).reverse(), pts = [...back, ...fw.pts], k0 = back.length;
    // inner arrows staggered along the axis, so they do not pile up on a thin solenoid
    const ka = Math.min(pts.length - 1, k0 + 3 + 9 * fi);
    s += poly(pts, "ph-mut") + head(pts[ka][0], pts[ka][1], 0, 7, "ph-mut");
    // an arrow on the outside part too (the point farthest from the axis)
    let kmax = 0;
    pts.forEach((p, k) => { if (Math.abs(p[1] - SCY) > Math.abs(pts[kmax][1] - SCY)) kmax = k; });
    if (kmax > 2 && Math.abs(pts[kmax][1] - SCY) > R * SPX + 8 && pts[kmax][1] > 10 && pts[kmax][1] < 248) s += tipOf(pts, kmax, "ph-mut");
  } });
  for (let k = 0; k < NSOL; k++) { const z = -0.5 + (k + 0.5) / NSOL, [x, yt] = toS(z, R), yb = toS(z, -R)[1]; s += dotCross(x, yt, true, "ph-pos", 3.2) + dotCross(x, yb, false, "ph-neg", 3.2); }
  return s + ln(SCX - SPX * 0.62, SCY, SCX + SPX * 0.62, SCY, "ph-mut ph-dash");
}
const RLS = [0.1, 0.2, 0.5];
const ctlRL: FigCtl = ["rl", "R/ℓ", 0.1, 0.5, 0.1, 0.2];

const solenoide: FigDef = {
  id: "f04Solenoide", title: "Il solenoide finito", sub: "B sull'asse, centro ed estremi, linee come un magnete",
  steps: [
    {
      title: "Le linee: un magnete a barra",
      ctl: [ctlRL],
      text: "Un solenoide di lunghezza ℓ e raggio R visto in sezione: in alto le spire con la corrente uscente (⊙), in basso entrante (⊗). La mano destra dà B **verso destra** dentro il solenoide.|Dentro le linee sono quasi parallele: il campo è quasi **uniforme**. Escono da un estremo, girano fuori e rientrano dall'altro, come quelle di un **magnete a barra** (N a destra, S a sinistra); fuori sono rade, il campo è debole. Aumenta R/ℓ: il solenoide corto è meno uniforme. Slide 4.1 pp. 163–176.",
      draw: v => solLines(v.rl) + tx(SCX + SPX * 0.5 + 10, SCY + 22, "N", "ph-ink ph-b", "start", 13) + tx(SCX - SPX * 0.5 - 10, SCY + 22, "S", "ph-ink ph-b", "end", 13) +
        tx(10, 22, "R/ℓ = " + num(v.rl), "ph-ink ph-b", "start", 12) + tx(10, 280, v.rl < 0.25 ? "dentro: quasi uniforme, verso destra" : "dentro: verso destra, poco uniforme (corto)", "ph-ink", "start", 12) +
        tx(10, 300, "fuori: linee chiuse, come un magnete a barra", "ph-mut", "start", 12),
    },
    {
      title: "B sull'asse: all'estremo la metà",
      ctl: [ctlRL, ["x", "punto P, x/ℓ", 0, 1, 0.05, 0.5]],
      text: "Il campo sull'asse in rapporto a **μ₀nI**, con n spire per metro: **B = (μ₀nI/2)(cos φ₁ − cos φ₂)**. Al centro vale μ₀nI ℓ/√(ℓ² + 4R²), quasi μ₀nI se il solenoide è lungo.|All'estremo, x = ℓ/2, tutto il solenoide sta da una parte sola, come metà di un solenoide indefinito: il campo è **circa la metà**, (μ₀nI/2) ℓ/√(ℓ² + R²). Fuori cala in fretta. Sposta P e cambia R/ℓ. Slide 4.1 pp. 170–176.",
      draw: v => {
        const X = (x: number): number => 180 + 140 * x, Y = (b: number): number => 236 - 180 * b, R = v.rl;
        let s = poly([[X(-0.5), 236], [X(0.5), 236], [X(0.5), Y(1.05)], [X(-0.5), Y(1.05)]], "ph-mut ph-fill", true) + tx(X(-0.5) + 4, 228, "solenoide", "ph-mut", "start", 10);
        s += arrow(36, 236, 346, 236, "ph-mut") + arrow(180, 246, 180, 24, "ph-mut") + tx(344, 254, "x/ℓ", "ph-mut", "end", 11) + tx(186, 32, "B / μ₀nI", "ph-mut", "start", 11);
        for (const x of [-1, -0.5, 0.5, 1]) s += ln(X(x), 232, X(x), 240, "ph-mut") + tx(X(x), 252, num(x), "ph-mut", "middle", 10);
        s += ln(176, Y(1), 184, Y(1), "ph-mut") + tx(172, Y(1) + 4, "1", "ph-mut", "end", 10) + ln(176, Y(0.5), 184, Y(0.5), "ph-mut") + tx(172, Y(0.5) + 4, "0,5", "ph-mut", "end", 10);
        const c: Pt[] = [];
        for (let x = -1; x <= 1.0001; x += 0.01) c.push([X(x), Y(bSol(R, x))]);
        s += poly(c, "ph-ink");
        const b = bSol(R, v.x);
        s += ln(X(v.x), 236, X(v.x), Y(b), "ph-hl ph-dash") + `<circle class="ph-hl" cx="${r1(X(v.x))}" cy="${r1(Y(b))}" r="5" fill="currentColor"/>`;
        return s + tx(10, 22, "R/ℓ = " + num(R), "ph-ink ph-b", "start", 12) +
          tx(10, 274, "in x = " + num(v.x) + " ℓ: B = " + f2(b) + " μ₀nI", "ph-hl ph-b", "start", 13) +
          tx(10, 296, "centro: " + f2(bSol(R, 0)) + " μ₀nI · estremo: " + f2(bSol(R, 0.5)) + " μ₀nI", "ph-ink", "start", 12);
      },
    },
    {
      title: "Lungo o corto",
      text: "Tre solenoidi con R/ℓ = 0,1, 0,2 e 0,5. Più il solenoide è **lungo** (R/ℓ piccolo), più il campo dentro è **uniforme** e vicino a μ₀nI, e più bruscamente cala agli estremi.|All'estremo il campo è circa **μ₀nI/2** (0,45–0,50): per un solenoide **lungo** è la metà di quello al centro, per uno **corto** sono più piccoli tutti e due e il rapporto è più di 1/2. Per ℓ → ∞ si ritrova **B = μ₀nI** dentro e zero fuori, come con Ampère. Slide 4.1 pp. 163–176.",
      draw: () => {
        const X = (x: number): number => 180 + 140 * x, Y = (b: number): number => 210 - 160 * b;
        let s = arrow(36, 210, 346, 210, "ph-mut") + arrow(180, 218, 180, 24, "ph-mut") + tx(344, 226, "x/ℓ", "ph-mut", "end", 11) + tx(186, 32, "B / μ₀nI", "ph-mut", "start", 11);
        for (const x of [-0.5, 0.5]) s += ln(X(x), 214, X(x), 50, "ph-mut ph-dash") + tx(X(x), 224, num(x), "ph-mut", "middle", 10);
        s += ln(176, Y(1), 184, Y(1), "ph-mut") + tx(172, Y(1) + 4, "1", "ph-mut", "end", 10);
        const cls = ["ph-hl", "ph-ink", "ph-pos"];
        RLS.forEach((R, i) => {
          const c: Pt[] = [];
          for (let x = -1; x <= 1.0001; x += 0.01) c.push([X(x), Y(bSol(R, x))]);
          s += poly(c, cls[i]) + tx(10, 248 + 20 * i, "R/ℓ = " + num(R) + ": centro " + f2(bSol(R, 0)) + " · estremo " + f2(bSol(R, 0.5)), cls[i] + " ph-b", "start", 12);
        });
        return s;
      },
    },
  ],
};

export const F04B: Record<string, FigDef> = {
  f04Barretta: barretta, f04Ampere: ampereFig, f04BiotSavart: biotSavart, f04FiliParalleli: filiParalleli, f04SpiraAsse: spiraAsse, f04Solenoide: solenoide,
};
