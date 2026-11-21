// Fisica 2, chapter f02 Richiami di calcolo vettoriale: scalar and vector product (§1), gradient and level lines (§3),
// the paddle wheel in the four fields of slide 2 pp. 16–20 (§4), the divergence on a cube (§6), Stokes on a square and
// on a surface made of squares (§7), and the line integral along two paths (§8).
// Drawings follow slides 2 (pages cited in the captions) and the conventions of the chapter text.
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep } from "./types";
import { arrow, circ, dotCross, head, ln, poly, tx } from "./phys";
import { num, vec } from "./f03a";

type Pt = [number, number];
type V3 = [number, number, number];
const DEG = Math.PI / 180;
const r1 = (x: number): number => Math.round(x * 10) / 10;
/** Up to three decimals with an Italian comma and a real minus sign (sums of multiples of 1/8 stay exact). */
const n3 = (x: number): string => String(Math.abs(x) < 5e-4 ? 0 : Math.round(x * 1000) / 1000).replace(".", ",").replace("-", "−");
/** A point or a 2D vector; «;» separates the components, because «,» is the decimal comma. */
const pair = (a: number, b: number): string => "(" + num(a) + "; " + num(b) + ")";
/** a + b written with the sign of b: «3 + 4», «3 − 1». */
const plus = (f: (x: number) => string, xs: number[]): string =>
  xs.map((x, i) => i === 0 ? f(x) : (x < 0 && f(x) !== "0" ? " − " + f(-x) : " + " + f(x))).join("");
/** Arc of radius r around (cx,cy) from angle a0 to a1 (radians, anticlockwise, y up), with an arrowhead at a1. */
function arcArrow(cx: number, cy: number, r: number, a0: number, a1: number, cls: string, tip = true): string {
  if (Math.abs(a1 - a0) < 1e-6) return "";
  const n = 24, pts: Pt[] = [];
  for (let k = 0; k <= n; k++) { const t = a0 + (a1 - a0) * k / n; pts.push([cx + r * Math.cos(t), cy - r * Math.sin(t)]); }
  const s = Math.sign(a1 - a0);
  return poly(pts, cls) + (tip ? head(pts[n][0], pts[n][1], Math.atan2(-Math.cos(a1) * s, -Math.sin(a1) * s), 8, cls.split(" ")[0]) : "");
}
/** Field arrows on a grid (screen y down), centred on each point; f in units with y up, k px per unit of field. */
function grid(o: Pt, u: number, f: (x: number, y: number) => Pt, k: number, skip: (x: number, y: number) => boolean, step = 30, cap = 22): string {
  let s = "";
  for (let X = 15; X <= 345; X += step) for (let Y = 14; Y <= 240; Y += step) {
    const x = (X - o[0]) / u, y = (o[1] - Y) / u;
    if (skip(x, y)) continue;
    const [vx, vy] = f(x, y), e = Math.hypot(vx, vy);
    if (!e || !isFinite(e)) continue;
    const L = Math.min(cap, k * e);
    if (L < 4) continue;
    s += arrow(X - vx / e * L / 2, Y + vy / e * L / 2, X + vx / e * L / 2, Y - vy / e * L / 2, "ph-mut");
  }
  return s;
}
/** Line integral of f along the polyline (midpoint rule, exact for the linear fields used here). */
function lineInt(f: (x: number, y: number) => Pt, pts: Pt[], n = 200): number {
  let s = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], dx = (pts[i + 1][0] - x0) / n, dy = (pts[i + 1][1] - y0) / n;
    for (let k = 0; k < n; k++) { const [cx, cy] = f(x0 + (k + .5) * dx, y0 + (k + .5) * dy); s += cx * dx + cy * dy; }
  }
  return s;
}
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;

/* ------------------------------------------------------------------ Scalar and vector product (§1, slide 2 pp. 1–3) */

const PO: Pt = [130, 182], PU = 100;
const ctlTh: FigCtl = ["th", "angolo θ fra a e b (gradi)", 0, 180, 15, 60];
const thLine = (th: number): string => tx(10, 266, "θ = " + th + "°, |a| = |b| = 1", "ph-ink", "start", 12);

function prodotti(o: SceneOpt): FigStep[] {
  const ba = o.o === "ba", first = ba ? "b" : "a", second = ba ? "a" : "b", name = first + " × " + second;
  const bTip = (th: number): Pt => [PO[0] + PU * Math.cos(th * DEG), PO[1] - PU * Math.sin(th * DEG)];
  /** a along +x, b at the angle θ (anticlockwise), with the arc of θ. */
  const base = (th: number): string => {
    const [bx, by] = bTip(th);
    return (th > 0 ? arcArrow(PO[0], PO[1], 26, 0, th * DEG, "ph-mut", false) + tx(PO[0] + 38 * Math.cos(th * DEG / 2), PO[1] - 38 * Math.sin(th * DEG / 2) + 4, "θ", "ph-mut", "middle", 12) : "") +
      arrow(PO[0], PO[1], PO[0] + PU, PO[1], "ph-ink ph-thick") + tx(PO[0] + PU, PO[1] + 20, "a", "ph-ink ph-b", "middle", 14) +
      arrow(PO[0], PO[1], bx, by, "ph-neg ph-thick") + tx(bx + 14 * Math.cos(th * DEG), by - 14 * Math.sin(th * DEG) + 5, "b", "ph-neg ph-b", "middle", 14) + dot(PO[0], PO[1]);
  };
  return [
    {
      title: "Il prodotto scalare",
      ctl: [ctlTh],
      text: "Il vettore **a** è fisso, **b** forma con a l'angolo **θ**. Il prodotto scalare **a · b = ab cos θ** è un **numero**: con a e b lunghi 1 vale cos θ.|La freccia gialla è la **proiezione** di b lungo a. Oltre 90° il prodotto scalare è negativo e la proiezione punta nel verso opposto ad a; a 90° è zero. Slide 2 pp. 1–3.",
      draw: v => {
        const c = Math.cos(v.th * DEG), [bx, by] = bTip(v.th), zero = Math.abs(c) < 0.005;
        return ln(PO[0] - PU, PO[1], PO[0] - 4, PO[1], "ph-mut ph-dash") + base(v.th) + ln(bx, by, bx, PO[1], "ph-mut ph-dash") +
          vec(PO[0], PO[1] + 9, PU * c, 0, "ph-hl ph-thick") + (zero ? "" : tx(PO[0] + PU * c / 2, PO[1] + 26, "p", "ph-hl ph-b", "middle", 13)) +
          thLine(v.th) +
          tx(10, 286, "a · b = " + num(c) + (zero ? " (a ⊥ b)" : " (= ab cos θ)"), "ph-hl ph-b", "start", 14) +
          tx(10, 304, zero ? "proiezione di b su a: nulla" : "proiezione di b su a: " + num(c) + (c < 0 ? ", verso opposto ad a" : ", nel verso di a"), "ph-mut", "start", 11);
      },
    },
    {
      title: "Il prodotto vettoriale: l'area",
      ctl: [ctlTh],
      text: "Il modulo del prodotto vettoriale è **ab sin θ**: l'**area** del parallelogramma di lati a e b (in giallo).|Con a e b paralleli (θ = 0° o 180°) l'area è zero e il prodotto vettoriale è nullo; il modulo è massimo a 90°. Slide 2 pp. 1–3.",
      draw: v => {
        const s = Math.sin(v.th * DEG), [bx, by] = bTip(v.th), A: Pt = [PO[0] + PU, PO[1]], zero = Math.abs(s) < 0.005;
        return poly([PO, A, [A[0] + bx - PO[0], by], [bx, by]], "ph-hl ph-fill", true) + poly([A, [A[0] + bx - PO[0], by], [bx, by]], "ph-hl ph-dash") +
          base(v.th) + (s > 0.3 ? tx(PO[0] + (PU + bx - PO[0]) / 2, (PO[1] + by) / 2 + 4, "area", "ph-ink", "middle", 12) : "") +
          thLine(v.th) +
          tx(10, 286, zero ? name + " = 0 (paralleli: area nulla)" : "|" + name + "| = " + num(s) + " (= ab sin θ)", "ph-hl ph-b", "start", 14) +
          tx(10, 304, "area del parallelogramma di lati a e b", "ph-mut", "start", 11);
      },
    },
    {
      title: "Il verso: la mano destra",
      ctl: [ctlTh],
      text: "Il prodotto vettoriale è **perpendicolare** al foglio, che contiene a e b. Il verso segue la **regola della mano destra**: le dita girano dal primo fattore al secondo, il pollice dà il verso. Con l'asse z verso di te, **a × b** esce dal foglio.|Scambia i fattori in alto: **b × a = −a × b** entra nel foglio. Il prodotto scalare invece non cambia, a · b = b · a. Slide 2 pp. 1–3.",
      draw: v => {
        const s = Math.sin(v.th * DEG), c = Math.cos(v.th * DEG), zero = Math.abs(s) < 0.005, out = !ba;
        const turn = zero ? "" : ba ? arcArrow(PO[0], PO[1], 46, v.th * DEG, 0, "ph-hl ph-thick") : arcArrow(PO[0], PO[1], 46, 0, v.th * DEG, "ph-hl ph-thick");
        return base(v.th) + turn +
          (zero ? "" : dotCross(300, 64, out, "ph-hl", 14) + tx(300, 98, name, "ph-hl ph-b", "middle", 13) + tx(300, 114, out ? "uscente" : "entrante", "ph-hl", "middle", 11)) +
          tx(10, 266, zero ? name + " = 0: nessun verso" : name + (out ? " uscente dal foglio (⊙)" : " entrante nel foglio (⊗)"), "ph-hl ph-b", "start", 13) +
          tx(10, 286, zero ? "a e b paralleli" : "da " + first + " verso " + second + ": senso " + (ba ? "orario" : "antiorario"), "ph-ink", "start", 12) +
          tx(10, 304, "a · b = " + num(c) + " = b · a: lo scambio non lo cambia", "ph-mut", "start", 11);
      },
    },
  ];
}
const prodottiFig: FigDef = {
  id: "f02Prodotti", title: "Prodotto scalare e vettoriale", sub: "a · b = ab cos θ, un numero; a × b perpendicolare, di modulo ab sin θ",
  vars: [["o", "Ordine", [["ab", "a × b"], ["ba", "b × a"]]]],
  def: { o: "ab" },
  build: prodotti,
};

/* ------------------------------------------------------------------ Gradient of T = x² + y² (§3, slide 2 pp. 8–10) */

const GO: Pt = [180, 125], GU = 50, LEVELS = [1, 2, 3, 4];
const T = (x: number, y: number): number => x * x + y * y;
const gradT = (x: number, y: number): Pt => [2 * x, 2 * y];
const gs = (x: number, y: number): Pt => [GO[0] + GU * x, GO[1] - GU * y];
const ctlGx: FigCtl = ["x", "x di P", -1.5, 1.5, 0.5, 1], ctlGy: FigCtl = ["y", "y di P", -1.5, 1.5, 0.5, 1];
const ctlPhi: FigCtl = ["phi", "direzione di ΔR (gradi)", 0, 345, 15, 45], ctlL: FigCtl = ["L", "lunghezza di ΔR", 0.1, 1, 0.1, 0.5];
/** Level lines on light bands: one band from T = 2 out, a second from T = 4 out, so the shade grows with T. */
function tMap(): string {
  let s = "";
  for (const t of LEVELS) {
    const r = GU * Math.sqrt(t), [cx, cy] = GO;
    if (t % 2 === 0) s += `<path class="ph-mut ph-fill" fill="currentColor" fill-rule="evenodd" stroke="none" d="M0,0 H360 V248 H0 Z M${r1(cx - r)},${cy} a${r1(r)},${r1(r)} 0 1,0 ${r1(2 * r)},0 a${r1(r)},${r1(r)} 0 1,0 ${r1(-2 * r)},0 z"/>`;
    // the value of T on the left, just outside its circle
    s += circ(cx, cy, r, "ph-mut") + tx(cx - r - 3, cy + 4, String(t), "ph-mut ph-b", "end", 10);
  }
  return s;
}
/** Grid of ∇T arrows, none on P, on the labels of the levels (left of O) or out of the drawing. */
function gradArrows(px: number, py: number): string {
  let s = "";
  for (let x = -3; x <= 3; x += 0.75) for (let y = -2.25; y <= 2.25; y += 0.75) {
    if (Math.hypot(x - px, y - py) < 0.4 || (x === 0 && y === 0) || (y === 0 && x < -0.5 && x > -2.3)) continue;
    const [gx, gy] = gradT(x, y), e = Math.hypot(gx, gy), L = Math.min(28, 7 * e), [X, Y] = gs(x, y), ey = Y - L * gy / e;
    if (ey < 4 || ey > 246) continue;
    s += arrow(X, Y, X + L * gx / e, ey, "ph-mut");
  }
  return s;
}
const pPoint = (x: number, y: number): string => { const [X, Y] = gs(x, y); return dot(X, Y, "ph-ink", 4) + tx(X - 8, Y - 8, "P", "ph-ink ph-b", "end", 13); };
function pGrad(x: number, y: number): string {
  const [gx, gy] = gradT(x, y), e = Math.hypot(gx, gy), [X, Y] = gs(x, y);
  if (!e) return "";
  let L = Math.min(48, 14 * e);
  // shorter near the edge, so that the arrow and its label stay in the drawing
  while (L > 16 && !(X + (L + 16) * gx / e > 4 && X + (L + 16) * gx / e < 356 && Y - (L + 16) * gy / e > 12 && Y - (L + 16) * gy / e < 246)) L -= 4;
  return arrow(X, Y, X + L * gx / e, Y - L * gy / e, "ph-ink ph-thick") + tx(X + (L + 12) * gx / e, Y - (L + 12) * gy / e + 4, "∇T", "ph-ink ph-b", "middle", 12);
}
const levelThrough = (x: number, y: number): string => Math.hypot(x, y) ? circ(GO[0], GO[1], GU * Math.hypot(x, y), "ph-ink ph-dash") : "";
function stepR(v: Record<string, number>): { dx: number; dy: number; dT: number; gd: number; svg: string } {
  const dx = v.L * Math.cos(v.phi * DEG), dy = v.L * Math.sin(v.phi * DEG), [gx, gy] = gradT(v.x, v.y);
  const [X, Y] = gs(v.x, v.y);
  return { dx, dy, dT: T(v.x + dx, v.y + dy) - T(v.x, v.y), gd: gx * dx + gy * dy,
    svg: arrow(X, Y, X + GU * dx, Y - GU * dy, "ph-hl ph-thick") + tx(X + GU * dx / 2 + 14 * Math.sin(v.phi * DEG), Y - GU * dy / 2 + 14 * Math.cos(v.phi * DEG) + 4, "ΔR", "ph-hl ph-b", "middle", 12) };
}

const gradiente: FigDef = {
  id: "f02Gradiente", title: "Il gradiente", sub: "∇T è perpendicolare alle linee di livello e dà ΔT ≃ ∇T · ΔR",
  steps: [
    {
      title: "Un campo scalare",
      ctl: [ctlGx, ctlGy],
      text: "Un campo scalare assegna un **numero** a ogni punto, come la temperatura. Qui **T = x² + y²**: lo sfondo si fa più marcato dove T è più grande. Le **linee di livello**, dove T è costante, sono cerchi.|Sposta il punto **P** con i cursori. Slide 2 pp. 8–10.",
      draw: v => tMap() + pPoint(v.x, v.y) +
        tx(10, 266, "T = x² + y²", "ph-ink ph-b", "start", 13) +
        tx(10, 286, "P = " + pair(v.x, v.y) + ": T(P) = " + num(T(v.x, v.y)), "ph-hl ph-b", "start", 13) +
        tx(10, 304, "linee di livello (cerchi): T = 1, 2, 3, 4", "ph-mut", "start", 11),
    },
    {
      title: "Il gradiente",
      ctl: [ctlGx, ctlGy],
      text: "Il **gradiente** ∇T = (∂T/∂x, ∂T/∂y, ∂T/∂z) è un vettore: qui **∇T = (2x, 2y, 0)**. In ogni punto è **perpendicolare** alla linea di livello e punta verso T **crescente**.|È più lungo dove le linee di livello sono più fitte, cioè dove T cambia più in fretta. Slide 2 pp. 8–10.",
      draw: v => {
        const [gx, gy] = gradT(v.x, v.y), e = Math.hypot(gx, gy);
        return tMap() + gradArrows(v.x, v.y) + levelThrough(v.x, v.y) + pGrad(v.x, v.y) + pPoint(v.x, v.y) +
          tx(10, 266, "in P: ∇T = " + pair(gx, gy) + ", modulo " + num(e), "ph-hl ph-b", "start", 13) +
          tx(10, 286, e ? "perpendicolare alla linea di livello" : "in O T è minimo: ∇T = 0", "ph-ink", "start", 12) +
          tx(10, 304, "punta verso T crescente", "ph-mut", "start", 11);
      },
    },
    {
      title: "ΔT ≃ ∇T · ΔR",
      ctl: [ctlPhi, ctlL],
      text: "Da P si fa un piccolo spostamento **ΔR** (freccia gialla). La variazione di T è circa **ΔT ≃ ∇T · ΔR**.|Per questo T la differenza è proprio il quadrato della lunghezza di ΔR: accorcia ΔR e l'approssimazione migliora. P si sposta nei passi precedenti. Slide 2 pp. 8–10.",
      draw: v => {
        const r = stepR(v);
        return tMap() + levelThrough(v.x, v.y) + pGrad(v.x, v.y) + r.svg + pPoint(v.x, v.y) +
          tx(10, 266, "P = " + pair(v.x, v.y) + ", ΔR = " + pair(r.dx, r.dy), "ph-ink", "start", 12) +
          tx(10, 286, "ΔT = " + num(r.dT) + ";  ∇T · ΔR = " + num(r.gd), "ph-hl ph-b", "start", 14) +
          tx(10, 304, "differenza " + num(r.dT - r.gd) + ": il quadrato di |ΔR|", "ph-mut", "start", 11);
      },
    },
    {
      title: "Lungo la linea di livello",
      ctl: [ctlPhi, ctlL],
      text: "Gira ΔR con il cursore. **∇T · ΔR** è **massimo** quando ΔR ha il verso di ∇T, **negativo** quando va contro, e **zero** quando ΔR segue la linea di livello (tratteggiata).|Il gradiente indica la direzione in cui T cresce più in fretta. Slide 2 pp. 8–10.",
      draw: v => {
        const r = stepR(v), [gx, gy] = gradT(v.x, v.y), e = Math.hypot(gx, gy);
        const cosA = e ? r.gd / (e * v.L) : 0, ang = Math.round(Math.acos(Math.max(-1, Math.min(1, cosA))) / DEG);
        const verdict = !e ? "in O ∇T = 0: ΔT è solo del secondo ordine" : cosA > 0.999 ? "ΔR lungo ∇T: T cresce più in fretta"
          : cosA < -0.999 ? "ΔR contro ∇T: T cala più in fretta" : Math.abs(cosA) < 0.001 ? "ΔR lungo la linea di livello: ∇T · ΔR = 0"
            : "∇T · ΔR = |∇T| |ΔR| cos α";
        return tMap() + levelThrough(v.x, v.y) + pGrad(v.x, v.y) + r.svg + pPoint(v.x, v.y) +
          tx(10, 266, e ? "angolo α fra ΔR e ∇T: " + ang + "°" : "P nell'origine", "ph-ink", "start", 12) +
          tx(10, 286, "∇T · ΔR = " + num(r.gd) + ";  ΔT = " + num(r.dT), "ph-hl ph-b", "start", 14) +
          tx(10, 304, verdict, "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ The paddle wheel in the four fields (§4, slide 2 pp. 16–20) */

const WO: Pt = [150, 126], WU = 50;
// The four fields of slide 2 pp. 16–20, in the plane z = 0 (r² = x² + y²).
const WF: Record<string, (x: number, y: number) => Pt> = {
  "1": (x, y) => [-y, x],
  "2": (x, y) => { const r3 = (x * x + y * y) ** 1.5; return [-y / r3, x / r3]; },
  "3": (x, y) => { const r2 = x * x + y * y; return [-y / r2, x / r2]; },
  "4": (_x, y) => [y, 0],
};
const WK: Record<string, number> = { "1": 9, "2": 30, "3": 24, "4": 9 };
const WNAME: Record<string, string> = { "1": "C = (−y, x, 0)", "2": "C = (−y, x, 0)/r³", "3": "C = (−y, x, 0)/r²", "4": "C = (y, 0, 0)" };
const WCURL: Record<string, string> = { "1": "∇ × C = (0, 0, 2) ovunque", "2": "∇ × C = (0, 0, −1)/r³", "3": "∇ × C = 0 fuori dall'asse z", "4": "∇ × C = (0, 0, −1) ovunque" };
/** (∇ × C)z by central differences. */
function curlZ(f: (x: number, y: number) => Pt, x: number, y: number): number {
  const h = 1e-4;
  return (f(x + h, y)[1] - f(x - h, y)[1]) / (2 * h) - (f(x, y + h)[0] - f(x, y - h)[0]) / (2 * h);
}
/** Circulation along the circle of radius R around the z axis, anticlockwise. */
function circleCirc(f: (x: number, y: number) => Pt, R: number, n = 720): number {
  let s = 0;
  for (let k = 0; k < n; k++) {
    const t = 2 * Math.PI * (k + .5) / n, [cx, cy] = f(R * Math.cos(t), R * Math.sin(t)), ds = 2 * Math.PI * R / n;
    s += (-cx * Math.sin(t) + cy * Math.cos(t)) * ds;
  }
  return s;
}
/** Circulation as a multiple of π: «2π», «π», «−π», «1,33π». */
function piStr(x: number): string {
  const c = x / Math.PI;
  return Math.abs(c) < 0.005 ? "0" : Math.abs(c - 1) < 0.005 ? "π" : Math.abs(c + 1) < 0.005 ? "−π" : num(c) + "π";
}
const ctlD: FigCtl = ["d", "posizione della ruota, x = d", 0.5, 2, 0.25, 1];
const ctlT: FigCtl = ["t", "tempo", 0, 2, 0.25, 1];
const curlSign = (c: number): number => Math.abs(c) < 0.005 ? 0 : Math.sign(c);
/** The wheel at (d, 0), blades turned by angle a (radians, anticlockwise); one blade in yellow to follow the turn. */
function wheel(d: number, a: number): string {
  const [cx, cy] = [WO[0] + WU * d, WO[1]];
  let s = circ(cx, cy, 17, "ph-ink ph-fill") + circ(cx, cy, 17, "ph-ink");
  for (let k = 0; k < 4; k++) {
    const t = a + k * Math.PI / 2, ex = cx + 17 * Math.cos(t), ey = cy - 17 * Math.sin(t);
    s += k === 0 ? `<g class="ph-thick">${ln(cx, cy, ex, ey, "ph-hl")}</g>` : ln(cx, cy, ex, ey, "ph-ink");
  }
  return s + dot(cx, cy, "ph-ink", 2.5);
}
/** The fluid as seen by the wheel: the field at four points around it minus the field at its centre. */
function relFlow(c: string, d: number): string {
  // sample points at 0,3 from the centre: with d ≥ 0,5 they never reach the z axis, where fields 2 and 3 are not defined
  const f = WF[c], [c0x, c0y] = f(d, 0), [cx, cy] = [WO[0] + WU * d, WO[1]];
  const rel: Pt[] = [0, 1, 2, 3].map(k => { const t = k * Math.PI / 2, [fx, fy] = f(d + 0.3 * Math.cos(t), 0.3 * Math.sin(t)); return [fx - c0x, fy - c0y]; });
  // one scale for the four arrows (longest at most 22 px), so that their imbalance, the turn of the wheel, stays visible
  const m = Math.max(...rel.map(([x, y]) => Math.hypot(x, y))), k = m > 0 ? Math.min(66, 22 / m) : 0;
  return rel.map(([rx, ry], i) => vec(cx + 25 * Math.cos(i * Math.PI / 2), cy - 25 * Math.sin(i * Math.PI / 2), k * rx, -k * ry, "ph-hl ph-thick")).join("");
}
function wheelField(c: string, d: number): string {
  return ln(8, WO[1], 352, WO[1], "ph-mut ph-dash") + ln(WO[0], 8, WO[0], 244, "ph-mut ph-dash") +
    grid(WO, WU, WF[c], WK[c], (x, y) => (c !== "1" && c !== "4" && Math.hypot(x, y) < 0.35) || Math.hypot(x - d, y) < 0.62) +
    tx(WO[0] - 4, WO[1] + 14, "O", "ph-mut", "end", 10) + tx(346, WO[1] - 6, "x", "ph-mut", "end", 11) + tx(WO[0] + 6, 18, "y", "ph-mut", "start", 11);
}
const rotLine = (k: number): string => tx(10, 286, "rotore = " + num(k) + " (componente z)", "ph-hl ph-b", "start", 14);

function paletta(o: SceneOpt): FigStep[] {
  const c = String(o.c), f = WF[c];
  const verdict: Record<string, string> = {
    "1": "macro = micro: gira il campo e gira la ruota", "2": "macro ≠ micro: il campo gira, la ruota al contrario",
    "3": "macro ≠ 0, micro = 0: la ruota è ferma", "4": "nessun giro delle linee: ∮ = rotore × area",
  };
  return [
    {
      title: "Il campo come un fluido",
      ctl: [ctlD],
      text: "Il campo è la velocità di un fluido. Nel punto **(d, 0)** c'è una piccola **ruota a palette** con l'asse lungo z. Le frecce gialle sono il fluido visto dalla ruota: il campo meno il campo al centro della ruota.|Scegli in alto uno dei quattro campi delle slide; r è la distanza dall'asse z, r² = x² + y². Slide 2 pp. 16–20.",
      draw: v => wheelField(c, v.d) + relFlow(c, v.d) + wheel(v.d, 0) +
        tx(10, 266, WNAME[c], "ph-ink ph-b", "start", 13) +
        tx(10, 286, "ruota in " + pair(v.d, 0), "ph-ink", "start", 12) +
        tx(10, 304, "frecce gialle: il campo visto dalla ruota", "ph-mut", "start", 11),
    },
    {
      title: "La ruota gira con il rotore",
      ctl: [ctlD, ctlT],
      text: "La ruota gira se il fluido spinge più da un lato che dall'altro: in senso **antiorario** se **(∇ × C)z > 0**, **orario** se < 0, ed è **ferma** se il rotore è nullo.|Muovi il tempo: la paletta gialla gira con velocità angolare pari a metà del rotore. Sposta la ruota: nei campi 1 e 4 il rotore è lo stesso ovunque. Slide 2 pp. 16–20.",
      draw: v => {
        const k = curlZ(f, v.d, 0), sg = curlSign(k), [cx, cy] = [WO[0] + WU * v.d, WO[1]];
        const turn = sg > 0 ? arcArrow(cx, cy, 30, -0.3, 1.9, "ph-hl ph-thick") : sg < 0 ? arcArrow(cx, cy, 30, 1.9, -0.3, "ph-hl ph-thick") : "";
        return wheelField(c, v.d) + wheel(v.d, sg ? k / 2 * v.t : 0) + turn +
          tx(10, 266, WCURL[c], "ph-ink", "start", 12) + rotLine(k) +
          tx(10, 304, (sg > 0 ? "la ruota gira in senso antiorario" : sg < 0 ? "la ruota gira in senso orario" : "la ruota resta ferma") + ", ruota in " + pair(v.d, 0), "ph-mut", "start", 11);
      },
    },
    {
      title: "Macro e micro",
      ctl: [ctlD],
      text: "Il cerchio gira intorno all'asse z e passa per la ruota. Nei campi 1–3 le linee girano intorno all'asse, e la **circuitazione** in senso antiorario misura questo giro «macro»; il rotore nel punto della ruota misura il giro «micro».|Campo 1: vanno d'accordo. Campo 2: il campo gira in senso antiorario, la ruota in senso orario. Campo 3: la ruota è ferma ovunque, ma la circuitazione è **2π** per ogni raggio.|Campo 4: le linee sono dritte, **nessuna rotazione macroscopica**, eppure la ruota gira. La circuitazione −πd² non è un giro delle linee: è il rotore per l'area del cerchio, −1 × πd² (Stokes). Slide 2 pp. 16–20.",
      draw: v => {
        const k = curlZ(f, v.d, 0), g = circleCirc(f, v.d), R = WU * v.d;
        let s = wheelField(c, v.d) + circ(WO[0], WO[1], R, "ph-ink");
        for (const t of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4])
          s += head(WO[0] + R * Math.cos(t), WO[1] - R * Math.sin(t), Math.atan2(-Math.cos(t), -Math.sin(t)), 11, "ph-ink");
        return s + wheel(v.d, 0) +
          tx(10, 266, "circuitazione = " + piStr(g) + " ≈ " + num(g) + " (raggio " + num(v.d) + ")", "ph-ink ph-b", "start", 12) + rotLine(k) +
          tx(10, 304, verdict[c], "ph-mut ph-b", "start", 11);
      },
    },
  ];
}
const palettaFig: FigDef = {
  id: "f02Paletta", title: "La ruota a palette", sub: "Il rotore è locale: la ruota gira con (∇ × C)z, non con il giro del campo",
  vars: [["c", "Campo", [["1", "(−y, x)"], ["2", "(−y, x)/r³"], ["3", "(−y, x)/r²"], ["4", "(y, 0)"]]]],
  def: { c: "1" },
  build: paletta,
};

/* ------------------------------------------------------------------ Divergence on a cube (§6, slide 2 pp. 27–30) */

// Example 1 and example 2 of slide 2 pp. 13–15.
const HF: Record<string, (x: number, y: number, z: number) => V3> = {
  "1": (x, y, z) => [3 * x - z, 4 * y + z + 1, -x + y],
  "2": (x, y, z) => [3 * x * x - z, 4 * y + z + 1, -x + y * y],
};
const CC: Pt = [168, 126], CS = 48; // cube centre and half side (px)
/** Oblique view: x to the right, y up, z towards the viewer, drawn down to the left. */
const cp = (X: number, Y: number, Z: number): Pt => [CC[0] + CS * (X - 0.5 * Z), CC[1] - CS * (Y - 0.35 * Z)];
const ctlCx: FigCtl = ["x", "x di P", -1, 2, 0.5, 1], ctlCy: FigCtl = ["y", "y di P", -1, 2, 0.5, 1];
/** Outward flux through face k (1–6) of the cube of side 1 centred at P = (x, y, 0): average of the normal component × area. */
function faceFlux(e: string, x: number, y: number, k: number): number {
  const ax = Math.floor((k - 1) / 2), sg = k % 2 ? -1 : 1, n = 10, P: V3 = [x, y, 0];
  let s = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const q: V3 = [0, 0, 0], u = (i + .5) / n - .5, w = (j + .5) / n - .5;
    q[ax] = P[ax] + sg * .5; q[(ax + 1) % 3] = P[(ax + 1) % 3] + u; q[(ax + 2) % 3] = P[(ax + 2) % 3] + w;
    s += HF[e](q[0], q[1], q[2])[ax];
  }
  return sg * s / (n * n);
}
const AX = ["x", "y", "z"];
const COMP: Record<string, string[]> = {
  "1": ["Cx = 3x − z: ∂Cx/∂x = 3", "Cy = 4y + z + 1: ∂Cy/∂y = 4", "Cz = −x + y: ∂Cz/∂z = 0"],
  "2": ["Cx = 3x² − z: ∂Cx/∂x = 6x", "Cy = 4y + z + 1: ∂Cy/∂y = 4", "Cz = −x + y²: ∂Cz/∂z = 0"],
};
/** The cube with all normals; the faces of pair p (0–2) filled, labelled with their flux; p = 3: all faces labelled. */
function cube(e: string, x: number, y: number, p: number): string {
  let s = "";
  const V = (i: number): V3 => [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
  // faces of the current pair, filled
  for (let k = 1; k <= 6; k++) {
    const ax = Math.floor((k - 1) / 2), sg = k % 2 ? -1 : 1;
    if (p !== 3 && ax !== p) continue;
    const cs: Pt[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, w]) => { const q: V3 = [0, 0, 0]; q[ax] = sg; q[(ax + 1) % 3] = u; q[(ax + 2) % 3] = w; return cp(...q); });
    if (p !== 3) s += poly(cs, "ph-hl ph-fill", true);
  }
  // edges: the three through the hidden corner (−1, −1, −1) dashed
  for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) if (!(i & b)) {
    const [a, c] = [V(i), V(i | b)];
    s += ln(...cp(...a), ...cp(...c), i === 0 ? "ph-mut ph-dash" : "ph-ink");
  }
  for (let k = 1; k <= 6; k++) {
    const ax = Math.floor((k - 1) / 2), sg = k % 2 ? -1 : 1, nrm: V3 = [0, 0, 0];
    nrm[ax] = sg;
    const [fx, fy] = cp(...nrm), [ox, oy] = cp(0, 0, 0), L = Math.hypot(fx - ox, fy - oy), ux = (fx - ox) / L, uy = (fy - oy) / L;
    const on = p === 3 || ax === p, fl = faceFlux(e, x, y, k), cls = !on ? "ph-mut" : fl > 0.005 ? "ph-pos" : fl < -0.005 ? "ph-neg" : "ph-ink";
    // the z normals start in the middle of the front and back faces: longer, so that they come out of the drawing
    const AL = ax === 2 ? 66 : 32;
    s += arrow(fx, fy, fx + AL * ux, fy + AL * uy, cls + (on ? " ph-thick" : ""));
    const lx = fx + (AL + 14) * ux, ly = fy + (AL + 14) * uy + 4, anc = Math.abs(ux) < 0.3 ? "middle" : ux > 0 ? "start" : "end";
    s += tx(lx + (anc === "middle" ? 0 : ux > 0 ? -6 : 6), ly, on ? k + ": " + num(fl) : String(k), (on ? cls : "ph-mut") + " ph-b", anc, 11);
  }
  // axes legend, bottom right (the label of face 6 is on the left)
  const [ax0, ay0] = [322, 222];
  s += arrow(ax0, ay0, ax0 + 24, ay0, "ph-mut") + tx(ax0 + 28, ay0 + 4, "x", "ph-mut", "start", 10) +
    arrow(ax0, ay0, ax0, ay0 - 24, "ph-mut") + tx(ax0, ay0 - 28, "y", "ph-mut", "middle", 10) +
    arrow(ax0, ay0, ax0 - 12, ay0 + 9, "ph-mut") + tx(ax0 - 16, ay0 + 18, "z", "ph-mut", "middle", 10);
  return s;
}

function cubetto(o: SceneOpt): FigStep[] {
  const e = String(o.e), ctl = [ctlCx, ctlCy];
  const pairStep = (p: number): FigStep["draw"] => v => {
    const a = 2 * p + 1, b = a + 1, fa = faceFlux(e, v.x, v.y, a), fb = faceFlux(e, v.x, v.y, b), A = AX[p];
    return cube(e, v.x, v.y, p) +
      tx(10, 266, "faccia " + a + ": " + num(fa) + ",   faccia " + b + ": " + num(fb), "ph-ink", "start", 12) +
      tx(10, 286, "facce " + a + " e " + b + ": " + num(fa + fb) + " = ∂C" + A + "/∂" + A + " · ΔV", "ph-hl ph-b", "start", 13) +
      tx(10, 304, COMP[e][p] + (e === "2" && p === 0 ? " = " + num(6 * v.x) : ""), "ph-mut", "start", 11);
  };
  return [
    {
      title: "Facce 1 e 2",
      ctl,
      text: "Il cubetto ha il centro in **P = (x, y, 0)** e lato **1**, quindi **ΔV = 1**. Il flusso si calcola faccia per faccia, con la normale **uscente** (le frecce). Sulle facce 1 e 2, perpendicolari a x, conta solo **Cx**: la faccia 1 ha normale −x̂, la 2 normale +x̂.|Rosso: il campo esce, blu: entra. Il flusso netto delle due facce è **(∂Cx/∂x) ΔV**. Slide 2 pp. 27–30.",
      draw: pairStep(0),
    },
    {
      title: "Facce 3 e 4",
      ctl,
      text: "Sulle facce 3 e 4, perpendicolari a y, conta solo **Cy**, e il flusso netto è **(∂Cy/∂y) ΔV**. In tutti e due gli esempi Cy = 4y + z + 1, quindi il netto è 4.|Sposta P: i flussi delle singole facce cambiano, il netto no. Slide 2 pp. 27–30.",
      draw: pairStep(1),
    },
    {
      title: "Facce 5 e 6",
      ctl,
      text: "Sulle facce 5 e 6, perpendicolari a z, conta **Cz**. Qui Cz non dipende da z (Cz = −x + y oppure −x + y²): quanto entra da una faccia esce dall'altra, e il netto è **zero**. Slide 2 pp. 27–30.",
      draw: pairStep(2),
    },
    {
      title: "Flusso = divergenza × volume",
      ctl,
      text: "Sommando le tre coppie, il flusso uscente dal cubetto è **(∇ · C) ΔV**. Esempio 1: div = 3 + 4 + 0 = **7** in ogni punto. Esempio 2: div = **6x + 4**, che cambia con x.|Con questi campi, e il cubetto centrato in P, l'uguaglianza è esatta; in generale vale per un cubetto piccolo. Slide 2 pp. 27–30.",
      draw: v => {
        const pr = [0, 1, 2].map(p => faceFlux(e, v.x, v.y, 2 * p + 1) + faceFlux(e, v.x, v.y, 2 * p + 2)), sum = pr[0] + pr[1] + pr[2];
        const h = HF[e], dd = 1e-4, div = (h(v.x + dd, v.y, 0)[0] - h(v.x - dd, v.y, 0)[0] + h(v.x, v.y + dd, 0)[1] - h(v.x, v.y - dd, 0)[1] + h(v.x, v.y, dd)[2] - h(v.x, v.y, -dd)[2]) / (2 * dd);
        return cube(e, v.x, v.y, 3) +
          tx(10, 266, "Φ = " + plus(num, pr) + " = " + num(sum), "ph-ink", "start", 12) +
          tx(10, 286, "div = " + num(div) + ", ΔV = 1: (∇ · C) ΔV = " + num(div), "ph-hl ph-b", "start", 13) +
          tx(10, 304, e === "1" ? "esempio 1: div 7 in ogni punto" : "esempio 2: div = 6x + 4 con x = " + num(v.x) + ", P = (" + num(v.x) + "; " + num(v.y) + "; 0)", "ph-mut", "start", 11);
      },
    },
  ];
}
const cubettoFig: FigDef = {
  id: "f02Cubetto", title: "Il teorema della divergenza", sub: "Il flusso uscente da un cubetto è la divergenza per il volume",
  vars: [["e", "Campo", [["1", "esempio 1"], ["2", "esempio 2"]]]],
  def: { e: "1" },
  build: cubetto,
};

/* ------------------------------------------------------------------ Stokes: the square and the surface made of squares (§7, slide 2 pp. 31–34, 39–40) */

// C = (−y, x, 0), field 1 of section 4: (∇ × C)z = 2 everywhere.
const SF = (x: number, y: number): Pt => [-y, x];
const SO: Pt = [170, 130], SU = 54;
const ss = (x: number, y: number): Pt => [SO[0] + SU * x, SO[1] - SU * y];
const ctlSx: FigCtl = ["x", "x del centro", -1, 1, 0.5, 1], ctlSy: FigCtl = ["y", "y del centro", -1, 1, 0.5, 0.5];
const ctlSD: FigCtl = ["D", "lato Δ", 0.5, 1.5, 0.5, 1];
/** Sides 1–4 of the square (anticlockwise from the bottom): start, end, contribution C · ds. */
function sides(x: number, y: number, D: number): { a: Pt; b: Pt; c: number }[] {
  const h = D / 2, P: Pt[] = [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];
  return [0, 1, 2, 3].map(i => ({ a: P[i], b: P[(i + 1) % 4], c: lineInt(SF, [P[i], P[(i + 1) % 4]]) }));
}
const sgnCls = (x: number): string => x > 5e-4 ? "ph-pos" : x < -5e-4 ? "ph-neg" : "ph-ink";
function square(v: Record<string, number>, colour: boolean): string {
  // no field arrow on the square and on the labels of its sides
  let s = grid(SO, SU, SF, 9, (x, y) => Math.abs(x - v.x) < v.D / 2 + 1.3 && Math.abs(y - v.y) < v.D / 2 + 0.4);
  const sd = sides(v.x, v.y, v.D), [cx, cy] = ss(v.x, v.y);
  sd.forEach((q, i) => {
    const [ax, ay] = ss(...q.a), [bx, by] = ss(...q.b), mx = (ax + bx) / 2, my = (ay + by) / 2;
    const cls = colour ? sgnCls(q.c) : "ph-ink";
    s += ln(ax, ay, bx, by, cls) + arrow(mx - (bx - ax) * 0.12, my - (by - ay) * 0.12, mx + (bx - ax) * 0.12, my + (by - ay) * 0.12, cls + " ph-thick");
    // label outside the side: below 1, right of 2, above 3, left of 4
    const [ox, oy] = [[0, 18], [10, 4], [0, -9], [-10, 4]][i], anc = i === 1 ? "start" : i === 3 ? "end" : "middle";
    s += tx(mx + ox, my + oy, colour ? i + 1 + ": " + n3(q.c) : String(i + 1), cls + " ph-b", anc, 11);
  });
  return s + dotCross(cx, cy, true, "ph-ink", 7) + tx(cx + 10, cy - 8, "n", "ph-ink ph-b", "start", 11);
}
const ssum = (v: Record<string, number>): number => sides(v.x, v.y, v.D).reduce((a, q) => a + q.c, 0);

// The surface: the rectangle [−1, 1] × [−0,75; 0,75], area 3, split into n × n squares.
const RW = 2, RH = 1.5, RO: Pt = [180, 120], RU = 80;
const rs = (x: number, y: number): Pt => [RO[0] + RU * x, RO[1] - RU * y];
const ctlN: FigCtl = ["n", "quadratini per lato", 1, 4, 1, 3];
const rectPts = (x0: number, y0: number, w: number, h: number): Pt[] => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h], [x0, y0]];
/** Each cell with its own anticlockwise loop, drawn a little inside the cell. */
function cells(n: number, cls: string): string {
  let s = "";
  const w = RW / n, h = RH / n, ins = 6 / RU;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x0 = -RW / 2 + i * w, y0 = -RH / 2 + j * h, P = rectPts(x0 + ins, y0 + ins, w - 2 * ins, h - 2 * ins).map(p => rs(...p));
    s += poly(P, cls);
    for (let k = 0; k < 4; k++) {
      const [ax, ay] = P[k], [bx, by] = P[k + 1];
      s += head((ax + bx) / 2 + (bx - ax) * 0.08, (ay + by) / 2 + (by - ay) * 0.08, Math.atan2(by - ay, bx - ax), 7, cls.split(" ")[0]);
    }
  }
  return s;
}
function innerEdges(n: number, cls: string): string {
  let s = "";
  for (let i = 1; i < n; i++) {
    s += ln(...rs(-RW / 2 + i * RW / n, -RH / 2), ...rs(-RW / 2 + i * RW / n, RH / 2), cls);
    s += ln(...rs(-RW / 2, -RH / 2 + i * RH / n), ...rs(RW / 2, -RH / 2 + i * RH / n), cls);
  }
  return s;
}
function border(cls: string, arrows: boolean): string {
  const P = rectPts(-RW / 2, -RH / 2, RW, RH).map(p => rs(...p));
  let s = poly(P, cls);
  if (arrows) for (let k = 0; k < 4; k++) {
    const [ax, ay] = P[k], [bx, by] = P[k + 1];
    s += head((ax + bx) / 2 + (bx - ax) * 0.06, (ay + by) / 2 + (by - ay) * 0.06, Math.atan2(by - ay, bx - ax), 11, cls.split(" ")[0]);
  }
  return s;
}
function cellSum(n: number): number {
  const w = RW / n, h = RH / n;
  let s = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) s += lineInt(SF, rectPts(-RW / 2 + i * w, -RH / 2 + j * h, w, h), 40);
  return s;
}

function stokes(o: SceneOpt): FigStep[] {
  if (o.v === "T") {
    return [
      {
        title: "Una superficie a quadratini",
        ctl: [ctlN],
        text: "Una superficie con bordo **Γ**, nel campo **C = (−y, x, 0)**, si divide in quadratini. Ognuno ha la sua circuitazione, percorsa in senso antiorario: **(∇ × C)z Δa**, cioè 2 Δa.|Cambia il numero di quadratini: la somma resta la stessa. Slide 2 pp. 39–40.",
        draw: v => { const a = RW * RH / (v.n * v.n);
          return cells(v.n, "ph-ink") + border("ph-mut", false) +
            tx(10, 266, "C = (−y, x, 0), " + v.n * v.n + " quadratini di area " + n3(a), "ph-ink", "start", 12) +
            tx(10, 286, "ogni quadratino: ∮ = 2 Δa = " + n3(2 * a), "ph-hl ph-b", "start", 13) +
            tx(10, 304, "somma: " + v.n * v.n + " × " + n3(2 * a) + " = " + n3(cellSum(v.n)), "ph-mut", "start", 11); },
      },
      {
        title: "I lati interni si cancellano",
        ctl: [ctlN],
        text: "Ogni **lato interno** (tratteggiato) è percorso **due volte**, una per ciascuno dei due quadratini che lo condividono, e in versi **opposti**: i due contributi si cancellano.|Restano solo i lati sul bordo della superficie (in giallo). Slide 2 pp. 39–40.",
        draw: v => cells(v.n, "ph-mut") + innerEdges(v.n, "ph-neg ph-dash") + border("ph-hl", false) +
          tx(10, 266, 2 * v.n * (v.n - 1) + " lati interni, percorsi due volte", "ph-ink", "start", 12) +
          tx(10, 286, "versi opposti: i contributi si cancellano", "ph-hl ph-b", "start", 13) +
          tx(10, 304, "resta il bordo, in giallo", "ph-mut", "start", 11),
      },
      {
        title: "Resta solo il bordo",
        ctl: [ctlN],
        text: "La somma delle circuitazioni dei quadratini è la **circuitazione lungo il bordo Γ**. Da una parte c'è il flusso del rotore, 2 per l'area 3; dall'altra l'integrale lungo il bordo: è il **teorema di Stokes**.|Conta solo il bordo: un'altra superficie con lo stesso bordo darebbe lo stesso risultato. Slide 2 pp. 31–40.",
        draw: v => { const g = lineInt(SF, rectPts(-RW / 2, -RH / 2, RW, RH));
          return cells(v.n, "ph-mut") + border("ph-hl ph-thick", true) + tx(rs(RW / 2, 0)[0] + 8, rs(RW / 2, 0)[1] + 4, "Γ", "ph-hl ph-b", "start", 14) +
            tx(10, 266, "Σ quadratini = " + n3(cellSum(v.n)), "ph-ink", "start", 12) +
            tx(10, 286, "∮ bordo = " + n3(g), "ph-hl ph-b", "start", 14) +
            tx(10, 304, "= (∇ × C)z × area = 2 × 3", "ph-mut", "start", 11); },
      },
    ];
  }
  const ctl = [ctlSx, ctlSy, ctlSD];
  return [
    {
      title: "Il quadratino e i suoi lati",
      ctl,
      text: "Un quadratino di lato **Δ** nel piano xy, nel campo **C = (−y, x, 0)** (frecce grigie). Lo si percorre in senso **antiorario**: lato 1 in basso verso +x, 2 a destra verso +y, 3 in alto verso −x, 4 a sinistra verso −y.|Con la mano destra la normale **n** esce dal foglio, lungo +z. Slide 2 pp. 31–34.",
      draw: v => square(v, false) +
        tx(10, 266, "C = (−y, x, 0), quadratino di lato Δ = " + num(v.D), "ph-ink", "start", 12) +
        tx(10, 286, "lati 1 (+x), 2 (+y), 3 (−x), 4 (−y)", "ph-hl ph-b", "start", 13) +
        tx(10, 304, "senso antiorario: n lungo +z (⊙)", "ph-mut", "start", 11),
    },
    {
      title: "I contributi dei lati",
      ctl,
      text: "Ogni lato dà **C · ds**: sui lati 1 e 2 si va nel verso degli assi, sui lati 3 e 4 contro, da cui i segni meno: **[Cx(1) − Cx(3)] Δx + [Cy(2) − Cy(4)] Δy**.|Rosso: contributo positivo, blu: negativo. Sposta il quadratino: i contributi cambiano. Slide 2 pp. 31–34.",
      draw: v => { const sd = sides(v.x, v.y, v.D);
        return square(v, true) +
          tx(10, 266, "lati 1 e 3: " + plus(n3, [sd[0].c, sd[2].c]) + " = " + n3(sd[0].c + sd[2].c), "ph-ink ph-b", "start", 12) +
          tx(10, 286, "lati 2 e 4: " + plus(n3, [sd[1].c, sd[3].c]) + " = " + n3(sd[1].c + sd[3].c), "ph-ink ph-b", "start", 12) +
          tx(10, 304, "lato 3: −Cx(3) Δx = −(" + n3(SF(...sd[2].a)[0]) + ") × " + n3(v.D) + " = " + n3(sd[2].c), "ph-mut", "start", 11); },
    },
    {
      title: "Circuitazione = rotore × area",
      ctl,
      text: "La somma dei quattro contributi è la circuitazione, e vale **(∂Cy/∂x − ∂Cx/∂y) Δx Δy = (∇ × C)z Δa**. Qui il rotore è 2 ovunque.|Sposta il quadratino: la somma non cambia. Cambia il lato: la somma va come l'area. Slide 2 pp. 31–34.",
      draw: v => square(v, true) +
        tx(10, 266, "∮ C · ds = " + n3(ssum(v)), "ph-hl ph-b", "start", 14) +
        tx(10, 286, "(∇ × C)z Δa = 2 × " + n3(v.D * v.D) + " = " + n3(2 * v.D * v.D), "ph-ink ph-b", "start", 12) +
        tx(10, 304, "circuitazione = rotore × area", "ph-mut", "start", 11),
    },
  ];
}
const stokesFig: FigDef = {
  id: "f02Stokes", title: "Il teorema di Stokes", sub: "Circuitazione = rotore × area, e i lati interni si cancellano",
  vars: [["v", "Vista", [["Q", "quadratino"], ["T", "superficie"]]]],
  def: { v: "Q" },
  build: stokes,
};

/* ------------------------------------------------------------------ Two paths from 1 to 2 (§8, slide 2 pp. 41–47) */

const PF: Record<string, (x: number, y: number) => Pt> = { C: (x, y) => [x, y], N: (x, y) => [-y, x] };
const QO: Pt = [180, 160], QU = 55;
const qs = (x: number, y: number): Pt => [QO[0] + QU * x, QO[1] - QU * y];
const ctlHh: FigCtl = ["h", "altezza h del tratto orizzontale di a", -1, 2, 0.5, 1];
const P1: Pt = [1, 0], P2: Pt = [-1, 1];
const pathA = (h: number): Pt[] => [P1, [1, h], [-1, h], P2];
const pathB: Pt[] = [P1, [-1, 0], P2];
/** Path drawn with an arrowhead in the middle of each piece (none on a piece too short to see). */
function path(pts: Pt[], cls: string): string {
  let s = poly(pts.map(p => qs(...p)), cls);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = qs(...pts[i]), [bx, by] = qs(...pts[i + 1]);
    if (Math.hypot(bx - ax, by - ay) > 20) s += head((ax + bx) / 2 + (bx - ax) * 0.1, (ay + by) / 2 + (by - ay) * 0.1, Math.atan2(by - ay, bx - ax), 10, cls.split(" ")[0]);
  }
  return s;
}
function pieces(f: (x: number, y: number) => Pt, pts: Pt[]): number[] {
  return pts.slice(1).map((p, i) => lineInt(f, [pts[i], p])).filter((_, i) => Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) > 1e-9);
}
function paths(c: string, h: number, loop: boolean): string {
  const f = PF[c];
  let s = grid(QO, QU, f, 9, () => false);
  if (loop) s += poly([...pathA(h), ...[...pathB].reverse()].map(p => qs(...p)), "ph-hl ph-fill", true);
  s += path(pathB, "ph-neg ph-thick") + path(pathA(h), "ph-hl ph-thick");
  const [x1, y1] = qs(...P1), [x2, y2] = qs(...P2), [ba, bb] = qs(0, 0), [aa, ab] = qs(0, h);
  return s + dot(x1, y1, "ph-ink", 4.5) + tx(x1 + 10, y1 + 16, "1", "ph-ink ph-b", "start", 14) +
    dot(x2, y2, "ph-ink", 4.5) + tx(x2 - 10, y2 - 8, "2", "ph-ink ph-b", "end", 14) +
    tx(ba, bb + 18, "b", "ph-neg ph-b", "middle", 13) + tx(aa, ab - 8, "a", "ph-hl ph-b", "middle", 13);
}
const PNAME: Record<string, string> = { C: "C = (x, y, 0): rotore nullo", N: "C = (−y, x, 0): rotore (0, 0, 2)" };

function percorsi(o: SceneOpt): FigStep[] {
  const c = String(o.c), f = PF[c];
  const ints = (h: number): [number, number] => [lineInt(f, pathA(h)), lineInt(f, pathB)];
  return [
    {
      title: "Due percorsi da 1 a 2",
      ctl: [ctlHh],
      text: "Due percorsi, **a** (giallo) e **b** (blu), vanno dal punto **1** al punto **2**. Il cursore h sposta il tratto orizzontale di a; b resta fisso.|Scegli in alto il campo: **(x, y, 0)** ha rotore nullo, **(−y, x, 0)** ha rotore (0, 0, 2). Slide 2 pp. 41–47.",
      draw: v => paths(c, v.h, false) +
        tx(10, 266, PNAME[c], "ph-ink ph-b", "start", 12) +
        tx(10, 286, "a: 1 → " + pair(1, v.h) + " → " + pair(-1, v.h) + " → 2", "ph-hl", "start", 12) +
        tx(10, 304, "b: 1 → (−1; 0) → 2, con 1 = (1; 0), 2 = (−1; 1)", "ph-neg", "start", 11),
    },
    {
      title: "Gli integrali di linea",
      ctl: [ctlHh],
      text: "Lungo ogni percorso si somma **C · ds** (fra parentesi i contributi dei tratti). Con il campo a rotore nullo i due integrali sono **uguali** per ogni h: dipendono solo da 1 e 2.|Con (−y, x, 0) sono **diversi**, e quello lungo a cambia con h. Slide 2 pp. 41–47.",
      draw: v => {
        const [ia, ib] = ints(v.h), same = Math.abs(ia - ib) < 0.005;
        return paths(c, v.h, false) +
          tx(10, 266, "∫ lungo a = " + num(ia) + " (" + plus(num, pieces(f, pathA(v.h))) + ")", "ph-hl ph-b", "start", 13) +
          tx(10, 286, "∫ lungo b = " + num(ib) + " (" + plus(num, pieces(f, pathB)) + ")", "ph-neg ph-b", "start", 13) +
          tx(10, 304, v.h === 0 ? "a e b coincidono: stesso percorso, stesso integrale" : same ? "uguali: l'integrale non dipende dal percorso" : "diversi: l'integrale dipende dal percorso", "ph-ink ph-b", "start", 11);
      },
    },
    {
      title: "a e b insieme: una curva chiusa",
      ctl: [ctlHh],
      text: "Andare da 1 a 2 lungo a e tornare lungo b è una **curva chiusa**: ∫a − ∫b è la sua circuitazione, e per Stokes è il flusso del rotore attraverso la regione gialla.|Rotore nullo: zero per ogni curva chiusa, quindi l'integrale non dipende dal percorso; infatti (x, y, 0) è il gradiente di ψ = (x² + y²)/2. Con (−y, x, 0) è 2 per l'area. Slide 2 pp. 41–47.",
      draw: v => {
        const [ia, ib] = ints(v.h), d = ia - ib;
        const l2 = c === "C" ? "rotore nullo: ∮ = 0 per ogni curva chiusa"
          : v.h === 0 ? "a e b coincidono: nessuna area" : "∮ = 2 × area = 2 × " + num(Math.abs(2 * v.h)) + (v.h > 0 ? ", senso antiorario" : ", senso orario: segno −");
        return paths(c, v.h, true) +
          tx(10, 266, "∫ a − ∫ b = " + num(d), "ph-hl ph-b", "start", 14) +
          tx(10, 286, l2, "ph-ink", "start", 12) +
          tx(10, 304, c === "C" ? "ψ = (x² + y²)/2: ψ(2) − ψ(1) = 1 − 0,5 = 0,5" : "non è un gradiente: dipende dal percorso", "ph-mut", "start", 11);
      },
    },
  ];
}
const percorsiFig: FigDef = {
  id: "f02Percorsi", title: "L'integrale da 1 a 2", sub: "Con rotore nullo non dipende dal percorso",
  vars: [["c", "Campo", [["C", "conservativo"], ["N", "non conservativo"]]]],
  def: { c: "C" },
  build: percorsi,
};

export const F02: Record<string, FigDef> = {
  f02Prodotti: prodottiFig, f02Gradiente: gradiente, f02Paletta: palettaFig, f02Cubetto: cubettoFig, f02Stokes: stokesFig, f02Percorsi: percorsiFig,
};
