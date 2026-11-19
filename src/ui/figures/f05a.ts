// Fisica 2, chapter f05 Elettrodinamica, sections 2–5: the moving bar and the sign of the emf (§2), Lenz with a magnet
// and a loop (§3), the field induced by a long solenoid (§4), the alternator and Felici's law (§5).
// Drawings follow slides 5.1 (pages cited in the captions) and the conventions of the chapter text.
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigCtl, FigDef, FigStep, FigVals } from "./types";
import { arrow, circ, dotCross, ell, head, ln, poly, tx } from "./phys";
import { num, vec } from "./f03a";

type Pt = [number, number];
const r1 = (x: number): number => Math.round(x * 10) / 10;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Scientific notation with an Italian comma and a times sign: 9,6 × 10⁻⁶. */
function sciX(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + " × 10" + String(e).split("").map(c => SUP[c]).join("");
}
/** Three significant digits with an Italian comma and a real minus sign (0,01; −0,1). */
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
/** Grid of ⊙ / ⊗ for a field perpendicular to the page, without the points where skip(x, y) is true. */
function bGrid(out: boolean, x0: number, y0: number, x1: number, y1: number, step: number, skip: (x: number, y: number) => boolean = () => false, r = 5): string {
  let s = "";
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) if (!skip(x, y)) s += dotCross(x, y, out, "ph-mut", r);
  return s;
}
/** A ±1 switch on a slider. */
const sw = (k: string, lab: string): FigCtl => [k, lab, -1, 1, 2, 1];
const sense = (ccw: boolean): string => ccw ? "antiorario" : "orario";

/* ------------------------------------------------------------------ The moving bar (§2, slide p. 36, MNV Esempio 10.1) */

const XL = 46, XB = 236, YC = 118;
const railH = (w: number): number => 50 + 200 * w;
/** U-shaped circuit with the resistor R, the bar at XB, B out of the page; v in m/s (sign = direction). */
function railsDraw(v: FigVals, current: boolean): string {
  const H = railH(v.w), T = YC - H / 2, Bt = YC + H / 2, sg = Math.sign(v.v);
  const near = (x: number, y: number): boolean => Math.abs(y - T) < 12 || Math.abs(y - Bt) < 12 || Math.abs(x - XB) < 16 || x < XL + 16 ||
    (y > Bt && y < Bt + 50 && x < XB + 10) ||
    (y > T && y < Bt && Math.abs(x - (XL + XB) / 2) < 30 && Math.abs(y - YC) < 30);
  let s = poly([[XL, T], [XB, T], [XB, Bt], [XL, Bt]], "ph-pos ph-fill", true);
  s += bGrid(true, 70, 34, 350, 214, 36, near);
  s += ln(XL, T, 352, T, "ph-ink") + ln(XL, Bt, 352, Bt, "ph-ink");
  // the resistor: a zigzag in the middle of the left side
  const zz: Pt[] = [[XL, T], [XL, YC - 18]];
  for (let k = 0; k < 6; k++) zz.push([XL + (k % 2 ? -7 : 7), YC - 15 + k * 6]);
  zz.push([XL, YC + 18], [XL, Bt]);
  s += poly(zz, "ph-ink") + tx(XL - 12, YC + 4, "R", "ph-ink ph-b", "end", 13);
  // where the bar was a moment ago, and the bar
  if (sg) s += ln(XB - 34 * sg, T - 6, XB - 34 * sg, Bt + 6, "ph-mut ph-dash");
  s += poly([[XB - 4, T - 8], [XB + 4, T - 8], [XB + 4, Bt + 8], [XB - 4, Bt + 8]], "ph-ink ph-fill", true);
  if (sg) s += arrow(XB, T - 18, XB + 22 * v.v, T - 18, "ph-ink ph-thick") + tx(XB + 22 * v.v + 6 * sg, T - 14, "v", "ph-ink ph-b", sg > 0 ? "start" : "end", 13);
  // positive sense: anticlockwise (screw rule with B out of the page)
  s += ring([(XL + XB) / 2, YC], 15, true, "ph-mut ph-dash", 2, 0.8) + tx((XL + XB) / 2, YC + 5, "+", "ph-mut ph-b", "middle", 14);
  // L, the length of the circuit
  s += ln(XL, Bt + 40, XB, Bt + 40, "ph-mut") + ln(XL, Bt + 35, XL, Bt + 45, "ph-mut") + ln(XB, Bt + 35, XB, Bt + 45, "ph-mut") + tx((XL + XB) / 2 - 30, Bt + 36, "L", "ph-mut ph-b", "middle", 12);
  s += tx(XB + 12, YC + 4, "w", "ph-mut ph-b", "start", 12);
  if (current && sg) {
    // v > 0: flux grows, ℰ < 0, current clockwise as seen: right on the top rail, down in the bar, left on the bottom rail
    const cw = sg > 0, mx = (XL + XB) / 2 + 40;
    s += `<g data-i="${sense(!cw)}">` + head(mx + 6 * (cw ? 1 : -1), T, cw ? 0 : Math.PI, 10, "ph-hl") + head(mx - 6 * (cw ? 1 : -1), Bt, cw ? Math.PI : 0, 10, "ph-hl") +
      head(XL, YC + (cw ? -30 : 30), cw ? -Math.PI / 2 : Math.PI / 2, 10, "ph-hl") + `</g>` +
      arrow(XB + 26, cw ? YC - 22 : YC + 22, XB + 26, cw ? YC + 22 : YC - 22, "ph-hl ph-thick") + tx(XB + 32, cw ? YC + 22 : YC - 12, "I", "ph-hl ph-b", "start", 13);
  }
  return s + tx(10, 20, "B ⊙ esce dal foglio", "ph-mut", "start", 11);
}
/** Values of the bar in SI: ℰ = −wBv, I = ℰ/R, F = −w²B²v/R (along x), 𝒫 = ℰI. */
const barVals = (v: FigVals) => { const E = -v.w * v.B * v.v, I = E / v.R; return { E, I, F: -v.w * v.w * v.B * v.B * v.v / v.R, P: E * I }; };
/** The viscous force on the bar (data-f for the tests), under the bottom rail. */
function barForce(v: FigVals): string {
  const sg = Math.sign(v.v);
  if (!sg) return "";
  const y = YC + railH(v.w) / 2 + 14;
  return `<g data-f="1">` + arrow(XB - 8 * sg, y, XB - 64 * sg, y, "ph-neg ph-thick") + `</g>` + tx(XB - 70 * sg, y + 5, "F", "ph-neg ph-b", sg > 0 ? "end" : "start", 13);
}
const senseLine = (v: FigVals): string => !v.v ? "v = 0: nessuna corrente" : `I in senso ${sense(v.v < 0)} (${v.v > 0 ? "opposto al" : "nel"} verso +)`;
const ctlV: FigCtl = ["v", "v (m/s), il segno è il verso", -2, 2, 0.5, 1];
const ctlBar: FigCtl[] = [ctlV, ["B", "B (T)", 0.5, 2, 0.5, 1], ["w", "w (m)", 0.1, 0.5, 0.1, 0.1]];
const ctlBarR: FigCtl[] = [...ctlBar, ["R", "R (Ω)", 0.5, 5, 0.5, 1]];

const barra: FigDef = {
  id: "f05Barra", title: "La sbarretta mobile", sub: "Flusso che cambia, f.e.m., forza viscosa, potenza",
  steps: [
    {
      title: "Il circuito si allarga",
      ctl: [ctlV],
      text: "Un circuito a U fermo, con la resistenza R, è chiuso da una sbarretta lunga w che scorre con velocità v. B è uniforme ed **esce dal foglio** (⊙): con la regola della vite il verso **positivo** è **antiorario** (il «+» tratteggiato).|Il flusso è **Φ = wLB**, con dL/dt = v. Sposta v: se la sbarretta va a destra il circuito si allarga e Φ **cresce**, se va a sinistra Φ **cala**, con v = 0 resta costante. Slide 5.1 p. 36 (MNV Esempio 10.1).",
      draw: v => railsDraw(v, false) +
        tx(10, 268, "Φ = wLB, dΦ/dt = wBv", "ph-ink ph-b", "start", 13) +
        tx(10, 290, v.v > 0 ? "v verso destra: Φ cresce" : v.v < 0 ? "v verso sinistra: Φ cala" : "v = 0: Φ costante", "ph-pos ph-b", "start", 13),
    },
    {
      title: "La f.e.m. ℰ = −wBv",
      ctl: ctlBar,
      text: "Faraday: **ℰ = −dΦ/dt = −wBv**. Se Φ cresce ℰ < 0 e la corrente gira **contro** il verso positivo, cioè in senso **orario**; se Φ cala gira in senso antiorario.|Stesso risultato con Lorentz: le cariche della sbarretta si muovono con v e sentono **qv × B**, diretta lungo la sbarretta. Con v verso destra e B uscente v × B punta in giù: in giù nella sbarretta è proprio il senso orario. Slide 5.1 p. 36.",
      draw: v => {
        const r = barVals(v);
        return railsDraw(v, true) + tx(10, 268, "ℰ = −wBv = " + g3(r.E) + " V", "ph-ink ph-b", "start", 13) +
          tx(10, 290, senseLine(v), "ph-hl ph-b", "start", 13);
      },
    },
    {
      title: "La corrente e la forza viscosa",
      ctl: ctlBarR,
      text: "Nel circuito circola **I = ℰ/R = −wBv/R**. Sulla sbarretta percorsa da I agisce la forza di Laplace **F = I w × B = −(w²B²v/R) x̂**: è sempre **opposta alla velocità** e proporzionale a v, come un attrito **viscoso**.|Inverti v: si invertono la corrente e la forza, che resta contraria al moto. È la legge di Lenz: la corrente indotta si oppone a ciò che la produce. Slide 5.1 p. 36.",
      draw: v => {
        const r = barVals(v);
        return railsDraw(v, true) + barForce(v) +
          tx(10, 266, "I = −wBv/R = " + g3(r.I) + " A", "ph-ink ph-b", "start", 13) +
          tx(10, 284, "|F| = w²B²v/R = " + g3(Math.abs(r.F)) + " N, contro v", "ph-neg ph-b", "start", 13) +
          tx(10, 302, senseLine(v), "ph-hl ph-b", "start", 12);
      },
    },
    {
      title: "La potenza: un generatore",
      ctl: ctlBarR,
      text: "Per tenere la sbarretta a velocità costante bisogna spingerla con una forza uguale e opposta a F, e spendere la potenza **𝒫 = F_est · v = w²B²v²/R = ℰI = RI²**.|Il lavoro meccanico diventa lavoro della f.e.m. e poi calore nella resistenza (effetto Joule): la sbarretta in moto è un **generatore di corrente**. Raddoppia v: la potenza diventa quattro volte tanto. Slide 5.1 p. 36.",
      draw: v => {
        const r = barVals(v);
        return railsDraw(v, true) + barForce(v) +
          tx(10, 254, "ℰ = " + g3(r.E) + " V,  I = " + g3(r.I) + " A", "ph-ink ph-b", "start", 12) +
          tx(10, 272, "|F| = " + g3(Math.abs(r.F)) + " N", "ph-neg ph-b", "start", 12) +
          tx(10, 290, "𝒫 = ℰI = w²B²v²/R = " + g3(r.P) + " W", "ph-hl ph-b", "start", 13) +
          tx(10, 306, "spinta esterna · v = 𝒫, poi calore in R", "ph-mut", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Sign of the emf (§2, slides pp. 17–26) */

const SC: Pt = [180, 120], SR = 70;
/** Loop in the page with B out (b = +1) or into it (b = −1); d = +1 flux growing, −1 falling, 0 not shown. */
function segno(b: number, d: number): string {
  const out = b > 0, dc = (x: number, y: number): number => Math.hypot(x - SC[0], y - SC[1]);
  const near = (x: number, y: number): boolean => Math.abs(dc(x, y) - SR) < 12 || Math.abs(dc(x, y) - SR - 15) < 9 || dc(x, y) < 24 || (x > SC[0] && dc(x, y) < 44);
  let s = bGrid(out, 36, 50, 340, 194, 36, near, d > 0 ? 6 : d < 0 ? 4 : 5);
  s += circ(SC[0], SC[1], SR, "ph-ink");
  // positive sense from the screw rule: thumb along B, so anticlockwise with B out of the page
  s += ring(SC, SR + 15, out, "ph-mut ph-dash", 3, 1.2) + tx(SC[0] + SR + 16, SC[1] - SR + 2, "+", "ph-mut ph-b", "start", 15);
  if (d) {
    const posSense = d < 0, ccw = posSense ? out : !out; // ℰ > 0 (flux falling): current in the positive sense
    s += ring(SC, SR, ccw, "ph-hl", 4, 0.1) + tx(SC[0] - SR + 10, SC[1] + 5, "I", "ph-hl ph-b", "start", 14);
    s += dotCross(SC[0], SC[1], ccw, "ph-hl", 11) + tx(SC[0] + 16, SC[1] + 5, "B₂", "ph-hl ph-b", "start", 13);
  } else s += dotCross(SC[0], SC[1], out, "ph-pos", 11) + tx(SC[0] + 16, SC[1] + 5, "n", "ph-pos ph-b", "start", 13);
  return s + tx(352, 18, out ? "B ⊙ esce dal foglio" : "B ⊗ entra nel foglio", "ph-mut", "end", 11) +
    (d ? tx(10, 18, d > 0 ? "|B| cresce: Φ cresce" : "|B| cala: Φ cala", "ph-pos ph-b", "start", 12) : "");
}
/** The four printed lines of the sign rules. */
function segnoLines(b: number, d: number): string {
  const ccw = d < 0 ? b > 0 : b < 0;
  return tx(10, 236, (b > 0 ? "B esce: verso + antiorario" : "B entra: verso + orario") + " (regola della vite)", "ph-mut", "start", 11) +
    tx(10, 256, d > 0 ? "Φ cresce: dΦ/dt > 0, ℰ < 0" : "Φ cala: dΦ/dt < 0, ℰ > 0", "ph-ink ph-b", "start", 13) +
    tx(10, 276, "I in senso " + sense(ccw) + (d > 0 ? ", opposto al verso +" : ", nel verso +"), "ph-hl ph-b", "start", 13) +
    tx(10, 296, d > 0 ? "B₂ opposto a B: frena la crescita" : "B₂ concorde con B: frena il calo", "ph-hl", "start", 12);
}
const ctlB = sw("b", "verso di B (+1 esce, −1 entra)");

const segnoFem: FigDef = {
  id: "f05SegnoFem", title: "Il segno della f.e.m.", sub: "Verso positivo dalla regola della vite, poi flusso che cala o cresce",
  steps: [
    {
      title: "Il verso positivo",
      ctl: [ctlB],
      text: "Prima di dare un segno a ℰ si sceglie un verso sul circuito. Le slide usano la **regola della vite**: pollice della mano destra lungo **B**, le dita girano nel verso **positivo** (il «+» tratteggiato). Così la normale **n** è concorde con B e **Φ > 0**.|Inverti B: se esce dal foglio il verso positivo è antiorario, se entra è orario. Slide 5.1 pp. 17–20.",
      draw: v => segno(v.b, 0) +
        tx(10, 256, v.b > 0 ? "B esce dal foglio: verso + antiorario" : "B entra nel foglio: verso + orario", "ph-ink ph-b", "start", 13) +
        tx(10, 276, "n concorde con B, quindi Φ > 0", "ph-pos ph-b", "start", 13),
    },
    {
      title: "Flusso che cala: ℰ > 0",
      ctl: [ctlB],
      text: "Se il flusso **cala** (qui B si indebolisce: simboli più piccoli), dΦ/dt < 0 e **ℰ = −dΦ/dt > 0**: la corrente indotta gira **nel verso positivo**.|Il campo B₂ della corrente, dentro la spira, ha il verso di B: tende a far **aumentare** il flusso che sta calando. Slide 5.1 pp. 21–24.",
      draw: v => segno(v.b, -1) + segnoLines(v.b, -1),
    },
    {
      title: "Flusso che cresce: ℰ < 0",
      ctl: [ctlB],
      text: "Se il flusso **cresce** (B più intenso: simboli più grandi), dΦ/dt > 0 e **ℰ < 0**: la corrente gira nel verso **opposto** a quello positivo, e B₂ è opposto a B.|Inverti B: ℰ resta negativa ma la corrente gira al contrario, perché è cambiato il verso positivo. È il caso del magnete spinto nel solenoide con il nord avanti o con il sud avanti. Slide 5.1 pp. 21–26.",
      draw: v => segno(v.b, 1) + segnoLines(v.b, 1),
    },
    {
      title: "Prova tu: segno e verso",
      ctl: [ctlB, sw("d", "flusso (+1 cresce, −1 cala)")],
      text: "Scegli il verso di B e se il flusso cresce o cala. La ricetta è sempre la stessa: **verso positivo** dalla regola della vite, poi **ℰ > 0** se il flusso cala (corrente nel verso positivo), **ℰ < 0** se cresce (verso opposto).|In tutti e quattro i casi B₂ si oppone alla **variazione** del flusso, non al campo. Slide 5.1 pp. 17–27.",
      draw: v => segno(v.b, v.d) + segnoLines(v.b, v.d),
    },
  ],
};

/* ------------------------------------------------------------------ Lenz: magnet and loop (§3, slides pp. 27 and 37–44) */

const MY = 92, LX = 236, LRY = 56;
/** The magnet (pole p faces the loop) shifted by dx, with a ghost where it was when it moves (m = +1 towards the loop). */
function magnet(p: string, m: number, dx = 0): string {
  const other = p === "N" ? "S" : "N", x0 = 40 + dx;
  let s = "";
  if (m) s += poly([[x0 - 30 * m, MY - 18], [x0 + 100 - 30 * m, MY - 18], [x0 + 100 - 30 * m, MY + 18], [x0 - 30 * m, MY + 18]], "ph-mut ph-dash", true);
  s += poly([[x0, MY - 18], [x0 + 50, MY - 18], [x0 + 50, MY + 18], [x0, MY + 18]], (p === "N" ? "ph-neg" : "ph-pos") + " ph-fill", true);
  s += poly([[x0 + 50, MY - 18], [x0 + 100, MY - 18], [x0 + 100, MY + 18], [x0 + 50, MY + 18]], (p === "N" ? "ph-pos" : "ph-neg") + " ph-fill", true);
  s += poly([[x0, MY - 18], [x0 + 100, MY - 18], [x0 + 100, MY + 18], [x0, MY + 18]], "ph-ink", true);
  s += tx(x0 + 25, MY + 5, other, "ph-ink ph-b", "middle", 14) + tx(x0 + 75, MY + 5, p, "ph-ink ph-b", "middle", 14);
  if (m) s += arrow(x0 + 50, MY - 30, x0 + 50 + 40 * m, MY - 30, "ph-ink ph-thick") + tx(x0 + 50 + 40 * m + 6 * m, MY - 26, "v", "ph-ink ph-b", m > 0 ? "start" : "end", 13);
  return s;
}
/** The loop seen edge-on, B₁ of the magnet at the loop, and the induced B₂ and current (cw: clockwise seen from the magnet). */
function loopSide(p: string, cw: boolean | null, cls = "ph-hl"): string {
  const b1 = p === "N" ? 1 : -1; // B₁ along +x (away from the magnet) out of a north pole
  let s = "";
  for (const y of [MY - 34, MY + 34]) s += arrow(LX - 60 * b1 + 20, y, LX + 60 * b1 + 20, y, "ph-mut");
  s += tx(LX + 84, MY - 40, "B₁", "ph-mut ph-b", "start", 13);
  s += ell(LX, MY, 12, LRY, "ph-ink");
  if (cw !== null) {
    // seen from the magnet (looking along +x) the viewer's right is out of the page: clockwise = ⊙ at the top, ⊗ at the bottom
    s += dotCross(LX, MY - LRY, cw, cls, 8) + dotCross(LX, MY + LRY, !cw, cls, 8);
    const b2 = cw ? 1 : -1;
    s += arrow(LX - 28 * b2, MY, LX + 28 * b2, MY, cls + " ph-thick") + tx(LX + 32 * b2 + (b2 > 0 ? 2 : -2), MY + 5, "B₂", cls + " ph-b", b2 > 0 ? "start" : "end", 13);
  }
  return s;
}
/** Inset: the loop seen from the magnet, with B₁ (⊗ away from the viewer for N) and the current. */
function inset(p: string, cw: boolean | null, cls = "ph-hl"): string {
  const c: Pt = [306, 236];
  let s = tx(c[0], 184, "vista dal magnete", "ph-mut", "middle", 10);
  s += cw === null ? circ(c[0], c[1], 32, "ph-ink") : circ(c[0], c[1], 32, "ph-ink") + ring(c, 32, !cw, cls, 4, 0.5);
  return s + dotCross(c[0], c[1], p !== "N", "ph-mut", 8) + tx(c[0], c[1] + 50, "B₁", "ph-mut ph-b", "middle", 11);
}
/** Induced current seen from the magnet: approaching N → anticlockwise (table of slide p. 27); null when it does not move. */
const lenzCw = (p: string, m: number): boolean | null => m === 0 ? null : (p === "N" ? 1 : -1) * m < 0;

function lenz(o: SceneOpt): FigStep[] {
  const p = o.polo === "S" ? "S" : "N", q = p === "N" ? "S" : "N";
  const ctlM: FigCtl[] = [["m", "+1 avvicina, −1 allontana", -1, 1, 1, 1]];
  const lines = (m: number): string => {
    const cw = lenzCw(p, m);
    return tx(10, 200, "polo " + p + (m > 0 ? " avvicinato" : m < 0 ? " allontanato" : " fermo"), "ph-ink ph-b", "start", 13) +
      tx(10, 220, "flusso di B₁: " + (m > 0 ? "cresce" : m < 0 ? "cala" : "costante"), "ph-ink", "start", 12) +
      tx(10, 240, m > 0 ? "B₂ opposto a B₁" : m < 0 ? "B₂ concorde con B₁" : "nessun B₂", "ph-hl ph-b", "start", 12) +
      tx(10, 260, "corrente: " + (cw === null ? "nessuna" : cw ? "oraria" : "antioraria"), "ph-hl ph-b", "start", 13) +
      tx(10, 278, "(verso visto dal magnete)", "ph-mut", "start", 10);
  };
  return [
    {
      title: "Il campo del magnete",
      text: "Un magnete sull'asse di una spira, con il polo " + p + " rivolto verso di lei. **B₁** è il campo del magnete: " + (p === "N" ? "esce dal nord, quindi alla spira punta **via dal magnete**" : "entra nel sud, quindi alla spira punta **verso il magnete**") + ". È più intenso vicino al polo.|Il verso della corrente si dà **visto dal magnete**, come nella tabella delle slide (riquadro in basso). Con il magnete fermo il flusso non cambia: **nessuna corrente**. Cambia il polo in alto. Slide 5.1 p. 27.",
      draw: () => magnet(p, 0) + loopSide(p, null) + inset(p, null) +
        tx(10, 200, "polo " + p + " verso la spira", "ph-ink ph-b", "start", 13) +
        tx(10, 220, p === "N" ? "B₁ esce dal nord: via dal magnete" : "B₁ entra nel sud: verso il magnete", "ph-mut", "start", 12) +
        tx(10, 240, "magnete fermo: flusso costante", "ph-ink", "start", 12) + tx(10, 260, "corrente: nessuna", "ph-hl ph-b", "start", 13),
    },
    {
      title: "Avvicina, fermo, allontana",
      ctl: ctlM,
      text: "Avvicinando il magnete il flusso di B₁ **cresce**: la corrente indotta crea **B₂ opposto a B₁**. Allontanandolo il flusso **cala** e B₂ è **concorde** con B₁, per sostenerlo.|Con la convenzione delle slide (corrente vista dal magnete): N avvicinato antioraria, N allontanato oraria; con S i versi si invertono. Prova le tre posizioni e i due poli. Slide 5.1 pp. 27 e 42–44.",
      draw: v => { const cw = lenzCw(p, v.m); return magnet(p, v.m) + loopSide(p, cw) + inset(p, cw) + lines(v.m); },
    },
    {
      title: "La spira diventa un magnete",
      ctl: ctlM,
      text: "La spira percorsa da corrente è un piccolo magnete. Se il magnete **si avvicina**, la faccia rivolta verso di lui diventa un polo **uguale** al suo e lo **respinge**; se **si allontana**, diventa un polo **opposto** e lo **trattiene**.|In tutti e due i casi la forza sul magnete è **contro il suo moto**: per muoverlo bisogna fare lavoro, ed è quel lavoro che diventa energia della corrente. Slide 5.1 pp. 42–44.",
      draw: v => {
        const cw = lenzCw(p, v.m);
        let s = magnet(p, v.m) + loopSide(p, cw) + inset(p, cw);
        if (cw !== null) {
          // the face towards the magnet is a north pole where B₂ comes out of it, i.e. B₂ towards the magnet (−x)
          const face = cw ? "S" : "N";
          s += tx(LX - 18, MY + LRY + 26, "faccia " + face, "ph-hl ph-b", "end", 12);
          s += arrow(140, MY + 32, 140 - 34 * v.m, MY + 32, "ph-neg ph-thick") + tx(140 - 17 * v.m, MY + 52, "F", "ph-neg ph-b", "middle", 13);
          s += tx(10, 200, "faccia verso il magnete: " + face, "ph-hl ph-b", "start", 13) +
            tx(10, 220, v.m > 0 ? "polo uguale: lo respinge" : "polo opposto: lo trattiene", "ph-ink", "start", 12) +
            tx(10, 240, "forza sul magnete contro il moto", "ph-neg ph-b", "start", 12) +
            tx(10, 260, "corrente: " + (cw ? "oraria" : "antioraria"), "ph-hl ph-b", "start", 13);
        } else s += tx(10, 200, "magnete fermo: nessuna corrente", "ph-ink ph-b", "start", 13) + tx(10, 220, "nessuna forza", "ph-ink", "start", 12);
        return s;
      },
    },
    {
      title: "Il caso vietato",
      text: "L'ultima riga della tabella: " + p + " avvicinato con corrente **" + (p === "N" ? "oraria" : "antioraria") + "**. Allora B₂ sarebbe concorde con B₁ e la faccia della spira sarebbe un polo " + q + ", che **attira** il magnete in arrivo.|Il magnete accelererebbe, il flusso crescerebbe più in fretta, la corrente anche: energia dal nulla. Il segno meno della legge di Faraday (Lenz) lo vieta, perché **violerebbe la conservazione dell'energia**. Slide 5.1 pp. 27 e 44.",
      draw: () => {
        const cw = p === "N"; // the opposite of the allowed sense for an approaching magnet
        return magnet(p, 1) + loopSide(p, cw, "ph-neg") + inset(p, cw, "ph-neg") +
          arrow(110, MY + 32, 150, MY + 32, "ph-neg ph-thick") + tx(130, MY + 52, "F?", "ph-neg ph-b", "middle", 13) +
          tx(10, 200, p + " avvicinato, corrente " + (cw ? "oraria" : "antioraria"), "ph-ink ph-b", "start", 12) +
          tx(10, 220, "B₂ concorde con B₁: faccia " + q, "ph-neg", "start", 12) +
          tx(10, 240, "attirerebbe il magnete in arrivo", "ph-neg", "start", 12) +
          tx(10, 262, "✗ violerebbe l'energia", "ph-neg ph-b", "start", 14);
      },
    },
  ];
}

const lenzFig: FigDef = {
  id: "f05Lenz", title: "La legge di Lenz", sub: "Magnete e spira: la corrente indotta si oppone alla variazione",
  vars: [["polo", "Polo verso la spira", [["N", "nord"], ["S", "sud"]]]],
  def: { polo: "N" },
  build: lenz,
};

/* ------------------------------------------------------------------ Field induced by a long solenoid (§4) */

const CC: Pt = [180, 124], KM = 52; // 52 px = 1 m
const ctlDb: FigCtl = ["db", "dB/dt (T/s)", -2, 2, 0.5, 1];
const ctlSol: FigCtl[] = [["R", "raggio R (m)", 0.5, 1.5, 0.25, 1], ctlDb, ["r", "r della circonferenza (m)", 0.1, 2, 0.1, 0.5]];
/** E at distance r (modulus): r/2·dB/dt inside, R²/2r·dB/dt outside. */
const eAt = (r: number, R: number, db: number): number => Math.abs(db) * (r < R ? r / 2 : R * R / (2 * r));
/** B out of the page: growing → E clockwise (the induced current would oppose the growth). */
const eCcw = (db: number): boolean => db < 0;
/** The solenoid seen end-on: radius R, B ⊙ inside only, symbol size from the sign of dB/dt. */
function solenoid(R: number, db: number, shade = false, r = -1): string {
  const Rp = R * KM;
  let s = shade ? circ(CC[0], CC[1], Rp, "ph-pos ph-fill") : "";
  s += bGrid(true, CC[0] - 4 * 16, CC[1] - 4 * 16, CC[0] + 4 * 16, CC[1] + 4 * 16, 16, (x, y) => { const d = Math.hypot(x - CC[0], y - CC[1]); return d > Rp - 7 || Math.abs(d - r * KM) < 8; }, db > 0 ? 4.5 : db < 0 ? 3 : 4);
  s += circ(CC[0], CC[1], Rp, "ph-ink") + circ(CC[0], CC[1], Rp + 4, "ph-ink");
  return s + tx(352, 20, "B ⊙ solo dentro", "ph-mut", "end", 11) + tx(10, 20, db > 0 ? "B cresce" : db < 0 ? "B cala" : "B costante", "ph-pos ph-b", "start", 12);
}
/** A circle of E lines at radius r (m), with arrows in the Lenz sense and the tangent vector at the top. */
function eCircle(r: number, R: number, db: number, cls = "ph-hl", vecToo = true): string {
  if (!db) return circ(CC[0], CC[1], r * KM, "ph-mut ph-dash");
  const ccw = eCcw(db), E = eAt(r, R, db);
  let s = ring(CC, r * KM, ccw, cls + " ph-dash", 4, 0.2);
  const L = Math.min(90, 70 * E);
  if (vecToo) s += vec(CC[0], CC[1] - r * KM, (ccw ? -1 : 1) * L, 0, cls + " ph-thick") + tx(CC[0] + (ccw ? -1 : 1) * (L + 8), CC[1] - r * KM + 5, "E", cls + " ph-b", ccw ? "end" : "start", 13);
  return s;
}
const eLine = (r: number, R: number, db: number): string =>
  "E = " + g3(eAt(r, R, db)) + " V/m  (" + (r < R ? "r < R: r/2 · dB/dt" : "r > R: R²/2r · dB/dt") + ")";
const senseE = (db: number): string => db ? "E in senso " + sense(eCcw(db)) + " (Lenz)" : "dB/dt = 0: nessun campo indotto";

const campoIndotto: FigDef = {
  id: "f05CampoIndotto", title: "Il campo indotto", sub: "Solenoide lungo: E = (r/2) dB/dt dentro, (R²/2r) dB/dt fuori",
  steps: [
    {
      title: "B che cambia crea E",
      ctl: [ctlDb],
      text: "Un solenoide lungo visto di fronte: dentro **B** è uniforme ed esce dal foglio, fuori **B = 0**. La corrente nel solenoide cambia, quindi cambia B. Il circuito è fermo: è il **modo 2**, e sulle cariche ferme può agire solo un **campo elettrico indotto**.|Per simmetria le linee di E sono **circonferenze** attorno all'asse, anche **fuori**. Il verso è quello di una corrente che si opporrebbe alla variazione: con B che cresce, **orario**. Inverti dB/dt. Esempio del testo, segue da Faraday (slide 5.1 pp. 57–62 per il modo 2).",
      draw: v => {
        let s = solenoid(1, v.db, false, 0.5);
        for (const r of [0.5, 1.5, 2]) s += eCircle(r, 1, v.db, "ph-hl", false);
        return s + tx(10, 268, senseE(v.db), "ph-hl ph-b", "start", 13) + tx(10, 290, "linee chiuse: E non è conservativo", "ph-ink", "start", 12);
      },
    },
    {
      title: "Dentro: E = (r/2) dB/dt",
      ctl: ctlSol,
      text: "Faraday su una circonferenza di raggio r: la circuitazione è **2πr E**, il flusso dentro il solenoide è **πr²B**. Quindi 2πr E = πr² dB/dt e **E = (r/2) dB/dt**: cresce come r, da zero sull'asse fino al massimo sulla superficie.|Sposta r dentro e fuori: il cerchio colorato è il flusso concatenato. Con R = 1 m, dB/dt = 1 T/s e r = 0,5 m, E = 0,25 V/m.",
      draw: v => {
        const inside = v.r < v.R, a = Math.min(v.r, v.R);
        let s = solenoid(v.R, v.db, false, v.r) + circ(CC[0], CC[1], a * KM, "ph-pos ph-fill") + eCircle(v.r, v.R, v.db);
        s += tx(10, 248, "flusso: π" + (inside ? "r" : "R") + "²B = " + g3(Math.PI * a * a) + " m² · B", "ph-pos ph-b", "start", 12);
        return s + tx(10, 268, "2πr E = dΦ/dt", "ph-ink", "start", 12) + tx(10, 288, eLine(v.r, v.R, v.db), "ph-hl ph-b", "start", 13) + tx(10, 306, senseE(v.db), "ph-hl", "start", 11);
      },
    },
    {
      title: "Fuori: B = 0, ma E ≠ 0",
      ctl: ctlSol,
      text: "Fuori dal solenoide B = 0, ma la circonferenza concatena lo **stesso flusso πR²B** a qualsiasi distanza: ha campo solo la sezione del solenoide. Allora 2πr E = πR² dB/dt e **E = (R²/2r) dB/dt**, che cala come 1/r.|Conta il **flusso concatenato**, non il campo nei punti della circonferenza. Una spira attorno al solenoide, grande quanto si vuole, sente la stessa f.e.m. πR² dB/dt. Con R = 1 m, dB/dt = 1 T/s e r = 2 m, E = 0,25 V/m.",
      draw: v => {
        let s = solenoid(v.R, v.db, true, v.r) + eCircle(v.r, v.R, v.db);
        if (v.r > v.R) s += tx(CC[0] + v.r * KM * 0.71 + 6, CC[1] + v.r * KM * 0.71 + 4, "B = 0", "ph-mut ph-b", "start", 11);
        return s + tx(10, 248, v.r > v.R ? "flusso concatenato: πR²B, uguale per ogni r > R" : "r < R: sposta r fuori dal solenoide", "ph-pos ph-b", "start", 12) +
          tx(10, 268, "|ℰ| = πR² |dB/dt| = " + g3(Math.PI * v.R * v.R * Math.abs(v.db)) + " V", "ph-ink", "start", 12) +
          tx(10, 288, eLine(v.r, v.R, v.db), "ph-hl ph-b", "start", 13) + tx(10, 306, senseE(v.db), "ph-hl", "start", 11);
      },
    },
    {
      title: "Il grafico E(r)",
      ctl: ctlSol,
      text: "Il modulo di E in funzione della distanza dall'asse: una **retta** dentro (E ∝ r), un ramo di **iperbole** fuori (E ∝ 1/r). È continuo sulla superficie, dove vale il massimo **E(R) = (R/2) dB/dt**.|Raddoppia dB/dt: raddoppia E ovunque. Cambia R: il massimo si sposta e cresce.",
      draw: v => {
        const X = (r: number): number => 44 + r * 145, k = 120, Y = (e: number): number => 222 - e * k, ad = Math.abs(v.db);
        let s = arrow(44, 222, 348, 222, "ph-mut") + arrow(44, 232, 44, 18, "ph-mut") + tx(346, 212, "r (m)", "ph-mut", "end", 11) + tx(50, 26, "E (V/m)", "ph-mut", "start", 11);
        for (const r of [1, 2]) s += ln(X(r), 218, X(r), 226, "ph-mut") + tx(X(r), 238, String(r), "ph-mut", "middle", 10);
        for (const e of [0.5, 1, 1.5]) s += ln(40, Y(e), 48, Y(e), "ph-mut") + tx(36, Y(e) + 4, num(e), "ph-mut", "end", 10);
        s += ln(X(v.R), 222, X(v.R), 30, "ph-ink ph-dash") + tx(X(v.R) + 4, 40, "R", "ph-ink ph-b", "start", 12);
        const pts: Pt[] = [];
        for (let r = 0; r <= 2.0001; r += 0.02) pts.push([X(r), Y(eAt(r, v.R, v.db))]);
        s += poly(pts, "ph-hl ph-thick");
        if (ad) s += tx(X(v.R) + 6, Y(eAt(v.R, v.R, v.db)) - 6, "massimo", "ph-mut", "start", 10);
        s += ln(X(v.r), 222, X(v.r), Y(eAt(v.r, v.R, v.db)), "ph-hl ph-dash") + dot(X(v.r), Y(eAt(v.r, v.R, v.db)), "ph-hl", 5);
        return s + tx(10, 264, eLine(v.r, v.R, v.db), "ph-hl ph-b", "start", 13) +
          tx(10, 284, "massimo: E(R) = R/2 · dB/dt = " + g3(eAt(v.R, v.R, v.db)) + " V/m", "ph-ink", "start", 12) +
          tx(10, 304, senseE(v.db), "ph-hl", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ The alternator (§5, slides pp. 70–76) */

/** Side view of the loop rotating about an axis perpendicular to the page, normal n at angle th from B (to the right). */
function rotor(c: Pt, h: number, th: number, labels = true): string {
  const n: Pt = [Math.cos(th), -Math.sin(th)], t: Pt = [-n[1], n[0]];
  let s = ln(c[0] - h * t[0], c[1] - h * t[1], c[0] + h * t[0], c[1] + h * t[1], "ph-ink ph-thick") + dot(c[0], c[1], "ph-ink", 3);
  s += dot(c[0] - h * t[0], c[1] - h * t[1], "ph-ink", 4) + dot(c[0] + h * t[0], c[1] + h * t[1], "ph-ink", 4);
  s += arrow(c[0], c[1], c[0] + h * 0.9 * n[0], c[1] + h * 0.9 * n[1], "ph-pos ph-thick");
  if (labels) s += tx(c[0] + h * 1.08 * n[0], c[1] + h * 1.08 * n[1] + 5, "n", "ph-pos ph-b", "middle", 13);
  const arc: Pt[] = Array.from({ length: 13 }, (_, k) => { const a = -0.5 + 1.0 * k / 12 + Math.PI * 0.25; return [c[0] + (h + 12) * Math.cos(a), c[1] - (h + 12) * Math.sin(a)]; });
  return s + poly(arc, "ph-mut") + head(arc[12][0], arc[12][1], Math.atan2(arc[12][1] - arc[11][1], arc[12][0] - arc[11][0]), 7, "ph-mut") +
    (labels ? tx(arc[12][0] - 4, arc[12][1] - 6, "ω", "ph-mut ph-b", "end", 12) : "");
}
const bArrows = (x0: number, x1: number, ys: number[]): string => ys.map(y => arrow(x0, y, x1, y, "ph-mut")).join("") + tx(x1, ys[0] - 6, "B", "ph-mut ph-b", "end", 12);
const alt = (v: FigVals) => { const Em = v.B * v.S * v.w; return { Em, T: 2 * Math.PI / v.w, th: 2 * Math.PI * v.t, Pm: Em * Em / (v.R || 1) }; };
/** A graph of one period, x from x0 to x1, baseline y0, amplitude A, function f(θ) in [−1, 1], with a cursor at t. */
function wave(x0: number, x1: number, y0: number, A: number, f: (th: number) => number, t: number, cls: string, name: string, peak: string, pos = false): string {
  const X = (u: number): number => x0 + (x1 - x0) * u, pts: Pt[] = [];
  for (let u = 0; u <= 1.0001; u += 0.01) pts.push([X(u), y0 - A * f(2 * Math.PI * u)]);
  let s = arrow(x0, y0, x1 + 8, y0, "ph-mut") + ln(x0, y0 + (pos ? 4 : A + 4), x0, y0 - A - 6, "ph-mut") + tx(x0 - 4, y0 - A + 4, name, cls + " ph-b", "end", 12);
  s += ln(x0 - 3, y0 - A, x0 + 3, y0 - A, "ph-mut") + tx(x0 - 4, y0 - A + 16, peak, "ph-mut", "end", 10);
  s += poly(pts, cls) + dot(X(t), y0 - A * f(2 * Math.PI * t), cls, 4.5);
  for (const u of [0.5, 1]) s += ln(X(u), y0 - 3, X(u), y0 + 3, "ph-mut") + tx(X(u), y0 + (pos ? 14 : A + 12), u === 1 ? "T" : "T/2", "ph-mut", "middle", 10);
  return s;
}
const ctlT: FigCtl = ["t", "tempo t/T", 0, 1, 0.05, 0.15];
const ctlAlt: FigCtl[] = [["w", "ω (rad/s)", 50, 300, 50, 100], ["B", "B (T)", 0.5, 2, 0.5, 1], ["S", "S (m²)", 0.01, 0.04, 0.01, 0.01], ctlT];

const alternatore: FigDef = {
  id: "f05Alternatore", title: "L'alternatore", sub: "Spira che ruota in B costante: Φ(t), ℰ(t), 𝒫(t)",
  steps: [
    {
      title: "Una spira che ruota in B costante",
      ctl: [ctlT],
      text: "Una spira piana di area S, vista di taglio, ruota con velocità angolare ω costante attorno a un asse perpendicolare al foglio. **B** è uniforme e costante, verso destra. L'angolo fra la normale **n** e B cresce: **θ = ωt**.|B non cambia, ma cambia l'angolo, quindi cambia il flusso **Φ = BS cos ωt**: massimo con la spira perpendicolare a B, zero quando è parallela. È il modo 1. Muovi il tempo. Slide 5.1 pp. 70–72.",
      draw: v => {
        const th = 2 * Math.PI * v.t, c = Math.cos(th);
        return bArrows(20, 340, [40, 90, 140, 190]) + rotor([180, 115], 78, th) +
          tx(10, 250, "θ = ωt = " + Math.round(v.t * 360) + "°", "ph-ink ph-b", "start", 13) +
          tx(10, 270, "Φ = BS cos θ = " + num(c) + " BS", "ph-pos ph-b", "start", 13) +
          tx(10, 290, Math.abs(c) > 0.99 ? "spira perpendicolare a B: |Φ| massimo" : Math.abs(c) < 0.05 ? "spira parallela a B: Φ = 0" : "B costante, cambia l'angolo", "ph-mut", "start", 12);
      },
    },
    {
      title: "Φ(t) e ℰ(t)",
      ctl: ctlAlt,
      text: "Derivando: **ℰ = −dΦ/dt = BSω sin ωt**. La f.e.m. è massima quando il flusso passa per zero (cambia più in fretta) e nulla quando il flusso è massimo. Il valore massimo è **ℰmax = BSω**.|Raddoppia ω: il periodo T = 2π/ω si dimezza e ℰmax raddoppia. Con B = 1 T, S = 0,01 m², ω = 100 rad/s si ha ℰmax = 1 V. Con N spire tutto si moltiplica per N. Slide 5.1 pp. 72–74.",
      draw: v => {
        const a = alt(v);
        let s = bArrows(8, 112, [62, 178]) + rotor([56, 120], 34, a.th, false);
        s += wave(146, 340, 66, 40, th => Math.cos(th), v.t, "ph-pos", "Φ", "BS = " + g3(v.B * v.S) + " Wb");
        s += wave(146, 340, 178, 40, th => Math.sin(th), v.t, "ph-hl", "ℰ", "ℰmax");
        s += ln(146 + 194 * v.t, 20, 146 + 194 * v.t, 222, "ph-mut ph-dash");
        return s + tx(10, 252, "ℰmax = " + g3(a.Em) + " V = BSω", "ph-hl ph-b", "start", 13) +
          tx(10, 272, "ℰ(t) = " + g3(a.Em * Math.sin(a.th)) + " V,  Φ(t) = " + g3(v.B * v.S * Math.cos(a.th)) + " Wb", "ph-ink", "start", 12) +
          tx(10, 292, "T = 2π/ω = " + g3(a.T * 1000) + " ms", "ph-mut", "start", 12);
      },
    },
    {
      title: "Corrente alternata e potenza",
      ctl: [...ctlAlt.slice(0, 3), ["R", "R (Ω)", 1, 10, 1, 1], ctlT],
      text: "In un circuito di resistenza R circola **I = (ℰmax/R) sin ωt**, che cambia segno a ogni mezzo giro: è una **corrente alternata**. La potenza **𝒫 = ℰI = (ℰmax²/R) sin²ωt** invece non è mai negativa.|Da dove viene: la spira con corrente ha un momento μ = IS e sente il momento M = μB sin ωt, che la frena (Lenz). Per tenerla in rotazione serve la potenza meccanica **Mω**, uguale a 𝒫: è il **generatore di corrente alternata**. Slide 5.1 pp. 74–76.",
      draw: v => {
        const a = alt(v);
        let s = wave(60, 340, 74, 44, th => Math.sin(th), v.t, "ph-hl", "ℰ, I", "ℰmax");
        s += wave(60, 340, 214, 80, th => Math.sin(th) ** 2, v.t, "ph-neg", "𝒫", "𝒫max", true);
        s += ln(60 + 280 * v.t, 22, 60 + 280 * v.t, 222, "ph-mut ph-dash");
        return s + tx(10, 252, "Imax = ℰmax/R = " + g3(a.Em / v.R) + " A", "ph-hl ph-b", "start", 12) +
          tx(10, 272, "𝒫max = ℰmax²/R = " + g3(a.Em * a.Em / v.R) + " W", "ph-neg ph-b", "start", 12) +
          tx(10, 292, "𝒫(t) = " + g3(a.Em * a.Em / v.R * Math.sin(a.th) ** 2) + " W = potenza meccanica Mω", "ph-ink", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Felici's law, Palmieri's coil (§5, slides pp. 76–77) */

const NP = 3000, SIG = 0.04, RP = 1000; // turns, area (m²), resistance (Ω): MNV Esempio 10.4
/** Current while the coil flips uniformly in a time tau (s): Φ = NΣB cos(πt/τ), I = −(1/R) dΦ/dt. */
const iFlip = (t: number, tau: number, Br: number): number => t < 0 || t > tau ? 0 : NP * SIG * Br * Math.PI / (RP * tau) * Math.sin(Math.PI * t / tau);
/** Charge: the integral of I over the flip (midpoint rule), the number the figure prints. */
function qFlip(tau: number, Br: number): number {
  const n = 400, dt = tau / n;
  let q = 0;
  for (let k = 0; k < n; k++) q += iFlip((k + 0.5) * dt, tau, Br) * dt;
  return q;
}
const BR = (v: FigVals): number => (v.Br || 0.4) * 1e-4;

const felici: FigDef = {
  id: "f05Felici", title: "La legge di Felici", sub: "Il cerchio di Palmieri: la carica dipende solo da ΔΦ e R",
  steps: [
    {
      title: "Il ribaltamento della bobina",
      ctl: [["a", "angolo di ribaltamento (°)", 0, 180, 15, 60]],
      text: "Il cerchio di Palmieri: una bobina di **N = 3000** spire, area **Σ = 0,04 m²**, resistenza **R = 1000 Ω**, in un piano orizzontale. Il flusso è dato dalla componente verticale **B_r** del campo terrestre, B_r = 0,4 × 10⁻⁴ T.|La bobina viene **ribaltata** di 180°: il flusso passa da **+NΣB_r** a **−NΣB_r**, quindi **ΔΦ = 2NΣB_r**. Muovi l'angolo. Slide 5.1 p. 77 (MNV Esempio 10.4).",
      draw: v => {
        const a = v.a * Math.PI / 180, Br = 0.4e-4, phi0 = NP * SIG * Br;
        let s = "";
        for (const x of [40, 100, 260, 320]) s += arrow(x, 30, x, 200, "ph-mut");
        s += tx(326, 46, "B_r", "ph-mut ph-b", "start", 12);
        // the coil seen edge-on, rotating about a horizontal axis perpendicular to the page; n starts along B_r (down)
        const c: Pt = [180, 115], h = 64, n: Pt = [Math.sin(a), Math.cos(a)], t: Pt = [n[1], -n[0]];
        s += ln(c[0] - h * t[0], c[1] - h * t[1], c[0] + h * t[0], c[1] + h * t[1], "ph-ink ph-thick") + dot(c[0], c[1], "ph-ink", 3);
        s += arrow(c[0], c[1], c[0] + 52 * n[0], c[1] + 52 * n[1], "ph-pos ph-thick") + tx(c[0] + 62 * n[0] + 8, c[1] + 62 * n[1] + 4, "n", "ph-pos ph-b", "start", 13);
        s += ln(c[0] - h, c[1], c[0] + h, c[1], "ph-mut ph-dash");
        return s + tx(10, 240, "Φ = NΣB_r cos θ = " + sciX(Math.abs(Math.cos(a)) < 1e-9 ? 0 : phi0 * Math.cos(a)) + " Wb", "ph-pos ph-b", "start", 12) +
          tx(10, 260, "inizio: +NΣB_r = " + sciX(phi0) + " Wb", "ph-ink", "start", 12) +
          tx(10, 280, "fine: −NΣB_r, ΔΦ = 2NΣB_r = " + sciX(2 * phi0) + " Wb", "ph-ink", "start", 12) +
          tx(10, 300, "θ = " + Math.round(v.a) + "°", "ph-mut", "start", 12);
      },
    },
    {
      title: "In fretta o piano: stessa carica",
      ctl: [["tau", "durata del ribaltamento τ (s)", 0.2, 2, 0.1, 0.5]],
      text: "Durante il ribaltamento circola **I = −(1/R) dΦ/dt**. Se il ribaltamento dura poco la corrente è **grande ma breve**; se dura tanto è **piccola ma lunga**. La carica è l'**area sotto la curva** I(t), e resta la stessa: **q = ΔΦ/R**.|Cambia τ e guarda q: non cambia. La curva tratteggiata è il ribaltamento in 2 s. Slide 5.1 pp. 76–77.",
      draw: v => {
        const Br = BR(v), X = (t: number): number => 50 + t * 145, I0 = iFlip(0.1, 0.2, Br), Y = (i: number): number => 200 - i / I0 * 160;
        let s = arrow(50, 200, 348, 200, "ph-mut") + arrow(50, 210, 50, 24, "ph-mut") + tx(348, 230, "t (s)", "ph-mut", "end", 11) + tx(56, 30, "I", "ph-mut ph-b", "start", 12);
        for (const t of [0.5, 1, 1.5, 2]) s += ln(X(t), 196, X(t), 204, "ph-mut") + tx(X(t), 216, num(t), "ph-mut", "middle", 10);
        const curve = (tau: number): Pt[] => { const p: Pt[] = []; for (let t = 0; t <= tau + 1e-9; t += tau / 60) p.push([X(t), Y(iFlip(t, tau, Br))]); return p; };
        s += poly(curve(2), "ph-mut ph-dash");
        const c = curve(v.tau);
        s += poly([[X(0), 200], ...c, [X(v.tau), 200]], "ph-hl ph-fill", true) + poly(c, "ph-hl ph-thick");
        const pk = Y(iFlip(v.tau / 2, v.tau, Br));
        s += v.tau < 1.2 ? tx(X(v.tau) + 6, (pk + 200) / 2, "area = q", "ph-hl ph-b", "start", 11) : tx(X(v.tau / 2), pk - 8, "area = q", "ph-hl ph-b", "middle", 11);
        return s + tx(10, 244, "τ = " + num(v.tau) + " s", "ph-ink", "start", 12) +
          tx(10, 264, "Imax = " + sciX(iFlip(v.tau / 2, v.tau, Br)) + " A", "ph-ink ph-b", "start", 12) +
          tx(10, 286, "q = " + sciX(qFlip(v.tau, Br)) + " C", "ph-hl ph-b", "start", 14) + tx(10, 304, "non cambia con τ: q = ΔΦ/R", "ph-hl", "start", 11);
      },
    },
    {
      title: "Misurare il campo",
      ctl: [["Br", "B_r (10⁻⁴ T)", 0.2, 0.6, 0.1, 0.4]],
      text: "Per la legge di Felici **q = ΔΦ/R = 2NΣB_r/R = 0,24 B_r** (0,24 in C/T). Con B_r = 0,4 × 10⁻⁴ T: **q = 9,6 × 10⁻⁶ C**.|Il conto si rovescia: si misura la carica con un galvanometro balistico e si ricava **B_r = qR/2NΣ**. Con la bobina verticale, lungo un meridiano o un parallelo, si misurano le altre due componenti. Slide 5.1 pp. 77–78.",
      draw: v => {
        const Br = BR(v), q = 2 * NP * SIG * Br / RP, h = q / 1.6e-5 * 150;
        let s = arrow(60, 220, 60, 30, "ph-mut") + ln(54, 220, 200, 220, "ph-mut") + tx(66, 38, "q", "ph-mut ph-b", "start", 12);
        s += poly([[100, 220], [160, 220], [160, 220 - h], [100, 220 - h]], "ph-hl ph-fill", true) + poly([[100, 220], [160, 220], [160, 220 - h], [100, 220 - h]], "ph-hl", true);
        s += tx(130, 212 - h, sciX(q) + " C", "ph-hl ph-b", "middle", 12);
        s += tx(220, 90, "q = 2NΣB_r/R", "ph-ink ph-b", "start", 13) + tx(220, 112, "= 0,24 C/T · B_r", "ph-ink", "start", 12) + tx(220, 150, "B_r = qR/2NΣ", "ph-pos ph-b", "start", 13);
        return s + tx(10, 252, "N = 3000, Σ = 0,04 m², R = 1000 Ω", "ph-mut", "start", 11) +
          tx(10, 272, "B_r = " + sciX(Br) + " T", "ph-pos ph-b", "start", 13) +
          tx(10, 294, "q = " + sciX(q) + " C", "ph-hl ph-b", "start", 14);
      },
    },
  ],
};

export const F05A: Record<string, FigDef> = {
  f05Barra: barra, f05SegnoFem: segnoFem, f05Lenz: lenzFig, f05CampoIndotto: campoIndotto, f05Alternatore: alternatore, f05Felici: felici,
};
