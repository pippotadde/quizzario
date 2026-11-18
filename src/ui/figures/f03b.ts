// Fisica 2, chapter f03 Elettrostatica: equilibrium of a charge (§4), field lines and equipotentials (§6), conductors
// (§7), capacitors (§8), the electric dipole (§10). Drawings follow slides 3.1 (pages cited in the captions).
// Captions are plain text with Unicode symbols: figure files are not converted from LaTeX at build time.
import type { SceneOpt } from "../../../shared/content-types";
import type { FigDef, FigStep } from "./types";
import { arrow, charge, circ, ell, fieldAt, fieldLines, head, ln, poly, probe, tx, type PointCharge } from "./phys";
import { G0, curve, num, vec } from "./f03a";

type Pt = [number, number];
type V3 = [number, number, number];
const DEG = Math.PI / 180;
const EPS0 = 8.854e-12;
const r1 = (x: number): number => Math.round(x * 10) / 10;
const outBox = (x: number, y: number): boolean => x < 0 || y < 0 || x > 360 || y > 310;
/** Vector of length L along v. */
const along = (v: Pt, L: number): Pt => { const m = Math.hypot(v[0], v[1]) || 1; return [v[0] * L / m, v[1] * L / m]; };
/** Small filled dot. */
const dot = (x: number, y: number, cls = "ph-ink", r = 3): string => `<circle class="${cls}" cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="currentColor"/>`;
/** Closed circle as a path (for rings with fill-rule evenodd). */
const circPath = (cx: number, cy: number, r: number): string => `M${r1(cx - r)},${r1(cy)} a${r1(r)},${r1(r)} 0 1,0 ${r1(2 * r)},0 a${r1(r)},${r1(r)} 0 1,0 ${r1(-2 * r)},0 z`;
/** Ring between radii ri and ro (a conductor with a cavity, a spherical shell), lightly filled. */
const ring = (cx: number, cy: number, ri: number, ro: number, cls = "ph-mut"): string =>
  `<path class="ph-ln ${cls} ph-fill" d="${circPath(cx, cy, ro)} ${circPath(cx, cy, ri)}" fill-rule="evenodd" fill="currentColor" stroke="currentColor"/>`;
/** Signs (+ or −) placed at the given angles on a circle of radius r. */
const signsAt = (cx: number, cy: number, r: number, angles: number[], q: number, sz = 11): string =>
  angles.map(a => tx(cx + r * Math.cos(a), cy + r * Math.sin(a) + sz * .36, q > 0 ? "+" : "−", (q > 0 ? "ph-pos" : "ph-neg") + " ph-b", "middle", sz)).join("");
const evenAngles = (n: number, ph = 0): number[] => Array.from({ length: n }, (_, k) => ph + 2 * Math.PI * k / n);
/** Number with a fixed unit, Italian comma. */
const val = (x: number, u: string): string => num(x) + " " + u;

/**
 * Follows the field f from (x,y), along it (dir 1) or against it (dir −1), with midpoint steps of length ds, until
 * stop() says so or after max steps.
 */
function trace(f: (x: number, y: number) => Pt, x: number, y: number, dir: number, stop: (x: number, y: number) => boolean, ds = 3, max = 700): Pt[] {
  const pts: Pt[] = [[x, y]];
  for (let j = 0; j < max; j++) {
    const [ex, ey] = f(x, y), e = Math.hypot(ex, ey);
    if (e < 1e-12) break;
    const mx = x + dir * ds / 2 * ex / e, my = y + dir * ds / 2 * ey / e;
    const [fx, fy] = f(mx, my), g = Math.hypot(fx, fy);
    if (g < 1e-12) break;
    x += dir * ds * fx / g; y += dir * ds * fy / g;
    pts.push([x, y]);
    if (stop(x, y)) break;
  }
  return pts;
}
/** A traced field line with an arrowhead in its middle along E (rev: the points were traced against E). */
function fline(pts: Pt[], cls = "ph-mut", rev = false): string {
  if (pts.length < 2) return "";
  let s = poly(pts, cls);
  if (pts.length > 8) {
    const m = Math.floor(pts.length / 2), [ax, ay] = pts[m - 2], [bx, by] = pts[m + 1];
    s += head(pts[m][0], pts[m][1], Math.atan2(by - ay, bx - ax) + (rev ? Math.PI : 0), 7, cls + " ph-fla");
  }
  return s;
}

/* ------------------------------------------------------------------ Field lines and equipotentials (§6) */

/** Potential of point charges in drawing units (φ = Σ q/r, so that E = −∇φ is fieldAt). */
const phiAt = (cs: PointCharge[], x: number, y: number): number => cs.reduce((t, c) => t + c.q / Math.hypot(x - c.x, y - c.y), 0);

/**
 * The equipotential φ = phi0 through (x0, ay), for charges symmetric about the line y = ay: the upper half is traced
 * perpendicular to E (with a Newton correction back onto φ0 at every step) and mirrored below.
 * Returns the polylines to draw and where the curve came back to the axis (NaN if it left the drawing).
 */
function equiFrom(cs: PointCharge[], x0: number, ay: number, phi0: number): { lines: Pt[][]; endX: number } {
  let x = x0, y = ay, tp: Pt = [0, -1], endX = NaN;
  const up: Pt[] = [[x, y]];
  for (let j = 0; j < 1200; j++) {
    const [ex, ey] = fieldAt(cs, x, y), m = Math.hypot(ex, ey);
    if (!m) break;
    let t: Pt = [-ey / m, ex / m];
    if (t[0] * tp[0] + t[1] * tp[1] < 0) t = [-t[0], -t[1]];
    x += 2 * t[0]; y += 2 * t[1]; tp = t;
    for (let k = 0; k < 2; k++) { const [fx, fy] = fieldAt(cs, x, y), f2 = fx * fx + fy * fy, d = phiAt(cs, x, y) - phi0; x += d * fx / f2; y += d * fy / f2; }
    if (j > 3 && y >= ay) { up.push([x, ay]); endX = x; break; }
    up.push([x, y]);
    if (outBox(x, y)) break;
  }
  const down = up.map(([px, py]) => [px, 2 * ay - py] as Pt);
  return { lines: Number.isNaN(endX) ? [up, down] : [[...up, ...down.reverse().slice(1)]], endX };
}
/** All the equipotentials φ = phi0 of charges on the line y = ay (seeds where φ − φ0 changes sign along that line). */
function equipotentials(cs: PointCharge[], ay: number, phi0: number): Pt[][] {
  const seeds: number[] = [];
  let px = NaN, pg = NaN;
  for (let x = 1; x < 360; x += 1) {
    if (cs.some(c => Math.abs(x - c.x) < 6)) continue;
    const g = phiAt(cs, x, ay) - phi0;
    if (!Number.isNaN(pg) && Math.sign(g) !== Math.sign(pg)) seeds.push(px + (x - px) * pg / (pg - g));
    px = x; pg = g;
  }
  const out: Pt[][] = [], ends: number[] = [];
  for (const s of seeds) {
    if (ends.some(e => Math.abs(e - s) < 4)) continue;
    const { lines, endX } = equiFrom(cs, s, ay, phi0);
    out.push(...lines); if (!Number.isNaN(endX)) ends.push(endX);
  }
  return out;
}
const LY = 150;
const DIP: PointCharge[] = [{ x: 110, y: LY, q: 1 }, { x: 250, y: LY, q: -1 }];
const TWO: PointCharge[] = [{ x: 110, y: LY, q: 1 }, { x: 250, y: LY, q: 1 }];
const EQ_DIP = [0.035, 0.018, 0.009, 0, -0.009, -0.018, -0.035], EQ_TWO = [0.045, 0.034, 0.025, 0.019, 0.015];
/** Field lines (grey) and dashed equipotentials (yellow) of a pair of charges. */
function pairMap(cs: PointCharge[], levels: number[]): string {
  let s = fieldLines(cs, { per: 12, phase: Math.PI / 12 });
  for (const lv of levels) for (const l of equipotentials(cs, LY, lv)) s += poly(l, "ph-hl ph-dash");
  return s + cs.map(c => charge(c.x, c.y, c.q)).join("");
}
const legend = (): string => tx(10, 300, "— linee di campo", "ph-mut", "start", 11) + tx(350, 300, "- - equipotenziali", "ph-hl", "end", 11);

const linee: FigDef = {
  id: "f03Linee", title: "Linee di campo ed equipotenziali", sub: "Una carica, +q e −q, +q e +q",
  steps: [
    {
      title: "Dalle frecce alle linee",
      text: "Si può disegnare E come una freccia in ogni punto, oppure con **linee continue tangenti a E**. Le linee perdono la lunghezza delle frecce, ma la recuperano con la **densità**: dove il campo è intenso sono fitte, dove è debole sono rade.|Verso: quello della forza su una carica positiva. Slide 3.1 pp. 81–83.",
      draw: () => {
        const q: PointCharge[] = [{ x: 180, y: 150, q: 1 }];
        let s = fieldLines(q, { per: 16, cls: "ph-mut", arrows: false });
        for (let x = 30; x <= 330; x += 50) for (let y = 25; y <= 275; y += 50) {
          const d = Math.hypot(x - 180, y - 150); if (d < 30) continue;
          const [ex, ey] = along([x - 180, y - 150], Math.min(34, 2.4e5 / (d * d)));
          s += vec(x - ex / 2, y - ey / 2, ex, ey, "ph-ink");
        }
        return s + charge(180, 150, 1) + tx(10, 300, "→ frecce: E punto per punto", "ph-ink", "start", 11) + tx(350, 300, "— linee", "ph-mut", "end", 11);
      },
    },
    {
      title: "Una carica isolata",
      ctl: [["r", "distanza r", 40, 140, 5, 60]],
      text: "Le linee di una carica positiva sono **radiali e uscenti**; le equipotenziali sono **sfere** centrate sulla carica (qui cerchi tratteggiati).|Muovi r: φ = q/(4πε₀r) cala come 1/r, E = q/(4πε₀r²) come 1/r², e le linee si diradano. Slide 3.1 pp. 82–83.",
      draw: v => {
        const cx = 150, cy = 150, r = v.r;
        let s = fieldLines([{ x: cx, y: cy, q: 1 }], { per: 12, phase: Math.PI / 12 });
        for (const rr of [30, 55, 85, 120]) s += circ(cx, cy, rr, "ph-hl ph-dash");
        s += circ(cx, cy, r, "ph-hl ph-thick") + charge(cx, cy, 1);
        const a = -35 * DEG, px = cx + r * Math.cos(a), py = cy + r * Math.sin(a), L = 30 * (60 / r) ** 2;
        s += vec(px, py, L * Math.cos(a), L * Math.sin(a), "ph-ink ph-thick") + probe(px, py);
        return s + tx(352, 40, "rispetto a r = 60:", "ph-mut", "end", 10) + tx(352, 58, "φ × " + num(60 / r), "ph-hl ph-b", "end", 12) +
          tx(352, 76, "E × " + num((60 / r) ** 2), "ph-ink ph-b", "end", 12) + legend();
      },
    },
    {
      title: "Due cariche opposte, +q e −q",
      text: "Le linee **partono** dalla carica positiva (sorgente) e **finiscono** sulla negativa (pozzo); non si incrociano mai.|Le equipotenziali sono calcolate con φ = q/(4πε₀r₊) − q/(4πε₀r₋): attorno a ogni carica sono quasi cerchi, e a metà strada c'è il piano φ = 0. Slide 3.1 pp. 82–83.",
      draw: () => pairMap(DIP, EQ_DIP) + tx(186, 20, "φ = 0", "ph-hl ph-b", "start", 11) + legend(),
    },
    {
      title: "Due cariche uguali, +q e +q",
      text: "Con due cariche positive le linee partono da entrambe e vanno all'infinito, respingendosi. Nel punto di mezzo i due campi si annullano: **E = 0**.|Le equipotenziali vicine alle cariche sono due curve chiuse separate; quelle più lontane sono una sola curva chiusa che le contiene entrambe. Slide 3.1 pp. 82–83.",
      draw: () => pairMap(TWO, EQ_TWO) + dot(180, LY, "ph-ink", 3) + tx(180, LY - 10, "E = 0", "ph-ink ph-b", "middle", 11) + legend(),
    },
    {
      title: "Sempre ad angolo retto",
      ctl: [["u", "punto sull'equipotenziale", 0, 1, 0.02, 0.15]],
      text: "Spostare una carica **lungo** un'equipotenziale non richiede lavoro, quindi lì E non ha componente lungo la superficie: **E è perpendicolare alle equipotenziali**.|Muovi il punto lungo l'equipotenziale evidenziata: l'angolo misurato fra E e la curva resta 90°. Slide 3.1 p. 83.",
      draw: v => {
        let s = fieldLines(DIP, { per: 12, phase: Math.PI / 12, arrows: false });
        for (const lv of [0.035, 0, -0.018]) for (const l of equipotentials(DIP, LY, lv)) s += poly(l, "ph-hl ph-dash");
        const c = equipotentials(DIP, LY, 0.018)[0], k = Math.min(c.length - 2, Math.max(1, Math.round(v.u * (c.length - 1))));
        const [x, y] = c[k], t = along([c[k + 1][0] - c[k - 1][0], c[k + 1][1] - c[k - 1][1]], 1), e = along(fieldAt(DIP, x, y), 1);
        const ang = Math.acos(Math.min(1, Math.abs(t[0] * e[0] + t[1] * e[1]))) / DEG;
        s += poly(c, "ph-hl ph-thick") + ln(x - 34 * t[0], y - 34 * t[1], x + 34 * t[0], y + 34 * t[1], "ph-hl");
        s += poly([[x + 9 * t[0], y + 9 * t[1]], [x + 9 * t[0] + 9 * e[0], y + 9 * t[1] + 9 * e[1]], [x + 9 * e[0], y + 9 * e[1]]], "ph-ink");
        s += vec(x, y, 46 * e[0], 46 * e[1], "ph-ink ph-thick") + tx(x + 52 * e[0], y + 52 * e[1] + 4, "E", "ph-ink ph-b", "middle");
        s += DIP.map(q => charge(q.x, q.y, q.q)).join("") + dot(x, y, "ph-ink", 3);
        return s + tx(10, 300, "angolo fra E e l'equipotenziale: " + num(Math.round(ang)) + "°", "ph-ink ph-b", "start", 12);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Equilibrium of a charge (§4) */

// Three equal charges on a horizontal triangle, distance 1 from the centre C; oblique view, z up.
const TRI3: V3[] = [0, 120, 240].map(a => [Math.cos(a * DEG), Math.sin(a * DEG), 0]);
const EC: Pt = [180, 172], ES = 115;
const prj = (p: V3): Pt => [EC[0] + ES * p[0], EC[1] + ES * (0.38 * p[1] - p[2])];
/** Projected vector (screen) of a 3D vector, scaled by k px per unit. */
const prjV = (v: V3, k: number): Pt => [k * v[0], k * (0.38 * v[1] - v[2])];
function field3(p: V3): V3 {
  const e: V3 = [0, 0, 0];
  for (const c of TRI3) {
    const d: V3 = [p[0] - c[0], p[1] - c[1], p[2] - c[2]], r = Math.hypot(...d);
    for (let i = 0; i < 3; i++) e[i] += d[i] / r ** 3;
  }
  return e;
}
const KE = 120; // px per unit of field (1 = field of one charge at C)
function tri3(axis = true): string {
  let s = ell(EC[0], EC[1], ES * 1.3, ES * 1.3 * 0.38, "ph-mut ph-dash") + poly(TRI3.map(prj), "ph-mut ph-dash", true);
  if (axis) s += ln(EC[0], EC[1] - 125, EC[0], EC[1] + 110, "ph-mut ph-dash") + tx(EC[0] + 6, EC[1] - 116, "z", "ph-mut ph-b");
  return s + TRI3.map(c => { const [x, y] = prj(c); return charge(x, y, 1); }).join("") + tx(prj(TRI3[0])[0] + 2, prj(TRI3[0])[1] + 26, "q", "ph-pos ph-b", "middle");
}
const cMark = (): string => dot(EC[0], EC[1], "ph-hl", 3) + tx(EC[0] - 8, EC[1] + 16, "C", "ph-hl ph-b", "end");
/** Probe displaced to p, with the field arrow and the verdict (toward C or away from C). */
function eqProbe(p: V3, lab: string): string {
  const [x, y] = prj(p), e = field3(p), m = Math.hypot(...e);
  if (Math.hypot(...p) < 1e-9) return cMark() + probe(x, y, "P") + tx(10, 284, "P in C: E = 0, la carica è in equilibrio", "ph-ink", "start", 12);
  const [vx, vy] = prjV(e, Math.min(KE, 80 / m)), back = e[0] * p[0] + e[1] * p[1] + e[2] * p[2] < 0;
  return cMark() + vec(x, y, vx, vy, "ph-hl ph-thick") + probe(x, y, "P") +
    tx(10, 22, lab, "ph-mut", "start", 11) +
    tx(10, 284, back ? "E punta verso C: forza di richiamo" : "E punta via da C: la carica scappa", back ? "ph-ink ph-b" : "ph-pos ph-b", "start", 12) +
    tx(10, 302, "|E| = " + num(m) + "  (1 = campo di una carica in C)", "ph-mut", "start", 11);
}

const equilibrio: FigDef = {
  id: "f03Equilibrio", title: "Equilibrio di una carica", sub: "Il centro del triangolo non è stabile",
  steps: [
    {
      title: "Nel centro C: E = 0",
      text: "Tre cariche uguali q su un triangolo equilatero orizzontale (vista obliqua, asse z verso l'alto). Nel centro C i tre campi si annullano: una carica positiva messa in C è **in equilibrio**.|Ma è un equilibrio **stabile**? Se la sposto un poco, torna indietro? Slide 3.1 p. 54.",
      draw: () => {
        let s = tri3();
        for (const c of TRI3) { const [vx, vy] = prjV([-c[0], -c[1], 0], 48); s += vec(EC[0], EC[1], vx, vy, "ph-ink"); }
        return s + cMark() + tx(10, 284, "E(C) = E₁ + E₂ + E₃ = 0", "ph-ink ph-b", "start", 12) + tx(10, 302, "stabile se intorno a C il campo punta sempre verso C", "ph-mut", "start", 11);
      },
    },
    {
      title: "Spostamento nel piano",
      ctl: [["s", "spostamento nel piano (% di R)", -15, 15, 1, 10]],
      text: "Sposta la carica di poco **nel piano del triangolo** (R è la distanza di C dai vertici). Il campo, calcolato sommando i tre contributi, punta **verso C**: nel piano c'è una forza di richiamo.|Fin qui sembra stabile. Slide 3.1 p. 54.",
      draw: v => tri3() + eqProbe([v.s / 100, 0, 0], "spostamento nel piano"),
    },
    {
      title: "Spostamento lungo l'asse",
      ctl: [["z", "spostamento lungo z (% di R)", -40, 40, 2, 20]],
      text: "Ora sposta la carica **perpendicolarmente** al piano, lungo l'asse z. Le tre cariche la spingono tutte un po' verso l'alto (o verso il basso): il campo punta **via da C**.|Basta una direzione in cui la carica scappa: l'equilibrio in C è **instabile**. Slide 3.1 p. 54.",
      draw: v => tri3() + eqProbe([0, 0, v.z / 100], "spostamento lungo l'asse z"),
    },
    {
      title: "Gauss: perché non può essere stabile",
      text: "Per un equilibrio stabile in un punto P₀, il campo su una piccola superficie intorno a P₀ dovrebbe puntare **tutto verso P₀**: il flusso sarebbe entrante, quindi diverso da zero, senza cariche dentro. La legge di Gauss lo vieta.|Intorno a C infatti il campo entra dal piano ed esce lungo l'asse: flusso totale **zero**. Slide 3.1 pp. 55–56.",
      draw: () => {
        const rho = 0.1, Rpx = 52, k = 30 / Math.hypot(...field3([0, 0, rho]));
        let s = tri3(false) + circ(EC[0], EC[1], Rpx, "ph-hl ph-dash") + ell(EC[0], EC[1], Rpx, Rpx * 0.38, "ph-hl ph-dash");
        const pts: V3[] = [[0, 0, 1], [0, 0, -1]];
        for (let a = 0; a < 360; a += 45) pts.push([Math.cos(a * DEG), Math.sin(a * DEG), 0]);
        for (const n of pts) {
          const [x, y] = prj([n[0] * Rpx / ES, n[1] * Rpx / ES, n[2] * Rpx / ES]), e = field3([n[0] * rho, n[1] * rho, n[2] * rho]);
          const out = e[0] * n[0] + e[1] * n[1] + e[2] * n[2] > 0, [vx, vy] = prjV(e, k);
          s += vec(x - (out ? 0 : vx), y - (out ? 0 : vy), vx, vy, out ? "ph-pos" : "ph-neg");
        }
        // flux through the small sphere, integrated numerically: in units of q/ε₀ it is Φ/(4π), with E = q/r² here
        let fin = 0, fout = 0;
        const nt = 60, np = 120;
        for (let i = 0; i < nt; i++) for (let j = 0; j < np; j++) {
          const th = (i + .5) * Math.PI / nt, ph = (j + .5) * 2 * Math.PI / np, n: V3 = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
          const e = field3([n[0] * rho, n[1] * rho, n[2] * rho]), f = (e[0] * n[0] + e[1] * n[1] + e[2] * n[2]) * rho * rho * Math.sin(th) * (Math.PI / nt) * (2 * Math.PI / np) / (4 * Math.PI);
          if (f < 0) fin += f; else fout += f;
        }
        return s + dot(EC[0], EC[1], "ph-hl", 2.5) + tx(10, 22, "piccola sfera intorno a C (ingrandita)", "ph-hl", "start", 11) +
          tx(10, 268, "entra dal piano: " + num(fin * 1000) + " × 10⁻³ q/ε₀", "ph-neg", "start", 11) +
          tx(10, 284, "esce lungo l'asse: +" + num(fout * 1000) + " × 10⁻³ q/ε₀", "ph-pos", "start", 11) +
          tx(10, 302, "flusso totale = " + num((fin + fout) * 1000) + "  (nessuna carica dentro)", "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: "Ci vuole un vincolo",
      ctl: [["x", "posizione nel tubo", -60, 60, 5, 35]],
      text: "Con il solo campo elettrostatico non c'è equilibrio stabile nel vuoto. Servono **altri vincoli**, per esempio meccanici: una carica positiva in un tubo fra due cariche positive.|Lungo il tubo la forza la riporta al centro; di lato la spingerebbe fuori, ma le pareti del tubo la trattengono. Slide 3.1 p. 56.",
      draw: v => {
        const y = 150, xa = 50, xb = 310, x = 180 + v.x, F = 6e5 * (1 / (x - xa) ** 2 - 1 / (xb - x) ** 2), L = Math.max(-90, Math.min(90, F));
        let s = poly([[72, y - 14], [288, y - 14]], "ph-ink") + poly([[72, y + 14], [288, y + 14]], "ph-ink") + tx(76, y - 22, "tubo", "ph-mut", "start", 11);
        s += charge(xa, y, 2) + charge(xb, y, 2) + ln(180, y - 30, 180, y + 30, "ph-mut ph-dash") + tx(180, y + 44, "centro", "ph-mut", "middle", 10);
        s += vec(x, y - 40, L, 0, "ph-hl ph-thick") + tx(x, y - 48, "F", "ph-hl ph-b", "middle", 11) + charge(x, y, 1);
        for (const sg of [-1, 1]) s += vec(x, y + sg * 6, 0, sg * 26, "ph-mut") + ln(x - 6, y + sg * 14, x + 6, y + sg * 14, "ph-ink ph-thick");
        const msg = v.x === 0 ? "al centro: F = 0" : "F lungo il tubo: verso il centro";
        return s + tx(10, 30, "+Q fisse agli estremi, +q libera nel tubo", "ph-mut", "start", 11) +
          tx(10, 270, msg, "ph-hl ph-b", "start", 12) + tx(10, 290, "di lato: le pareti del tubo la trattengono", "ph-ink", "start", 11);
      },
    },
  ],
};

/* ------------------------------------------------------------------ Conductors (§7) */

const KC: Pt = [180, 150];
/** Field outside a conducting sphere of radius R in a uniform field e0 (along x), induced charge fraction t (1 = equilibrium). */
function sphereField(e0: number, R: number, t: number, inner = 0): (x: number, y: number) => Pt {
  return (x, y) => {
    const dx = x - KC[0], dy = y - KC[1], r = Math.hypot(dx, dy);
    if (r < R) return r < inner ? [0, 0] : [e0 * (1 - t), 0];
    const cx = dx / r, cy = dy / r, k = t * e0 * R ** 3 / r ** 3; // dipole field of the induced charges: k (3(x̂·r̂) r̂ − x̂)
    return [e0 + k * (3 * cx * cx - 1), k * 3 * cx * cy];
  };
}
/** Field lines between the plates: the traced field f (uniform E₀ plus the dipole term of the induced charges), stopped on
 *  the conductor (radius R): from the + plate forward, and from the − plate backward for the lines that start on the
 *  conductor. */
function platesLines(f: (x: number, y: number) => Pt, R: number, e0: number): string {
  if (!e0) return "";
  const L = e0 > 0 ? 34 : 326, Rt = e0 > 0 ? 326 : 34, hit = (x: number, y: number): boolean => Math.hypot(x - KC[0], y - KC[1]) < R;
  let s = "";
  for (let y = 22; y <= 282; y += 20) {
    const a = trace(f, L, y, 1, (x, yy) => hit(x, yy) || x < 30 || x > 330 || outBox(x, yy), 3);
    s += fline(a);
    const b = trace(f, Rt, y, -1, (x, yy) => hit(x, yy) || x < 30 || x > 330 || outBox(x, yy), 3);
    const [ex, ey] = b[b.length - 1];
    if (hit(ex, ey)) s += fline(b, "ph-mut", true);
  }
  return s;
}
function plates(e0: number): string {
  const sp = e0 >= 0 ? 1 : -1;
  let s = ln(24, 14, 24, 290, sp > 0 ? "ph-pos ph-thick" : "ph-neg ph-thick") + ln(336, 14, 336, 290, sp > 0 ? "ph-neg ph-thick" : "ph-pos ph-thick");
  if (e0) for (let y = 30; y < 290; y += 34) s += tx(14, y + 4, sp > 0 ? "+" : "−", (sp > 0 ? "ph-pos" : "ph-neg") + " ph-b", "middle", 12) + tx(346, y + 4, sp > 0 ? "−" : "+", (sp > 0 ? "ph-neg" : "ph-pos") + " ph-b", "middle", 12);
  return s;
}
/** Induced charges on a sphere of radius R in the field e0: density ∝ t·e0·cos θ, drawn as signs of growing size. */
function induced(R: number, t: number, e0: number): string {
  let s = "";
  for (const a of evenAngles(16)) {
    const c = t * e0 * Math.cos(a);
    if (Math.abs(c) < 0.15) continue;
    const sz = 8 + 5 * Math.min(1.6, Math.abs(c));
    s += tx(KC[0] + (R - 9) * Math.cos(a), KC[1] + (R - 9) * Math.sin(a) + sz * .36, c > 0 ? "+" : "−", (c > 0 ? "ph-pos" : "ph-neg") + " ph-b", "middle", sz);
  }
  return s;
}

/** Example 4.4: +q (body C₁) at offset a from the centre of a spherical cavity of radius R1 in an uncharged shell. */
const X1 = 58, X2 = 108, XS = 83;
/** Field inside the cavity: the charge plus its image (the induced charge on the wall acts like it inside the cavity). */
function cavityField(a: number): (x: number, y: number) => Pt {
  const cs: PointCharge[] = [{ x: KC[0] + a, y: KC[1], q: 1 }];
  if (Math.abs(a) > 0.5) cs.push({ x: KC[0] + X1 * X1 / a, y: KC[1], q: -X1 / Math.abs(a) });
  return (x, y) => { const [ex, ey] = fieldAt(cs, x, y); return [ex, ey]; };
}
/** Angles of n equal shares of the induced charge −q on the cavity wall (density ∝ (R² − a²)/(R² + a² − 2aR cos θ)^{3/2}). */
function wallAngles(a: number, n: number): number[] {
  const N = 720, w: number[] = [];
  let tot = 0;
  for (let i = 0; i < N; i++) { const th = 2 * Math.PI * (i + .5) / N; const d = (X1 * X1 - a * a) / (X1 * X1 + a * a - 2 * a * X1 * Math.cos(th)) ** 1.5; tot += d; w.push(tot); }
  return Array.from({ length: n }, (_, k) => { const tgt = tot * (k + .5) / n; let i = 0; while (w[i] < tgt) i++; return 2 * Math.PI * (i + .5) / N; });
}
function cavityLines(a: number): string {
  const f = cavityField(a), qx = KC[0] + a;
  let s = "";
  for (const ang of evenAngles(14, .1)) {
    const pts = trace(f, qx + 11 * Math.cos(ang), KC[1] + 11 * Math.sin(ang), 1, (x, y) => Math.hypot(x - KC[0], y - KC[1]) > X1 - 1, 2.5);
    s += fline(pts, "ph-mut");
  }
  return s;
}
function shell44(a: number, inner: boolean, outer: boolean, sigma = false): string {
  let s = ring(KC[0], KC[1], X1, X2) + tx(KC[0] + 70, KC[1] - 78, "C₂", "ph-ink ph-b", "start", 13);
  if (sigma) s += circ(KC[0], KC[1], XS, "ph-hl ph-dash") + tx(KC[0] - XS * .72 - 6, KC[1] - XS * .72, "Σ", "ph-hl ph-b", "end", 13);
  if (inner) s += signsAt(KC[0], KC[1], X1 + 7, wallAngles(a, 16), -1, 11);
  if (outer) s += signsAt(KC[0], KC[1], X2 - 7, evenAngles(20, .16), 1, 11);
  return s;
}
const c1 = (a: number): string => charge(KC[0] + a, KC[1], 1) + tx(KC[0] + a, KC[1] + 26, "C₁", "ph-pos ph-b", "middle", 11);
function outsideRadial(): string {
  let s = "";
  for (const a of evenAngles(16, .2)) {
    const p: Pt[] = [];
    for (let r = X2 + 2; r < 260; r += 4) { const x = KC[0] + r * Math.cos(a), y = KC[1] + r * Math.sin(a); if (outBox(x, y)) break; p.push([x, y]); }
    s += fline(p);
  }
  return s;
}

function conduttore(o: SceneOpt): FigStep[] {
  if (o.c === "cavita") {
    const Ri = 45, Ro = 85;
    const shellCav = (e0: number): string => {
      const f = sphereField(e0, Ro, 1, Ri);
      return plates(e0) + platesLines(f, Ro, e0) + ring(KC[0], KC[1], Ri, Ro) + induced(Ro, 1, e0) + tx(KC[0], KC[1] + 4, "cavità", "ph-mut", "middle", 11);
    };
    return [
      {
        title: "Una superficie S nel materiale",
        text: "Un conduttore con una **cavità vuota**, in un campo esterno. Si prende una superficie chiusa S tutta **dentro il materiale**, intorno alla cavità.|1 · Su S il campo è zero, quindi il flusso attraverso S è zero. 2 · Allora la carica **netta** dentro S è zero. Slide 3.1 pp. 94–99.",
        draw: () => shellCav(1) + circ(KC[0], KC[1], 65, "ph-hl ph-dash") + tx(KC[0] + 50, KC[1] - 52, "S", "ph-hl ph-b", "start", 13) +
          tx(10, 300, "su S: E = 0 → flusso 0 → carica netta dentro S = 0", "ph-ink", "start", 11),
      },
      {
        title: "Se la parete interna fosse carica…",
        text: "3 · Supponiamo che sulla parete interna ci siano cariche **di segno opposto** (netta comunque zero): ci sarebbe un campo con linee che attraversano la cavità.|4 · Allora lungo il percorso chiuso Γ (attraverso la cavità lungo una linea di campo, ritorno nel materiale) la circuitazione non sarebbe zero. 5 · Impossibile: in elettrostatica ∮ E·ds = 0. Slide 3.1 pp. 94–99.",
        draw: () => {
          let s = ring(KC[0], KC[1], Ri, Ro) + signsAt(KC[0], KC[1], Ri + 7, [-120, -100, -80, -60].map(d => d * DEG), 1, 11) + signsAt(KC[0], KC[1], Ri + 7, [60, 80, 100, 120].map(d => d * DEG), -1, 11);
          for (const dx of [-16, 0, 16]) s += vec(KC[0] + dx, KC[1] - 34, 0, 66, "ph-ink");
          // Γ: down through the cavity along the field line, back up through the material on the right
          const gam: Pt[] = [[KC[0], KC[1] - 65], ...Array.from({ length: 31 }, (_, k) => { const a = Math.PI / 2 - Math.PI * k / 30; return [KC[0] + 65 * Math.cos(a), KC[1] + 65 * Math.sin(a)] as Pt; })];
          s += poly(gam, "ph-hl ph-dash", true) + head(KC[0], KC[1] + 22, Math.PI / 2, 8, "ph-hl") + head(KC[0] + 65, KC[1] - 4, -Math.PI / 2, 8, "ph-hl");
          s += tx(KC[0] + 72, KC[1] + 4, "Γ", "ph-hl ph-b", "start", 13);
          return s + tx(10, 22, "ipotesi (assurda)", "ph-pos ph-b", "start", 12) +
            tx(10, 266, "∮Γ E·ds = ∫ nella cavità E·ds + ∫ nel materiale 0", "ph-ink", "start", 11) +
            tx(10, 284, "= ∫ nella cavità E·ds > 0", "ph-ink", "start", 11) + tx(10, 302, "ma ∮ E·ds = 0: impossibile", "ph-hl ph-b", "start", 12);
        },
      },
      {
        title: "Cavità schermata",
        ctl: [["e0", "campo esterno E₀", -2, 2, 0.5, 1]],
        text: "Quindi nella cavità **E = 0** e sulla parete interna **non ci sono cariche**, qualunque cosa ci sia fuori. Le cariche indotte stanno solo sulla superficie esterna.|Cambia il campo esterno, anche di verso: nella cavità non cambia niente. È lo **schermo elettrostatico**. Slide 3.1 pp. 94–99.",
        draw: v => shellCav(v.e0) + tx(KC[0], KC[1] + 20, "E = 0", "ph-hl ph-b", "middle", 13) +
          tx(10, 300, v.e0 ? "fuori il campo cambia, nella cavità E = 0" : "E₀ = 0: nessun campo, nessuna carica indotta", "ph-ink", "start", 11),
      },
    ];
  }
  if (o.c === "carica") {
    const ctl: FigStep["ctl"] = [["a", "posizione di C₁", -35, 35, 5, 20]];
    return [
      {
        title: "Σ nel materiale: sulla parete interna −q",
        ctl,
        text: "Esempio 4.4: un corpo C₁ con carica +q dentro la cavità di un conduttore C₂ **scarico**. Σ è una superficie chiusa nel materiale di C₂: lì E = 0, quindi il flusso attraverso Σ è zero e la carica dentro Σ è zero.|Sulla parete interna c'è esattamente **−q** (A vera): i flussi di C₁ e delle cariche indotte sono uguali e opposti (B vera). Slide 3.1 p. 100.",
        draw: v => shell44(v.a, true, false, true) + cavityLines(v.a) + c1(v.a) +
          tx(10, 268, "su Σ: E = 0 → flusso 0 → carica dentro Σ = 0", "ph-ink", "start", 11) +
          tx(10, 286, "parete interna: −q per ogni posizione di C₁", "ph-neg ph-b", "start", 11) + tx(10, 302, "(A vera, B vera)", "ph-mut", "start", 11),
      },
      {
        title: "La densità dipende dalla posizione",
        ctl,
        text: "Il totale sulla parete interna è sempre −q, ma la **densità** no: le cariche indotte si dispongono in modo da annullare nel materiale il campo di C₁, e si addensano dalla parte più vicina a C₁.|Sposta C₁: la densità cambia con la forma e la posizione (C vera). Qui la cavità è sferica; ogni segno − vale la stessa carica. Slide 3.1 p. 100.",
        draw: v => {
          const r = Math.abs(v.a) < 0.5 ? 1 : ((X1 + Math.abs(v.a)) / (X1 - Math.abs(v.a))) ** 3;
          return shell44(v.a, true, false) + cavityLines(v.a) + c1(v.a) +
            tx(10, 284, "densità massima / minima sulla parete: " + num(r), "ph-ink", "start", 11) + tx(10, 302, "(C vera)", "ph-mut", "start", 11);
        },
      },
      {
        title: "Sulla parete esterna +q",
        ctl,
        text: "C₂ è scarico: se sulla parete interna c'è −q, su quella esterna resta **+q**, **qualunque sia la forma della cavità** o la posizione di C₁. Quindi la D è **falsa**.|Fuori il campo non sente cosa succede nella cavità: con la superficie esterna sferica è quello di una carica q nel centro. Slide 3.1 pp. 100–101.",
        draw: v => outsideRadial() + shell44(v.a, true, true) + cavityLines(v.a) + c1(v.a) +
          tx(10, 22, "parete esterna: +q, uniforme", "ph-pos ph-b", "start", 11) + tx(10, 302, "la carica esterna non dipende dalla cavità: D falsa", "ph-ink ph-b", "start", 11),
      },
      {
        title: "Campo fra i corpi, non dentro",
        ctl,
        text: "Il quadro completo. Il campo c'è **fra** i due corpi carichi (nella cavità, da C₁ alla parete interna) e **fuori** da C₂, ma **non dentro** il materiale del conduttore.|Risposta dell'Esempio 4.4: la falsa è la **D**. Slide 3.1 p. 101.",
        draw: v => outsideRadial() + shell44(v.a, true, true) + cavityLines(v.a) + c1(v.a) +
          tx(KC[0] - 84, KC[1] + 4, "E = 0", "ph-hl ph-b", "middle", 11) +
          tx(10, 22, "nel materiale E = 0", "ph-hl", "start", 11) + tx(10, 302, "risposta: D", "ph-hl ph-b", "start", 13),
      },
    ];
  }
  // induzione
  const R = 55;
  return [
    {
      title: "Induzione: le cariche si spostano",
      ctl: [["t", "cariche spostate (%)", 0, 100, 10, 30]],
      text: "Una sfera conduttrice fra due lastre cariche, in un campo E₀. Le cariche libere si muovono (F = qE): le negative verso la lastra positiva, le positive dall'altra parte.|Le cariche spostate creano un campo interno opposto a E₀. Muovi il cursore: il campo dentro (frecce) cala fino a **E_tot = 0**. Slide 3.1 p. 93.",
      draw: v => {
        const t = v.t / 100, f = sphereField(1, R, t);
        let s = plates(1) + platesLines(f, R, 1) + circ(KC[0], KC[1], R, "ph-ink ph-fill") + induced(R, t, 1);
        if (t < 0.97) for (const dy of [-22, 0, 22]) s += vec(KC[0] - 26 * (1 - t), KC[1] + dy, 52 * (1 - t), 0, "ph-hl ph-thick");
        return s + tx(KC[0], KC[1] + R + 18, "E dentro = " + num(1 - t) + " E₀", "ph-hl ph-b", "middle", 12) +
          tx(180, 304, t >= 1 ? "equilibrio: E_tot = 0 nel conduttore" : "le cariche si stanno ancora muovendo", "ph-ink", "middle", 11);
      },
    },
    {
      title: "All'equilibrio: E = 0 dentro, E ⊥ fuori",
      text: "All'equilibrio elettrostatico: **E = 0 all'interno**, le cariche stanno **sulla superficie**, e fuori le linee arrivano sulla superficie **perpendicolari**.|Siccome E = −∇φ = 0, φ è costante: il conduttore è una regione **equipotenziale**. Slide 3.1 pp. 90–93.",
      draw: () => plates(1) + platesLines(sphereField(1, R, 1), R, 1) + circ(KC[0], KC[1], R, "ph-ink ph-fill") + induced(R, 1, 1) +
        tx(KC[0], KC[1] - 4, "E = 0", "ph-hl ph-b", "middle", 13) + tx(KC[0], KC[1] + 14, "φ costante", "ph-hl", "middle", 11),
    },
    {
      title: "Perché E è perpendicolare",
      ctl: [["al", "angolo di E con la normale (°)", -60, 60, 5, 35]],
      text: "Una carica q sulla superficie. Se E avesse una componente **parallela** alla superficie, E∥, la carica sentirebbe la forza F∥ = qE∥ e si muoverebbe lungo la superficie.|All'equilibrio le cariche sono ferme: E∥ = 0, cioè E è **perpendicolare** alla superficie. Slide 3.1 pp. 90–91.",
      draw: v => {
        const cx = 180, cy = 430, Rr = 240, top = cy - Rr, a = v.al * DEG, L = 110;
        const arcP: Pt[] = Array.from({ length: 41 }, (_, k) => { const t = -125 * DEG + 70 * DEG * k / 40; return [cx + Rr * Math.cos(t), cy + Rr * Math.sin(t)]; });
        let s = poly([...arcP, [arcP[40][0], 310], [arcP[0][0], 310]], "ph-ink ph-fill", true) + tx(180, 270, "conduttore", "ph-mut", "middle", 12);
        const ex = L * Math.sin(a), ey = -L * Math.cos(a);
        s += ln(cx, top, cx + ex, top + ey, "ph-mut ph-dash") + ln(cx + ex, top, cx + ex, top + ey, "ph-mut ph-dash");
        s += vec(cx, top, ex, ey, "ph-ink ph-thick") + tx(cx + ex * 1.08, top + ey * 1.08 - 4, "E", "ph-ink ph-b", "middle");
        s += vec(cx, top, 0, ey, "ph-mut") + tx(cx - 8, top + ey / 2, "E⊥", "ph-mut ph-b", "end", 11);
        if (Math.abs(ex) > 3) s += vec(cx, top + 8, ex, 0, "ph-pos ph-thick") + tx(cx + ex / 2, top + 26, "F∥ = qE∥", "ph-pos ph-b", "middle", 11);
        s += charge(cx, top, 1);
        return s + tx(10, 24, "E∥ = E sin α = " + num(Math.sin(a)) + " E", "ph-ink", "start", 12) +
          tx(10, 44, v.al === 0 ? "α = 0: E∥ = 0, la carica resta ferma" : "E∥ ≠ 0: la carica si muove", v.al === 0 ? "ph-hl ph-b" : "ph-pos ph-b", "start", 12);
      },
    },
    {
      title: "Appena fuori: E = σ/ε₀",
      text: "Una piccola scatola gaussiana a cavallo della superficie, con facce di area A. Dentro il conduttore E = 0; sui fianchi E è tangente al fianco. Resta solo la faccia esterna: E·A = σA/ε₀.|Quindi appena fuori **E = σ/ε₀**, perpendicolare alla superficie: è il salto di σ/ε₀ già visto per il piano. Slide 3.1 pp. 91–92.",
      draw: () => {
        const y0 = 170;
        let s = poly([[10, y0], [350, y0], [350, 300], [10, 300]], "ph-ink ph-fill", true) + tx(300, 260, "conduttore", "ph-mut", "middle", 12);
        for (let x = 30; x < 350; x += 26) s += tx(x, y0 + 13, "+", "ph-pos ph-b", "middle", 12);
        for (let x = 30; x < 350; x += 52) if (Math.abs(x - 180) > 40) s += vec(x, y0 - 4, 0, -70, "ph-ink");
        s += poly([[150, y0 - 50], [210, y0 - 50], [210, y0 + 50], [150, y0 + 50]], "ph-hl ph-dash", true) + tx(214, y0 - 54, "A", "ph-hl ph-b");
        s += vec(180, y0 - 50, 0, -40, "ph-hl ph-thick") + tx(186, y0 - 80, "E", "ph-hl ph-b") + tx(180, y0 + 40, "E = 0", "ph-hl ph-b", "middle", 12);
        return s + tx(10, 24, "E·A = σA/ε₀", "ph-ink ph-b", "start", 13) + tx(10, 44, "E = σ/ε₀, perpendicolare", "ph-ink", "start", 12);
      },
    },
  ];
}

const conduttoreFig: FigDef = {
  id: "f03Conduttore", title: "Conduttori in equilibrio", sub: "Induzione, cavità vuota, carica nella cavità",
  vars: [["c", "Caso", [["induzione", "induzione"], ["cavita", "cavità vuota"], ["carica", "+q nella cavità"]]]],
  def: { c: "induzione" },
  build: conduttore,
};

/* ------------------------------------------------------------------ Capacitors (§8) */

const EX = "valori di esempio";
/** Dimension mark: a double arrow from (x,y1) to (x,y2) with a label. */
const dim = (x: number, y1: number, y2: number, lab: string): string =>
  (Math.abs(y2 - y1) > 10 ? arrow(x, (y1 + y2) / 2, x, y1, "ph-mut") + arrow(x, (y1 + y2) / 2, x, y2, "ph-mut") : ln(x, y1, x, y2, "ph-mut")) + tx(x + 5, (y1 + y2) / 2 + 4, lab, "ph-mut ph-b", "start", 11);

function condensatore(o: SceneOpt): FigStep[] {
  if (o.g === "sferico") {
    const ctl: FigStep["ctl"] = [["R1", "R₁ (cm)", 2, 8, 0.5, 5], ["d", "d = R₂ − R₁ (cm)", 0.2, 4, 0.2, 2], ["Q", "Q (nC)", 1, 20, 1, 10]];
    const cx = 180, cy = 136, k = 9; // px per cm
    const C = (v: Record<string, number>): number => 4 * Math.PI * EPS0 * (v.R1 / 100) * ((v.R1 + v.d) / 100) / (v.d / 100);
    const draw = (v: Record<string, number>): string => {
      const a = v.R1 * k, b = (v.R1 + v.d) * k;
      let s = circ(cx, cy, b + 4, "ph-neg ph-fill") + circ(cx, cy, b, "ph-neg") + circ(cx, cy, a, "ph-pos ph-fill");
      for (const t of evenAngles(12, .26)) {
        if (b - a > 14) s += arrow(cx + (a + 2) * Math.cos(t), cy + (a + 2) * Math.sin(t), cx + (b - 2) * Math.cos(t), cy + (b - 2) * Math.sin(t), "ph-ink");
        s += tx(cx + (a - 7) * Math.cos(t), cy + (a - 7) * Math.sin(t) + 4, "+", "ph-pos ph-b", "middle", 10);
      }
      return s + ln(cx, cy, cx + a, cy, "ph-pos") + tx(cx + a / 2, cy - 4, "R₁", "ph-pos ph-b", "middle", 11) +
        ln(cx, cy, cx - b * .7, cy + b * .7, "ph-neg") + tx(cx - b * .35 - 6, cy + b * .35 + 12, "R₂", "ph-neg ph-b", "end", 11);
    };
    return [
      {
        title: "Una sfera dentro un guscio",
        ctl,
        text: "Condensatore sferico: una sfera conduttrice di raggio R₁ con carica +Q dentro un guscio di raggio R₂ con carica −Q. Fra i due il campo è **radiale**, quello di una carica puntiforme Q: E = Q/(4πε₀r²).|Fuori dal guscio la carica totale è zero e il campo è nullo. Slide 3.1 p. 105.",
        draw: v => draw(v) + tx(10, 278, "E(R₁) = " + val(v.Q * 1e-9 / (4 * Math.PI * EPS0 * (v.R1 / 100) ** 2) / 1000, "kV/m") + "  ·  E(R₂) = " + val(v.Q * 1e-9 / (4 * Math.PI * EPS0 * ((v.R1 + v.d) / 100) ** 2) / 1000, "kV/m"), "ph-ink", "start", 11) +
          tx(10, 300, EX, "ph-mut", "start", 10),
      },
      {
        title: "C = 4πε₀R₁R₂/(R₂ − R₁)",
        ctl,
        text: "La ddp è la differenza dei potenziali di una carica puntiforme: V = Q/(4πε₀R₁) − Q/(4πε₀R₂). Quindi **C = Q/V = 4πε₀R₁R₂/(R₂ − R₁)**.|Cambia Q: V cambia in proporzione, C no. C dipende solo dai raggi. Slide 3.1 p. 105.",
        draw: v => { const c = C(v); return draw(v) + tx(10, 22, "C = " + val(c * 1e12, "pF"), "ph-hl ph-b", "start", 13) +
          tx(10, 278, "V = Q/C = " + val(v.Q * 1e-9 / c, "V"), "ph-ink", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10); },
      },
      {
        title: "Con d piccolo: come il piano",
        ctl,
        text: "Se d = R₂ − R₁ è piccolo, R₁R₂ ≃ R₂² e C ≃ 4πε₀R₂²/d = **ε₀A/d**, con A = 4πR₂²: lo stesso risultato del condensatore piano.|Riduci d: il rapporto fra le due capacità, R₁/R₂, si avvicina a 1. Slide 3.1 p. 105.",
        draw: v => { const c = C(v), R2 = (v.R1 + v.d) / 100, cp = EPS0 * 4 * Math.PI * R2 * R2 / (v.d / 100);
          return draw(v) + tx(10, 22, "sferico: C = " + val(c * 1e12, "pF"), "ph-hl ph-b", "start", 12) +
            tx(10, 262, "piano, A = 4πR₂²: ε₀A/d = " + val(cp * 1e12, "pF"), "ph-ink", "start", 11) +
            tx(10, 280, "rapporto = R₁/R₂ = " + num(c / cp), "ph-hl ph-b", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10); },
      },
    ];
  }
  if (o.g === "cilindrico") {
    const ctl: FigStep["ctl"] = [["k", "R₂/R₁", 1.2, 6, 0.2, 3], ["L", "lunghezza d (cm)", 10, 100, 10, 50], ["Q", "q (nC)", 1, 20, 1, 10]];
    const cx = 180, cy = 152, Rb = 92;
    const C = (v: Record<string, number>): number => 2 * Math.PI * EPS0 * (v.L / 100) / Math.log(v.k);
    const draw = (v: Record<string, number>, rad = true): string => {
      const a = Rb / v.k;
      let s = circ(cx, cy, Rb + 4, "ph-neg ph-fill") + circ(cx, cy, Rb, "ph-neg") + circ(cx, cy, a, "ph-pos ph-fill");
      if (rad) for (const t of evenAngles(12, .26)) {
        if (Rb - a > 16) s += arrow(cx + (a + 2) * Math.cos(t), cy + (a + 2) * Math.sin(t), cx + (a + 2 + Math.min(Rb - a - 4, 34 * 30 / (a + 8))) * Math.cos(t), cy + (a + 2 + Math.min(Rb - a - 4, 34 * 30 / (a + 8))) * Math.sin(t), "ph-ink");
      }
      return s + ln(cx, cy, cx + a, cy, "ph-pos") + tx(cx + a / 2, cy - 4, "R₁", "ph-pos ph-b", "middle", 11) +
        ln(cx, cy, cx - Rb * .7, cy + Rb * .7, "ph-neg") + tx(cx - Rb * .35 - 6, cy + Rb * .35 + 12, "R₂", "ph-neg ph-b", "end", 11) + tx(352, 22, "sezione", "ph-mut", "end", 10);
    };
    return [
      {
        title: "Fra i cilindri: il campo del filo",
        ctl,
        text: "Condensatore cilindrico: un cilindro di raggio R₁ dentro un guscio cilindrico di raggio R₂, lunghi d, con carica q = λd. Fra i due il campo è quello del **filo**: E = λ/(2πε₀r), radiale, e cala come 1/r dal cilindro interno al guscio. Aumenta R₂/R₁ (cilindro interno più sottile): il campo sulla sua superficie cresce, le frecce si allungano.|Slide 3.1 pp. 110–111.",
        draw: v => draw(v) + tx(10, 22, "E(r) = λ/(2πε₀r), λ = q/d", "ph-ink ph-b", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10),
      },
      {
        title: "V₁ − V₂ e la capacità",
        ctl,
        text: "Si integra il campo da R₁ a R₂: V₁ − V₂ = (λ/2πε₀) ln(R₂/R₁). Quindi **C = q/(V₁ − V₂) = 2πε₀d / ln(R₂/R₁)**.|C dipende solo dal **rapporto** dei raggi e dalla lunghezza: avvicinando i cilindri (R₂/R₁ → 1) il logaritmo tende a zero e C cresce. Slide 3.1 p. 111.",
        draw: v => { const c = C(v), lam = v.Q * 1e-9 / (v.L / 100);
          return draw(v, false) + tx(10, 22, "C = " + val(c * 1e12, "pF"), "ph-hl ph-b", "start", 13) +
            tx(10, 262, "ln(R₂/R₁) = " + num(Math.log(v.k)), "ph-ink", "start", 11) +
            tx(10, 280, "V₁ − V₂ = " + val(lam / (2 * Math.PI * EPS0) * Math.log(v.k), "V"), "ph-ink", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10); },
      },
      {
        title: "Il test: la risposta C",
        ctl: [["k", "R₂/R₁", 1.2, 6, 0.2, 3], ["L", "lunghezza d (cm)", 10, 100, 10, 50]],
        text: "Il test delle slide propone quattro formule. Con i valori dei cursori: la **A**, con ln(R₁/R₂), dà una capacità **negativa**; la **B** ha il logaritmo di una grandezza con dimensioni (cambia con l'unità di misura); la **D** non ha le dimensioni di una capacità.|Resta la **C**: 2πε₀d / ln(R₂/R₁). Slide 3.1 pp. 110–111.",
        draw: v => { const c = C(v), R1 = 0.02, R2 = R1 * v.k, d = v.L / 100;
          const B = (u: number): number => 2 * Math.PI * EPS0 * d / Math.log(R1 * u * R2 * u);
          return draw(v, false) +
            tx(10, 22, "(A) 2πε₀d / ln(R₁/R₂) = " + val(-c * 1e12, "pF"), "ph-pos", "start", 11) +
            tx(10, 40, "(B) con R in m: " + val(B(1) * 1e12, "pF") + ", in cm: " + val(B(100) * 1e12, "pF"), "ph-pos", "start", 11) +
            tx(10, 262, "(C) 2πε₀d / ln(R₂/R₁) = " + val(c * 1e12, "pF"), "ph-hl ph-b", "start", 12) +
            tx(10, 280, "(D) 2πε₀ / (d ln(R₂/R₁)): F/m², non è una capacità", "ph-pos", "start", 11) + tx(10, 300, EX + ", per B: R₁ = 2 cm", "ph-mut", "start", 10); },
      },
    ];
  }
  // piano
  const ctlAQ: FigStep["ctl"] = [["A", "A (cm²)", 20, 400, 10, 100], ["Q", "Q (nC)", 1, 20, 1, 10]];
  const ctlD: FigStep["ctl"] = [["d", "d (mm)", 0.5, 5, 0.5, 1]];
  const all: FigStep["ctl"] = [ctlAQ[0], ctlD[0], ctlAQ[1]];
  const SI = (v: Record<string, number>) => { const A = v.A * 1e-4, d = v.d * 1e-3, Q = v.Q * 1e-9, C = EPS0 * A / d; return { A, d, Q, C, V: Q / C, E: Q / (A * EPS0), U: Q * Q / (2 * C) }; };
  /** The two plates: width ∝ √A, gap ∝ d, field arrows and signs with spacing ∝ 1/σ. */
  const platesDraw = (v: Record<string, number>, phiLab = false): string => {
    const w = Math.min(260, 16 * Math.sqrt(v.A)), g = v.d * 28, x0 = 180 - w / 2, yt = 160 - g / 2, yb = 160 + g / 2;
    const sig = (v.Q / v.A) / (10 / 100), sp = Math.max(7, 26 / sig), n = Math.max(1, Math.floor(w / sp));
    let s = poly([[x0, yt - 7], [x0 + w, yt - 7], [x0 + w, yt], [x0, yt]], "ph-pos ph-fill", true) + poly([[x0, yb], [x0 + w, yb], [x0 + w, yb + 7], [x0, yb + 7]], "ph-neg ph-fill", true);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * w / n;
      if (g > 16) s += arrow(x, yt + 3, x, yb - 3, "ph-ink");
      s += tx(x, yt - 10, "+", "ph-pos ph-b", "middle", 10) + tx(x, yb + 19, "−", "ph-neg ph-b", "middle", 10);
    }
    s += tx(x0 - 4, yt - 2, "+σ", "ph-pos ph-b", "end", 11) + tx(x0 - 4, yb + 8, "−σ", "ph-neg ph-b", "end", 11) + dim(x0 + w + 8, yt, yb, "d");
    s += tx(180, yt - 24, "E = 0", "ph-mut", "middle", 11) + tx(180, yb + 36, "E = 0", "ph-mut", "middle", 11);
    if (phiLab) s += tx(x0 + w + 22, yt + 1, "φ = V", "ph-hl ph-b", "start", 11) + tx(x0 + w + 22, yb + 8, "φ = 0", "ph-hl ph-b", "start", 11);
    return s;
  };
  return [
    {
      title: "Il campo fra le armature",
      ctl: ctlAQ,
      text: "Condensatore piano: due lastre di area A con carica +Q e −Q, densità σ = Q/A. È il caso dei due piani: **E = σ/ε₀ = Q/(Aε₀)** fra le lastre, **0** fuori.|Cambia Q o A: la densità delle frecce segue σ. Slide 3.1 p. 102.",
      draw: v => { const r = SI(v); return platesDraw(v) + tx(10, 22, "E = Q/(Aε₀) = " + val(r.E / 1000, "kV/m"), "ph-hl ph-b", "start", 13) + tx(10, 300, EX, "ph-mut", "start", 10); },
    },
    {
      title: "La ddp: V = Ed",
      ctl: [ctlD[0], ctlAQ[1]],
      text: "Il campo è uniforme, quindi E = V/d e la ddp fra le lastre è **V = Ed = Qd/(Aε₀)**.|Allontana le lastre: E resta lo stesso, V cresce con d. Q è **proporzionale** a V. Slide 3.1 p. 103.",
      draw: v => { const r = SI(v); return platesDraw(v, true) + tx(10, 22, "V = Qd/(Aε₀) = " + val(r.V, "V"), "ph-hl ph-b", "start", 13) +
        tx(10, 42, "E = " + val(r.E / 1000, "kV/m"), "ph-ink", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10); },
    },
    {
      title: "La capacità: C = Q/V = ε₀A/d",
      ctl: all,
      text: "Il rapporto fra carica e ddp dipende solo dalla geometria: **C = Q/V = ε₀A/d**, in farad.|Raddoppia Q: raddoppia V, C resta uguale. Aumenta A o avvicina le lastre: C cresce, il condensatore è un «deposito di carica» migliore. Slide 3.1 pp. 103–104.",
      draw: v => { const r = SI(v); return platesDraw(v) + tx(10, 22, "C = " + val(r.C * 1e12, "pF"), "ph-hl ph-b", "start", 13) +
        tx(10, 42, "V = " + val(r.V, "V"), "ph-ink", "start", 12) + tx(10, 300, EX, "ph-mut", "start", 10); },
    },
    {
      title: "L'energia: U = Q²/2C",
      ctl: all,
      text: "Per caricare il condensatore si porta la carica a pezzetti dQ, ognuno con il lavoro V dQ, mentre V = Q/C cresce: **U = Q²/2C = ½CV² = ½QV**.|È anche ½ε₀E² per il volume Ad fra le lastre: le tre espressioni danno lo stesso numero. Slide 3.1 p. 120.",
      draw: v => { const r = SI(v); return platesDraw(v) + tx(10, 22, "U = Q²/2C = " + val(r.U * 1e6, "µJ"), "ph-hl ph-b", "start", 13) +
        tx(10, 262, "½CV² = " + val(r.C * r.V * r.V / 2 * 1e6, "µJ") + "   ½QV = " + val(r.Q * r.V / 2 * 1e6, "µJ"), "ph-ink", "start", 11) +
        tx(10, 280, "½ε₀E²·Ad = " + val(EPS0 * r.E * r.E / 2 * r.A * r.d * 1e6, "µJ"), "ph-ink", "start", 11) + tx(10, 300, EX, "ph-mut", "start", 10); },
    },
  ];
}

const condensatoreFig: FigDef = {
  id: "f03Condensatore", title: "Capacità e condensatori", sub: "Piano, sferico, cilindrico",
  vars: [["g", "Forma", [["piano", "piano"], ["sferico", "sferico"], ["cilindrico", "cilindrico"]]]],
  def: { g: "piano" },
  build: condensatore,
};

/* ------------------------------------------------------------------ Dipole (§10) */

const DC: Pt = [180, 150];
/** Dipole drawn with p along the angle al (radians, screen, counter-clockwise from +x), half-length h. */
function dipoleAt(c: Pt, al: number, h: number): { s: string; pp: Pt; pn: Pt } {
  const ux = Math.cos(al), uy = -Math.sin(al), pp: Pt = [c[0] + h * ux, c[1] + h * uy], pn: Pt = [c[0] - h * ux, c[1] - h * uy];
  return { s: ln(pn[0], pn[1], pp[0], pp[1], "ph-mut") + charge(pp[0], pp[1], 1) + charge(pn[0], pn[1], -1), pp, pn };
}
const uniformE = (): string => { let s = ""; for (let y = 30; y <= 270; y += 40) s += vec(14, y, 332, 0, "ph-mut"); return s + tx(346, 24, "E", "ph-mut ph-b", "end"); };

const dipolo: FigDef = {
  id: "f03Dipolo", title: "Il dipolo elettrico", sub: "Campo lontano, momento e energia in un campo",
  steps: [
    {
      title: "Due cariche e il momento p",
      ctl: [["d", "distanza d", 30, 100, 5, 60]],
      text: "Un dipolo: due cariche **+q e −q** a distanza fissata d. Il **momento di dipolo** p = qd è un vettore diretto dalla carica negativa alla positiva.|Le linee partono da +q e finiscono su −q. Lontano dal dipolo il potenziale va come p cos θ / r², cioè come **1/r²**: più in fretta di una carica isolata (1/r). Slide 3.1 pp. 130–136.",
      draw: v => {
        const cs: PointCharge[] = [{ x: DC[0], y: DC[1] - v.d / 2, q: 1 }, { x: DC[0], y: DC[1] + v.d / 2, q: -1 }];
        return fieldLines(cs, { per: 14, phase: Math.PI / 14 }) + charge(cs[0].x, cs[0].y, 1) + charge(cs[1].x, cs[1].y, -1) +
          arrow(DC[0] + 30, DC[1] + v.d / 2, DC[0] + 30, DC[1] - v.d / 2, "ph-hl ph-thick") + tx(DC[0] + 38, DC[1] + 4, "p", "ph-hl ph-b", "start", 14) +
          tx(10, 284, "p = q·d, da −q verso +q", "ph-hl ph-b", "start", 12) + tx(10, 302, "lontano: φ ≃ p cos θ / (4πε₀r²)", "ph-ink", "start", 11);
      },
    },
    {
      title: "Lontano: sull'asse il doppio",
      ctl: [["th", "angolo θ dall'asse (°)", 0, 180, 5, 45]],
      text: "Lontano (r ≫ d) il campo vale **E = p√(3cos²θ + 1) / (4πε₀r³)**: cala con il **cubo** della distanza.|Muovi P sul cerchio: sull'asse (θ = 0) √4 = 2, sul piano perpendicolare (θ = 90°) √1 = 1. Sull'asse il campo è **due volte** più intenso. Slide 3.1 pp. 139–141.",
      draw: v => {
        const r = 105, th = v.th * DEG, px = DC[0] + r * Math.sin(th), py = DC[1] - r * Math.cos(th);
        const ct = Math.cos(th), st = Math.sin(th), m = Math.sqrt(3 * ct * ct + 1);
        // far field: E ∝ 3(p̂·r̂) r̂ − p̂ with p̂ up; screen vectors (y down)
        const ex = 3 * ct * st, ey = -(3 * ct * ct - 1), L = 30;
        let s = fieldLines([{ x: DC[0], y: DC[1] - 7, q: 1 }, { x: DC[0], y: DC[1] + 7, q: -1 }], { per: 10, r0: 6, arrows: false, cls: "ph-mut ph-fla" });
        s += circ(DC[0], DC[1], r, "ph-hl ph-dash") + ln(DC[0], DC[1] - r - 30, DC[0], DC[1] + r + 20, "ph-mut ph-dash") + ln(DC[0], DC[1], px, py, "ph-mut");
        s += dot(DC[0], DC[1] - 4, "ph-pos", 4) + dot(DC[0], DC[1] + 4, "ph-neg", 4) + arrow(DC[0] - 14, DC[1] + 9, DC[0] - 14, DC[1] - 11, "ph-hl");
        s += vec(px, py, L * ex, L * ey, "ph-ink ph-thick") + probe(px, py);
        return s + tx(DC[0] + 6, DC[1] - r - 20, "asse", "ph-mut", "start", 10) +
          tx(10, 284, "E = " + num(m) + " × p/(4πε₀r³)", "ph-ink ph-b", "start", 13) +
          tx(10, 302, "θ = 0: 2   ·   θ = 90°: 1", "ph-mut", "start", 11);
      },
    },
    {
      title: "In un campo uniforme: ruota",
      ctl: [["al", "angolo θ fra p ed E (°)", -180, 180, 5, 60]],
      text: "In un campo E uniforme le forze sulle due cariche sono F₁ = qE e F₂ = −qE: la risultante è **nulla**, il dipolo non trasla. Ma il **momento** M = a × (qE) = **p × E** non è zero: il dipolo ruota verso E.|L'energia è **U = −p·E = −pE cos θ**. Slide 3.1 pp. 151–154.",
      draw: v => {
        const al = v.al * DEG, { s: dp, pp, pn } = dipoleAt(DC, al, 60);
        let s = uniformE() + dp + vec(pp[0] + 12, pp[1], 50, 0, "ph-pos ph-thick") + vec(pn[0] - 12, pn[1], -50, 0, "ph-neg ph-thick") +
          tx(pp[0] + 40, pp[1] - 10, "F₁", "ph-pos ph-b", "middle") + tx(pn[0] - 40, pn[1] - 10, "F₂", "ph-neg ph-b", "middle");
        if (Math.abs(Math.sin(al)) > 0.05) { // rotation arc toward E
          const sg = Math.sin(al) > 0 ? -1 : 1, a0 = al, a1 = al + sg * 0.6, arcP: Pt[] = Array.from({ length: 13 }, (_, k) => { const a = a0 + (a1 - a0) * k / 12; return [DC[0] + 34 * Math.cos(a), DC[1] - 34 * Math.sin(a)]; });
          s += poly(arcP, "ph-hl") + head(arcP[12][0], arcP[12][1], Math.atan2(arcP[12][1] - arcP[10][1], arcP[12][0] - arcP[10][0]), 8, "ph-hl");
        }
        s += tx(DC[0] + 40 * Math.cos(al / 2) + 4, DC[1] - 40 * Math.sin(al / 2) + 4, "θ", "ph-hl", "start", 12);
        return s + tx(10, 266, "F₁ + F₂ = 0", "ph-ink", "start", 12) +
          tx(10, 284, "M = pE sin θ = " + num(Math.sin(al)) + " pE" + (Math.abs(Math.sin(al)) > 0.005 ? (Math.sin(al) > 0 ? "  (entra nel foglio)" : "  (esce dal foglio)") : ""), "ph-hl ph-b", "start", 12) +
          tx(10, 302, "U = −pE cos θ = " + num(-Math.cos(al)) + " pE", "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: "L'energia U(θ): dove si ferma",
      ctl: [["al", "angolo θ fra p ed E (°)", -180, 180, 5, 60]],
      text: "U = −pE cos θ ha il **minimo** per θ = 0 (p concorde a E): lì M = 0 e F = 0, equilibrio **stabile**. Per θ = ±180° M è ancora zero, ma l'energia è massima: equilibrio instabile.|Per ogni altro θ il momento spinge verso θ = 0. Slide 3.1 pp. 151–154.",
      draw: v => {
        const X = (a: number): number => 190 + a * 0.82, Y = (u: number): number => 150 - u * 90;
        let s = arrow(20, 150, 350, 150, "ph-mut") + arrow(X(0), 268, X(0), 30, "ph-mut") + tx(346, 140, "θ (°)", "ph-mut", "end") + tx(X(0) + 6, 38, "U / pE", "ph-mut");
        s += curve(x => Y(-Math.cos((x - 190) / 0.82 * DEG)), X(-180), X(180), "ph-ink");
        for (const a of [-180, -90, 90, 180]) s += ln(X(a), 146, X(a), 154, "ph-mut") + tx(X(a), 168, String(a).replace("-", "−"), "ph-mut", "middle", 10);
        s += tx(X(0) - 6, Y(-1) + 18, "stabile", "ph-hl ph-b", "middle", 11) + tx(X(-180) + 4, Y(1) - 10, "instabile", "ph-mut", "start", 10) + tx(X(180) - 4, Y(1) - 10, "instabile", "ph-mut", "end", 10);
        const u = -Math.cos(v.al * DEG);
        return s + `<circle class="ph-hl" cx="${r1(X(v.al))}" cy="${r1(Y(u))}" r="5" fill="currentColor"/>` +
          tx(10, 290, "U = " + num(u) + " pE  ·  M = " + num(Math.sin(v.al * DEG)) + " pE", "ph-ink ph-b", "start", 12);
      },
    },
    {
      title: "Piccole oscillazioni",
      ctl: [["t0", "ampiezza θ₀ (°)", 5, 30, 5, 20], ["E", "campo E (× E₀)", 0.5, 4, 0.5, 1]],
      text: "Il ritorno all'equilibrio segue M = Iα: I d²θ/dt² = −pE sin θ. Per piccoli angoli sin θ ≃ θ e il dipolo oscilla come un **pendolo di torsione**: θ(t) = θ₀ sin(ωt + η), con **ω = √(pE/I)**.|Aumenta E: ω cresce come √E, il periodo cala. Tempo in unità del periodo T₀ con E = E₀. Slide 3.1 p. 155.",
      draw: v => {
        const w = Math.sqrt(v.E), X = (t: number): number => G0[0] + t * 72, Y = (a: number): number => 150 - a * 3.6;
        let s = arrow(G0[0], 150, 344, 150, "ph-mut") + arrow(G0[0], 270, G0[0], 30, "ph-mut") + tx(340, 140, "t / T₀", "ph-mut", "end") + tx(G0[0] + 6, 38, "θ (°)", "ph-mut");
        for (const t of [1, 2, 3, 4]) s += ln(X(t), 146, X(t), 154, "ph-mut") + tx(X(t), 168, String(t), "ph-mut", "middle", 10);
        s += ln(G0[0] - 4, Y(30), G0[0] + 4, Y(30), "ph-mut") + tx(G0[0] - 6, Y(30) + 4, "30", "ph-mut", "end", 10);
        s += curve(x => Y(v.t0 * Math.cos(2 * Math.PI * w * (x - G0[0]) / 72)), G0[0], 340, "ph-hl");
        return s + tx(10, 270, "ω = √(pE/I) = " + num(w) + " ω₀", "ph-ink ph-b", "start", 12) + tx(10, 288, "T = " + num(1 / w) + " T₀", "ph-ink", "start", 12) +
          tx(10, 304, "ω₀, T₀: con E = E₀ (unità relative)", "ph-mut", "start", 10);
      },
    },
  ],
};

export const F03B: Record<string, FigDef> = {
  f03Linee: linee, f03Equilibrio: equilibrio, f03Conduttore: conduttoreFig, f03Condensatore: condensatoreFig, f03Dipolo: dipolo,
};
