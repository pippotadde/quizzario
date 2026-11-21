// Fisica 2, chapter f01 Introduzione: the fields g and E (§1–2), the magnetic force F = q v × B (§4), arrows and
// field lines (§5), flux through a closed curve (§6) and circulation along a closed curve (§7).
// Drawings follow slides 1 (pages cited in the captions) and the conventions of the chapter text.
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep } from "./types";
import { arrow, charge, circ, fieldAt, fieldLines, head, ln, poly, probe, tx } from "./phys";
import type { PointCharge } from "./phys";
import { num, vec } from "./f03a";

type Pt = [number, number];
type V3 = [number, number, number];
const r1 = (x: number): number => Math.round(x * 10) / 10;
/** Three significant digits with an Italian comma and a real minus sign. */
const g3 = (x: number): string => Math.abs(x) < 1e-12 ? "0" : String(Number(x.toPrecision(3))).replace(".", ",").replace("-", "−");
/** Sign word of a sum: «> 0», «< 0» or «= 0» (|x| < 0,005 counts as zero, as the printed value). */
const signOf = (x: number): number => Math.abs(x) < 0.005 ? 0 : Math.sign(x);
const ctlSign = (k: string, lab: string): FigCtl => [k, lab, -1, 1, 2, 1];

/* ------------------------------------------------------------------ g of the Earth and E of a point charge (§1–2, slide 1 pp. 1–13) */

// G, M_T and R as in the chapter text; g₀ = GM_T/R² ≈ 9,8 m/s², then g(h) = g₀ R²/(R + h)².
const G = 6.67e-11, MT = 5.97e24, RT = 6.37e6;
const G0 = Number((G * MT / RT ** 2).toPrecision(2));
const gAt = (h: number): number => G0 / (1 + h) ** 2;
const EX = 180, EY = 118, ER = 34; // Earth centre and radius (px)
const ctlH: FigCtl = ["h", "altezza h (in raggi R)", 0, 3, 0.25, 0.5];
function earth(): string {
  return circ(EX, EY, ER, "ph-neg ph-fill") + circ(EX, EY, ER, "ph-neg") + tx(EX, EY + 4, "Terra", "ph-ink ph-b", "middle", 11);
}
/** The probe at height h on the right of the Earth, with its g pointing to the centre (length ∝ 1/(R + h)²). */
function gProbe(h: number): string {
  const x = EX + ER * (1 + h);
  return vec(x, EY, -44 / (1 + h) ** 2, 0, "ph-hl ph-thick") + probe(x, EY, "P") +
    (h > 0 ? ln(EX + ER, EY + 16, x, EY + 16, "ph-mut") + tx((EX + ER + x) / 2, EY + 30, "h", "ph-mut ph-b", "middle", 11) : "");
}
const gLines = (h: number): string =>
  tx(10, 266, "h = " + num(h) + " R,  R + h = " + num(1 + h) + " R", "ph-ink", "start", 12) +
  tx(10, 286, "g = " + g3(gAt(h)) + " m/s²", "ph-hl ph-b", "start", 14) +
  tx(10, 304, "g₀ = GM_T/R² ≈ 9,8 m/s², poi diviso (1 + h/R)²", "ph-mut", "start", 11);

/** Field of a point charge q at the centre of the drawing (sign only), radial arrows on two rings. */
function eRings(Q: number): string {
  let s = "";
  // outer ring at twice the radius, arrows a quarter as long (1/r²)
  for (const [r, len] of [[48, 32], [96, 8]] as Pt[]) for (let k = 0; k < 12; k++) {
    const a = Math.PI * k / 6 + Math.PI / 12, ux = Math.cos(a), uy = Math.sin(a);
    // the arrow starts at the point and points away from Q (Q > 0) or towards it (Q < 0)
    s += vec(EX + r * ux, EY + r * uy, Q * len * ux, Q * len * uy, "ph-hl");
  }
  return s + charge(EX, EY, Q) + tx(EX + 14, EY - 12, "Q", "ph-ink ph-b", "start", 12);
}

function campi(o: SceneOpt): FigStep[] {
  if (o.c === "E") {
    const eLine = (Q: number): string => Q > 0 ? "Q > 0: E esce da Q" : "Q < 0: E entra in Q";
    return [
      {
        title: "Il campo di una carica",
        ctl: [ctlSign("Q", "segno di Q (−1 o +1)")],
        text: "Una carica puntiforme **Q** crea intorno a sé il campo **E = KQ/r² r̂**, radiale come g. Se **Q > 0** le frecce escono da Q, se **Q < 0** entrano.|Cambia il segno di Q: il campo resta radiale, cambia solo il verso. Slide 1 pp. 8–13.",
        draw: v => eRings(v.Q) +
          tx(10, 266, eLine(v.Q), "ph-hl ph-b", "start", 13) +
          tx(10, 286, "E radiale, come g: E = KQ/r² r̂", "ph-ink", "start", 12) +
          tx(10, 304, "r̂ va da Q verso il punto", "ph-mut", "start", 11),
      },
      {
        title: "E cala come 1/r²",
        ctl: [ctlSign("Q", "segno di Q (−1 o +1)")],
        text: "Il modulo **E = KQ/r²** (con Q in valore assoluto) cala con il quadrato della distanza: sul cerchio esterno, a distanza doppia, le frecce sono **quattro volte** più corte.|È la stessa legge della gravità. La differenza è il segno: g entra sempre, E esce o entra secondo il segno di Q. Slide 1 pp. 8–13.",
        draw: v => eRings(v.Q) + circ(EX, EY, 48, "ph-mut ph-dash") + circ(EX, EY, 96, "ph-mut ph-dash") +
          tx(EX + 98, EY + 112, "r doppia: E diviso 4", "ph-mut", "end", 10) +
          tx(10, 266, eLine(v.Q), "ph-hl ph-b", "start", 13) +
          tx(10, 286, "E = K|Q|/r², K ≈ 9 × 10⁹ N m²/C²", "ph-ink", "start", 12) +
          tx(10, 304, "unità di E: N/C", "ph-mut", "start", 11),
      },
      {
        title: "Una carica di prova: F = qE",
        ctl: [ctlSign("Q", "segno di Q (−1 o +1)"), ctlSign("q", "segno di q (−1 o +1)")],
        text: "Una carica **q** messa nel campo di Q sente la forza **F = qE**. Con **q > 0** la forza ha il verso di E, con **q < 0** il verso opposto.|Stesso segno: la forza allontana q da Q (repulsione). Segni opposti: la avvicina (attrazione). Q non sente il proprio campo. Le frecce E e F accanto a q sono in scala diversa da quelle del campo. Slide 1 pp. 8–13.",
        draw: v => {
          const px = EX + 124, py = EY;
          return eRings(v.Q) + charge(px, py, v.q) + tx(px, py - 16, "q", "ph-ink ph-b", "middle", 12) +
            // E at the test charge (below it) and the force F = qE (above it)
            vec(px, py + 26, 30 * v.Q, 0, "ph-hl") + tx(px + v.Q * 34, py + 30, "E", "ph-hl ph-b", v.Q > 0 ? "start" : "end", 12) +
            vec(px, py - 30, 30 * v.Q * v.q, 0, "ph-ink ph-thick") + tx(px + v.Q * v.q * 34, py - 26, "F", "ph-ink ph-b", v.Q * v.q > 0 ? "start" : "end", 12) +
            tx(354, py + 50, "E e F: scala diversa", "ph-mut", "end", 10) +
            tx(10, 266, (v.q > 0 ? "q > 0: F nel verso di E" : "q < 0: F opposta a E"), "ph-ink ph-b", "start", 13) +
            tx(10, 286, v.Q * v.q > 0 ? "stesso segno: repulsione" : "segni opposti: attrazione", "ph-hl ph-b", "start", 13) +
            tx(10, 304, "F = qE, modulo F = K|qQ|/r²", "ph-mut", "start", 11);
        },
      },
    ];
  }
  return [
    {
      title: "Il campo g intorno alla Terra",
      ctl: [ctlH],
      text: "Vicino alla Terra la forza su una massa m è **F = mg**. Il campo **g(h)**, di modulo **GM_T/(R + h)²**, punta sempre **verso il centro** della Terra: le frecce entrano.|Sposta P in alto: g resta diretto verso il centro e si accorcia. Slide 1 pp. 1–7.",
      draw: v => {
        let s = earth();
        // no ring arrow next to the probe, on the right (k = 0 and 11)
        for (let k = 1; k < 11; k++) {
          const a = Math.PI * k / 6 + Math.PI / 12, ux = Math.cos(a), uy = Math.sin(a), r = ER + 40;
          s += vec(EX + r * ux, EY + r * uy, -22 * ux, -22 * uy, "ph-hl");
        }
        return s + gProbe(v.h) + gLines(v.h);
      },
    },
    {
      title: "g cala come 1/(R + h)²",
      ctl: [ctlH],
      text: "A un'altezza h la distanza dal centro è **R + h** e il modulo è **g = GM_T/(R + h)²**. Alla superficie (h = 0) vale circa **9,8 m/s²**; a h = R la distanza raddoppia e g diventa **un quarto**, 2,45 m/s².|A sinistra le frecce a h = 0, R, 2R, 3R: lunghe 1, 1/4, 1/9, 1/16. Slide 1 pp. 1–7, con M_T = 5,97 × 10²⁴ kg e R = 6,37 × 10⁶ m.",
      draw: v => {
        let s = earth();
        ["g", "g/4", "g/9", "g/16"].forEach((lab, h) => {
          const x = EX - ER * (1 + h);
          s += vec(x, EY - 52, 44 / (1 + h) ** 2, 0, "ph-mut ph-thick") + tx(x, EY - 62, lab, "ph-mut", "middle", 10) + ln(x, EY - 46, x, EY - 58, "ph-mut");
        });
        return s + gProbe(v.h) + gLines(v.h);
      },
    },
    {
      title: "Un vettore in ogni punto",
      text: "g è un **campo vettoriale**: assegna un vettore a ogni punto dello spazio, anche dove non c'è nessuna massa che lo senta. La sua **sorgente** è la Terra.|Le frecce sono più lunghe vicino alla Terra, dove la forza è più intensa, e puntano tutte verso il centro: il campo si accumula nella Terra. Slide 1 pp. 1–7.",
      draw: () => {
        let s = earth();
        for (let x = 18; x <= 342; x += 36) for (let y = 16; y <= 232; y += 36) {
          const dx = x - EX, dy = y - EY, d = Math.hypot(dx, dy);
          if (d < ER + 10) continue;
          { const L = Math.min(26, 26 * ((ER + 30) / d) ** 2); s += vec(x, y, -L * dx / d, -L * dy / d, "ph-hl"); }
        }
        return s + tx(10, 266, "g(h) in ogni punto: verso il centro", "ph-hl ph-b", "start", 13) +
          tx(10, 286, "|g| ∝ 1/(R + h)², sorgente la Terra", "ph-ink", "start", 12) +
          tx(10, 304, "F = mg su una massa m messa in quel punto", "ph-mut", "start", 11);
      },
    },
  ];
}

const campiFig: FigDef = {
  id: "f01Campi", title: "Il campo g e il campo E", sub: "Un vettore in ogni punto: g entra nella Terra, E esce o entra secondo il segno di Q",
  vars: [["c", "Campo", [["G", "g · Terra"], ["E", "E · carica"]]]],
  def: { c: "G" },
  build: campi,
};

/* ------------------------------------------------------------------ Arrows and field lines of two charges (§5, slide 1 pp. 24–33) */

const LBOX: [number, number, number, number] = [4, 4, 356, 244];
const twoCharges = (s: number): PointCharge[] => [{ x: 118, y: 124, q: 1 }, { x: 242, y: 124, q: s }];
const ctlS2: FigCtl = ["s", "seconda carica (−1 o +1)", -1, 1, 2, -1];
const qs = (s: number): string => s > 0 ? "cariche + e +" : "cariche + e −";
/** Arrows on a grid: direction of E, length growing with |E| (capped). */
function arrowsGrid(cs: PointCharge[]): string {
  let s = "";
  for (let x = 20; x <= 340; x += 32) for (let y = 18; y <= 234; y += 27) {
    if (cs.some(c => Math.hypot(x - c.x, y - c.y) < 20)) continue;
    const [ex, ey] = fieldAt(cs, x, y), e = Math.hypot(ex, ey);
    if (!e) continue;
    const L = Math.min(24, 700 * Math.sqrt(e));
    if (L < 4) continue;
    s += arrow(x - ex / e * L / 2, y - ey / e * L / 2, x + ex / e * L / 2, y + ey / e * L / 2, "ph-hl");
  }
  return s;
}
/** The field line through (x0,y0), traced both ways, with the tangent E arrow at that point. */
function lineThrough(cs: PointCharge[], x0: number, y0: number): string {
  const part = (dir: number): Pt[] => {
    let x = x0, y = y0;
    const p: Pt[] = [];
    for (let j = 0; j < 400; j++) {
      const [ex, ey] = fieldAt(cs, x, y), e = Math.hypot(ex, ey);
      if (!e) break;
      x += dir * 3 * ex / e; y += dir * 3 * ey / e;
      p.push([x, y]);
      if (x < LBOX[0] || y < LBOX[1] || x > LBOX[2] || y > LBOX[3] || cs.some(c => Math.hypot(x - c.x, y - c.y) < 10)) break;
    }
    return p;
  };
  const pts: Pt[] = [...part(-1).reverse(), [x0, y0], ...part(1)];
  const [ex, ey] = fieldAt(cs, x0, y0), e = Math.hypot(ex, ey);
  return poly(pts, "ph-ink") + arrow(x0, y0, x0 + 30 * ex / e, y0 + 30 * ey / e, "ph-hl ph-thick") +
    `<circle class="ph-ink" cx="${r1(x0)}" cy="${r1(y0)}" r="3" fill="currentColor"/>`;
}
const chargesOf = (cs: PointCharge[]): string => cs.map(c => charge(c.x, c.y, c.q)).join("");

const linee: FigDef = {
  id: "f01Linee", title: "Frecce e linee di campo", sub: "Due modi di disegnare lo stesso campo",
  steps: [
    {
      title: "Le frecce",
      ctl: [ctlS2],
      text: "Primo modo: in alcuni punti si disegna il **vettore** del campo, con la sua direzione e una lunghezza che cresce con l'intensità. Qui il campo di due cariche.|Cambia il segno della seconda carica: con + e − le frecce vanno dalla positiva alla negativa, con + e + si allontanano da tutte e due. Slide 1 pp. 24–33.",
      draw: v => { const cs = twoCharges(v.s); return arrowsGrid(cs) + chargesOf(cs) +
        tx(10, 266, "frecce: direzione e intensità in alcuni punti", "ph-hl ph-b", "start", 12) +
        tx(10, 286, qs(v.s), "ph-ink", "start", 12) +
        tx(10, 304, "più lunghe dove il campo è più intenso", "ph-mut", "start", 11); },
    },
    {
      title: "Le linee di campo",
      ctl: [ctlS2],
      text: "Secondo modo: le **linee di campo**, curve che in ogni punto hanno la direzione del campo. Escono dalla carica positiva ed entrano nella negativa.|L'intensità si legge dalla **densità**: dove le linee sono più fitte, vicino alle cariche, il campo è più intenso. Slide 1 pp. 24–33.",
      draw: v => { const cs = twoCharges(v.s); return fieldLines(cs, { per: 12, box: LBOX, cls: "ph-hl" }) + chargesOf(cs) +
        tx(10, 266, v.s > 0 ? "le linee escono da tutte e due le cariche" : "le linee escono da + ed entrano in −", "ph-hl ph-b", "start", 12) +
        tx(10, 286, qs(v.s), "ph-ink", "start", 12) +
        tx(10, 304, "più fitte = campo più intenso", "ph-mut", "start", 11); },
    },
    {
      title: "Tangenti, mai incrociate",
      ctl: [ctlS2],
      text: "In ogni punto la linea è **tangente** al campo: la freccia gialla di E sta sulla linea che passa da quel punto.|Due linee **non si incrociano mai**: in un punto il campo ha una sola direzione, quindi da lì passa una sola linea. Slide 1 pp. 24–33.",
      draw: v => { const cs = twoCharges(v.s);
        return fieldLines(cs, { per: 12, box: LBOX, cls: "ph-mut", arrows: false }) +
          lineThrough(cs, 180, 70) + lineThrough(cs, 60, 196) + lineThrough(cs, 300, 50) + chargesOf(cs) +
          tx(10, 266, "in ogni punto: linea tangente a E", "ph-hl ph-b", "start", 12) +
          tx(10, 286, "due linee non si incrociano mai", "ph-ink ph-b", "start", 12) +
          tx(10, 304, "E ha una sola direzione in ogni punto", "ph-mut", "start", 11); },
    },
    {
      title: "Uscita e accumulo",
      ctl: [ctlS2],
      text: "Due comportamenti tipici: il campo **esce** dalla carica positiva (sorgente) e **si accumula** nella negativa (pozzo). Si misurano con il **flusso** (sezione 6).|Con due cariche positive, a metà strada i due campi si annullano: lì **E = 0** e nessuna linea passa. Il terzo comportamento, la **circolazione**, si misura con la circuitazione (sezione 7). Slide 1 pp. 24–33.",
      draw: v => { const cs = twoCharges(v.s);
        let s = fieldLines(cs, { per: 12, box: LBOX, cls: "ph-hl" }) + chargesOf(cs) +
          tx(118, 160, "esce", "ph-pos ph-b", "middle", 12) + tx(242, 160, v.s > 0 ? "esce" : "entra", (v.s > 0 ? "ph-pos" : "ph-neg") + " ph-b", "middle", 12);
        if (v.s > 0) s += `<circle class="ph-ln ph-ink" cx="180" cy="124" r="5" stroke="currentColor" fill="none"/>` + tx(180, 110, "E = 0", "ph-ink ph-b", "middle", 11);
        return s + tx(10, 266, v.s > 0 ? "due sorgenti: E = 0 a metà strada" : "sorgente (+) e pozzo (−)", "ph-hl ph-b", "start", 12) +
          tx(10, 286, "uscita o accumulo → flusso (sezione 6)", "ph-ink", "start", 12) +
          tx(10, 304, "circolazione → circuitazione (sezione 7)", "ph-mut", "start", 11); },
    },
  ],
};

/* ------------------------------------------------------------------ F = q v × B in an oblique 3D view (§4, slide 1 pp. 19–23) */

// Directions of v and B: option value (ASCII), printed name, unit vector.
const DIRS: [string, string, V3][] = [["+x", "+x", [1, 0, 0]], ["-x", "−x", [-1, 0, 0]], ["+y", "+y", [0, 1, 0]], ["-y", "−y", [0, -1, 0]], ["+z", "+z", [0, 0, 1]], ["-z", "−z", [0, 0, -1]]];
const dirOf = (o: unknown): [string, V3] => { const d = DIRS.find(e => e[0] === o) || DIRS[0]; return [d[1], d[2]]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dirName = (v: V3): string => { const k = [0, 1, 2].find(i => v[i] !== 0)!; return (v[k] > 0 ? "+" : "−") + "xyz"[k]; };
const LX = 176, LY = 132, LA = 74; // origin and arrow length (px)
/** Oblique projection: x to the right, y up, z towards the viewer, drawn down to the left. */
const P3 = (v: V3, k = LA): Pt => [LX + k * (v[0] - 0.55 * v[2]), LY - k * (v[1] - 0.4 * v[2])];
const ctlQ = ctlSign("q", "segno di q (−1 o +1)");
function axes3(): string {
  let s = "";
  for (const [, n, d] of DIRS) {
    const [x, y] = P3(d, 100);
    s += ln(LX, LY, x, y, "ph-mut ph-dash");
    if (n[0] === "+") s += tx(x + (d[2] ? -4 : 4), y + (d[1] ? -4 : d[2] ? 14 : 4), n, "ph-mut", d[2] ? "end" : "start", 11);
  }
  return s;
}
/** A labelled vector from the origin; off shifts the label when two vectors overlap. */
function vec3(d: V3, lab: string, cls: string, off = 0): string {
  const [x, y] = P3(d);
  // labels of vectors towards the viewer (+z, down to the left) go on their left, away from the axis
  return arrow(LX, LY, x, y, cls) + (d[2] > 0 ? tx(x - 8, y + 4 + off, lab, cls.split(" ")[0] + " ph-b", "end", 13)
    : tx(x + 8, y - 6 + off, lab, cls.split(" ")[0] + " ph-b", "start", 13));
}
function lorentz(o: SceneOpt): FigStep[] {
  const [nv, dv] = dirOf(o.v), [nB, dB] = dirOf(o.B), vb = cross(dv, dB), par = vb.every(c => c === 0);
  /** q = 0 in the first step: no force yet, a positive charge is drawn. */
  const draw = (q: number, force: boolean): string => {
    let s = axes3() + vec3(dv, "v", "ph-ink ph-thick") + vec3(dB, "B", "ph-neg ph-thick", o.v === o.B ? 16 : 0);
    if (force && !par) {
      if (q < 0) s += vec3(vb, "v × B", "ph-mut ph-dash");
      s += vec3(scale(vb, q), "F", "ph-hl ph-thick");
    }
    return s + charge(LX, LY, q);
  };
  const lines = (q: number): string =>
    tx(10, 266, "v lungo " + nv + ", B lungo " + nB + ", " + (q > 0 ? "q > 0" : "q < 0"), "ph-ink", "start", 12) +
    tx(10, 286, par ? "v parallela a B: v × B = 0" : "v × B lungo " + dirName(vb) + (q < 0 ? ", q < 0 inverte il verso" : ""), "ph-mut", "start", 12) +
    tx(10, 304, par ? "F = 0" : "F lungo " + dirName(scale(vb, q)), "ph-hl ph-b", "start", 14);
  return [
    {
      title: "La velocità v e il campo B",
      text: "Una carica positiva q si muove con velocità **v** in un campo magnetico **B**. Scegli in alto i versi di v e di B lungo gli assi: l'asse x va a destra, y in alto, z verso di te.|La parte magnetica della forza dipende dalla velocità: una carica ferma non la sente. Slide 1 pp. 19–23.",
      draw: () => draw(1, false) +
        tx(10, 266, "v lungo " + nv + ", B lungo " + nB, "ph-ink ph-b", "start", 13) +
        tx(10, 286, "F = q v × B sarà perpendicolare a v e a B", "ph-mut", "start", 12),
    },
    {
      title: "F = q v × B",
      ctl: [ctlQ],
      text: "La forza è **F = q v × B**: perpendicolare sia a v sia a B, con il verso della **regola della mano destra** se q > 0. Con v lungo +x e B lungo +y, F è lungo **+z**.|Se **q < 0** il verso si **inverte**: la freccia tratteggiata è v × B, la forza va dall'altra parte. Slide 1 pp. 19–23.",
      draw: v => draw(v.q, true) + lines(v.q),
    },
    {
      title: "v parallela a B: nessuna forza",
      ctl: [ctlQ],
      text: "Scegli B nello stesso verso di v, o nel verso opposto: il prodotto vettoriale è zero e **F = 0**. Una carica che si muove **parallela** a B non sente forza magnetica, come una carica ferma.|La forza completa è la **forza di Lorentz**, F = q(E + v × B); il moto in un campo magnetico lo vedremo in f04. Slide 1 pp. 19–23.",
      draw: v => draw(v.q, true) + lines(v.q),
    },
  ];
}
const DIR_OPTS: [string, string][] = DIRS.map(([k, n]) => [k, n]);
const lorentzFig: FigDef = {
  id: "f01Lorentz", title: "La forza magnetica", sub: "F = q v × B, perpendicolare a v e a B",
  vars: [["v", "Verso di v", DIR_OPTS], ["B", "Verso di B", DIR_OPTS]],
  def: { v: "+x", B: "+y" },
  build: lorentz,
};

/* ------------------------------------------------------------------ Flux through a closed curve (§6, slide 1 pp. 34–41) */

const FX = 150, FY = 122, FP = 62, NT = 12; // centre, px per unit, number of tiles
const QOUT = 2.6; // the charge outside, at x = 2,6 units from the centre
const ctlA: FigCtl = ["a", "raggio della curva", 0.8, 1.3, 0.1, 1];
/** Field in units (y up) at (x,y) units from the centre: S source, P sink, U uniform, F a charge outside. */
function fluxField(f: string, x: number, y: number): Pt {
  if (f === "U") return [0.9, 0];
  const [cx, k] = f === "F" ? [QOUT, 1] : [0, f === "P" ? -1 : 1], dx = x - cx, d2 = dx * dx + y * y;
  return d2 < 1e-9 ? [0, 0] : [k * dx / d2, k * y / d2];
}
const fluxName: Record<string, string> = { S: "sorgente al centro", P: "pozzo al centro", U: "campo uniforme", F: "carica fuori dalla curva" };
const toScr = (x: number, y: number): Pt => [FX + FP * x, FY - FP * y];
/** Tiles of the circle of radius a: midpoint, outward normal, area (arc length) and v·n̂ at the midpoint. */
function tiles(f: string, a: number): { m: Pt; n: Pt; A: number; vn: number; v: Pt; t0: number; t1: number }[] {
  return Array.from({ length: NT }, (_, i) => {
    const t0 = 2 * Math.PI * i / NT, t1 = 2 * Math.PI * (i + 1) / NT, tm = (t0 + t1) / 2, n: Pt = [Math.cos(tm), Math.sin(tm)];
    const m: Pt = [a * n[0], a * n[1]], v = fluxField(f, m[0], m[1]);
    return { m, n, A: a * (t1 - t0), vn: v[0] * n[0] + v[1] * n[1], v, t0, t1 };
  });
}
function bgField(fieldFn: (x: number, y: number) => Pt, skip: (x: number, y: number) => boolean): string {
  let s = "";
  for (let X = 14; X <= 346; X += 30) for (let Y = 14; Y <= 236; Y += 30) {
    const x = (X - FX) / FP, y = (FY - Y) / FP;
    if (skip(x, y)) continue;
    const [vx, vy] = fieldFn(x, y), e = Math.hypot(vx, vy);
    if (!e) continue;
    const L = Math.min(18, 16 * e);
    if (L < 4) continue;
    s += arrow(X - vx / e * L / 2, Y + vy / e * L / 2, X + vx / e * L / 2, Y - vy / e * L / 2, "ph-mut");
  }
  return s;
}
/** Arc of the circle between two angles, as a polyline. */
const arc = (a: number, t0: number, t1: number, cls: string): string =>
  poly(Array.from({ length: 9 }, (_, k) => { const t = t0 + (t1 - t0) * k / 8; return toScr(a * Math.cos(t), a * Math.sin(t)); }), cls);
/** Field arrow on a tile: its direction, length 22|v| kept between 14 and 28 px (screen y points down). */
function vScaled(v: Pt): Pt { const e = Math.hypot(v[0], v[1]), L = Math.max(14, Math.min(28, 22 * e)); return [L * v[0] / e, -L * v[1] / e]; }
const tileCls = (x: number): string => signOf(x) > 0 ? "ph-pos" : signOf(x) < 0 ? "ph-neg" : "ph-ink";
function fluxDraw(f: string, a: number, colour: boolean): string {
  let s = bgField((x, y) => fluxField(f, x, y), (x, y) => (f !== "U" && Math.hypot(x - (f === "F" ? QOUT : 0), y) < 0.3) || Math.abs(Math.hypot(x, y) - a) < 0.22);
  for (const t of tiles(f, a)) {
    const [mx, my] = toScr(t.m[0], t.m[1]), [ex, ey] = toScr(a * Math.cos(t.t0), a * Math.sin(t.t0));
    s += arc(a, t.t0, t.t1, (colour ? tileCls(t.vn) : "ph-ink") + " ph-thick") + ln(ex, ey, ...toScr(1.08 * a * Math.cos(t.t0), 1.08 * a * Math.sin(t.t0)), "ph-ink");
    s += colour ? vec(mx, my, ...vScaled(t.v), "ph-hl")
      : arrow(mx, my, mx + 18 * t.n[0], my - 18 * t.n[1], "ph-ink");
  }
  if (f === "S" || f === "P") s += charge(FX, FY, f === "S" ? 1 : -1);
  if (f === "F") s += charge(...toScr(QOUT, 0), 1);
  return s;
}

function flusso(o: SceneOpt): FigStep[] {
  const f = String(o.f);
  return [
    {
      title: "Una curva chiusa a pezzetti",
      ctl: [ctlA],
      text: "Nel disegno la superficie chiusa è vista in sezione: una curva che racchiude una regione. La si divide in **12 pezzetti** di area **Aᵢ**; su ognuno la normale **n̂ᵢ** punta **verso l'esterno**.|Le frecce grigie sono il campo. Cambia campo in alto: sorgente, pozzo, uniforme, carica fuori. Slide 1 pp. 34–41.",
      draw: v => fluxDraw(f, v.a, false) +
        tx(10, 266, fluxName[f], "ph-ink ph-b", "start", 13) +
        tx(10, 286, NT + " pezzetti di area Aᵢ, n̂ᵢ verso l'esterno", "ph-ink", "start", 12) +
        tx(10, 304, "superficie chiusa vista in sezione", "ph-mut", "start", 11),
    },
    {
      title: "La componente normale",
      ctl: [ctlA],
      text: "Su ogni pezzetto conta solo la **componente normale** vᵢ·n̂ᵢ del campo vᵢ (la freccia gialla). Dove il campo **esce** è positiva (pezzetto rosso), dove **entra** è negativa (blu).|Un campo parallelo al pezzetto non conta, per quanto sia intenso. Slide 1 pp. 34–41.",
      draw: v => {
        const ts = tiles(f, v.a), out = ts.filter(t => signOf(t.vn) > 0).length, inn = ts.filter(t => signOf(t.vn) < 0).length;
        return fluxDraw(f, v.a, true) +
          tx(10, 266, "esce da " + out + " pezzetti, entra da " + inn, "ph-ink ph-b", "start", 13) +
          tx(10, 286, "rosso: vᵢ·n̂ᵢ > 0 (esce)", "ph-pos", "start", 12) +
          tx(10, 304, "blu: vᵢ·n̂ᵢ < 0 (entra)", "ph-neg", "start", 12);
      },
    },
    {
      title: "La somma: il flusso",
      ctl: [ctlA],
      text: "Il **flusso** è la somma **Φ = Σ(vᵢ·n̂ᵢ)Aᵢ**. Intorno a una **sorgente** è positivo, intorno a un **pozzo** negativo. Con un campo **uniforme**, o con la carica **fuori** dalla curva, quanto entra esce: Φ = 0.|Cambia il raggio: intorno alla sorgente il flusso non cambia. Che conti solo la carica interna lo vedremo in f03. Slide 1 pp. 34–41.",
      draw: v => {
        const phi = tiles(f, v.a).reduce((s, t) => s + t.vn * t.A, 0), sg = signOf(phi);
        const verdict = sg > 0 ? "sorgente: il campo esce" : sg < 0 ? "pozzo: il campo entra" : f === "U" ? "uniforme: quanto entra esce" : "carica fuori: quanto entra esce";
        return fluxDraw(f, v.a, true) +
          tx(10, 266, "Φ = Σ(vᵢ·n̂ᵢ)Aᵢ, " + NT + " pezzetti", "ph-ink", "start", 12) +
          tx(10, 286, "Φ = " + num(sg ? phi : 0) + (sg > 0 ? " > 0" : sg < 0 ? " < 0" : ""), "ph-hl ph-b", "start", 14) +
          tx(10, 304, verdict, "ph-ink ph-b", "start", 12);
      },
    },
  ];
}
const flussoFig: FigDef = {
  id: "f01Flusso", title: "Il flusso", sub: "Componente normale per area, sommata su una superficie chiusa",
  vars: [["f", "Campo", [["S", "sorgente"], ["P", "pozzo"], ["U", "uniforme"], ["F", "carica fuori"]]]],
  def: { f: "S" },
  build: flusso,
};

/* ------------------------------------------------------------------ Circulation along a closed curve (§7, slide 1 pp. 48–51) */

const CA = 1.25; // radius of the curve (units)
const ctlD: FigCtl = ["d", "verso (1 antiorario, −1 orario)", -1, 1, 2, 1];
/** V: a vortex turning anticlockwise, v = (−y, x)/1,25 (|v| = 1 on the curve); U: uniform. */
const circField = (f: string, x: number, y: number): Pt => f === "U" ? [0.7, 0.45] : [-y / CA, x / CA];
function segs(f: string, d: number): { m: Pt; s: Pt; L: number; vs: number; v: Pt; t0: number; t1: number }[] {
  return Array.from({ length: NT }, (_, i) => {
    const t0 = 2 * Math.PI * i / NT, t1 = 2 * Math.PI * (i + 1) / NT, tm = (t0 + t1) / 2;
    const m: Pt = [CA * Math.cos(tm), CA * Math.sin(tm)], s: Pt = [-d * Math.sin(tm), d * Math.cos(tm)], v = circField(f, m[0], m[1]);
    return { m, s, L: CA * (t1 - t0), vs: v[0] * s[0] + v[1] * s[1], v, t0, t1 };
  });
}
const sense = (d: number): string => d > 0 ? "antiorario" : "orario";
function circDraw(f: string, d: number, colour: boolean): string {
  let s = bgField((x, y) => circField(f, x, y), (x, y) => Math.abs(Math.hypot(x, y) - CA) < 0.22);
  for (const t of segs(f, d)) {
    const [mx, my] = toScr(t.m[0], t.m[1]), [ex, ey] = toScr(CA * Math.cos(t.t0), CA * Math.sin(t.t0));
    s += arc(CA, t.t0, t.t1, (colour ? tileCls(t.vs) : "ph-ink") + " ph-thick") + `<circle class="ph-ink" cx="${r1(ex)}" cy="${r1(ey)}" r="2.5" fill="currentColor"/>`;
    // ŝ: arrowhead on the curve in the direction of travel; the field at the midpoint in yellow
    s += head(mx + 6 * t.s[0], my - 6 * t.s[1], Math.atan2(-t.s[1], t.s[0]), 9, colour ? tileCls(t.vs) : "ph-ink");
    // drawn just outside the curve, so that it does not hide the arrowheads of the direction of travel
    if (colour) { const ox = mx + 16 * t.m[0] / CA, oy = my - 16 * t.m[1] / CA; s += arrow(ox - 13 * t.v[0], oy + 13 * t.v[1], ox + 13 * t.v[0], oy - 13 * t.v[1], "ph-hl"); }
  }
  return s + tx(FX, FY + 4, sense(d), "ph-ink ph-b", "middle", 12);
}

function circuitazione(o: SceneOpt): FigStep[] {
  const f = String(o.f), name = f === "U" ? "campo uniforme" : "vortice che gira in senso antiorario";
  return [
    {
      title: "Una curva chiusa con un verso",
      ctl: [ctlD],
      text: "Si prende una curva chiusa e si sceglie un **verso di percorrenza**. La si divide in **12 tratti** di lunghezza **Lᵢ**; su ognuno il versore tangente **ŝᵢ** segue il verso scelto (le punte sulla curva).|Le frecce grigie sono il campo. Cambia campo in alto, vortice o uniforme. Slide 1 pp. 48–51.",
      draw: v => circDraw(f, v.d, false) +
        tx(10, 266, name, "ph-ink ph-b", "start", 12) +
        tx(10, 286, NT + " tratti Lᵢ, ŝᵢ: verso " + sense(v.d), "ph-ink", "start", 12) +
        tx(10, 304, "cambia il verso con il cursore", "ph-mut", "start", 11),
    },
    {
      title: "La componente tangenziale",
      ctl: [ctlD],
      text: "Su ogni tratto conta solo la **componente tangenziale** vᵢ·ŝᵢ del campo vᵢ (la freccia gialla). Dove il campo va nel verso della curva è positiva (tratto rosso), dove va contro è negativa (blu).|Inverti il verso: tutti i colori si scambiano. Slide 1 pp. 48–51.",
      draw: v => {
        const ts = segs(f, v.d), pos = ts.filter(t => signOf(t.vs) > 0).length, neg = ts.filter(t => signOf(t.vs) < 0).length;
        return circDraw(f, v.d, true) +
          tx(10, 266, "con il verso: " + pos + " tratti, contro: " + neg, "ph-ink ph-b", "start", 13) +
          tx(10, 286, "rosso: vᵢ·ŝᵢ > 0 (con il verso)", "ph-pos", "start", 12) +
          tx(10, 304, "blu: vᵢ·ŝᵢ < 0 (contro il verso)", "ph-neg", "start", 12);
      },
    },
    {
      title: "La somma: la circuitazione",
      ctl: [ctlD],
      text: "La **circuitazione** è la somma **Γ = Σ(vᵢ·ŝᵢ)Lᵢ**. Il vortice gira in senso antiorario: percorrendo la curva in senso **antiorario** Γ > 0, in senso **orario** Γ < 0. Cambia il segno, non il valore assoluto.|Con un campo **uniforme** quanto va avanti torna indietro: Γ = 0 in tutti e due i versi. Slide 1 pp. 48–51.",
      draw: v => {
        const g = segs(f, v.d).reduce((s, t) => s + t.vs * t.L, 0), sg = signOf(g);
        const verdict = sg > 0 ? "il campo gira come la curva" : sg < 0 ? "il campo gira contro la curva" : "uniforme: quanto va avanti torna indietro";
        return circDraw(f, v.d, true) +
          tx(10, 266, "Γ = Σ(vᵢ·ŝᵢ)Lᵢ, verso " + sense(v.d), "ph-ink", "start", 12) +
          tx(10, 286, "Γ = " + num(sg ? g : 0) + (sg > 0 ? " > 0" : sg < 0 ? " < 0" : ""), "ph-hl ph-b", "start", 14) +
          tx(10, 304, verdict, "ph-ink ph-b", "start", 12);
      },
    },
  ];
}
const circFig: FigDef = {
  id: "f01Circuitazione", title: "La circuitazione", sub: "Componente tangenziale per lunghezza, sommata lungo una curva chiusa",
  vars: [["f", "Campo", [["V", "vortice"], ["U", "uniforme"]]]],
  def: { f: "V" },
  build: circuitazione,
};

export const F01: Record<string, FigDef> = {
  f01Campi: campiFig, f01Lorentz: lorentzFig, f01Linee: linee, f01Flusso: flussoFig, f01Circuitazione: circFig,
};
