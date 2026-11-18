// Fisica 2, chapter f04 Corrente e magnetostatica, sections 1–8: drift of the electrons and current density (§1–2),
// relativistic origin of the magnetic field (§5), motion of a charge in B and the magnetic bottle (§6), force on a
// curved wire (§7), the loop in a uniform field (§8). Drawings follow slides 4.1 (pages cited in the captions).
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigDef, FigStep, FigVals } from "./types";
import { arrow, charge, circ, dotCross, ell, head, ln, poly, tx } from "./phys";
import { num, vec } from "./f03a";

type Pt = [number, number];
const DEG = Math.PI / 180;
const E_CH = 1.602177e-19, M_E = 9.109e-31, U_MASS = 1.66054e-27, N_CU = 8.49e28;
const r1 = (x: number): number => Math.round(x * 10) / 10;
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
/** Scientific notation with an Italian comma: 1,79·10⁶. */
function sci(x: number): string {
  if (!x) return "0";
  let e = Math.floor(Math.log10(Math.abs(x))), m = x / 10 ** e;
  if (Math.abs(Math.round(m * 100) / 100) >= 10) { m /= 10; e += 1; }
  return num(m) + "·10" + String(e).split("").map(c => SUP[c]).join("");
}
/** Small filled dot. */
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;
/** Seeded random numbers (mulberry32), so the drawings do not change between redraws. */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Arrow along a polyline's last two points (a direction marker on a curve). */
const tipOf = (p: Pt[], k: number, cls: string): string => head(p[k][0], p[k][1], Math.atan2(p[k][1] - p[k - 1][1], p[k][0] - p[k - 1][0]), 8, cls);
/** Grid of ⊙ / ⊗ for a uniform field perpendicular to the page. */
function bGrid(out: boolean, x0 = 30, y0 = 30, x1 = 340, y1 = 250, step = 44): string {
  let s = "";
  for (let x = x0; x <= x1; x += step) for (let y = y0; y <= y1; y += step) s += dotCross(x, y, out, "ph-mut", 5);
  return s;
}

/* ------------------------------------------------------------------ Drift velocity and current (§1–2) */

const SLAB = { x0: 14, x1: 346, y0: 46, y1: 206 };
/** Random walk of one electron: free flights of random direction, each shifted by the drift d (px, to the left). */
function walk(seed: number, x0: number, y0: number, L: number, d: number, n = 7): Pt[] {
  const r = rng(seed), pts: Pt[] = [[x0, y0]];
  let x = x0, y = y0;
  for (let k = 0; k < n; k++) {
    const a = r() * 2 * Math.PI;
    x += L * Math.cos(a) - d; y += L * Math.sin(a);
    if (y < SLAB.y0 + 8) y = 2 * (SLAB.y0 + 8) - y;
    if (y > SLAB.y1 - 8) y = 2 * (SLAB.y1 - 8) - y;
    pts.push([x, y]);
  }
  return pts;
}
const STARTS: Pt[] = [[300, 70], [250, 110], [320, 150], [270, 190], [215, 85], [190, 165]];
/** The conductor: lattice ions (grey) and the walks of six electrons; E in 10⁻² V/m, τ in 10⁻¹⁴ s (drift exaggerated). */
function slab(E: number, tau: number): string {
  let s = poly([[SLAB.x0, SLAB.y0], [SLAB.x1, SLAB.y0], [SLAB.x1, SLAB.y1], [SLAB.x0, SLAB.y1]], "ph-mut", true);
  for (let x = SLAB.x0 + 18; x < SLAB.x1; x += 32) for (let y = SLAB.y0 + 16; y < SLAB.y1; y += 32) s += dot(x, y, "ph-mut", 2.2);
  STARTS.forEach((p, i) => {
    const w = walk(11 + 7 * i, p[0] - (E ? 0 : 90), p[1], 9 + 5 * tau, 1.4 * E * tau);
    s += `<circle class="ph-ln ph-neg" cx="${r1(w[0][0])}" cy="${r1(w[0][1])}" r="3" stroke="currentColor" fill="none"/>` + poly(w, "ph-neg") + dot(w[w.length - 1][0], w[w.length - 1][1], "ph-neg", 3.5);
  });
  return s;
}
/** Drude, copper: v_d = eτE/m, σ = Ne²τ/m, j = σE (SI). */
const drude = (v: FigVals) => { const E = v.E * 1e-2, tau = v.tau * 1e-14, sg = N_CU * E_CH * E_CH * tau / M_E; return { vd: E_CH * tau * E / M_E, sg, j: sg * E }; };
const ctlDrude: FigStep["ctl"] = [["E", "E (10⁻² V/m)", 0.5, 6, 0.5, 3], ["tau", "τ (10⁻¹⁴ s)", 1, 4, 0.5, 2.5]];

const drift: FigDef = {
  id: "f04Drift", title: "Corrente e velocità di deriva", sub: "Moto disordinato, deriva, sezione variabile",
  steps: [
    {
      title: "Senza campo: moto disordinato",
      text: "Gli elettroni liberi di un metallo si muovono di continuo e urtano gli ioni del reticolo (punti grigi). Ogni tratto fra due urti ha una direzione **casuale**.|In media la velocità è zero, **v_d = 0**: nessuna carica attraversa una sezione più in un verso che nell'altro, quindi non c'è corrente. Slide 4.1 pp. 3–8.",
      draw: () => slab(0, 2.5) + tx(10, 30, "E = 0", "ph-ink ph-b", "start", 13) +
        tx(10, 240, "○ inizio · ● fine del percorso di un elettrone", "ph-neg", "start", 11) +
        tx(10, 268, "media delle velocità: v_d = 0", "ph-ink ph-b", "start", 13) + tx(10, 290, "nessuna corrente", "ph-mut", "start", 12),
    },
    {
      title: "Con il campo: la deriva",
      ctl: ctlDrude,
      text: "Con un campo E il moto resta disordinato, ma fra un urto e l'altro il campo spinge ogni elettrone **contro E** (è negativo): si aggiunge una piccola velocità comune, la **velocità di deriva** v_d = eτE/m (modello di Drude, sezione 2).|j = Nq v_d ha il verso delle cariche positive, cioè quello di **E**: opposto al moto degli elettroni. Nel disegno la deriva è enormemente esagerata. Slide 4.1 pp. 3–16 e 17–24 (modello di Drude), rame con N = 8,49·10²⁸ m⁻³.",
      draw: v => {
        const r = drude(v);
        return slab(v.E, v.tau) + arrow(150, 30, 210, 30, "ph-ink ph-thick") + tx(216, 34, "E", "ph-ink ph-b") +
          arrow(80, 226, 20, 226, "ph-neg ph-thick") + tx(86, 230, "v_d (elettroni)", "ph-neg ph-b", "start", 12) +
          arrow(250, 226, 310, 226, "ph-hl ph-thick") + tx(316, 230, "j", "ph-hl ph-b", "start", 13) +
          tx(10, 264, "v_d = eτE/m = " + num(r.vd * 1e3) + " mm/s", "ph-ink ph-b", "start", 13) +
          tx(10, 284, "σ = Ne²τ/m = " + sci(r.sg) + " S/m", "ph-ink", "start", 12) +
          tx(10, 302, "j = σE = " + sci(r.j) + " A/m²", "ph-hl ph-b", "start", 12);
      },
    },
    {
      title: "j = σE: la legge di Ohm locale",
      ctl: ctlDrude,
      text: "Mettendo v_d in j = −Ne v_d si trova **j = σE** con **σ = Ne²τ/m**: la densità di corrente è proporzionale al campo, e la pendenza è la conducibilità.|Allunga τ (urti più rari): la retta diventa più ripida, il materiale conduce meglio. Le rette tratteggiate sono τ = 1 e τ = 4 (× 10⁻¹⁴ s). Slide 4.1 pp. 17–24.",
      draw: v => {
        const X = (E: number): number => 50 + E * 46, Y = (j: number): number => 250 - j / 4.4e6 * 210;
        const sgOf = (t: number): number => N_CU * E_CH * E_CH * t * 1e-14 / M_E, r = drude(v);
        let s = arrow(50, 250, 344, 250, "ph-mut") + arrow(50, 290, 50, 26, "ph-mut") + tx(340, 284, "E (10⁻² V/m)", "ph-mut", "end", 11) + tx(56, 34, "j (A/m²)", "ph-mut", "start", 11);
        for (const e of [2, 4, 6]) s += ln(X(e), 246, X(e), 254, "ph-mut") + tx(X(e), 266, String(e), "ph-mut", "middle", 10);
        // j = σE up to E = 6 or to the top of the graph (j = 4,4·10⁶ A/m²)
        const line = (sg: number, cls: string): string => { const xe = Math.min(6, 4.4e6 / (sg * 1e-2)); return ln(X(0), Y(0), X(xe), Y(sg * xe * 1e-2), cls); };
        for (const t of [1, 4]) s += line(sgOf(t), "ph-mut ph-dash");
        s += tx(X(6), Y(sgOf(1) * 6e-2) - 8, "τ = 1", "ph-mut", "end", 10) + tx(X(4.4e6 / (sgOf(4) * 1e-2)) + 6, 44, "τ = 4", "ph-mut", "start", 10);
        s += line(r.sg, "ph-ink");
        const px = X(v.E), py = Y(r.j);
        s += ln(px, 250, px, py, "ph-hl ph-dash") + `<circle class="ph-hl" cx="${r1(px)}" cy="${r1(py)}" r="5" fill="currentColor"/>`;
        return s + tx(66, 60, "pendenza = σ = " + sci(r.sg) + " S/m", "ph-ink ph-b", "start", 12) +
          tx(66, 78, "j = " + sci(r.j) + " A/m²", "ph-hl ph-b", "start", 12) + tx(10, 302, "τ lungo: urti rari, σ grande", "ph-mut", "start", 11);
      },
    },
    {
      title: "Sezione variabile: I costante",
      ctl: [["s2", "sezione stretta S₂/S₁", 0.25, 1, 0.05, 0.5]],
      text: "In regime stazionario ∇·j = 0: la carica non si accumula, quindi la **corrente I è la stessa** attraverso ogni sezione del filo, I₁ = I₂.|Con I = jS uguale, dove la sezione è **più stretta** la densità di corrente è **più grande**: le linee di j si infittiscono e le frecce si allungano, come l'acqua in un tubo che si stringe. Slide 4.1 pp. 32–35.",
      draw: v => {
        const H1 = 150, cy = 140, hOf = (x: number): number => { const u = Math.min(1, Math.max(0, (x - 130) / 100)); return H1 * (1 - (1 - v.s2) * (1 - Math.cos(Math.PI * u)) / 2); };
        const xs = Array.from({ length: 171 }, (_, k) => 10 + k * 2);
        let s = poly(xs.map(x => [x, cy - hOf(x) / 2] as Pt), "ph-ink") + poly(xs.map(x => [x, cy + hOf(x) / 2] as Pt), "ph-ink");
        for (let k = 0; k < 5; k++) {
          const f = (k + 0.5) / 5 - 0.5;
          s += poly(xs.map(x => [x, cy + f * hOf(x) * 0.92] as Pt), "ph-mut");
          for (const x of [40, 110, 200, 290]) { const L = 18 * H1 / hOf(x); s += arrow(x - L / 2, cy + f * hOf(x) * 0.92, x + L / 2, cy + f * hOf(x) * 0.92, "ph-hl"); }
        }
        s += ln(70, cy - H1 / 2 - 8, 70, cy + H1 / 2 + 8, "ph-ink ph-dash") + ln(300, cy - hOf(300) / 2 - 8, 300, cy + hOf(300) / 2 + 8, "ph-ink ph-dash");
        s += tx(70, cy + H1 / 2 + 24, "Σ₁", "ph-ink ph-b", "middle") + tx(300, cy + hOf(300) / 2 + 24, "Σ₂", "ph-ink ph-b", "middle");
        return s + tx(10, 22, "→ j (densità di corrente)", "ph-hl", "start", 11) +
          tx(10, 270, "I₁ = I₂ = I", "ph-ink ph-b", "start", 13) + tx(10, 290, "j₂ = j₁ · S₁/S₂ = " + num(1 / v.s2) + " j₁", "ph-hl ph-b", "start", 13) +
          tx(350, 270, "elettroni: verso opposto a j", "ph-neg", "end", 10);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Relativistic origin of B (§5) */

const WY = 100, D0 = 40, QP: Pt = [180, 220];
/** The wire: a band with ions (+, upper row) and electrons (−, lower row) at the given spacings; arrows for the movers. */
function wire(dIon: number, dEl: number, vIon: number, vEl: number, ox = 0, x0 = 0, x1 = 360, cx = 180): string {
  const s = poly([[x0, WY - 26], [x1, WY - 26], [x1, WY + 26], [x0, WY + 26]], "ph-mut ph-fill", true);
  const row = (d: number, y: number, q: number, vv: number): string => {
    let r = "";
    for (let k = -20; k <= 20; k++) {
      const x = cx + ox + k * d;
      if (x < x0 + 8 || x > x1 - 8) continue;
      r += charge(x, y, q);
      // drift arrows on every third charge; none for the electrons under the «I →» arrow
      if (vv && k % 3 === 0 && (q > 0 || x < 240)) { const ya = y + (q > 0 ? -24 : 24); r += arrow(x - vv * 13, ya, x + vv * 13, ya, q > 0 ? "ph-pos" : "ph-neg"); }
    }
    return r;
  };
  return s + row(dIon, WY - 12, 1, vIon) + row(dEl, WY + 12, -1, vEl);
}
/** Bracket over a stretch of the wire, with the densities of ions and electrons relative to the lab (spacing D0). */
function count(dIon: number, dEl: number): string {
  const L = 4 * D0, x0 = 180 - L / 2, x1 = 180 + L / 2;
  const what = Math.abs(dIon - dEl) < 0.01 ? "stessa densità di ioni e di elettroni" : "densità: ioni × " + num(D0 / dIon) + ", elettroni × " + num(D0 / dEl);
  return ln(x0, WY - 52, x1, WY - 52, "ph-ink") + ln(x0, WY - 56, x0, WY - 48, "ph-ink") + ln(x1, WY - 56, x1, WY - 48, "ph-ink") +
    tx(180, WY - 60, what, "ph-ink", "middle", 11);
}
const label = (s: string): string => tx(10, 22, s, "ph-mut ph-b", "start", 12);

function relativita(o: SceneOpt): FigStep[] {
  if (o.rf === "carica") {
    const ctl: FigStep["ctl"] = [["b", "v/c (esagerata)", 0, 0.8, 0.1, 0.6]];
    const g = (v: FigVals): number => 1 / Math.sqrt(1 - v.b * v.b);
    const frame = (v: FigVals): string => { const G = g(v); return wire(D0 / G, D0 * G, 1, 0) + count(D0 / G, D0 * G); };
    return [
      {
        title: "Nel sistema della carica",
        ctl,
        text: "Ora ci si mette nel sistema in cui la carica esterna è **ferma**: anche gli elettroni del filo sono fermi, e gli **ioni** si muovono all'indietro con il conduttore.|Gli ioni in moto hanno la distanza **contratta**, d/γ; gli elettroni, che nel laboratorio si muovevano, ora sono fermi e la loro distanza si allunga a dγ. Nello stesso tratto ci sono **più ioni che elettroni**. Muovi v/c (nel filo vero è piccolissima). Slide 4.1 pp. 54–60.",
        draw: v => frame(v) + label("sistema della carica: elettroni fermi") + charge(QP[0], QP[1], -1) +
          tx(QP[0] + 16, QP[1] + 4, "carica ferma", "ph-neg", "start", 11) +
          tx(10, 270, "γ = 1/√(1 − v²/c²) = " + num(g(v)), "ph-ink ph-b", "start", 12) +
          tx(10, 290, "ioni: passo d/γ   ·   elettroni: passo d·γ", "ph-ink", "start", 12),
      },
      {
        title: "λ > 0: una forza elettrica",
        ctl,
        text: "Visto dalla carica il filo ha **λ > 0**: è carico positivamente. Allora c'è un campo elettrico radiale **E ∝ λ/r**, uscente dal filo.|Sulla carica (negativa) la forza **F = qE** punta verso il filo: è attratta. Qui la carica è ferma, quindi la forza può essere **solo elettrica**. Slide 4.1 pp. 57–62.",
        draw: v => {
          const G = g(v), lam = G - 1 / G;
          let s = frame(v) + label("sistema della carica: elettroni fermi");
          for (const x of [40, 110, 250, 320]) s += vec(x, WY + 34, 0, 60 * Math.min(1, lam), "ph-pos");
          s += charge(QP[0], QP[1], -1) + vec(QP[0], QP[1] - 14, 0, -64 * Math.min(1, lam), "ph-hl ph-thick");
          if (lam > 0.01) s += tx(QP[0] + 10, QP[1] - 40, "F = qE", "ph-hl ph-b", "start", 13) + tx(58, WY + 84, "E", "ph-pos ph-b");
          return s + tx(10, 270, "λ ∝ γ − 1/γ = " + num(lam) + " (in unità e/d)", "ph-ink ph-b", "start", 12) +
            tx(10, 290, lam > 0.01 ? "forza elettrica, verso il filo" : "v = 0: λ = 0, nessuna forza", "ph-hl ph-b", "start", 12);
        },
      },
      {
        title: "Stessa forza, due spiegazioni",
        text: "Nel laboratorio la forza è **magnetica**: il filo è neutro e il campo B della corrente agisce sulla carica in moto. Nel sistema della carica è **elettrica**: il filo è carico e agisce sulla carica ferma.|**Quello che in un sistema è magnetico, in un altro è elettrico**: E e B sono due aspetti di un solo campo elettromagnetico. Slide 4.1 pp. 60–62.",
        draw: () => {
          const panel = (x0: number, t: string, lam: string, fld: string, f: string, moving: boolean): string => {
            let s = poly([[x0, 40], [x0 + 166, 40], [x0 + 166, 250], [x0, 250]], "ph-mut", true) + tx(x0 + 83, 60, t, "ph-ink ph-b", "middle", 12);
            s += poly([[x0 + 10, 84], [x0 + 156, 84], [x0 + 156, 104], [x0 + 10, 104]], "ph-mut ph-fill", true) + tx(x0 + 83, 122, lam, "ph-ink", "middle", 12);
            s += charge(x0 + 83, 200, -1) + vec(x0 + 83, 186, 0, -40, "ph-hl ph-thick") + tx(x0 + 93, 160, "F", "ph-hl ph-b");
            if (moving) s += arrow(x0 + 70, 222, x0 + 30, 222, "ph-neg") + tx(x0 + 74, 226, "v", "ph-neg ph-b") + dotCross(x0 + 130, 200, false, "ph-ink", 7) + tx(x0 + 142, 204, "B", "ph-ink ph-b");
            return s + tx(x0 + 83, 242, fld, "ph-ink", "middle", 11) + tx(x0 + 83, 276, f, "ph-hl ph-b", "middle", 12);
          };
          return panel(8, "laboratorio", "filo neutro: λ = 0", "carica in moto, campo B", "forza magnetica", true) +
            panel(186, "sistema della carica", "filo carico: λ > 0", "carica ferma, campo E", "forza elettrica", false) +
            tx(180, 302, "stessa forza: verso il filo", "ph-ink", "middle", 12);
        },
      },
    ];
  }
  const vq = (moving: boolean): string => charge(QP[0], QP[1], -1) +
    (moving ? arrow(QP[0] - 14, QP[1] + 22, QP[0] - 64, QP[1] + 22, "ph-neg ph-thick") + tx(QP[0] - 70, QP[1] + 26, "v", "ph-neg ph-b", "end", 13) : tx(QP[0] + 16, QP[1] + 4, "carica ferma", "ph-neg", "start", 11));
  const curr = (): string => arrow(250, WY + 44, 320, WY + 44, "ph-ink ph-thick") + tx(326, WY + 48, "I", "ph-ink ph-b", "start", 13);
  return [
    {
      title: "Filo neutro, carica ferma",
      text: "Nel laboratorio il filo conduttore è **neutro**: tanti ioni positivi (fermi) quanti elettroni, alla stessa distanza d. La densità di carica è **λ = 0**, quindi il campo elettrico del filo è nullo.|Senza corrente, una carica esterna ferma non sente nessuna forza: **F = 0**. Slide 4.1 pp. 50–51.",
      draw: () => wire(D0, D0, 0, 0) + count(D0, D0) + label("laboratorio") + vq(false) +
        tx(10, 270, "λ = 0, E = 0", "ph-ink ph-b", "start", 13) + tx(10, 290, "F = 0", "ph-ink ph-b", "start", 13),
    },
    {
      title: "Corrente nel filo, carica ferma",
      text: "Ora nel filo passa corrente: gli elettroni derivano verso sinistra, quindi I va verso destra. Gli elettroni sono ancora alla stessa distanza degli ioni: il filo resta **neutro**, λ = 0.|Sulla carica esterna **ferma** la forza è ancora **zero**, anche se nel filo passa corrente. Slide 4.1 pp. 51–52.",
      draw: () => wire(D0, D0, 0, -1) + count(D0, D0) + label("laboratorio") + vq(false) + curr() +
        tx(10, 270, "λ = 0, E = 0", "ph-ink ph-b", "start", 13) + tx(10, 290, "carica ferma: F = 0", "ph-ink ph-b", "start", 13),
    },
    {
      title: "Carica in moto: forza magnetica",
      text: "La carica esterna (un elettrone) si muove parallela al filo, con la stessa velocità degli elettroni del filo. Ora **F ≠ 0**, con F ∝ q e F ∝ v: è la forza magnetica **F = qv × B**.|Sotto il filo il campo B della corrente **entra nel foglio** (⊗); con q < 0 e v verso sinistra la forza punta **verso il filo**. Il filo è sempre neutro: la forza non è elettrica. Slide 4.1 pp. 52–53.",
      draw: () => wire(D0, D0, 0, -1) + count(D0, D0) + label("laboratorio") + vq(true) + curr() +
        dotCross(QP[0] + 50, QP[1], false, "ph-ink", 8) + tx(QP[0] + 64, QP[1] + 5, "B", "ph-ink ph-b", "start", 13) +
        vec(QP[0], QP[1] - 14, 0, -56, "ph-hl ph-thick") + tx(QP[0] + 10, QP[1] - 46, "F = qv × B", "ph-hl ph-b", "start", 13) +
        tx(10, 290, "λ = 0, ma F ≠ 0: forza magnetica", "ph-ink ph-b", "start", 13),
    },
  ];
}

const relativitaFig: FigDef = {
  id: "f04Relativita", title: "Origine relativistica di B", sub: "Un filo con corrente visto da due sistemi",
  vars: [["rf", "Sistema", [["lab", "laboratorio"], ["carica", "carica"]]]],
  def: { rf: "lab" },
  build: relativita,
};

/* ------------------------------------------------------------------ Charge in a uniform B (§6) */

/** Radius mv/|q|B in cm, from m in u, v in 10⁶ m/s, B in T. */
const rCm = (v: FigVals): number => U_MASS * v.m * v.v * 1e6 / (E_CH * v.B) * 100;
const sense = (q: number): string => q > 0 ? "q > 0: gira in senso orario" : "q < 0: gira in senso antiorario";
/** Circle of radius R through (sx,sy) where the velocity is horizontal (vx = ±1); orbit sense from the sign of q (B out of the page). */
function orbit(sx: number, sy: number, R: number, q: number, cls: string, marks = 3): string {
  // B out of the page: q > 0 clockwise. With v to the right, the centre is below for clockwise (screen y down).
  const cyc = q > 0 ? sy + R : sy - R;
  let s = circ(sx, cyc, R, cls);
  for (let k = 1; k <= marks; k++) {
    const a = -Math.PI / 2 * (q > 0 ? 1 : -1) + (q > 0 ? 1 : -1) * k * 2 * Math.PI / (marks + 1); // screen angle from the centre
    const px = sx + R * Math.cos(a), py = cyc + R * Math.sin(a), dir = q > 0 ? 1 : -1; // screen angle grows clockwise
    s += head(px, py, a + dir * Math.PI / 2, 8, cls);
  }
  return s;
}
const ctlQ: FigStep["ctl"] = [["q", "segno di q (× e)", -1, 1, 2, 1]];
const ctlMVB: FigStep["ctl"] = [...ctlQ, ["m", "m (u)", 1, 4, 1, 1], ["v", "v (10⁶ m/s)", 0.5, 2, 0.5, 1], ["B", "B (T)", 0.5, 2, 0.5, 1]];

const ciclotrone: FigDef = {
  id: "f04Ciclotrone", title: "Carica in un campo magnetico", sub: "Cerchio, periodo, elica",
  steps: [
    {
      title: "Forza perpendicolare, |v| costante",
      ctl: ctlQ,
      text: "B esce dal foglio (⊙). La forza **F = qv × B** è sempre perpendicolare a v: curva la traiettoria ma **non fa lavoro**, quindi il **modulo di v** e l'energia cinetica restano costanti. Il moto è circolare uniforme, con F centripeta.|**Il segno conta**: ω = −(q/m)B. Con B uscente una carica positiva gira in senso **orario**, una negativa in senso **antiorario**. Cambia il segno di q. Slide 4.1 pp. 65–69.",
      draw: v => {
        // start at the top (q > 0) or at the bottom (q < 0) of a circle centred at (180, 140), velocity to the right
        const R = 80, sx = 180, top = v.q > 0, py = top ? 140 - R : 140 + R;
        let s = bGrid(true, 30, 30, 340, 206) + orbit(sx, py, R, v.q, v.q > 0 ? "ph-pos" : "ph-neg");
        s += charge(sx, py, v.q) + arrow(sx + 14, py, sx + 70, py, "ph-ink ph-thick") + tx(sx + 74, py + (top ? -6 : 16), "v", "ph-ink ph-b", "start", 13);
        s += vec(sx, py + (top ? 14 : -14), 0, top ? 50 : -50, "ph-hl ph-thick") + tx(sx - 8, py + (top ? 50 : -40), "F", "ph-hl ph-b", "end", 13);
        return s + tx(10, 252, "B ⊙ esce dal foglio", "ph-mut", "start", 11) +
          tx(10, 270, sense(v.q), "ph-ink ph-b", "start", 13) + tx(10, 290, "F ⊥ v: nessun lavoro, |v| costante", "ph-ink", "start", 12);
      },
    },
    {
      title: "Raggio r = mv/qB e periodo",
      ctl: ctlMVB,
      text: "Con v ⊥ B: qvB = mv²/r, quindi **r = mv/qB**. Più grande per particelle pesanti o veloci, più piccolo con un campo intenso.|Il **periodo T = 2πm/qB** non dipende né da v né da r. Valori per una carica e con massa in unità atomiche (u): con m = 1 u, v = 10⁶ m/s, B = 1 T il raggio è circa **1 cm**, come il protone dell'esempio. Slide 4.1 pp. 66–70.",
      draw: v => {
        const r = rCm(v), R = 60 * r, sy = v.q > 0 ? 40 : 230, T = 2 * Math.PI * U_MASS * v.m / (E_CH * v.B);
        let s = bGrid(true, 30, 30, 340, 240) + orbit(180, sy, R, v.q, v.q > 0 ? "ph-pos" : "ph-neg");
        s += charge(180, sy, v.q) + arrow(194, sy, 240, sy, "ph-ink ph-thick") + tx(244, sy + 4, "v", "ph-ink ph-b");
        return s + tx(10, 262, "raggio mv/|q|B:  r = " + num(r) + " cm" + (R > 120 ? "  (oltre il disegno)" : ""), "ph-hl ph-b", "start", 13) +
          tx(10, 282, "T = 2πm/|q|B = " + num(T * 1e9) + " ns", "ph-ink", "start", 12) + tx(10, 302, sense(v.q), "ph-ink", "start", 12);
      },
    },
    {
      title: "Angolo qualsiasi: l'elica",
      ctl: [...ctlMVB, ["th", "θ fra v e B (°)", 0, 180, 5, 60]],
      text: "Si scompone v: la parte **parallela** a B, v cos θ, non dà forza (moto rettilineo uniforme); la parte **perpendicolare**, v sin θ, dà il moto circolare. Insieme: un'**elica** con l'asse lungo B.|Raggio **mv sin θ/qB**, **passo** (strada lungo B in un giro) **2πmv cos θ/qB**. Con θ = 90° il passo è zero e torna il cerchio; con θ = 0 la traiettoria è una retta. Il tratto pieno è davanti, il tratteggiato dietro: per q > 0 gira in senso **orario** visto con B verso di te, come negli altri passi. Slide 4.1 pp. 70–71.",
      draw: v => {
        const th = v.th * DEG, r0 = rCm(v), rh = r0 * Math.sin(th), p = 2 * Math.PI * r0 * Math.cos(th);
        const k = Math.min(36, 90 / Math.max(rh, 0.01), 260 / Math.max(Math.abs(p), 0.01)), R = k * rh, P = k * p, AY = 140;
        let s = "";
        for (const y of [40, 240]) s += arrow(20, y, 340, y, "ph-mut");
        s += tx(340, 32, "B", "ph-mut ph-b", "end", 13);
        // side view, B along x: φ from π/2, depth R sin φ (front half solid, back half dashed); ω = −qB/m, so a positive
        // charge in front moves up (v = ω × r = (−x̂) × ẑ = +ŷ) and a negative one down
        const sg = v.q > 0 ? 1 : -1, cls = v.q > 0 ? "ph-pos" : "ph-neg", x0 = P < -0.5 ? 300 : P > 0.5 ? 50 : 180;
        const turns = Math.abs(P) > 0.5 ? Math.min(6, 250 / Math.abs(P)) : 1, at = (f: number): Pt => [x0 + P * (f - Math.PI / 2) / (2 * Math.PI) + 0.3 * R * (Math.sin(f) - 1), AY + sg * R * Math.cos(f)];
        if (R < 0.5) s += arrow(x0, AY, x0 + (v.th > 90 ? -1 : 1) * 250, AY, cls);
        else {
          let run: Pt[] = [], front = true;
          for (let f = Math.PI / 2; f <= Math.PI / 2 + turns * 2 * Math.PI + 1e-6; f += 0.05) {
            const fr = Math.sin(f) >= 0;
            if (fr !== front && run.length) { s += poly([...run, at(f)], cls + (front ? "" : " ph-dash")); run = []; front = fr; }
            run.push(at(f));
          }
          if (run.length > 1) s += poly(run, cls + (front ? "" : " ph-dash")) + tipOf(run, run.length - 1, cls);
        }
        s += ln(20, AY, 340, AY, "ph-mut ph-dash");
        const vx = 60 * Math.cos(th), vy = -60 * Math.sin(th) * sg; // screen y down: q > 0 goes up
        s += vec(x0, AY, vx, 0, "ph-ink") + `<g data-vperp="${vy < 0 ? "su" : vy > 0 ? "giu" : "0"}">` + vec(x0 + vx, AY, 0, vy, "ph-ink") + "</g>" + vec(x0, AY, vx, vy, "ph-hl ph-thick") + charge(x0, AY, v.q);
        if (Math.abs(vx) > 8) s += tx(x0 + vx / 2, AY + sg * 12 + 4, "v∥", "ph-ink", "middle", 11);
        if (Math.abs(vy) > 8) s += tx(x0 + vx + (vx < 0 ? -6 : 6), AY + vy / 2 + 4, "v⊥", "ph-ink", vx < 0 ? "end" : "start", 11);
        s += tx(x0 + vx * 1.15, AY + vy * 1.15 + (sg > 0 ? -4 : 12), "v", "ph-hl ph-b", "middle", 13);
        const lines = Math.abs(v.th - 90) < 0.1 ? "θ = 90°: nessun moto lungo B, cerchio"
          : (v.th < 0.1 || v.th > 179.9) ? "v ∥ B: nessuna forza, moto rettilineo"
            : "passo = 2πmv cos θ/|q|B = " + num(Math.abs(p)) + " cm" + (p < 0 ? " (verso −B)" : "");
        return s + tx(10, 268, "raggio mv sin θ/|q|B:  r = " + num(rh) + " cm", "ph-hl ph-b", "start", 13) +
          tx(10, 290, lines, "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: "Stesso periodo a ogni velocità",
      ctl: [...ctlQ, ["t", "tempo t/T", 0, 1, 0.05, 0.25]],
      text: "Due cariche uguali partono dallo stesso punto, una con velocità v e una con 2v. La seconda fa un cerchio **due volte più grande**, ma lo percorre nello **stesso tempo**: T = 2πm/qB non dipende da v.|Muovi il tempo: le due cariche si trovano sempre allo stesso punto del loro giro, e tornano insieme al punto di partenza. Slide 4.1 pp. 68–70.",
      draw: v => {
        const sx = 180, sy = v.q > 0 ? 40 : 270, cls = v.q > 0 ? "ph-pos" : "ph-neg";
        let s = bGrid(true, 30, 30, 340, 270) + orbit(sx, sy, 55, v.q, cls, 2) + orbit(sx, sy, 110, v.q, cls + " ph-dash", 3);
        const ang = (R: number): Pt => {
          const cyc = v.q > 0 ? sy + R : sy - R, a0 = v.q > 0 ? -Math.PI / 2 : Math.PI / 2, a = a0 + (v.q > 0 ? 1 : -1) * 2 * Math.PI * v.t;
          return [sx + R * Math.cos(a), cyc + R * Math.sin(a)];
        };
        const [ax, ay] = ang(55), [bx, by] = ang(110);
        s += charge(ax, ay, v.q) + charge(bx, by, v.q) + tx(ax + 12, ay - 10, "v", "ph-ink ph-b") + tx(bx + 12, by - 10, "2v", "ph-ink ph-b");
        return s + tx(10, 296, "t = " + num(v.t) + " T: entrambe a " + num(v.t * 360) + "° del giro", "ph-ink ph-b", "start", 12) +
          tx(350, 296, "T uguale", "ph-hl ph-b", "end", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Magnetic bottle (§6) */

const BAY = 150, BX = (z: number): number => 180 + 150 * z;
const bOf = (z: number): number => 1 + 3 * z * z; // B/B₀ on the axis: 4 at the ends
/** Field lines of the bottle: radius r0/√b(z) (flux conserved), arrows towards +z. */
function bottle(cls = "ph-mut"): string {
  let s = ell(BX(-1), BAY, 9, 62, "ph-ink") + ell(BX(1), BAY, 9, 62, "ph-ink");
  for (const r0 of [-75, -50, -25, 0, 25, 50, 75]) {
    const pts: Pt[] = [];
    for (let z = -1.1; z <= 1.1001; z += 0.02) pts.push([BX(z), BAY - r0 / Math.sqrt(bOf(z))]);
    // slope of the line on screen at z = −0.55: dy/dx = r0·3z·b^(−3/2)/150
    s += poly(pts, cls) + head(BX(-0.55), BAY - r0 / Math.sqrt(bOf(-0.55)), Math.atan2(r0 * 3 * -0.55 * bOf(-0.55) ** -1.5 / 150, 1), 7, cls);
  }
  return s + tx(BX(-1), BAY + 84, "bobina", "ph-mut", "middle", 10) + tx(BX(1), BAY + 84, "bobina", "ph-mut", "middle", 10) + tx(350, BAY - 4, "z", "ph-mut ph-b", "end");
}
/** Point on the top line r0 = 75 at z, and the field direction there (screen, unit), Bz and Br (screen). */
function bAt(z: number): { p: Pt; bz: number; br: number } {
  const b = bOf(z), r = 75 / Math.sqrt(b), drdz = -75 * 3 * z * b ** -1.5 / 150; // px/px, physical r up
  const m = Math.hypot(1, drdz);
  return { p: [BX(z), BAY - r], bz: 1 / m, br: drdz / m };
}
const ctlZ: FigStep["ctl"] = [["z", "posizione z", -0.9, 0.9, 0.1, 0.6]];

/** Trajectory in the bottle: guiding centre on the axis, Larmor radius ∝ sin θ₀/√b, v_z = ±v√(1 − sin²θ₀·b). */
function bounce(th0: number): { pts: Pt[]; vz: number[]; z: number[]; trapped: boolean } {
  const s2 = Math.sin(th0) ** 2, pts: Pt[] = [], vz: number[] = [], zs: number[] = [];
  let z = -0.15, dir = 1, ph = 0;
  const dt = 0.004, R0 = 42;
  for (let k = 0; k < 2500; k++) {
    const b = bOf(z), rad = 1 - s2 * b;
    pts.push([BX(z) + 0.3 * R0 * Math.sqrt(s2 / b) * Math.sin(ph), BAY - R0 * Math.sqrt(s2 / b) * Math.cos(ph)]);
    vz.push(dir * Math.sqrt(Math.max(0, rad))); zs.push(z);
    const nz = z + dir * Math.sqrt(Math.max(0, rad)) * dt * 0.6;
    if (1 - s2 * bOf(nz) < 0) dir = -dir; else z = nz;
    ph += 2 * Math.PI * 1.6 * b * dt;
    if (Math.abs(z) > 1.08) break;
  }
  return { pts, vz, z: zs, trapped: s2 * 4 > 1 };
}

const bottiglia: FigDef = {
  id: "f04Bottiglia", title: "La bottiglia magnetica", sub: "Bz e Br, forza verso il campo debole, specchio",
  steps: [
    {
      title: "Linee che si stringono: Bz e Br",
      ctl: ctlZ,
      text: "Due bobine danno un campo simmetrico intorno all'asse z, **più intenso alle estremità**: le linee di campo si stringono verso i bordi.|Fuori dal centro B ha, oltre alla componente **Bz** lungo l'asse, una componente radiale **Br**. Muovi il punto: Br punta verso l'asse a destra del centro, via dall'asse a sinistra, ed è zero al centro. Slide 4.1 p. 72.",
      draw: v => {
        const { p, bz, br } = bAt(v.z), L = 70;
        let s = bottle() + vec(p[0], p[1], L * bz, 0, "ph-hl") + vec(p[0], p[1], 0, -L * br * 2.4, "ph-hl") + vec(p[0], p[1], L * bz, -L * br, "ph-ink ph-thick");
        s += tx(p[0] + L * bz / 2, p[1] - 8, "Bz", "ph-hl ph-b", "middle", 12) + (Math.abs(br) > 0.02 ? tx(p[0] - 6, p[1] - L * br * 2.4 + (br > 0 ? -2 : 10), "Br", "ph-hl ph-b", "end", 12) : "") +
          tx(p[0] + L * bz + 6, p[1] - L * br + 10, "B", "ph-ink ph-b", "start", 13) + dot(p[0], p[1], "ph-ink", 3);
        const msg = Math.abs(v.z) < 0.05 ? "al centro Br = 0" : v.z > 0 ? "Br verso l'asse (linee che convergono)" : "Br via dall'asse (linee che divergono)";
        return s + tx(10, 22, "B sull'asse = " + num(bOf(v.z)) + " B₀", "ph-ink ph-b", "start", 12) + tx(10, 300, msg, "ph-hl ph-b", "start", 12) + tx(350, 270, "Br disegnata ×2,4", "ph-mut", "end", 10);
      },
    },
    {
      title: "Fz: sempre verso il campo debole",
      ctl: ctlZ,
      text: "Un protone in alto gira intorno all'asse con velocità che **entra nel foglio** (⊗). F = qv × B ha due parti: da **Bz** una forza verso l'asse (la centripeta del giro), da **Br** una forza **Fz lungo l'asse**.|Muovi il punto: Fz punta sempre **verso il centro**, dove il campo è meno intenso. Per una carica negativa il giro ha verso opposto, e Fz punta ancora verso il centro. Slide 4.1 pp. 72–73.",
      draw: v => {
        const { p, bz, br } = bAt(v.z);
        // v into the page at the top: F = q(−Bz ŷ + Br x̂) (screen x right, physical y up)
        const fz = br * 2.4 * 70, fr = -bz * 46;
        let s = bottle() + dotCross(p[0], p[1], false, "ph-pos", 7) + tx(p[0] + 10, p[1] - 10, "v", "ph-pos ph-b", "start", 12);
        s += vec(p[0], p[1] + 8, 0, -fr, "ph-ink") + vec(p[0] + (fz > 0 ? 9 : -9), p[1], fz, 0, "ph-hl ph-thick");
        if (Math.abs(fz) > 3) s += tx(p[0] + fz + (fz > 0 ? 6 : -6), p[1] + 4, "Fz", "ph-hl ph-b", fz > 0 ? "start" : "end", 13);
        s += tx(p[0] + 6, p[1] - fr + 6, "Fr", "ph-ink ph-b", "start", 12);
        return s + tx(10, 22, "protone, v ⊗ entra nel foglio", "ph-pos", "start", 11) +
          tx(10, 300, Math.abs(v.z) < 0.05 ? "al centro Fz = 0" : "Fz verso il centro (campo meno intenso)", "ph-hl ph-b", "start", 12);
      },
    },
    {
      title: "Avanti e indietro, |v| costante",
      ctl: [["th0", "θ₀ al centro (°)", 20, 80, 5, 50], ["t", "tempo", 0, 1, 0.02, 0.3]],
      text: "Andando verso un'estremità Fz si oppone al moto lungo l'asse: **v_z diminuisce, si annulla e cambia verso**. La carica torna indietro (**specchio magnetico**) e resta intrappolata.|Il **modulo** della velocità **non cambia mai**: la forza magnetica non fa lavoro. Quello che si perde in v_z passa in v⊥, la rotazione intorno all'asse (triangolo in basso: la punta resta sul cerchio del modulo di v). Verso il campo intenso l'elica si stringe. θ₀ è l'angolo fra v e l'asse al centro: se è troppo piccolo (qui sotto 30°) la carica sfugge. Slide 4.1 pp. 72–73, MNV 7.3.",
      draw: v => {
        const tr = bounce(v.th0 * DEG), n = tr.pts.length, k = Math.min(n - 1, Math.round(v.t * (n - 1)));
        let s = bottle() + poly(tr.pts, "ph-pos") + `<circle class="ph-hl" cx="${r1(tr.pts[k][0])}" cy="${r1(tr.pts[k][1])}" r="5" fill="currentColor"/>`;
        const vz = tr.vz[k], vp = Math.sqrt(Math.max(0, 1 - vz * vz)), O: Pt = [296, 292], L = 44;
        s += `<path class="ph-ln ph-mut ph-dash" d="M${O[0] - L},${O[1]} A${L},${L} 0 0,1 ${O[0] + L},${O[1]}" stroke="currentColor" fill="none"/>`;
        s += vec(O[0], O[1], L * vz, 0, "ph-pos") + vec(O[0] + L * vz, O[1], 0, -L * vp, "ph-ink") + vec(O[0], O[1], L * vz, -L * vp, "ph-hl ph-thick");
        s += tx(O[0] - L - 4, O[1] - 4, "v_z", "ph-pos ph-b", "end", 11) + tx(O[0] - L - 4, O[1] - 20, "v⊥", "ph-ink ph-b", "end", 11);
        return s + tx(10, 22, tr.trapped ? "intrappolata: torna indietro" : "sfugge: sin²θ₀ · 4 < 1", tr.trapped ? "ph-ink ph-b" : "ph-neg ph-b", "start", 12) +
          tx(10, 262, "|v| = v₀ (costante)", "ph-hl ph-b", "start", 13) + tx(10, 282, "v_z = " + num(vz) + " v₀", "ph-pos ph-b", "start", 12) +
          tx(10, 300, "v⊥ = " + num(vp) + " v₀", "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: "Il test: non rallenta",
      ctl: [["th0", "θ₀ al centro (°)", 20, 80, 5, 50]],
      text: "Lungo z: il **modulo di v** resta costante (riga in alto), **v⊥** cresce dove B è intenso, **v_z** cala fino a zero nei punti di specchio e lì il moto lungo l'asse si inverte.|Il test delle slide chiede quale affermazione è **sbagliata**: «il protone rallenta e può fermarsi e tornare indietro». Il protone **non rallenta**: a fermarsi e tornare indietro è solo il moto lungo l'asse. Slide 4.1 pp. 72–73.",
      draw: v => {
        const s2 = Math.sin(v.th0 * DEG) ** 2, X = (z: number): number => 180 + 140 * z, Y = (u: number): number => 240 - 170 * u;
        let s = arrow(30, 240, 344, 240, "ph-mut") + arrow(X(0), 270, X(0), 40, "ph-mut") + tx(340, 258, "z", "ph-mut ph-b", "end") + tx(X(0) + 6, 48, "velocità / v₀", "ph-mut", "start", 11);
        for (const z of [-1, 1]) s += ln(X(z), 236, X(z), 244, "ph-mut") + tx(X(z), 256, z < 0 ? "−1" : "1", "ph-mut", "middle", 10);
        s += ln(X(-1), Y(1), X(1), Y(1), "ph-hl ph-thick") + tx(X(1) + 4, Y(1) + 4, "|v|", "ph-hl ph-b", "start", 12);
        const vp: Pt[] = [], vzL: Pt[][] = [[]];
        for (let z = -1; z <= 1.0001; z += 0.01) {
          const rad = 1 - s2 * bOf(z);
          if (rad >= 0) { vp.push([X(z), Y(Math.sqrt(s2 * bOf(z)))]); vzL[vzL.length - 1].push([X(z), Y(Math.sqrt(rad))]); }
          else if (vzL[vzL.length - 1].length) vzL.push([]);
        }
        s += poly(vp, "ph-ink") + vzL.filter(l => l.length > 1).map(l => poly(l, "ph-pos ph-thick")).join("");
        const zm = s2 * 4 > 1 ? Math.sqrt((1 / s2 - 1) / 3) : NaN;
        if (!Number.isNaN(zm)) for (const z of [-zm, zm]) s += ln(X(z), Y(0), X(z), Y(1), "ph-neg ph-dash") + dot(X(z), Y(0), "ph-neg", 4);
        s += tx(X(0) + 6, Y(Math.sqrt(1 - s2)) + 18, "v_z", "ph-pos ph-b", "start", 12) + tx(X(0) + 6, Y(Math.sqrt(s2)) - 8, "v⊥", "ph-ink ph-b", "start", 12);
        return s + tx(10, 290, Number.isNaN(zm) ? "nessuno specchio: la carica sfugge" : "specchio a z = ±" + num(zm) + ": v_z = 0, |v| invariato", "ph-neg ph-b", "start", 12) +
          tx(10, 306, "(D) «il protone rallenta» è sbagliata", "ph-ink", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Force on a curved wire (§7) */

const WA: Pt = [80, 170], WB: Pt = [280, 170], PXCM = 20; // 20 px = 1 cm, |ab| = 10 cm
/** Points of the wire from a to b: a bump of height ∝ k plus a fixed wiggle. */
function wirePts(k: number, n = 40): Pt[] {
  return Array.from({ length: n + 1 }, (_, i) => { const s = i / n; return [WA[0] + (WB[0] - WA[0]) * s, WA[1] - 95 * k * Math.sin(Math.PI * s) - 22 * Math.sin(3 * Math.PI * s)] as Pt; });
}
/** dF = I ds × B with B into the page: ds rotated by 90° (screen (dx, dy) → (dy, −dx)), scaled by c. */
const dF = (a: Pt, b: Pt, c: number): Pt => [(b[1] - a[1]) * c, -(b[0] - a[0]) * c];
const lenOf = (p: Pt[]): number => p.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
function wireDraw(p: Pt[], cls = "ph-ink"): string {
  const m = Math.floor(p.length / 4);
  return poly(p, cls) + tipOf(p, m, cls) + tipOf(p, 3 * m, cls) + dot(p[0][0], p[0][1], "ph-ink", 4) + dot(p[p.length - 1][0], p[p.length - 1][1], "ph-ink", 4) +
    tx(p[0][0] - 8, p[0][1] + 18, "a", "ph-ink ph-b", "end", 13) + tx(p[p.length - 1][0] + 8, p[p.length - 1][1] + 18, "b", "ph-ink ph-b", "start", 13);
}
const ctlK: FigStep["ctl"] = [["k", "forma del filo", -1, 1, 0.25, 0.75]];

const filoCurvo: FigDef = {
  id: "f04FiloCurvo", title: "Forza su un filo curvo", sub: "In campo uniforme conta solo il segmento ab",
  steps: [
    {
      title: "Una forza su ogni pezzetto",
      ctl: ctlK,
      text: "Un filo curvo da a a b, percorso dalla corrente I, in un campo B **uniforme** che entra nel foglio (⊗). Su ogni pezzetto ds agisce **dF = I ds × B** (seconda legge di Laplace): perpendicolare al filo, nel piano del foglio.|Cambia la forma: le forze sui pezzetti cambiano direzione da un punto all'altro. Slide 4.1 pp. 78–80.",
      draw: v => {
        const p = wirePts(v.k, 24);
        let s = bGrid(false, 22, 46, 350, 250, 40) + wireDraw(p);
        for (let i = 0; i < p.length - 1; i++) { const m: Pt = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], f = dF(p[i], p[i + 1], 2.2); s += vec(m[0], m[1], f[0], f[1], "ph-hl"); }
        return s + tx(10, 20, "B ⊗ uniforme, entra nel foglio", "ph-mut", "start", 11) + tx(10, 302, "dF = I ds × B", "ph-hl ph-b", "start", 13);
      },
    },
    {
      title: "La somma: come il segmento ab",
      ctl: ctlK,
      text: "Con B uniforme, B esce dall'integrale: **F = I (∫ds) × B = I r × B**, dove r è il vettore da a a b. Messe in fila, le forze dei pezzetti arrivano allo stesso punto della forza sul **segmento ab** (tratteggiato).|Cambia la forma: la lunghezza del filo cambia, la forza totale no. Dipende solo dagli **estremi**. Slide 4.1 pp. 78–84.",
      draw: v => {
        const p = wirePts(v.k, 40), c = 0.45;
        let s = bGrid(false, 22, 46, 350, 250, 40) + poly(p, "ph-mut") + ln(WA[0], WA[1], WB[0], WB[1], "ph-ink ph-dash") + wireDraw(p, "ph-mut");
        // the dF of the wire, tip to tail, from O
        const O: Pt = [285, 292], chain: Pt[] = [O];
        for (let i = 0; i < p.length - 1; i++) { const f = dF(p[i], p[i + 1], c), l = chain[chain.length - 1]; chain.push([l[0] + f[0], l[1] + f[1]]); }
        const end = chain[chain.length - 1], Fab = dF(WA, WB, c);
        s += poly(chain, "ph-hl") + vec(O[0], O[1], Fab[0], Fab[1], "ph-ink ph-thick") + tx(O[0], O[1] + 14, "F di ab", "ph-ink ph-b", "middle", 11);
        s += tx(end[0] + 6, end[1] + 4, "Σ dF", "ph-hl ph-b", "start", 11);
        const sum = Math.hypot(end[0] - O[0], end[1] - O[1]) / c / PXCM;
        return s + tx(10, 22, "lunghezza del filo: " + num(lenOf(p) / PXCM) + " cm", "ph-mut", "start", 12) +
          tx(10, 270, "|Σ dF| = I·" + num(sum) + " cm·B", "ph-hl ph-b", "start", 13) + tx(10, 290, "segmento ab: I·" + num(200 / PXCM) + " cm·B", "ph-ink ph-b", "start", 13);
      },
    },
    {
      title: "Circuito chiuso: F = 0",
      ctl: ctlK,
      text: "Si chiude il circuito con un tratto dritto da b ad a. Su quel tratto la forza è quella del segmento **ba**: uguale e opposta a quella del filo curvo.|In campo uniforme la forza totale su un circuito chiuso, di qualsiasi forma, è **zero** (a = b, quindi r = 0). Può però esserci un **momento** che lo fa ruotare (sezione 8). Slide 4.1 pp. 78–84.",
      draw: v => {
        const p = wirePts(v.k, 24), back: Pt[] = [WB, [(WA[0] + WB[0]) / 2, WA[1]], WA];
        let s = bGrid(false, 22, 46, 350, 250, 40) + wireDraw(p) + poly(back, "ph-ink") + tipOf(back, 1, "ph-ink");
        for (let i = 0; i < p.length - 1; i++) { const m: Pt = [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2], f = dF(p[i], p[i + 1], 1.6); s += vec(m[0], m[1], f[0], f[1], "ph-hl"); }
        for (let x = WA[0] + 20; x < WB[0]; x += 40) s += vec(x, WA[1] + 4, 0, 30, "ph-pos");
        return s + tx(10, 22, "curvo: F = I·ab×B · ritorno: −I·ab×B", "ph-ink", "start", 11) + tx(10, 302, "F totale = 0", "ph-hl ph-b", "start", 14);
      },
    },
    {
      title: "La semicirconferenza (Esempio 7.2)",
      text: "Circuito a semicirconferenza di raggio R, corrente i da P a Q sul diametro, **B = B u_y** nel piano. Sul diametro **F = 2iRB u_z**, uscente (⊙). Sull'arco conta solo dx (dy è parallelo a B): **F = −2iRB u_z**, entrante (⊗), la stessa del segmento da Q a P.|Il totale è **zero**. I simboli sono più grandi dove il tratto ha più dx. Slide 4.1 pp. 81–83 (MNV Esempio 7.2).",
      draw: () => {
        const C: Pt = [180, 210], R = 120;
        let s = "";
        for (let x = 30; x <= 330; x += 60) s += arrow(x, 290, x, 40, "ph-mut");
        s += tx(346, 46, "B", "ph-mut ph-b", "end", 13);
        const arc: Pt[] = Array.from({ length: 61 }, (_, i) => { const a = Math.PI * i / 60; return [C[0] + R * Math.cos(a), C[1] - R * Math.sin(a)] as Pt; });
        s += poly(arc, "ph-ink") + ln(C[0] - R, C[1], C[0] + R, C[1], "ph-ink") + tipOf(arc, 20, "ph-ink") + tipOf(arc, 45, "ph-ink") +
          head(C[0] + 30, C[1], 0, 9, "ph-ink");
        for (let x = -100; x <= 100; x += 40) s += dotCross(C[0] + x, C[1] + 22, true, "ph-pos", 7);
        for (let i = 1; i < 6; i++) { const a = Math.PI * i / 6, w = Math.sin(a); s += dotCross(C[0] + (R + 18) * Math.cos(a), C[1] - (R + 18) * Math.sin(a), false, "ph-neg", 3 + 5 * w); }
        s += tx(C[0] - R - 6, C[1] + 4, "P", "ph-ink ph-b", "end", 13) + tx(C[0] + R + 6, C[1] + 4, "Q", "ph-ink ph-b", "start", 13);
        return s + tx(10, 22, "diametro: +2iRB (esce) · arco: −2iRB (entra)", "ph-ink", "start", 11) + tx(10, 302, "F totale = 0", "ph-hl ph-b", "start", 14);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Loop in a uniform B (§8) */

const LC: Pt = [170, 150], HB = 78;
const ctlTh: FigStep["ctl"] = [["th", "θ fra μ e B (°)", 0, 180, 5, 60]];
const state = (th: number): string => th < 0.1 ? "θ = 0: equilibrio stabile" : th > 179.9 ? "θ = 180°: equilibrio instabile" : "ruota verso θ = 0";
/** Side view along the rotation axis: the loop as a segment, its two sides a as ⊙ and ⊗, B to the right. */
function loopSide(th: number, forces: boolean, c: Pt = LC, h = HB, labels = true): string {
  const t: Pt = [-Math.sin(th), -Math.cos(th)], n: Pt = [Math.cos(th), -Math.sin(th)]; // screen: along the loop, normal μ
  const up: Pt = [c[0] + h * t[0], c[1] + h * t[1]], dn: Pt = [c[0] - h * t[0], c[1] - h * t[1]];
  let s = ln(dn[0], dn[1], up[0], up[1], "ph-ink") + dotCross(up[0], up[1], true, "ph-ink", 8) + dotCross(dn[0], dn[1], false, "ph-ink", 8);
  s += arrow(c[0], c[1], c[0] + 62 * n[0], c[1] + 62 * n[1], "ph-pos ph-thick") + (labels ? tx(c[0] + 70 * n[0], c[1] + 70 * n[1] + 5, "μ", "ph-pos ph-b", "middle", 14) : "");
  if (forces) {
    s += vec(up[0], up[1] - 10, 0, -46, "ph-hl ph-thick") + vec(dn[0], dn[1] + 10, 0, 46, "ph-hl ph-thick");
    if (labels) s += tx(up[0] + 8, up[1] - 40, "F", "ph-hl ph-b") + tx(dn[0] + 8, dn[1] + 48, "−F", "ph-hl ph-b");
  }
  return s;
}
const bLines = (y0 = 30, y1 = 270): string => { let s = ""; for (let y = y0; y <= y1; y += 40) s += arrow(14, y, 346, y, "ph-mut"); return s + tx(346, y0 - 8, "B", "ph-mut ph-b", "end", 13); };

const spira: FigDef = {
  id: "f04Spira", title: "Spira in un campo uniforme", sub: "Coppia, momento μ × B, energia −μB cos θ",
  steps: [
    {
      title: "Le forze sui lati: una coppia",
      ctl: ctlTh,
      text: "Una spira rettangolare vista di taglio, lungo l'asse di rotazione: i due lati a sono i punti ⊙ (corrente uscente) e ⊗ (entrante). La normale **μ = iS u_n** segue la regola della vite, θ è l'angolo fra μ e B.|Sui lati a le forze sono **uguali e opposte**: la risultante è zero. Ma non stanno sulla stessa retta, a meno che θ = 0 o 180°: formano una **coppia**. Slide 4.1 pp. 84–88.",
      draw: v => bLines() + loopSide(v.th * DEG, true) + tx(10, 290, "F + (−F) = 0, braccio b sin θ", "ph-ink ph-b", "start", 12) + tx(10, 306, state(v.th), "ph-mut", "start", 11),
    },
    {
      title: "Il momento M = μ × B",
      ctl: ctlTh,
      text: "La coppia ha momento **M = iabB sin θ = μB sin θ**, in forma vettoriale **M = μ × B**. Tende a portare μ **concorde a B**.|Muovi θ: il momento è massimo a 90° (piano della spira parallelo a B) e nullo a 0° e a 180°. Slide 4.1 pp. 85–88.",
      draw: v => {
        const th = v.th * DEG, M = Math.sin(th);
        let s = bLines() + loopSide(th, true);
        if (M > 0.02) {
          const a0 = -th, a1 = -th + 0.7, arc: Pt[] = Array.from({ length: 13 }, (_, k) => { const a = a0 + (a1 - a0) * k / 12; return [LC[0] + 40 * Math.cos(a), LC[1] + 40 * Math.sin(a)]; });
          s += poly(arc, "ph-hl") + tipOf(arc, 12, "ph-hl");
        }
        return s + tx(10, 286, "M = μB sin θ = " + num(M) + " μB" + (M > 0.005 ? " (entra nel foglio)" : ""), "ph-hl ph-b", "start", 12) + tx(10, 304, state(v.th), "ph-ink", "start", 12);
      },
    },
    {
      title: "L'energia U = −μB cos θ",
      ctl: ctlTh,
      text: "L'energia potenziale è **U = −μ·B = −μB cos θ**, come U = −p·E per il dipolo elettrico. Il momento è −∂U/∂θ: spinge sempre verso il **minimo**.|θ = 0: U = −μB minima, equilibrio **stabile**. θ = 180°: U = +μB massima, M = 0 ma equilibrio **instabile**: basta una piccola spinta e la spira si capovolge. Slide 4.1 pp. 91–99.",
      draw: v => {
        const X = (a: number): number => 60 + a * 1.5, Y = (u: number): number => 140 - u * 80, u = -Math.cos(v.th * DEG);
        let s = arrow(60, 140, 344, 140, "ph-mut") + arrow(60, 240, 60, 40, "ph-mut") + tx(344, 128, "θ (°)", "ph-mut", "end") + tx(66, 48, "U / μB", "ph-mut");
        for (const a of [90, 180]) s += ln(X(a), 136, X(a), 144, "ph-mut") + tx(X(a), 156, String(a), "ph-mut", "middle", 10);
        s += ln(56, Y(1), 64, Y(1), "ph-mut") + tx(52, Y(1) + 4, "1", "ph-mut", "end", 10) + ln(56, Y(-1), 64, Y(-1), "ph-mut") + tx(52, Y(-1) + 4, "−1", "ph-mut", "end", 10);
        const pts: Pt[] = Array.from({ length: 91 }, (_, k) => [X(2 * k), Y(-Math.cos(2 * k * DEG))]);
        s += poly(pts, "ph-ink") + tx(X(0) + 6, Y(-1) + 16, "min", "ph-mut", "start", 10) + tx(X(180) - 4, Y(1) - 8, "max", "ph-mut", "end", 10);
        s += `<circle class="ph-hl" cx="${r1(X(v.th))}" cy="${r1(Y(u))}" r="5" fill="currentColor"/>`;
        return s + tx(10, 268, "U = " + num(u) + " μB   ·   M = " + num(Math.sin(v.th * DEG)) + " μB", "ph-hl ph-b", "start", 13) + tx(10, 290, state(v.th), "ph-ink ph-b", "start", 13);
      },
    },
    {
      title: "«Spira parallela a B»",
      text: "Attenzione al linguaggio dei quiz: «spira **parallela** a B» vuol dire **piano** della spira parallelo a B, cioè μ ⊥ B (θ = 90°): **U = 0** e momento **massimo**, M = μB.|L'equilibrio stabile è con il piano **perpendicolare** a B, μ concorde a B (θ = 0): U = −μB, M = 0. Non confondere il piano con la normale. Slide 4.1 pp. 91–99.",
      draw: () => {
        const box = (x0: number): string => poly([[x0, 40], [x0 + 168, 40], [x0 + 168, 236], [x0, 236]], "ph-mut", true);
        let s = box(6) + box(186);
        for (const x0 of [6, 186]) for (let y = 70; y <= 220; y += 50) s += arrow(x0 + 10, y, x0 + 158, y, "ph-mut");
        s += loopSide(90 * DEG, true, [90, 140], 56, false) + loopSide(0, false, [256, 140], 56, false);
        return s + tx(90, 58, "piano ∥ B (θ = 90°)", "ph-ink ph-b", "middle", 11) + tx(270, 58, "piano ⊥ B (θ = 0)", "ph-ink ph-b", "middle", 11) +
          tx(90, 256, "U = 0", "ph-ink", "middle", 12) + tx(90, 274, "M = μB massimo", "ph-hl ph-b", "middle", 12) +
          tx(270, 256, "U = −μB minima", "ph-ink", "middle", 12) + tx(270, 274, "M = 0, stabile", "ph-hl ph-b", "middle", 12) +
          tx(180, 302, "μ ⟂ piano della spira", "ph-pos", "middle", 11);
      },
    },
  ],
};

export const F04A: Record<string, FigDef> = {
  f04Drift: drift, f04Relativita: relativitaFig, f04Ciclotrone: ciclotrone, f04Bottiglia: bottiglia, f04FiloCurvo: filoCurvo, f04Spira: spira,
};
