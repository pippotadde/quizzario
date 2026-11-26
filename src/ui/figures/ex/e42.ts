// Figures of deck 4.2 (Magnetostatica), redrawn from the slides. Same rules as e32.ts: colours are CSS classes
// (.exf-*), labels are plain text with Unicode symbols. Field marks: × enters the page, • leaves it (.exf-fx, .exf-fd).
import { arrow, dim, head, plus, svg, tx } from "./e32";

const f1 = (v: number) => v.toFixed(1);
/** Subscript after a letter, as in e32 (tspan shifted down). */
const sub = (b: string, s: string) => `${b}<tspan dy="4" font-size="11">${s}</tspan>`;
/** A field that enters the page: small cross at each point. */
const crosses = (pts: number[][]) => pts.map(([x, y]) => `<path class="exf-fx" d="M${x - 4} ${y - 4}l8 8m0 -8l-8 8"/>`).join("");
/** A field that leaves the page: small dot at each point. */
const dots = (pts: number[][]) => pts.map(([x, y]) => `<circle class="exf-fd" cx="${x}" cy="${y}" r="2.6"/>`).join("");
const grid = (xs: number[], ys: number[]) => ys.flatMap(y => xs.map(x => [x, y]));
/** A vector drawn thick in the accent colour. */
const vec = (x1: number, y1: number, x2: number, y2: number) => {
  const l = Math.hypot(x2 - x1, y2 - y1), bx = x2 - 6 * (x2 - x1) / l, by = y2 - 6 * (y2 - y1) / l; // stop the line under the head
  return `<line class="exf-wire" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(bx)}" y2="${f1(by)}"/>${head(x2, y2, x2 - x1, y2 - y1)}`;
};
const dashed = (x1: number, y1: number, x2: number, y2: number) => `<line class="exf-ink exf-dash" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`;
/** Angle mark: arc of radius r around (cx, cy) from screen angle a1 to a2 (degrees, y downwards). */
function arc(cx: number, cy: number, r: number, a1: number, a2: number): string {
  const p = (a: number) => `${f1(cx + r * Math.cos(a * Math.PI / 180))} ${f1(cy + r * Math.sin(a * Math.PI / 180))}`;
  return `<path class="exf-line" d="M${p(a1)}A${r} ${r} 0 0 ${a2 > a1 ? 1 : 0} ${p(a2)}"/>`;
}
/** Double-headed dimension along any direction, label at (lx, ly). */
const dimL = (x1: number, y1: number, x2: number, y2: number, t: string, lx: number, ly: number) =>
  `<line class="exf-ink" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>${head(x1, y1, x1 - x2, y1 - y2)}${head(x2, y2, x2 - x1, y2 - y1)}${tx(lx, ly, t)}`;

/** Problem 7.1: proton entering a field region (crosses, below the y axis) at θ with the axis, arc, exit at θ′ (slide 4.2 p. 15).
 * The arc (true 30° geometry) dips below the first row of crosses, as on the slide; crosses on the arc are left out. */
function region71(): string {
  const y = 80, E = 90, X = 230;
  return svg(320, 190, "Asse y orizzontale; sotto l'asse c'è il campo B entrante nel foglio. Il protone arriva da sinistra formando l'angolo θ con l'asse, percorre un arco nel campo ed esce formando l'angolo θ′; la freccia F indica la forza verso l'alto", `
  ${crosses([[30, 96], [70, 96], [230, 96], [270, 96], ...grid([30, 70, 110, 150, 190, 230, 270], [126, 156])])}${tx(250, 146, "B", "middle")}
  ${arrow(10, y, 308, y)}${tx(312, y + 18, "y", "end")}
  <line class="exf-ink" x1="12" y1="35" x2="${E}" y2="${y}"/>${head(51, 57.5, 0.866, 0.5)}
  <line class="exf-ink" x1="${X}" y1="${y}" x2="308" y2="35"/>${head(273.3, 55, 0.866, -0.5)}
  <path class="exf-wire" d="M${E} ${y}A140 140 0 0 0 ${X} ${y}"/>${head(166, 98.7, 1, -0.08)}
  ${plus(60, 28, 8)}
  ${arc(E, y, 30, 180, 210)}${tx(E - 50, y - 6, "θ", "middle")}
  ${arc(X, y, 30, 0, -30)}${tx(X + 50, y - 6, "θ′", "middle")}
  ${arrow(152, 70, 166, 46)}${tx(172, 50, "F")}`);
}

/** Problem 7.4: velocity selector (plates, Ev arrows, Bv entering), exit O, v along the axis x, B at θ, distance d along B (slide 4.2 p. 18). */
function selector74(): string {
  const c = 160, O = 148, s = Math.sin(40 * Math.PI / 180), k = Math.cos(40 * Math.PI / 180);
  return svg(300, 300, "Selettore di velocità fra due piastre verticali, con il campo elettrico Ev orizzontale e il campo Bv entrante nel foglio; all'uscita O la velocità v è lungo l'asse x verticale; il campo B forma l'angolo θ con l'asse e la distanza d è misurata lungo B", `
  <rect class="exf-zone" x="104" y="150" width="16" height="140"/><rect class="exf-zone" x="200" y="150" width="16" height="140"/>
  <line class="exf-axis" x1="${c}" y1="26" x2="${c}" y2="298"/>${tx(c + 8, 38, "x")}
  ${arrow(126, 185, 192, 185)}${arrow(126, 225, 192, 225)}${arrow(126, 265, 192, 265)}
  ${crosses(grid([142, 178], [166, 205, 245, 284]))}
  ${tx(224, 211, sub("E", "v"))}${tx(224, 251, sub("B", "v"))}
  <circle class="exf-dot" cx="${c}" cy="${O}" r="3"/>${tx(c - 8, O + 2, "O", "end")}
  ${arrow(c, O, c, 86)}${tx(c - 8, 96, "v", "end")}
  ${vec(c, O, c + 100 * s, O - 100 * k)}${tx(c + 104 * s + 6, O - 104 * k, "B")}
  ${dimL(c + 12 * k, O + 12 * s, c + 12 * k + 82 * s, O + 12 * s - 82 * k, "d", 222, 128)}
  ${arc(c, O, 30, -90, -50)}${tx(c + 10, O - 36, "θ")}`);
}

/** Problem 7.6: z axis, v0 at θ from z in the origin, E pointing down, B pointing up (slide 4.2 p. 22). */
function fields76(): string {
  const x0 = 90, y0 = 200, s = 0.5, k = Math.sqrt(3) / 2;
  return svg(300, 215, "Asse z verticale; dall'origine parte la velocità v0, inclinata di θ rispetto all'asse z; il campo E punta verso il basso e il campo B verso l'alto", `
  ${arrow(x0, y0, x0, 18)}${tx(x0 + 10, 28, "z")}
  <circle class="exf-dot" cx="${x0}" cy="${y0}" r="3.5"/>
  ${vec(x0, y0, x0 + 110 * s, y0 - 110 * k)}${tx(x0 + 116 * s + 4, y0 - 116 * k, sub("v", "0"))}
  ${arc(x0, y0, 36, -90, -60)}${tx(x0 + 6, y0 - 46, "θ")}
  ${arrow(190, 60, 190, 170)}${tx(200, 150, "E")}
  ${arrow(250, 170, 250, 50)}${tx(260, 70, "B")}`);
}

/** Problem 7.7: grids G1 and G2 at distance d with the d.d.p. V; B leaves the page on both sides; the proton enters at A1
 * with v1 and comes back through G1 at A2, a distance h below (slide 4.2 p. 27). */
function grids77(): string {
  const g1 = 120, g2 = 200, a1 = 80, a2 = 125;
  return svg(320, 252, "Due regioni con il campo B uscente dal foglio, separate dalle griglie G1 e G2 a distanza d, fra le quali c'è la d.d.p. V e il campo E verso G2; il protone arriva in A1 su G1 con velocità v1 e riattraversa G1 nel punto A2, più in basso di h", `
  <rect class="exf-zone" x="20" y="40" width="${g1 - 20}" height="160"/><rect class="exf-zone" x="${g2}" y="40" width="${300 - g2}" height="160"/>
  ${dots(grid([42, 98], [56, 102, 150, 190]))}${dots(grid([226, 274], [56, 102, 150, 190]))}
  <line class="exf-axis" x1="${g1}" y1="34" x2="${g1}" y2="214"/><line class="exf-axis" x1="${g2}" y1="34" x2="${g2}" y2="214"/>
  ${tx(70, 30, "B (esce)", "middle")}${tx(250, 30, "B (esce)", "middle")}
  ${dim(g1, g2, 22, "V")}${dim(g1, g2, 226, "d")}
  ${tx(g1, 248, sub("G", "1"), "middle")}${tx(g2, 248, sub("G", "2"), "middle")}
  ${arrow(54, a1, g1 - 2, a1)}${tx(72, a1 - 8, sub("v", "1"), "middle")}
  ${dashed(54, a2, g1 - 12, a2)}${head(g1 - 2, a2, 1, 0)}${tx(72, a2 + 20, sub("v", "1"), "middle")}
  <circle class="exf-dot" cx="${g1}" cy="${a1}" r="3"/><circle class="exf-dot" cx="${g1}" cy="${a2}" r="3"/>
  ${tx(g1 + 5, a1 - 8, sub("A", "1"))}${tx(g1 + 5, a2 + 20, sub("A", "2"))}
  <line class="exf-ink" x1="${g1 + 16}" y1="${a1 + 2}" x2="${g1 + 16}" y2="${a2 - 2}"/>${head(g1 + 16, a1, 0, -1)}${head(g1 + 16, a2, 0, 1)}${tx(g1 + 24, (a1 + a2) / 2 + 5, "h")}
  ${arrow(g1 + 18, 176, g2 - 18, 176)}${tx((g1 + g2) / 2, 168, "E", "middle")}`);
}

/** Problem 7.10: wire of any shape with ends C and D on two horizontal rails at distance d, generator G, vertical B (slide 4.2 p. 31). */
function rails710(): string {
  return svg(330, 222, "Due rotaie orizzontali viste di sbieco, a distanza d, chiuse a sinistra dal generatore G; il filo di forma qualsiasi, di massa m, ha gli estremi C sulla rotaia davanti e D su quella dietro; il campo B è verticale verso l'alto; la corrente i va verso destra sulla rotaia davanti; l'asse x è lungo le rotaie", `
  <rect class="exf-line" x="40" y="166" width="210" height="8"/><rect class="exf-line" x="100" y="76" width="210" height="8"/>
  <line class="exf-ink" x1="40" y1="170" x2="61.1" y2="138.3"/><line class="exf-ink" x1="78.9" y1="111.7" x2="100" y2="80"/>
  <circle class="exf-neg" cx="70" cy="125" r="16"/>${tx(70, 130, "G", "middle")}
  ${arrow(110, 160, 110, 96)}${arrow(280, 120, 280, 52)}${tx(288, 60, "B")}
  <path class="exf-wire" d="M150 170C190 110 200 160 240 80"/>
  ${tx(150, 192, "C", "middle")}${tx(240, 68, "D", "middle")}${tx(206, 142, "m")}
  ${arrow(70, 188, 104, 188)}${tx(87, 208, "i", "middle")}${arrow(196, 66, 162, 66)}
  ${dimL(262, 176, 318, 92, "d", 298, 148)}
  ${arrow(170, 212, 262, 212)}${tx(268, 216, "x")}`);
}

/** Problem 7.11: axes x (towards the reader), y, z; m in the xy plane with my < 0, B in the xz plane (slide 4.2 p. 36). */
function vectors711(): string {
  const ox = 200, oy = 120, ex = [-0.6, 0.6];
  const m = [ox + 66 * ex[0] - 88, oy + 66 * ex[1]], mxP = [ox + 66 * ex[0], oy + 66 * ex[1]];
  const b = [ox + 75 * ex[0], oy + 75 * ex[1] - 90];
  return svg(320, 232, "Assi cartesiani: z in alto, y a destra, x verso chi guarda; il momento magnetico m sta nel piano xy, con la componente lungo x positiva e quella lungo y negativa; il campo B sta nel piano xz, verso l'alto e verso x", `
  ${arrow(ox, oy, ox, 22)}${tx(ox + 8, 30, "z")}
  ${arrow(50, oy, 296, oy)}${tx(300, oy + 20, "y", "end")}
  ${arrow(ox, oy, ox - 92, oy + 92)}${tx(ox - 100, oy + 108, "x", "end")}
  ${dashed(m[0], m[1], mxP[0], mxP[1])}${dashed(m[0], m[1], ox - 88, oy)}
  ${dashed(b[0], b[1], ox, oy - 90)}${dashed(b[0], b[1], b[0], oy + 75 * ex[1])}
  ${vec(ox, oy, m[0], m[1])}${tx(m[0] - 8, m[1] + 6, "m", "end")}
  ${vec(ox, oy, b[0], b[1])}${tx(b[0] - 8, b[1] - 4, "B", "end")}`);
}

/** Problem 7.12: square loop PQRS in the xy plane, P in the origin, S on the y axis, current P→Q→R→S, B along z growing with x (slide 4.2 p. 39). */
function loop712(): string {
  const P = [80, 210], ey = [0.59, -0.81], a = 130;
  const Q = [P[0] + a, P[1]], S = [P[0] + a * ey[0], P[1] + a * ey[1]], R = [Q[0] + a * ey[0], Q[1] + a * ey[1]];
  const mid = (u: number[], v: number[]) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
  const [pq, qr, rs, sp] = [mid(P, Q), mid(Q, R), mid(R, S), mid(S, P)];
  return svg(320, 236, "Spira quadrata PQRS nel piano xy vista di sbieco: P nell'origine, Q sull'asse x, S sull'asse y; la corrente gira da P a Q, a R, a S; il campo B è verticale, lungo z", `
  ${arrow(P[0], P[1], 300, P[1])}${tx(300, P[1] + 20, "x", "end")}
  ${arrow(P[0], P[1], P[0], 26)}${tx(P[0] + 8, 34, "z")}
  ${arrow(P[0], P[1], P[0] + 190 * ey[0], P[1] + 190 * ey[1])}${tx(P[0] + 190 * ey[0] + 8, P[1] + 190 * ey[1] + 4, "y")}
  <path class="exf-wire" d="M${P[0]} ${P[1]}L${Q[0]} ${Q[1]}L${f1(R[0])} ${f1(R[1])}L${f1(S[0])} ${f1(S[1])}Z"/>
  ${head(pq[0] + 6, pq[1], 1, 0)}${head(qr[0] + 4, qr[1] - 5, ey[0], ey[1])}${head(rs[0] - 6, rs[1], -1, 0)}${head(sp[0] - 4, sp[1] + 5, -ey[0], -ey[1])}
  ${arrow(175, 178, 175, 138)}${arrow(248, 140, 248, 64)}${tx(256, 74, "B")}
  ${tx(P[0] - 6, P[1] + 18, "P", "end")}${tx(Q[0], Q[1] + 20, "Q", "middle")}${tx(R[0] + 8, R[1] + 4, "R")}${tx(S[0] - 8, S[1] - 4, "S", "end")}`);
}

/** Problem 7.13: rectangular loop hinged on PQ (along x), turned by θ from the vertical; dashed: the hanging position;
 * B vertical, m normal to the loop (slide 4.2 p. 52). */
function hinge713(): string {
  const P = [220, 80], ex = [-0.7, 0.7], dd = [40, 69];
  const Q = [P[0] + 120 * ex[0], P[1] + 120 * ex[1]], R1 = [Q[0] + dd[0], Q[1] + dd[1]], S1 = [P[0] + dd[0], P[1] + dd[1]];
  const R0 = [Q[0], Q[1] + 80], S0 = [P[0], P[1] + 80];
  const c = [(P[0] + R1[0]) / 2, (P[1] + R1[1]) / 2];
  const mid = (u: number[], v: number[]) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2];
  const [pq, qr, rs, sp] = [mid(P, Q), mid(Q, R1), mid(R1, S1), mid(S1, P)];
  return svg(320, 272, "Spira rettangolare PQRS appesa al lato PQ, che sta sull'asse x orizzontale; tratteggiata la posizione verticale, a tratto pieno la spira ruotata di θ; il campo B è verticale verso l'alto; il momento magnetico m è perpendicolare alla spira", `
  ${arrow(P[0], P[1], P[0], 14)}${tx(P[0] + 8, 22, "z")}
  ${arrow(P[0], P[1], 306, P[1])}${tx(308, P[1] - 8, "y", "end")}
  ${arrow(P[0], P[1], P[0] - 190 * 0.7, P[1] + 190 * 0.7)}${tx(P[0] - 140, P[1] + 150, "x", "end")}
  ${dashed(Q[0], Q[1], R0[0], R0[1])}${dashed(P[0], P[1], S0[0], S0[1])}${dashed(R0[0], R0[1], S0[0], S0[1])}
  <path class="exf-wire" d="M${P[0]} ${P[1]}L${f1(Q[0])} ${f1(Q[1])}L${f1(R1[0])} ${f1(R1[1])}L${f1(S1[0])} ${f1(S1[1])}Z"/>
  ${head(pq[0] - 4, pq[1] + 4, -0.7, 0.7)}${head(qr[0] + 6, qr[1] + 10, 0.5, 0.866)}${head(rs[0] + 4, rs[1] - 4, 0.7, -0.7)}${head(sp[0] - 3, sp[1] - 5, -0.5, -0.866)}
  ${arc(Q[0], Q[1], 24, 90, 60)}${tx(Q[0] + 4, Q[1] + 44, "θ")}
  ${arrow(150, 136, 150, 80)}${tx(142, 90, "B", "end")}
  ${vec(c[0] - 10, c[1] + 6, c[0] + 64, c[1] - 37)}${tx(c[0] + 70, c[1] - 36, "m")}
  ${tx(P[0] + 8, P[1] - 8, "P")}${tx(Q[0] - 8, Q[1] - 6, "Q", "end")}${tx(R0[0], R0[1] + 20, "R", "middle")}${tx(S0[0] + 6, S0[1] + 8, "S")}`);
}

export const FIGS_E42: Record<string, { svg: () => string; cap: string }> = {
  "e42-7.1": { svg: region71, cap: "Il protone (+) entra nella zona del campo B, entrante nel foglio, con l'angolo θ rispetto all'asse y, percorre un arco ed esce con l'angolo θ′; F è il verso della forza. Ridisegnata da slide 4.2 p. 15." },
  "e42-7.4": { svg: selector74, cap: "Il selettore di velocità (campi Eᵥ e Bᵥ fra le piastre) e, all'uscita O, la velocità v lungo l'asse, il campo B inclinato di θ e la distanza d misurata lungo B. Ridisegnata da slide 4.2 p. 18." },
  "e42-7.6": { svg: fields76, cap: "La velocità iniziale v₀ forma l'angolo θ con l'asse z; E punta verso −z, B verso +z. Ridisegnata da slide 4.2 p. 22." },
  "e42-7.7": { svg: grids77, cap: "Le griglie G₁ e G₂ a distanza d, con la d.d.p. V e il campo E fra loro; ai lati il campo B esce dal foglio. Il protone passa G₁ in A₁ con velocità v₁ e la ripassa in A₂, a distanza h. Ridisegnata da slide 4.2 p. 27." },
  "e42-7.10": { svg: rails710, cap: "Il filo di forma qualsiasi, di massa m, appoggia con gli estremi C e D su due rotaie orizzontali a distanza d; il generatore G dà la corrente i; B è verticale. Ridisegnata da slide 4.2 p. 31." },
  "e42-7.11": { svg: vectors711, cap: "Il momento magnetico m nel piano xy (con la componente lungo y negativa) e il campo B nel piano xz; le linee tratteggiate sono le componenti. Ridisegnata da slide 4.2 p. 36." },
  "e42-7.12": { svg: loop712, cap: "La spira PQRS nel piano xy, con P nell'origine; la corrente gira da P a Q, a R, a S; il campo B è lungo z e cresce con x. Ridisegnata da slide 4.2 p. 39." },
  "e42-7.13": { svg: hinge713, cap: "La spira ruota intorno al lato PQ, sull'asse x orizzontale: tratteggiata la posizione verticale (R ed S), a tratto pieno la spira ruotata di θ; B è verticale, m perpendicolare alla spira. Ridisegnata da slide 4.2 p. 52." },
};
