// Fisica 2, chapter f03 Elettrostatica, sections 1–5: Maxwell in the static case, Coulomb and superposition,
// flux and Gauss's law, Gauss with symmetry, potential. Drawings follow slides 3.1 (pages cited in the captions).
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigDef, FigStep, FigVals } from "./types";
import { arrow, charge, circ, ell, fieldAt, ln, poly, probe, tx, txRuns } from "./phys";
import { fmt } from "../dom";

type Pt = [number, number];
const DEG = Math.PI / 180;
/** Number with an Italian comma and a real minus sign. */
export const num = (x: number): string => fmt(Math.abs(x) < 0.005 ? 0 : x).replace("-", "−");
/** Arrow from (x,y) along (vx,vy), skipped when too short to see. */
export const vec = (x: number, y: number, vx: number, vy: number, cls: string): string =>
  Math.hypot(vx, vy) < 2 ? "" : arrow(x, y, x + vx, y + vy, cls);
/** Scales vectors together so that the longest is at most max (sums stay sums). */
function fitAll(vs: Pt[], max: number): Pt[] {
  const m = Math.max(...vs.map(v => Math.hypot(v[0], v[1])));
  const k = m > max ? max / m : 1;
  return vs.map(v => [v[0] * k, v[1] * k]);
}

/* ------------------------------------------------------------------ Maxwell (§1) */

const EQ_X = 34, EQ_W = 300, EQ_H = 44, EQ_Y = [22, 88, 154, 220];
const EQ_LAB = ["1 · flusso di E", "2 · flusso di B", "3 · circuitazione di E", "4 · circuitazione di B"];
/** One equation box: number label, then the equation as text runs. */
function eqBox(i: number, runs: [string, string?][], cls = "ph-mut"): string {
  const y = EQ_Y[i];
  return poly([[EQ_X, y], [EQ_X + EQ_W, y], [EQ_X + EQ_W, y + EQ_H], [EQ_X, y + EQ_H]], cls, true) +
    tx(EQ_X + 8, y + 14, EQ_LAB[i], "ph-mut", "start", 11) + txRuns(EQ_X + 20, y + 35, runs, "ph-ink", "start", 15);
}

const maxwell: FigDef = {
  id: "f03Maxwell", title: "Maxwell nel caso statico", sub: "Quattro equazioni, due coppie separate",
  steps: [
    {
      title: "Le quattro equazioni",
      text: "Le quattro leggi dell'elettromagnetismo dette «a parole» (flussi e circuitazioni) diventano equazioni locali con **divergenza = flusso / volume** e **rotore = circuitazione / area**.|In due di esse compare una derivata nel tempo, ∂/∂t. Slide 3.1 pp. 3–11.",
      draw: () => eqBox(0, [["∇·E = ρ/ε₀"]]) + eqBox(1, [["∇·B = 0"]]) + eqBox(2, [["∇×E = −∂B/∂t"]]) +
        eqBox(3, [["c²∇×B = ∂E/∂t + j/ε₀"]]) + tx(180, 296, "ρ densità di carica · j densità di corrente", "ph-mut", "middle", 11),
    },
    {
      title: "Caso statico: ∂/∂t → 0",
      text: "Se E e B non cambiano nel tempo, le derivate ∂/∂t valgono **zero** (in giallo).|Restano ∇×E = 0 e c²∇×B = j/ε₀. Le altre due equazioni non cambiano. Slide 3.1 pp. 12–19.",
      draw: () => eqBox(0, [["∇·E = ρ/ε₀"]]) + eqBox(1, [["∇·B = 0"]]) +
        eqBox(2, [["∇×E = "], ["−∂B/∂t", "ph-hl ph-strike"], [" 0", "ph-hl ph-b"]], "ph-hl") +
        eqBox(3, [["c²∇×B = "], ["∂E/∂t +", "ph-hl ph-strike"], [" j/ε₀"]], "ph-hl") +
        tx(180, 296, "∂/∂t → 0", "ph-hl ph-b", "middle", 14),
    },
    {
      title: "Due coppie separate",
      text: "Senza le derivate nel tempo le equazioni si separano. **E** compare solo nella coppia dell'**elettrostatica**, **B** solo in quella della **magnetostatica**.|Finché cariche e correnti sono ferme, elettricità e magnetismo sono fenomeni distinti. Slide 3.1 p. 19.",
      draw: () => {
        const grp = (y: number, name: string, cls: string, a: string, b: string): string =>
          poly([[24, y], [336, y], [336, y + 118], [24, y + 118]], cls, true) + tx(36, y + 20, name, cls + " ph-b", "start", 13) +
          tx(56, y + 58, a, "ph-ink", "start", 16) + tx(56, y + 98, b, "ph-ink", "start", 16);
        return grp(18, "Elettrostatica: solo E", "ph-pos", "∇·E = ρ/ε₀", "∇×E = 0") +
          grp(166, "Magnetostatica: solo B", "ph-neg", "∇·B = 0", "c²∇×B = j/ε₀");
      },
    },
    {
      title: "Esempio: la carica puntiforme",
      ctl: [["r", "raggio r", 50, 110, 5, 70]],
      text: "Una carica q ferma e una **sfera gaussiana** di raggio r centrata su di essa. Per simmetria E è radiale e ha lo stesso modulo su tutta la sfera, quindi il flusso è E·4πr².|Muovi r: E cala come 1/r², l'area cresce come r², il prodotto resta q/ε₀. Da qui E = q/(4πε₀r²), la legge di Coulomb. Slide 3.1 pp. 21–26.",
      draw: v => {
        const cx = 120, cy = 160, r = v.r, L = 30 * (70 / r) ** 2;
        let s = circ(cx, cy, r, "ph-hl ph-dash");
        for (let k = 0; k < 8; k++) { const a = k * 45 * DEG + 22.5 * DEG; s += vec(cx + r * Math.cos(a), cy + r * Math.sin(a), L * Math.cos(a), L * Math.sin(a), "ph-ink"); }
        s += charge(cx, cy, 1) + tx(cx + 10, cy + 26, "q", "ph-pos ph-b") + tx(10, 22, "- - sfera gaussiana", "ph-hl", "start", 11);
        const e = (70 / r) ** 2, A = (r / 70) ** 2;
        return s + tx(245, 40, "E·4πr² = q/ε₀", "ph-ink ph-b", "start", 12) +
          tx(245, 80, "E ∝ 1/r²", "ph-mut") + tx(245, 98, "  = " + num(e), "ph-ink") +
          tx(245, 128, "area ∝ r²", "ph-mut") + tx(245, 146, "  = " + num(A), "ph-ink") +
          tx(245, 176, "E · area", "ph-mut") + tx(245, 194, "  = " + num(e * A), "ph-hl ph-b") +
          tx(245, 280, "(rispetto a r = 70)", "ph-mut", "start", 10);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Coulomb (§2) */

/** Field of one charge at (x,y), scaled so that a unit charge gives a 30 px arrow at 90 px. */
const KC = 30 * 90 * 90;
function fieldOf(q: { x: number; y: number; q: number }, x: number, y: number): Pt {
  const [ex, ey] = fieldAt([q], x, y);
  return [ex * KC, ey * KC];
}
// Example 1.5: equilateral triangle of side 150, three equal charges q
const TRI = [{ x: 105, y: 250, q: 1 }, { x: 255, y: 250, q: 1 }, { x: 180, y: 250 - 75 * Math.sqrt(3), q: 1 }];
const TC: Pt = [180, 250 - 75 / Math.sqrt(3)];
function triangle(labels = true): string {
  let s = poly(TRI.map(c => [c.x, c.y] as Pt), "ph-mut ph-dash", true);
  TRI.forEach((c, i) => { s += charge(c.x, c.y, 1); if (labels) s += tx(c.x + (i === 2 ? 14 : i ? 8 : -22), c.y + (i === 2 ? -4 : 22), "q" + "₁₂₃"[i], "ph-pos ph-b"); });
  return s;
}

const coulomb: FigDef = {
  id: "f03Coulomb", title: "Coulomb e sovrapposizione", sub: "Forze, campi e somma di vettori",
  steps: [
    {
      title: "Due cariche: la forza",
      ctl: [["q2", "carica q₂", -2, 2, 1, 1], ["d", "distanza", 80, 200, 10, 140]],
      text: "La forza fra due cariche ferme è proporzionale al **prodotto delle cariche**, inversamente proporzionale al **quadrato della distanza** e diretta lungo la retta che le congiunge.|Stesso segno: si respingono. Segno opposto: si attraggono. Le due forze sono uguali e opposte, F₁ = −F₂. Slide 3.1 pp. 27–29.",
      draw: v => {
        const d = v.d, q2 = v.q2, x1 = 180 - d / 2, x2 = 180 + d / 2, y = 150;
        const F = Math.min(70, 36 * Math.abs(q2) * (140 / d) ** 2), rep = q2 > 0 ? -1 : 1; // F1 points away from q2 when they repel
        let s = ln(x1, y + 40, x2, y + 40, "ph-mut") + ln(x1, y + 34, x1, y + 46, "ph-mut") + ln(x2, y + 34, x2, y + 46, "ph-mut") +
          tx(180, y + 58, "r₁₂ = " + d, "ph-mut", "middle", 11);
        if (q2) s += vec(x1 + rep * 14, y, rep * F, 0, "ph-hl ph-thick") + vec(x2 - rep * 14, y, -rep * F, 0, "ph-hl ph-thick") +
          tx(x1 + rep * (14 + F / 2), y - 14, "F₁", "ph-hl ph-b", "middle") + tx(x2 - rep * (14 + F / 2), y - 14, "F₂", "ph-hl ph-b", "middle");
        s += charge(x1, y, 1) + charge(x2, y, q2) + tx(x1, y + 28, "q₁", "ph-pos ph-b", "middle") + tx(x2, y + 28, "q₂", q2 < 0 ? "ph-neg ph-b" : "ph-pos ph-b", "middle");
        const msg = !q2 ? "q₂ = 0: nessuna forza" : q2 > 0 ? "stesso segno: si respingono" : "segno opposto: si attraggono";
        return s + tx(180, 40, "F = q₁q₂ / (4πε₀ r₁₂²)", "ph-ink ph-b", "middle", 13) + tx(180, 262, msg, "ph-ink", "middle", 12) +
          tx(180, 284, "|F| ∝ " + num(Math.abs(q2) * (140 / d) ** 2) + "  (1 con q₂ = 1, r₁₂ = 140)", "ph-mut", "middle", 10);
      },
    },
    {
      title: "Il campo in un punto: sovrapposizione",
      ctl: [["px", "P · x", 20, 340, 5, 180], ["py", "P · y", 20, 290, 5, 90]],
      text: "Il campo in P è la **forza per unità di carica**: esiste anche se in P non c'è nessuna carica.|Con più cariche i campi si sommano **come vettori** (principio di sovrapposizione): E = E₁ + E₂, regola del parallelogramma. Muovi P: le tre frecce hanno una scala comune, quindi le lunghezze sono in proporzione fra loro; la scala cambia con P in modo che la più lunga abbia sempre la stessa lunghezza. Slide 3.1 pp. 27–29.",
      draw: v => {
        const A = { x: 110, y: 205, q: 1 }, B = { x: 250, y: 205, q: -1 }, px = v.px, py = v.py;
        const near = [A, B].some(c => Math.hypot(px - c.x, py - c.y) < 16);
        let s = charge(A.x, A.y, 1) + charge(B.x, B.y, -1) + tx(A.x, A.y + 28, "q₁", "ph-pos ph-b", "middle") + tx(B.x, B.y + 28, "q₂", "ph-neg ph-b", "middle");
        if (!near) {
          // one common scale for the three arrows (lengths in proportion), chosen so that the longest is 75 px
          const r1 = fieldOf(A, px, py), r2 = fieldOf(B, px, py), m = Math.max(Math.hypot(...r1), Math.hypot(...r2), Math.hypot(r1[0] + r2[0], r1[1] + r2[1]));
          const e1: Pt = [r1[0] * 75 / m, r1[1] * 75 / m], e2: Pt = [r2[0] * 75 / m, r2[1] * 75 / m], e: Pt = [e1[0] + e2[0], e1[1] + e2[1]];
          s += ln(px + e1[0], py + e1[1], px + e[0], py + e[1], "ph-mut ph-dash") + ln(px + e2[0], py + e2[1], px + e[0], py + e[1], "ph-mut ph-dash") +
            vec(px, py, e1[0], e1[1], "ph-pos") + vec(px, py, e2[0], e2[1], "ph-neg") + vec(px, py, e[0], e[1], "ph-hl ph-thick") +
            tx(px + e1[0] * 1.1 + 4, py + e1[1] * 1.1, "E₁", "ph-pos ph-b") + tx(px + e2[0] * 1.1 + 4, py + e2[1] * 1.1, "E₂", "ph-neg ph-b") +
            tx(px + e[0] * 1.08 + 4, py + e[1] * 1.08 + 12, "E", "ph-hl ph-b");
        }
        return s + probe(px, py) + tx(10, 300, near ? "P è troppo vicino a una carica" : "E = E₁ + E₂", "ph-ink", "start", 12);
      },
    },
    {
      title: "Tre cariche uguali: il campo in un vertice",
      text: "Esempio 1.5: tre cariche uguali q ai vertici di un triangolo equilatero di lato l. Nel vertice di q₃ arrivano i campi di q₁ e q₂.|Le componenti orizzontali si annullano, restano quelle verticali: E = E₁y + E₂y = 2q cos30° / (4πε₀l²). Slide 3.1 p. 41.",
      draw: () => {
        const v = TRI[2], L = 48, a1 = -60 * DEG, a2 = -120 * DEG; // E1 points away from q1 (up-right), E2 from q2 (up-left)
        const e1: Pt = [L * Math.cos(a1), L * Math.sin(a1)], e2: Pt = [L * Math.cos(a2), L * Math.sin(a2)];
        const o: Pt = [v.x, v.y - 2];
        return triangle() +
          ln(o[0] + e1[0], o[1] + e1[1], o[0], o[1] + e1[1], "ph-mut ph-dash") + ln(o[0] + e2[0], o[1] + e2[1], o[0], o[1] + e2[1], "ph-mut ph-dash") +
          vec(o[0], o[1], e1[0], e1[1], "ph-ink") + vec(o[0], o[1], e2[0], e2[1], "ph-ink") +
          vec(o[0], o[1], 0, e1[1] + e2[1], "ph-hl ph-thick") +
          tx(o[0] + e1[0] + 6, o[1] + e1[1] + 4, "E₁", "ph-ink ph-b") + tx(o[0] + e2[0] - 6, o[1] + e2[1] + 4, "E₂", "ph-ink ph-b", "end") +
          tx(o[0] + 8, o[1] + e1[1] + e2[1] + 4, "E", "ph-hl ph-b") +
          tx(180, 278, "l", "ph-mut", "middle") + tx(180, 300, "E = E₁y + E₂y = 2q cos30° / (4πε₀l²)", "ph-ink", "middle", 11);
      },
    },
    {
      title: "Nel centro C il campo è nullo",
      text: "Nel centro C le tre cariche sono alla stessa distanza: i tre campi hanno lo **stesso modulo** e sono a **120°** l'uno dall'altro.|Messi in fila, punta dopo coda, chiudono un triangolo: la somma è zero, E(C) = E₁ + E₂ + E₃ = 0. Ogni campo da solo non è zero. Slide 3.1 p. 42.",
      draw: () => {
        const L = 46, es: Pt[] = TRI.map(c => { const dx = TC[0] - c.x, dy = TC[1] - c.y, d = Math.hypot(dx, dy); return [L * dx / d, L * dy / d]; });
        let s = triangle();
        es.forEach((e, i) => { s += vec(TC[0], TC[1], e[0], e[1], "ph-ink") + tx(TC[0] + e[0] * 1.35, TC[1] + e[1] * 1.35 + 4, "E" + "₁₂₃"[i], "ph-ink ph-b", "middle"); });
        s += `<circle class="ph-ink" cx="${TC[0]}" cy="${TC[1].toFixed(1)}" r="2.5" fill="currentColor"/>` + tx(TC[0] + 8, TC[1] + 16, "C", "ph-hl ph-b");
        // head to tail: the three vectors close a triangle
        let x = 300, y = 80;
        for (const e of es) { s += vec(x, y, e[0], e[1], "ph-hl"); x += e[0]; y += e[1]; }
        return s + tx(314, 100, "in fila:", "ph-hl", "middle", 11) + tx(314, 116, "somma = 0", "ph-hl ph-b", "middle", 11) + tx(180, 300, "E(C) = E₁ + E₂ + E₃ = 0", "ph-ink ph-b", "middle", 12);
      },
    },
    {
      title: "Prova tu: sposta la sonda",
      ctl: [["tx", "P · x", 20, 340, 5, 190], ["ty", "P · y", 20, 290, 5, 215]],
      text: "Muovi P vicino al centro C: i tre campi quasi si annullano e la risultante E diventa piccola. Vicino a C, allontanandoti dal centro E cresce.|Il valore è in unità del campo di una sola carica in C. Nel §4 si vede che C è un punto di equilibrio **instabile**. Slide 3.1 pp. 41–42, 54.",
      draw: v => {
        const px = v.tx, py = v.ty, near = TRI.some(c => Math.hypot(px - c.x, py - c.y) < 16);
        let s = triangle(false) + `<circle class="ph-hl" cx="${TC[0]}" cy="${TC[1].toFixed(1)}" r="2.5" fill="currentColor"/>` + tx(TC[0] - 8, TC[1] + 16, "C", "ph-hl ph-b", "end");
        if (!near) {
          const raw = TRI.map(c => fieldOf(c, px, py)), sum: Pt = [raw.reduce((a, e) => a + e[0], 0), raw.reduce((a, e) => a + e[1], 0)];
          const fit = fitAll([...raw, sum], 80);
          for (const e of fit.slice(0, 3)) s += vec(px, py, e[0], e[1], "ph-mut");
          s += vec(px, py, fit[3][0], fit[3][1], "ph-hl ph-thick");
          const unit = Math.hypot(...fieldOf(TRI[0], TC[0], TC[1])); // one charge's field at C
          s += tx(10, 300, "|E| = " + num(Math.hypot(sum[0], sum[1]) / unit) + "  (1 = campo di una carica in C)", "ph-ink", "start", 11);
        } else s += tx(10, 300, "P è troppo vicino a una carica", "ph-ink", "start", 11);
        return s + probe(px, py);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Gauss (§3) */

const BC: Pt = [160, 155];
/** Radius of the closed surface S at angle a (a smooth blob around BC). */
const blobR = (a: number): number => 92 * (1 + 0.16 * Math.cos(2 * a) + 0.08 * Math.sin(3 * a));
const blobPts = (): Pt[] => Array.from({ length: 96 }, (_, k) => { const a = 2 * Math.PI * k / 96, r = blobR(a); return [BC[0] + r * Math.cos(a), BC[1] + r * Math.sin(a)] as Pt; });
const inBlob = (x: number, y: number): boolean => Math.hypot(x - BC[0], y - BC[1]) < blobR(Math.atan2(y - BC[1], x - BC[0]));
const blob = (cls = "ph-ink ph-fill"): string => poly(blobPts(), cls, true);

/** Annular sector between radii ra and rb seen from the charge at (qx,qy), half-angle al; face b spherical, or flat and tilted by th. */
function sector(qx: number, qy: number, ra: number, rb: number, al: number, th = 0): { s: string; b1: Pt; b2: Pt } {
  const P = (r: number, a: number): Pt => [qx + r * Math.cos(a), qy + r * Math.sin(a)];
  const sb = (a: number): number => rb / (Math.cos(a) + Math.sin(a) * Math.tan(th)); // where the tilted face meets the ray at angle a
  const b1 = P(sb(-al), -al), b2 = P(sb(al), al);
  const arcA: Pt[] = Array.from({ length: 9 }, (_, k) => P(ra, -al + 2 * al * k / 8));
  // face b: a spherical arc centred on q, or a straight tilted face when th ≠ 0
  const faceB: Pt[] = th ? [b2, b1] : Array.from({ length: 9 }, (_, k) => P(rb, al - 2 * al * k / 8));
  const s = poly([...arcA, ...faceB], "ph-ink ph-fill", true);
  return { s, b1, b2 };
}

const gauss: FigDef = {
  id: "f03Gauss", title: "Flusso di E e legge di Gauss", sub: "Superficie chiusa, carica dentro o fuori",
  steps: [
    {
      title: "Il flusso attraverso una superficie chiusa",
      text: "Il **flusso** di E è l'integrale sulla superficie della componente normale del campo, ∮ E·n da, con n uscente (frecce gialle).|Dove E esce, E·n è positivo; dove entra, è negativo. In questo campo uniforme, senza cariche dentro S, i contributi si compensano. Slide 3.1 p. 30.",
      draw: () => {
        let s = "";
        for (let k = 0; k < 7; k++) { const y = 40 + k * 38; s += vec(12, y, 336, 0, "ph-mut"); }
        s += blob();
        for (let k = 0; k < 8; k++) {
          const a = k * 45 * DEG, r = blobR(a), x = BC[0] + r * Math.cos(a), y = BC[1] + r * Math.sin(a);
          // outward normal from the gradient of the radius function
          const h = 1e-3, dr = (blobR(a + h) - blobR(a - h)) / (2 * h), tX = dr * Math.cos(a) - r * Math.sin(a), tY = dr * Math.sin(a) + r * Math.cos(a);
          const tl = Math.hypot(tX, tY), nx = tY / tl, ny = -tX / tl;
          s += vec(x, y, 30 * nx, 30 * ny, "ph-hl");
          if (Math.abs(nx) > .5) s += tx(x + 36 * nx, y + 36 * ny + 4, nx > 0 ? "+" : "−", (nx > 0 ? "ph-pos" : "ph-neg") + " ph-b", "middle", 15);
        }
        return s + tx(BC[0], BC[1] + 4, "S", "ph-ink ph-b", "middle", 14) + tx(330, 26, "E", "ph-mut ph-b", "end") + tx(BC[0] + 40, BC[1] - 50, "n", "ph-hl ph-b") +
          tx(180, 304, "Φ = ∮ E·n da", "ph-ink ph-b", "middle", 13);
      },
    },
    {
      title: "Scatola senza carica: flusso nullo",
      ctl: [["ra", "distanza", 70, 190, 10, 100]],
      text: "Una scatola con due facce sferiche (a e b) centrate su q e fianchi radiali. Sui fianchi E è tangente: flusso zero.|Sulle facce E cala come 1/r², l'area cresce come r²: il prodotto non dipende da r. Quello che entra da a esce da b, il flusso totale è **nullo**. Muovi la scatola. Slide 3.1 pp. 30–34.",
      draw: v => {
        const qx = 30, qy = 160, ra = v.ra, rb = ra + 70, al = 13 * DEG, { s } = sector(qx, qy, ra, rb, al);
        let o = ln(qx, qy, qx + 330 * Math.cos(al), qy + 330 * Math.sin(al), "ph-mut ph-dash") + ln(qx, qy, qx + 330 * Math.cos(-al), qy + 330 * Math.sin(-al), "ph-mut ph-dash") + s;
        const La = 26 * (110 / ra) ** 2, Lb = 26 * (110 / rb) ** 2;
        o += vec(qx + ra - La, qy, La, 0, "ph-neg ph-thick") + vec(qx + rb, qy, Lb, 0, "ph-pos ph-thick");
        o += tx(qx + ra - 4, qy + 40, "a", "ph-ink ph-b", "end") + tx(qx + rb + 4, qy + 52, "b", "ph-ink ph-b") + charge(qx, qy, 1) + tx(qx, qy + 26, "q", "ph-pos ph-b", "middle");
        const fa = (110 / ra) ** 2 * (ra / 110) ** 2; // = 1: E ∝ 1/r², area ∝ r²
        return o + tx(10, 30, "entra da a:  E·area = −" + num(fa), "ph-neg") + tx(10, 50, "esce da b:   E·area = +" + num(fa), "ph-pos") +
          tx(10, 74, "flusso totale = 0", "ph-hl ph-b") + tx(10, 296, "E ∝ 1/r², area ∝ r²", "ph-mut", "start", 11);
      },
    },
    {
      title: "Faccia inclinata",
      ctl: [["th", "inclinazione θ°", 0, 50, 5, 30]],
      text: "Se la faccia b è inclinata di un angolo θ, la componente normale E·n cala di un fattore **cos θ**, ma l'area cresce di un fattore **1/cos θ**: il prodotto non dipende da θ.|Ogni superficie chiusa si divide in pezzi così: se non contiene cariche, il flusso è **zero**. Slide 3.1 pp. 31–34.",
      draw: v => {
        const qx = 30, qy = 160, ra = 80, rb = 150, al = 13 * DEG, th = v.th * DEG, { s, b1, b2 } = sector(qx, qy, ra, rb, al, th);
        const mx = (b1[0] + b2[0]) / 2, my = (b1[1] + b2[1]) / 2;
        let o = ln(qx, qy, qx + 330 * Math.cos(al), qy + 330 * Math.sin(al), "ph-mut ph-dash") + ln(qx, qy, qx + 330 * Math.cos(-al), qy + 330 * Math.sin(-al), "ph-mut ph-dash") + s;
        o += vec(mx, my, 46, 0, "ph-ink ph-thick") + tx(mx + 50, my + 4, "E", "ph-ink ph-b");
        o += vec(mx, my, 46 * Math.cos(th), 46 * Math.sin(th), "ph-hl ph-thick") + tx(mx + 48 * Math.cos(th) + 2, my + 48 * Math.sin(th) + 14, "n", "ph-hl ph-b");
        if (v.th > 0) o += tx(mx + 26, my + 16, "θ", "ph-hl", "start", 11);
        o += charge(qx, qy, 1) + tx(qx, qy + 26, "q", "ph-pos ph-b", "middle") + tx(qx + ra - 4, qy + 40, "a", "ph-ink ph-b", "end") + tx(b2[0] + 6, b2[1] + 14, "b", "ph-ink ph-b");
        const c = Math.cos(th);
        return o + tx(10, 30, "E·n = E cos θ  → ×" + num(c), "ph-ink") + tx(10, 50, "area = A / cos θ → ×" + num(1 / c), "ph-ink") +
          tx(10, 74, "E·n · area → ×" + num(c * (1 / c)), "ph-hl ph-b");
      },
    },
    {
      title: "Carica dentro: flusso q/ε₀",
      text: "Se la carica è **dentro** S, i contributi hanno tutti lo stesso segno: il flusso non è zero.|Si circonda q con una piccola sfera S′. Fra S e S′ non ci sono cariche, quindi il flusso attraverso S è uguale a quello attraverso S′: 4πr² · q/(4πε₀r²) = **q/ε₀**. Slide 3.1 pp. 35–40.",
      draw: () => {
        const q = { x: BC[0] - 10, y: BC[1] + 10, q: 1 };
        let s = blob();
        for (let k = 0; k < 12; k++) { const a = k * 30 * DEG + 15 * DEG; s += ln(q.x + 30 * Math.cos(a), q.y + 30 * Math.sin(a), q.x + 150 * Math.cos(a), q.y + 150 * Math.sin(a), "ph-mut"); s += vec(q.x + 120 * Math.cos(a), q.y + 120 * Math.sin(a), 14 * Math.cos(a), 14 * Math.sin(a), "ph-mut"); }
        s += circ(q.x, q.y, 28, "ph-hl ph-dash") + charge(q.x, q.y, 1);
        return s + tx(BC[0] + 70, BC[1] - 80, "S", "ph-ink ph-b", "start", 14) + tx(q.x + 22, q.y + 38, "S′", "ph-hl ph-b") +
          tx(180, 304, "flusso attraverso S = flusso attraverso S′ = q/ε₀", "ph-ink", "middle", 11);
      },
    },
    {
      title: "Prova tu: sposta la carica",
      ctl: [["qx", "carica · x", 20, 340, 5, 150]],
      text: "Muovi la carica dentro e fuori da S. Fuori, ogni linea di campo che entra in S poi ne esce (punti blu e rossi in coppia): flusso **0**. Dentro, le linee escono e basta: flusso **q/ε₀**.|Il flusso dipende solo dalla carica interna: ∮ E·n da = 0 se q è fuori, q/ε₀ se q è dentro. Slide 3.1 pp. 36–40.",
      draw: v => {
        const qx = v.qx, qy = BC[1], inside = inBlob(qx, qy);
        let s = blob(), dots = "";
        for (let k = 0; k < 16; k++) {
          const a = 2 * Math.PI * k / 16 + .1, ca = Math.cos(a), sa = Math.sin(a);
          // start the trace right at the charge, so that a charge just outside S still gets both crossings
          let r = 0.5, was = inBlob(qx + r * ca, qy + r * sa), end = 12;
          for (; r < 520; r += 1.5) {
            const x = qx + r * ca, y = qy + r * sa;
            if (x < 0 || y < 0 || x > 360 || y > 310) break;
            end = r;
            const now = inBlob(x, y);
            if (now !== was) dots += `<circle class="${now ? "ph-neg" : "ph-pos"}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.4" fill="currentColor"/>`;
            was = now;
          }
          s += ln(qx + 12 * ca, qy + 12 * sa, qx + end * ca, qy + end * sa, "ph-mut");
        }
        s += dots + charge(qx, qy, 1) + tx(BC[0] + 64, BC[1] - 86, "S", "ph-ink ph-b", "start", 14);
        return s + tx(10, 22, inside ? "q dentro S" : "q fuori da S", "ph-ink") +
          tx(10, 300, inside ? "Φ = q/ε₀" : "Φ = 0  (entra = esce)", "ph-hl ph-b", "start", 15) +
          tx(350, 300, "● entra  ", "ph-neg", "end", 11) + tx(350, 284, "● esce  ", "ph-pos", "end", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Gauss with symmetry (§4) */

export const G0: Pt = [44, 262]; // graph origin (also used by f03b.ts)
/** Axes of a graph: horizontal label hx, vertical label vy, optional signed (zero line in the middle). */
export function axes(hx: string, vy: string, mid = false): string {
  const y0 = mid ? 160 : G0[1];
  return arrow(G0[0], y0, 344, y0, "ph-mut") + arrow(G0[0], 290, G0[0], 24, "ph-mut") +
    tx(340, y0 + 18, hx, "ph-mut", "end") + tx(G0[0] + 6, 30, vy, "ph-mut");
}
/** A curve of y(x) on the graph (pixel units), split where y is not finite. */
export function curve(f: (x: number) => number, x0: number, x1: number, cls: string): string {
  const pts: Pt[] = [];
  for (let x = x0; x <= x1 + .01; x += 2) { const y = f(x); if (Number.isFinite(y)) pts.push([x, Math.max(20, y)]); }
  return pts.length > 1 ? poly(pts, cls) : "";
}
/** Marker on a graph at (x,y) with a dashed drop line to the axis at y0. */
export const mark = (x: number, y: number, y0: number, lab: string): string =>
  ln(x, y0, x, y, "ph-hl ph-dash") + `<circle class="ph-hl" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="currentColor"/>` + tx(x + 8, y - 8, lab, "ph-hl ph-b", "start", 11);
/** Hatch lines inside a circle (a charged ball). */
function ball(cx: number, cy: number, R: number): string {
  let s = circ(cx, cy, R, "ph-pos ph-fill");
  const n = Math.SQRT1_2; // hatch at 45°: chords at offset c from the centre, along (1,1)/√2
  for (let c = -R + 7; c < R - 3; c += 9) { const h = Math.sqrt(R * R - c * c); s += ln(cx + c * n - h * n, cy + c * n + h * n, cx + c * n + h * n, cy + c * n - h * n, "ph-pos"); }
  return s;
}

/** Vertical charged plane (seen edge-on in perspective), at x, with sign. */
function plane(x: number, q: number, lab: string): string {
  const cls = q > 0 ? "ph-pos" : "ph-neg";
  let s = poly([[x - 14, 46], [x + 14, 22], [x + 14, 262], [x - 14, 286]], cls + " ph-fill", true);
  for (let y = 52; y < 262; y += 22) s += tx(x, y + 4, q > 0 ? "+" : "−", cls + " ph-b", "middle", 12);
  return s + tx(x, 304, lab, cls + " ph-b", "middle", 12);
}

function gaussSym(o: SceneOpt): FigStep[] {
  const g = o.g;
  if (g === "filo") {
    const cy = 150;
    const wire = (): string => `<line class="ph-pos" x1="10" y1="${cy}" x2="350" y2="${cy}" stroke="currentColor" stroke-width="4"/>` + tx(346, cy - 10, "λ", "ph-pos ph-b", "end", 14);
    return [
      {
        title: "Filo infinito: E radiale",
        text: "Un filo infinito con carica λ per unità di lunghezza. Per simmetria E è **radiale** (perpendicolare al filo) e ha lo stesso modulo a ugual distanza r.|Slide 3.1 pp. 57–60.",
        draw: () => {
          let s = wire();
          for (let x = 40; x <= 320; x += 56) for (const sg of [-1, 1]) s += vec(x, cy + sg * 12, 0, sg * 50, "ph-ink");
          return s + tx(180, 290, "E ⊥ filo, uguale a ugual distanza", "ph-ink", "middle", 12);
        },
      },
      {
        title: "Il cilindro gaussiano",
        ctl: [["r", "raggio r", 0.5, 4, 0.1, 2]],
        text: "Superficie gaussiana: un cilindro di raggio r e lunghezza L coassiale al filo. Sulle due basi E è tangente: flusso **zero**. Sulla superficie laterale E è perpendicolare e costante.|2πrL · E = λL/ε₀, quindi **E = λ/(2πε₀r)**. Slide 3.1 pp. 57–60.",
        draw: v => {
          const R = 25 * v.r, x1 = 100, x2 = 260;
          let s = wire() + ln(x1, cy - R, x2, cy - R, "ph-hl") + ln(x1, cy + R, x2, cy + R, "ph-hl") + ell(x1, cy, Math.max(4, R * .3), R, "ph-hl ph-dash") + ell(x2, cy, Math.max(4, R * .3), R, "ph-hl");
          const L = 34 / v.r;
          for (const x of [130, 180, 230]) for (const sg of [-1, 1]) s += vec(x, cy + sg * R, 0, sg * L, "ph-ink");
          s += tx(x2 + 8, cy - R - 6, "r = " + num(v.r), "ph-hl ph-b", "start", 11) + tx(155, cy - R - 8, "L", "ph-hl", "middle", 11);
          return s + tx(10, 280, "2πrL·E = λL/ε₀", "ph-ink ph-b", "start", 13) + tx(10, 300, "E = λ/(2πε₀r) ∝ 1/r", "ph-ink", "start", 12);
        },
      },
      {
        title: "Il grafico: E cala come 1/r",
        ctl: [["r", "raggio r", 0.5, 4, 0.1, 2]],
        text: "Il campo del filo cala come **1/r**, più lentamente del campo di una carica puntiforme (1/r²).|Il valore è in unità di λ/(2πε₀) con r in metri. Slide 3.1 pp. 57–60.",
        draw: v => {
          const sx = 72, sy = 110; // px per unit r, px per unit E
          return axes("r", "E") + curve(x => G0[1] - sy / ((x - G0[0]) / sx), G0[0] + 0.45 * sx, 340, "ph-ink") +
            mark(G0[0] + v.r * sx, G0[1] - sy / v.r, G0[1], "E = " + num(1 / v.r)) + tx(200, 60, "E = λ/(2πε₀r)", "ph-ink ph-b", "start", 13);
        },
      },
    ];
  }
  if (g === "piano") {
    const px = 180;
    return [
      {
        title: "Piano infinito: E perpendicolare",
        text: "Un piano infinito con carica σ per unità di area. Per simmetria E è **perpendicolare al piano** ovunque, uscente da entrambi i lati se σ > 0.|Slide 3.1 pp. 58–60.",
        draw: () => {
          let s = plane(px, 1, "σ");
          for (let y = 60; y <= 260; y += 40) s += vec(px + 22, y, 70, 0, "ph-ink") + vec(px - 22, y, -70, 0, "ph-ink");
          return s;
        },
      },
      {
        title: "La scatola gaussiana",
        ctl: [["z", "distanza z", 0.5, 4, 0.1, 2]],
        text: "Superficie gaussiana: una scatola che taglia il piano, con due facce di area A parallele al piano. Sui fianchi E è tangente: flusso zero.|2A · E = Aσ/ε₀, quindi **E = σ/(2ε₀)**: non dipende dalla distanza. Muovi z, le frecce restano uguali. Slide 3.1 pp. 58–60.",
        draw: v => {
          const d = 30 * v.z;
          let s = plane(px, 1, "σ") + poly([[px - d, 120], [px + d, 120], [px + d, 190], [px - d, 190]], "ph-hl ph-dash", true);
          s += vec(px + d, 155, 50, 0, "ph-ink ph-thick") + vec(px - d, 155, -50, 0, "ph-ink ph-thick") +
            tx(px + d + 2, 112, "A", "ph-hl ph-b") + tx(px - d - 2, 112, "A", "ph-hl ph-b", "end") + tx(px + d / 2, 206, "z", "ph-hl", "middle", 11);
          return s + tx(10, 30, "2A·E = Aσ/ε₀", "ph-ink ph-b", "start", 13) + tx(10, 50, "E = σ/(2ε₀)", "ph-ink", "start", 12);
        },
      },
      {
        title: "Il grafico: un salto di σ/ε₀",
        ctl: [["z", "distanza z", -4, 4, 0.1, 2]],
        text: "La componente di E perpendicolare al piano vale +σ/(2ε₀) da un lato e −σ/(2ε₀) dall'altro: è **discontinua** e salta di **σ/ε₀** attraversando il piano.|E(z → 0⁺) − E(z → 0⁻) = σ/ε₀. Lo stesso succede sulla sfera carica in superficie. Slide 3.1 pp. 59–60.",
        draw: v => {
          const x0 = 194, sx = 36, h = 60, y0 = 160;
          let s = arrow(40, y0, 344, y0, "ph-mut") + arrow(x0, 290, x0, 24, "ph-mut") + tx(340, y0 + 18, "z", "ph-mut", "end") + tx(x0 + 6, 30, "E", "ph-mut");
          s += ln(40, y0 + h, x0, y0 + h, "ph-ink") + ln(x0, y0 - h, 340, y0 - h, "ph-ink") + ln(x0, y0 + h, x0, y0 - h, "ph-hl ph-dash");
          s += tx(x0 + 8, y0 - h - 8, "+σ/(2ε₀)", "ph-ink", "start", 11) + tx(x0 - 8, y0 + h + 18, "−σ/(2ε₀)", "ph-ink", "end", 11) + tx(x0 - 8, y0 + 34, "salto σ/ε₀", "ph-hl ph-b", "end", 11);
          const z = v.z, x = x0 + z * sx, y = z === 0 ? y0 : y0 - Math.sign(z) * h;
          return s + mark(x, y, y0, z ? "E = " + (z > 0 ? "+" : "−") + "σ/(2ε₀)" : "z = 0: sul piano");
        },
      },
    ];
  }
  if (g === "duepiani") {
    const xa = 130, xb = 230;
    return [
      {
        title: "Due piani: i campi di ciascuno",
        text: "Due piani paralleli con +σ e −σ. Ognuno da solo dà σ/(2ε₀): **uscente** dal piano positivo (rosso, in alto), **entrante** nel piano negativo (blu, in basso).|Slide 3.1 p. 60.",
        draw: () => {
          let s = plane(xa, 1, "+σ") + plane(xb, -1, "−σ");
          for (const y of [70, 110]) s += vec(xa - 20, y, -50, 0, "ph-pos") + vec(xa + 20, y, 50, 0, "ph-pos") + vec(xb + 20, y, 50, 0, "ph-pos");
          for (const y of [200, 240]) s += vec(xa - 70, y, 50, 0, "ph-neg") + vec(xb - 70, y, 50, 0, "ph-neg") + vec(xb + 70, y, -50, 0, "ph-neg");
          return s + tx(10, 30, "E di +σ", "ph-pos ph-b", "start", 11) + tx(10, 290, "E di −σ", "ph-neg ph-b", "start", 11);
        },
      },
      {
        title: "Sovrapposizione: σ/ε₀ fra i piani, 0 fuori",
        text: "Si sommano i due campi. **Fra i piani** hanno lo stesso verso e si sommano: E = σ/ε₀. **Fuori** hanno verso opposto e si annullano: E = 0.|Slide 3.1 p. 60.",
        draw: () => {
          let s = plane(xa, 1, "+σ") + plane(xb, -1, "−σ");
          for (const y of [80, 130, 180, 230]) s += vec(xa + 20, y, 60, 0, "ph-hl ph-thick");
          return s + tx(xb + 60, 160, "E = 0", "ph-ink ph-b", "middle", 13) + tx(xa - 60, 160, "E = 0", "ph-ink ph-b", "middle", 13) + tx(180, 40, "σ/ε₀", "ph-hl ph-b", "middle", 13);
        },
      },
      {
        title: "Il grafico di E",
        ctl: [["z", "posizione z", -4, 4, 0.1, 0]],
        text: "E vale **σ/ε₀** fra i piani e **0** fuori. Attraversando ciascun piano salta di σ/ε₀.|È la base del condensatore piano (§8). Slide 3.1 p. 60.",
        draw: v => {
          const x0 = 194, sx = 36, h = 120, y0 = 250, za = -1.5, zb = 1.5, X = (z: number): number => x0 + z * sx;
          let s = arrow(40, y0, 344, y0, "ph-mut") + arrow(x0, 290, x0, 24, "ph-mut") + tx(340, y0 + 18, "z", "ph-mut", "end") + tx(x0 + 6, 30, "E", "ph-mut");
          s += ln(40, y0, X(za), y0, "ph-ink") + ln(X(za), y0 - h, X(zb), y0 - h, "ph-ink") + ln(X(zb), y0, 340, y0, "ph-ink") +
            ln(X(za), y0, X(za), y0 - h, "ph-ink ph-dash") + ln(X(zb), y0, X(zb), y0 - h, "ph-ink ph-dash");
          s += tx(X(za), y0 + 18, "+σ", "ph-pos ph-b", "middle", 11) + tx(X(zb), y0 + 18, "−σ", "ph-neg ph-b", "middle", 11) + tx(X(za) - 6, y0 - h + 4, "σ/ε₀", "ph-ink", "end", 11);
          const z = v.z, inn = z > za && z < zb;
          return s + mark(X(z), inn ? y0 - h : y0, y0, inn ? "E = σ/ε₀" : "E = 0");
        },
      },
    ];
  }
  // sfera
  const sR = 110; // px per R on the graphs
  const sphGraph = (v: FigVals, which: "out" | "in" | "surf"): string => {
    const h = 170, X = (r: number): number => G0[0] + r * sR, Rx = X(1);
    let s = axes("r", "E") + ln(Rx, G0[1], Rx, G0[1] - h - 10, "ph-mut ph-dash") + tx(Rx, G0[1] + 16, "R", "ph-mut ph-b", "middle");
    const out = curve(x => G0[1] - h / ((x - G0[0]) / sR) ** 2, Rx, 340, which === "out" ? "ph-hl" : "ph-ink");
    const inV = ln(G0[0], G0[1], Rx, G0[1] - h, which === "in" ? "ph-hl" : "ph-ink");
    const inS = ln(G0[0], G0[1] - 1, Rx, G0[1] - 1, "ph-hl") + ln(Rx, G0[1], Rx, G0[1] - h, "ph-hl ph-dash");
    s += out + (which === "surf" ? inS + tx(Rx - 8, G0[1] - h / 2, "salto σ/ε₀", "ph-hl ph-b", "end", 11) : inV);
    const r = v.r, E = r >= 1 ? 1 / (r * r) : which === "surf" ? 0 : r;
    s += mark(X(r), G0[1] - h * E, G0[1], "E = " + num(E));
    const lab = which === "out" ? "fuori: Q/(4πε₀r²)" : which === "in" ? "dentro: ρr/(3ε₀)" : "dentro: 0";
    return s + tx(340, 40, lab, "ph-hl ph-b", "end", 12) + tx(340, 58, "E in unità di E(R)", "ph-mut", "end", 10);
  };
  return [
    {
      title: "Sfera carica: la superficie gaussiana",
      ctl: [["r", "r / R", 0.1, 2.4, 0.05, 1.6]],
      text: "Una sfera di raggio R uniformemente carica in volume, carica totale Q. Per simmetria E è radiale e uguale su ogni sfera concentrica: si sceglie come superficie gaussiana una sfera di raggio r.|4πr² · E = Q_int/ε₀, dove Q_int è la carica **dentro** la sfera gaussiana. Muovi r. Slide 3.1 p. 52.",
      draw: v => {
        const cx = 130, cy = 155, R = 50, r = v.r * R, E = v.r >= 1 ? 1 / (v.r * v.r) : v.r;
        let s = ball(cx, cy, R) + circ(cx, cy, r, "ph-hl ph-dash");
        for (let k = 0; k < 8; k++) { const a = k * 45 * DEG + 22.5 * DEG; s += vec(cx + r * Math.cos(a), cy + r * Math.sin(a), 40 * E * Math.cos(a), 40 * E * Math.sin(a), "ph-ink"); }
        const qin = v.r >= 1 ? "Q" : "Q·(r/R)³ = " + num(v.r ** 3) + " Q";
        return s + tx(cx, cy + 4, "R", "ph-ink ph-b", "middle") + tx(10, 28, "4πr²·E = Q_int/ε₀", "ph-ink ph-b", "start", 12) +
          tx(10, 284, "Q_int = " + qin, "ph-hl", "start", 12) + tx(10, 302, v.r >= 1 ? "r ≥ R: tutta la carica è dentro" : "r < R: solo una parte della carica", "ph-mut", "start", 11);
      },
    },
    {
      title: "Fuori: come una carica puntiforme",
      ctl: [["r", "r / R", 0.1, 2.4, 0.05, 1.6]],
      text: "Fuori dalla sfera (r > R) la sfera gaussiana racchiude tutta la carica Q: 4πr²E = Q/ε₀, quindi **E = Q/(4πε₀r²)**.|È lo stesso campo di una carica puntiforme Q messa nel centro. Slide 3.1 p. 52.",
      draw: v => sphGraph(v, "out"),
    },
    {
      title: "Dentro, carica in volume: E cresce con r",
      ctl: [["r", "r / R", 0.1, 2.4, 0.05, 1.6]],
      text: "Esempio 3.2. Dentro (r < R) la sfera gaussiana racchiude solo ρ·(4/3)πr³. Allora 4πr²E = ρ(4/3)πr³/ε₀, cioè **E = ρr/(3ε₀)**: il campo cresce **linearmente** dal centro, dove vale zero.|Slide 3.1 p. 53.",
      draw: v => sphGraph(v, "in"),
    },
    {
      title: "Carica solo in superficie: dentro E = 0",
      ctl: [["r", "r / R", 0.1, 2.4, 0.05, 1.6]],
      text: "Esempio 3.1. Se la carica sta solo sulla superficie, una sfera gaussiana interna **non racchiude carica**: dentro E = 0.|Appena fuori E = σ/ε₀: attraversando la superficie carica il campo salta di σ/ε₀, come per il piano. Slide 3.1 pp. 53, 59.",
      draw: v => sphGraph(v, "surf"),
    },
  ];
}

const gaussSymFig: FigDef = {
  id: "f03GaussSym", title: "Gauss e simmetria", sub: "Sfera, filo, piano, due piani",
  vars: [["g", "Carica", [["sfera", "sfera"], ["filo", "filo"], ["piano", "piano"], ["duepiani", "due piani"]]]],
  def: { g: "sfera" },
  build: gaussSym,
};

/* ------------------------------------------------------------------ Potential (§5) */

// q = 1 nC at Q, 100 px = 1 m, so q/(4πε₀) = 9 V·m and φ = 9/r volt
const PQ: Pt = [45, 268], PX = 100, KQ = 9, RA = 0.9, RB = 2.3, AA = 15 * DEG, AB = 55 * DEG;
const polar = (r: number, a: number): Pt => [PQ[0] + r * PX * Math.cos(a), PQ[1] - r * PX * Math.sin(a)];
const PA = polar(RA, AA), PB = polar(RB, AB);
/** Quadratic path from a to b bent sideways by bend (−1…1). */
function bent(bend: number, from = PA, to = PB): Pt[] {
  const mx = (from[0] + to[0]) / 2, my = (from[1] + to[1]) / 2, dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy);
  const c: Pt = [mx + bend * 120 * dy / L * -1, my + bend * 120 * dx / L];
  return Array.from({ length: 81 }, (_, k) => { const t = k / 80, u = 1 - t; return [u * u * from[0] + 2 * u * t * c[0] + t * t * to[0], u * u * from[1] + 2 * u * t * c[1] + t * t * to[1]] as Pt; });
}
/** w_ext = −∫E·ds along a polyline, in volt (E of the point charge, 1 nC). */
function work(pts: Pt[]): number {
  let w = 0;
  for (let k = 1; k < pts.length; k++) {
    const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], mx = ((x0 + x1) / 2 - PQ[0]) / PX, my = -((y0 + y1) / 2 - PQ[1]) / PX;
    const r = Math.hypot(mx, my), e = KQ / (r * r), ex = e * mx / r, ey = e * my / r;
    w -= ex * (x1 - x0) / PX + ey * -(y1 - y0) / PX;
  }
  return w;
}
const arc = (r: number, a0: number, a1: number): Pt[] => Array.from({ length: 25 }, (_, k) => polar(r, a0 + (a1 - a0) * k / 24));
function stairs(n: number): { pts: Pt[]; arcs: Pt[][]; rads: Pt[][] } {
  const pts: Pt[] = [PA], arcs: Pt[][] = [], rads: Pt[][] = [];
  for (let k = 0; k < n; k++) {
    const r0 = RA + (RB - RA) * k / n, r1 = RA + (RB - RA) * (k + 1) / n, a0 = AA + (AB - AA) * k / n, a1 = AA + (AB - AA) * (k + 1) / n;
    const c = arc(r0, a0, a1); arcs.push(c); pts.push(...c.slice(1));
    const rd: Pt[] = Array.from({ length: 61 }, (_, j) => polar(r0 + (r1 - r0) * j / 60, a1)); rads.push(rd); pts.push(...rd.slice(1));
  }
  return { pts, arcs, rads };
}
const ends = (): string =>
  `<circle class="ph-ink" cx="${PA[0].toFixed(1)}" cy="${PA[1].toFixed(1)}" r="3.5" fill="currentColor"/><circle class="ph-ink" cx="${PB[0].toFixed(1)}" cy="${PB[1].toFixed(1)}" r="3.5" fill="currentColor"/>` +
  tx(PA[0] + 8, PA[1] + 14, "a", "ph-ink ph-b", "start", 13) + tx(PB[0] + 8, PB[1] - 4, "b", "ph-ink ph-b", "start", 13) +
  charge(PQ[0], PQ[1], 1) + tx(PQ[0], PQ[1] + 28, "q = 1 nC", "ph-pos ph-b", "start", 11);
/** Arrowhead in the middle of a polyline (the direction of travel). */
function midArrow(pts: Pt[], cls: string): string {
  const m = Math.floor(pts.length / 2), [x0, y0] = pts[m - 1], [x1, y1] = pts[m + 1], a = Math.atan2(y1 - y0, x1 - x0);
  return arrow(pts[m][0] - 8 * Math.cos(a), pts[m][1] - 8 * Math.sin(a), pts[m][0] + 4 * Math.cos(a), pts[m][1] + 4 * Math.sin(a), cls);
}
const V_AB = KQ / RB - KQ / RA; // φ(b) − φ(a)

const potenziale: FigDef = {
  id: "f03Potenziale", title: "Potenziale e lavoro", sub: "Il lavoro non dipende dal percorso",
  steps: [
    {
      title: "Due percorsi da a a b",
      ctl: [["bend", "forma del percorso 2", -1, 1, 0.1, -0.6]],
      text: "Lavoro esterno per unità di carica per portare una carica da a a b contro il campo: w = −∫ E·ds lungo il percorso.|In generale un integrale di linea dipende dal percorso, ma nel campo di una carica puntiforme il risultato è lo **stesso** per ogni percorso. Cambia la forma del percorso 2: i due numeri restano uguali. Slide 3.1 p. 64.",
      draw: v => {
        const p1 = bent(0.8), p2 = bent(v.bend);
        return poly(p1, "ph-ink") + midArrow(p1, "ph-ink") + poly(p2, "ph-hl") + midArrow(p2, "ph-hl") + ends() +
          tx(352, 216, "q = 1 nC, distanze in m", "ph-mut", "end", 10) +
          tx(352, 236, "percorso 1: w = " + num(work(p1)) + " V", "ph-ink", "end", 12) + tx(352, 256, "percorso 2: w = " + num(work(p2)) + " V", "ph-hl", "end", 12);
      },
    },
    {
      title: "Un arco e un tratto radiale",
      text: "Si va da a ad a′ lungo un **arco** centrato su q: E è perpendicolare allo spostamento, lavoro **zero**. Poi da a′ a b lungo il **raggio**: −∫ E·ds = −(q/4πε₀) ∫ dr/r² = (q/4πε₀)(1/r_b − 1/r_a).|Slide 3.1 p. 66.",
      draw: () => {
        const c = arc(RA, AA, AB), ap = c[c.length - 1], rd: Pt[] = [ap, PB];
        const wr = work(Array.from({ length: 41 }, (_, j) => polar(RA + (RB - RA) * j / 40, AB)));
        const m = c[12], am = (AA + AB) / 2; // E ⊥ ds at the middle of the arc
        return ln(PQ[0], PQ[1], PB[0], PB[1], "ph-mut ph-dash") + ln(PQ[0], PQ[1], PA[0], PA[1], "ph-mut ph-dash") +
          poly(c, "ph-hl") + midArrow(c, "ph-hl") + poly(rd, "ph-ink") + midArrow([ap, [(ap[0] + PB[0]) / 2, (ap[1] + PB[1]) / 2], PB], "ph-ink") +
          vec(m[0], m[1], 28 * Math.cos(am), -28 * Math.sin(am), "ph-mut") + tx(m[0] + 30 * Math.cos(am) + 4, m[1] - 30 * Math.sin(am), "E", "ph-mut ph-b") +
          `<circle class="ph-ink" cx="${ap[0].toFixed(1)}" cy="${ap[1].toFixed(1)}" r="3" fill="currentColor"/>` + tx(ap[0] - 8, ap[1] + 4, "a′", "ph-ink ph-b", "end", 13) + ends() +
          tx(352, 236, "arco a → a′: " + num(work(c)) + " V", "ph-hl", "end", 12) + tx(352, 256, "raggio a′ → b: " + num(wr) + " V", "ph-ink", "end", 12) +
          tx(352, 276, "totale: " + num(work(c) + wr) + " V", "ph-ink ph-b", "end", 12);
      },
    },
    {
      title: "Un percorso a gradini",
      ctl: [["n", "gradini", 1, 8, 1, 3]],
      text: "Un percorso a gradini alterna archi e tratti radiali. Gli archi non contano; i tratti radiali, messi insieme, coprono da r_a a r_b. Il lavoro è lo stesso per ogni numero di gradini.|Qualsiasi percorso si approssima così: il lavoro dipende solo da a e da b. Slide 3.1 pp. 66–68.",
      draw: v => {
        const { arcs, rads } = stairs(v.n);
        let s = poly(bent(0.8), "ph-mut ph-dash");
        for (const c of arcs) s += poly(c, "ph-hl");
        for (const r of rads) s += poly(r, "ph-ink");
        const wa = arcs.reduce((t, c) => t + work(c), 0), wr = rads.reduce((t, r) => t + work(r), 0);
        return s + ends() + tx(352, 236, "archi: " + num(wa) + " V", "ph-hl", "end", 12) + tx(352, 256, "tratti radiali: " + num(wr) + " V", "ph-ink", "end", 12) +
          tx(352, 276, "totale: " + num(wa + wr) + " V", "ph-ink ph-b", "end", 12);
      },
    },
    {
      title: "Il potenziale φ = q/(4πε₀r)",
      ctl: [["rb", "r_b (m)", 0.5, 3, 0.1, 2.3]],
      text: "Allora il lavoro si scrive come differenza di una funzione del punto, il **potenziale**: −∫ₐᵇ E·ds = φ(b) − φ(a).|Con il riferimento all'infinito, per una carica puntiforme **φ = q/(4πε₀r)**, in volt. Qui q = 1 nC, quindi q/(4πε₀) = 9 V·m. Slide 3.1 p. 68.",
      draw: v => {
        const sx = 95, sy = 7, X = (r: number): number => G0[0] + r * sx, Y = (p: number): number => G0[1] - p * sy;
        let s = axes("r (m)", "φ (V)") + curve(x => Y(KQ / ((x - G0[0]) / sx)), X(0.3), 340, "ph-ink");
        const fa = KQ / RA, fb = KQ / v.rb;
        s += mark(X(RA), Y(fa), G0[1], "a: φ = " + num(fa) + " V") + mark(X(v.rb), Y(fb), G0[1], "b: φ = " + num(fb) + " V");
        return s + tx(340, 40, "φ = q/(4πε₀r)", "ph-ink ph-b", "end", 13) + tx(340, 60, "φ(b) − φ(a) = " + num(fb - fa) + " V", "ph-hl ph-b", "end", 12);
      },
    },
    {
      title: "Percorso chiuso: lavoro nullo",
      text: "Andata da a a b lungo un percorso, ritorno lungo un altro: i due lavori sono opposti e il totale è **zero**, ∮ E·ds = 0.|Per il teorema di Stokes è la seconda equazione dell'elettrostatica, ∇×E = 0, ricavata qui da Coulomb. Slide 3.1 pp. 69–74.",
      draw: () => {
        const go = bent(0.8), back2 = bent(-0.6).reverse();
        const w1 = work(go), w2 = work(back2);
        return poly(go, "ph-ink") + midArrow(go, "ph-ink") + poly(back2, "ph-hl") + midArrow(back2, "ph-hl") + ends() +
          tx(352, 236, "andata a → b: " + num(w1) + " V", "ph-ink", "end", 12) + tx(352, 256, "ritorno b → a: " + num(w2) + " V", "ph-hl", "end", 12) +
          tx(352, 276, "∮ E·ds = " + num(w1 + w2) + " V", "ph-ink ph-b", "end", 12) + tx(352, 296, "φ(b) − φ(a) = " + num(V_AB) + " V", "ph-mut", "end", 11);
      },
    },
  ],
};

export const F03A: Record<string, FigDef> = {
  f03Maxwell: maxwell, f03Coulomb: coulomb, f03Gauss: gauss, f03GaussSym: gaussSymFig, f03Potenziale: potenziale,
};
