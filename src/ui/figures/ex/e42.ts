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

/** Cross-section of a wire: circle with a dot (current out of the page) or a cross (into the page). */
const wireOut = (x: number, y: number) => `<circle class="exf-neg" cx="${f1(x)}" cy="${f1(y)}" r="9"/><circle class="exf-dot" cx="${f1(x)}" cy="${f1(y)}" r="2.6"/>`;
const wireIn = (x: number, y: number) => `<circle class="exf-neg" cx="${f1(x)}" cy="${f1(y)}" r="9"/><path class="exf-ink" d="M${x - 4} ${y - 4}l8 8m0 -8l-8 8"/>`;
/** Arrow head centred on a circle (cx, cy, r) at the maths angle a (degrees, y up), turning anticlockwise (ccw) or clockwise. */
function arcHead(cx: number, cy: number, r: number, a: number, ccw: boolean): string {
  const t = a * Math.PI / 180, x = cx + r * Math.cos(t), y = cy - r * Math.sin(t);
  const dx = ccw ? -Math.sin(t) : Math.sin(t), dy = ccw ? -Math.cos(t) : Math.cos(t);
  return head(x + 5 * dx, y + 5 * dy, dx, dy);
}
const small = (x: number, y: number, t: string, anchor = "middle") => `<text class="exf-sm" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;

/** Problem 8.1: infinite wire along x (grey band) with current i; square coil PQRS at distance y, current Q→P→S→R (slide 4.2 p. 55). */
function coil81(): string {
  return svg(320, 240, "Il filo indefinito sta lungo l'asse x, con la corrente i verso destra; sopra, nello stesso piano, la bobina quadrata PQRS: il lato PQ, il più vicino al filo, è a distanza y; la corrente della bobina va da Q a P, sale verso S, va a destra verso R e scende verso Q", `
  <rect class="exf-zone" x="20" y="191" width="270" height="8"/>
  ${arrow(60, 190, 300, 190)}${tx(300, 182, "x", "end")}
  ${arrow(60, 190, 60, 20)}${tx(68, 28, "y")}
  ${arrow(150, 214, 196, 214)}${tx(173, 234, "i", "middle")}
  <path class="exf-wire" d="M130 130H210V50H130Z"/>
  ${head(164, 130, -1, 0)}${head(210, 96, 0, 1)}${head(176, 50, 1, 0)}${head(130, 84, 0, -1)}
  ${tx(122, 148, "P", "end")}${tx(218, 148, "Q")}${tx(218, 48, "R")}${tx(122, 48, "S", "end")}${tx(170, 95, sub("i", "b"), "middle")}
  ${dimL(190, 132, 190, 188, "y", 198, 166)}`);
}

/** Problems 8.2 and 8.3: two wires parallel to x (out of the page) at y = ±a; the second one enters the page when opp (slides 4.2 pp. 61, 64). */
function wires2(opp: boolean): string {
  const O = [160, 140], a = 70;
  return svg(320, 200, opp
    ? "Piano yz con l'asse x uscente dal foglio; i due fili stanno sull'asse y a distanza 2a, simmetrici rispetto all'origine O: nel filo 1, a sinistra, la corrente esce dal foglio, nel filo 2, a destra, entra; l'asse z è verticale"
    : "Piano yz con l'asse x uscente dal foglio; i due fili stanno sull'asse y a distanza 2a, simmetrici rispetto all'origine O, e in tutti e due la corrente esce dal foglio; l'asse z è verticale", `
  ${arrow(20, O[1], 300, O[1])}${tx(300, O[1] + 22, "y", "end")}
  ${arrow(O[0], O[1], O[0], 20)}${tx(O[0] + 10, 30, "z")}
  ${wireOut(O[0] - a, O[1])}${opp ? wireIn(O[0] + a, O[1]) : wireOut(O[0] + a, O[1])}
  ${tx(O[0] - a, O[1] + 28, "1", "middle")}${tx(O[0] + a, O[1] + 28, "2", "middle")}${tx(O[0] - 8, O[1] + 20, "O", "end")}
  ${dim(O[0] - a, O[0] + a, 188, "2a")}`);
}
const wires82 = () => wires2(true), wires83 = () => wires2(false);

/** Problem 8.4: three wires (out of the page) at the vertices of an equilateral triangle of side 2a; P on the z axis, C the centre (slide 4.2 p. 33). */
function triangle84(): string {
  const O = [160, 210], a = 70, h = a * Math.sqrt(3), P = [O[0], O[1] - h], C = [O[0], O[1] - h / 3];
  const u = [0.5, Math.sqrt(3) / 2], n = [Math.sqrt(3) / 2, -0.5]; // direction P → wire 2 and its normal towards the upper right
  return svg(320, 250, "Piano yz con l'asse x uscente dal foglio; due fili sull'asse y, simmetrici rispetto a O, e il terzo filo in P sull'asse z, ai vertici di un triangolo equilatero di lato 2a; in tutti la corrente esce dal foglio; C è il centro del triangolo", `
  ${arrow(20, O[1], 300, O[1])}${tx(300, O[1] + 22, "y", "end")}
  ${arrow(O[0], O[1], O[0], 20)}${tx(O[0] + 10, 30, "z")}
  <circle class="exf-dot" cx="${C[0]}" cy="${f1(C[1])}" r="3"/>${tx(C[0] - 10, C[1] + 5, "C", "end")}
  ${wireOut(O[0] - a, O[1])}${wireOut(O[0] + a, O[1])}${wireOut(P[0], P[1])}
  ${tx(P[0] - 16, P[1] + 5, "P", "end")}${tx(O[0] - 8, O[1] + 20, "O", "end")}
  ${dimL(P[0] + 16 * n[0] + 16 * u[0], P[1] + 16 * n[1] + 16 * u[1], O[0] + a + 16 * n[0] - 16 * u[0], O[1] + 16 * n[1] - 16 * u[1], "2a", 220, 138)}`);
}

/** Problem 8.6: circuits 1 and 2 made of two half circles (radii a, b) with centre O, joined along the y axis; x leaves the page (slide 4.2 p. 12). */
function semis86(): string {
  const y0 = 110, a = 40, b = 60, c1 = 90, c2 = 262;
  const axes = (c: number, x1: number, x2: number, zLow: number) =>
    `${arrow(x1, y0, x2, y0)}${tx(x2, y0 + 22, "y", "end")}${arrow(c, zLow, c, 26)}${tx(c + 8, 34, "z")}<circle class="exf-dot" cx="${c}" cy="${y0}" r="2.6"/>`;
  return svg(340, 180, "Due circuiti nel piano yz, con l'asse x uscente dal foglio. Circuito 1: due semicirconferenze sopra l'asse y, di raggi a e b, unite da tratti sull'asse y; la corrente percorre la grande in senso antiorario e la piccola in senso orario. Circuito 2: la semicirconferenza di raggio b sopra l'asse y e quella di raggio a sotto, tutte e due percorse in senso antiorario", `
  ${axes(c1, 10, 170, y0)}${axes(c2, 182, 336, y0 + a + 20)}
  <path class="exf-wire" d="M${c1 - b} ${y0}H${c1 - a}A${a} ${a} 0 0 1 ${c1 + a} ${y0}H${c1 + b}A${b} ${b} 0 0 0 ${c1 - b} ${y0}Z"/>
  <path class="exf-wire" d="M${c2 - b} ${y0}H${c2 - a}A${a} ${a} 0 0 0 ${c2 + a} ${y0}H${c2 + b}A${b} ${b} 0 0 0 ${c2 - b} ${y0}Z"/>
  ${head(c1 - b + 15, y0, 1, 0)}${head(c1 + a + 15, y0, 1, 0)}${arcHead(c1, y0, b, 120, true)}${arcHead(c1, y0, a, 60, false)}
  ${head(c2 - b + 15, y0, 1, 0)}${head(c2 + a + 15, y0, 1, 0)}${arcHead(c2, y0, b, 120, true)}${arcHead(c2, y0, a, -45, true)}
  ${tx(c1 - 6, y0 + 20, "O", "end")}${tx(c2 - 8, y0 - 8, "O", "end")}
  ${tx(c1 + 48, y0 - 48, "1")}${tx(c2 + 48, y0 - 48, "2")}`);
}

/** Problem 8.7: cross-section of the sheet (width 2a, thickness h, j into the page), y axis through its middle, needle at y0 with m along y; B along x (slide 4.2 p. 42). */
function sheet87(): string {
  const cx = 160, top = 150, a = 110, y0 = 92;
  return svg(320, 196, "Sezione della lamina, larga 2a e spessa h, con la corrente j che entra nel foglio; l'asse y è verticale e passa a metà della lamina, l'asse x lungo la sua faccia superiore; sull'asse y, a distanza y0 dalla lamina, l'ago con il momento m lungo y; il campo B lì punta lungo x", `
  <rect class="exf-zone" x="${cx - a}" y="${top}" width="${2 * a}" height="12"/><rect class="exf-line" x="${cx - a}" y="${top}" width="${2 * a}" height="12"/>
  ${crosses(grid([70, 100, 130, 190, 220, 250], [156]))}${tx(276, 166, "j")}
  ${arrow(cx, top, 304, top)}${tx(304, top - 8, "x", "end")}
  ${arrow(cx, top, cx, 16)}${tx(cx + 8, 26, "y")}
  <circle class="exf-dot" cx="${cx}" cy="${y0}" r="3"/>
  ${vec(cx, y0, cx, y0 - 34)}${tx(cx - 8, y0 - 22, "m", "end")}
  ${arrow(cx + 4, y0, cx + 70, y0)}${tx(cx + 76, y0 + 5, "B")}
  ${dimL(cx - 14, top - 2, cx - 14, y0 + 2, sub("y", "0"), cx - 42, (top + y0) / 2 + 5)}
  ${arrow(36, 128, 36, top - 1)}${arrow(36, 184, 36, top + 13)}${tx(30, 160, "h", "end")}
  ${dim(cx - a, cx + a, 186, "2a")}`);
}

/** Problem 8.8: thin strip of width h in the xy plane, along y, edge on the y axis, current i along y; needle m on the x axis at distance x (slide 4.2 p. 47). */
function strip88(): string {
  const O = [170, 150], ey = [0.6, -0.72], w = 70;
  const at = (dx: number, s: number) => `${f1(O[0] + dx + s * ey[0])} ${f1(O[1] + s * ey[1])}`;
  return svg(320, 232, "Assi x, y, z visti di sbieco: la striscia di larghezza h sta nel piano xy, lungo l'asse y, alla sinistra dell'origine, con il bordo sull'asse y; la corrente i va lungo y; l'ago con il momento m lungo x sta sull'asse x, a distanza x dal bordo", `
  <path class="exf-zone" d="M${at(-w, -70)}L${at(0, -70)}L${at(0, 110)}L${at(-w, 110)}Z"/>
  <path class="exf-line" d="M${at(-w, -70)}L${at(-w, 110)}L${at(0, 110)}M${at(-w, -70)}L${at(0, -70)}"/>
  ${arrow(O[0], O[1], 304, O[1])}${tx(304, O[1] + 20, "x", "end")}
  ${arrow(O[0], O[1], O[0], 16)}${tx(O[0] + 8, 24, "z")}
  ${arrow(O[0], O[1], O[0] + 150 * ey[0], O[1] + 150 * ey[1])}${tx(O[0] + 150 * ey[0] + 6, O[1] + 150 * ey[1] + 4, "y")}
  ${arrow(O[0] - 35 - 30 * ey[0], O[1] - 30 * ey[1], O[0] - 35 + 15 * ey[0], O[1] + 15 * ey[1])}${tx(110, 178, "i", "end")}
  ${vec(205, O[1], 245, O[1])}${tx(225, O[1] - 10, "m", "middle")}
  ${dim(O[0], 205, 172, "x")}
  ${dim(O[0] - w - 70 * ey[0], O[0] - 70 * ey[0], 222, "h")}`);
}

/** Problem 8.10: two cylinders of radius R (i1 out of the page, i2 into it) far apart, and the closed paths C1 (top) and C2 (bottom),
 * both clockwise; the double line joins the two parts of a path (slide 4.2 p. 2). */
function amp810(): string {
  const R = 52, r = 26, xa = 80, xb = 240, y1 = 72, y2 = 208;
  const disc = (x: number, y: number) => `<circle class="exf-zone" cx="${x}" cy="${y}" r="${R}"/><circle class="exf-line" cx="${x}" cy="${y}" r="${R}"/><circle class="exf-line" cx="${x}" cy="${y}" r="${r}"/>`;
  // Radii as on the slide: R/2 up-left (label above the centre), R down-right (label below its line).
  const radii = (x: number, y: number) => `<line class="exf-ink" x1="${x}" y1="${y}" x2="${f1(x - r * Math.cos(Math.PI / 9))}" y2="${f1(y - r * Math.sin(Math.PI / 9))}"/>`
    + `<line class="exf-ink" x1="${x}" y1="${y}" x2="${f1(x + R * Math.cos(0.61))}" y2="${f1(y + R * Math.sin(0.61))}"/>${tx(x, y - 8, "R/2", "middle")}${tx(x + 14, y + 36, "R")}`;
  const link = (x1: number, x2: number, y: number) => `<path class="exf-line" d="M${x1} ${y - 2.5}H${x2}M${x1} ${y + 2.5}H${x2}"/>`;
  const out = (x: number, y: number) => `<circle class="exf-dot" cx="${x}" cy="${y}" r="3"/>`;
  const inn = (x: number, y: number) => `<path class="exf-ink" d="M${x - 4} ${y - 4}l8 8m0 -8l-8 8"/>`;
  return svg(320, 272, "Due cilindri di raggio R visti in sezione, a sinistra con la corrente i1 uscente, a destra con i2 entrante; ogni cilindro ha disegnato anche il cerchio di raggio R/2. In alto il percorso C1: intorno al primo cilindro la metà superiore della corona fra R/2 e R, intorno al secondo il quarto di corona in alto a sinistra. In basso il percorso C2: intorno al primo cilindro tutto il disco tranne il quarto di corona in alto a destra, intorno al secondo il cerchio di raggio R/2. Tutti i tratti sono percorsi in senso orario; una linea doppia unisce le due parti di ogni percorso", `
  ${disc(xa, y1)}${disc(xb, y1)}${disc(xa, y2)}${disc(xb, y2)}
  ${out(xa, y1)}${inn(xb, y1)}${out(xa, y2)}${inn(xb, y2)}
  ${radii(xa, y1)}${radii(xb, y1)}${radii(xa, y2)}${radii(xb, y2)}
  ${link(xa + R, xb - R, y1)}${link(xa + R, xb - r, y2)}
  <path class="exf-wire" d="M${xa - R} ${y1}A${R} ${R} 0 0 1 ${xa + R} ${y1}L${xa + r} ${y1}A${r} ${r} 0 0 0 ${xa - r} ${y1}Z"/>
  <path class="exf-wire" d="M${xb - R} ${y1}A${R} ${R} 0 0 1 ${xb} ${y1 - R}L${xb} ${y1 - r}A${r} ${r} 0 0 0 ${xb - r} ${y1}Z"/>
  <path class="exf-wire" d="M${xa + R} ${y2}A${R} ${R} 0 1 1 ${xa} ${y2 - R}L${xa} ${y2 - r}A${r} ${r} 0 0 1 ${xa + r} ${y2}Z"/>
  <circle class="exf-wire" cx="${xb}" cy="${y2}" r="${r}"/>
  ${arcHead(xa, y1, R, 90, false)}${arcHead(xa, y1, r, 90, true)}${arcHead(xb, y1, R, 135, false)}${arcHead(xb, y1, r, 135, true)}
  ${arcHead(xa, y2, R, -90, false)}${arcHead(xa, y2, r, 45, false)}${arcHead(xb, y2, r, 90, false)}${arcHead(xb, y2, r, -90, false)}
  ${tx(xa + 40, y1 - 44, sub("C", "1"))}${tx(xa + 40, y2 - 44, sub("C", "2"))}
  ${tx(xa, y1 + 19, sub("i", "1"), "middle")}${tx(xb, y1 + 19, sub("i", "2"), "middle")}
  ${tx(xa, y2 + 19, sub("i", "1"), "middle")}${tx(xb + 20, y2 - 24, sub("i", "2"))}
  ${small(xa, 145, "i₁ esce dal foglio")}${small(xb, 145, "i₂ entra nel foglio")}`);
}

/** Problem 8.11: hollow cylinder (radii a, b) in cross-section, current out of the page in the conductor, r axis (slide 4.2 p. 4). */
function hollow811(): string {
  const cx = 130, cy = 112, a = 30, b = 84;
  const circ = (r: number) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;
  const pts = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map(d => [cx + 57 * Math.cos(d * Math.PI / 180), cy - 57 * Math.sin(d * Math.PI / 180)]);
  return svg(300, 210, "Sezione del conduttore cilindrico cavo: la corona fra il raggio interno a e quello esterno b porta la corrente, che esce dal foglio; dentro c'è la cavità vuota; l'asse r parte dal centro verso destra", `
  <path class="exf-zone" fill-rule="evenodd" d="${circ(b)}${circ(a)}"/><path class="exf-line" d="${circ(b)}${circ(a)}"/>
  ${dots(pts)}
  <circle class="exf-dot" cx="${cx}" cy="${cy}" r="2.5"/>
  ${arrow(cx, cy, 284, cy)}${tx(284, cy + 22, "r", "end")}
  <line class="exf-ink" x1="${cx}" y1="${cy}" x2="${f1(cx - a * Math.SQRT1_2)}" y2="${f1(cy - a * Math.SQRT1_2)}"/>${tx(cx - 26, cy, "a")}
  <line class="exf-ink" x1="${cx}" y1="${cy}" x2="${f1(cx - b * Math.SQRT1_2)}" y2="${f1(cy + b * Math.SQRT1_2)}"/>${tx(66, 196, "b")}`);
}

/** Problem 8.12: conductor of radius a with a cavity of radius b whose axis is at distance d along x; current out of the page (slide 4.2 p. 6). */
function cavity812(): string {
  const cx = 140, cy = 120, a = 88, b = 13, d = 44;
  return svg(320, 220, "Sezione del conduttore di raggio a, con la corrente che esce dal foglio; dentro, la cavità di raggio b, con l'asse sull'asse x a distanza d dal centro; l'asse y passa per il centro del conduttore", `
  <circle class="exf-zone" cx="${cx}" cy="${cy}" r="${a}"/><circle class="exf-line" cx="${cx}" cy="${cy}" r="${a}"/>
  <circle class="exf-neg" cx="${cx + d}" cy="${cy}" r="${b}"/>
  ${arrow(cx, cy, 300, cy)}${tx(300, cy + 20, "x", "end")}
  ${arrow(cx, cy, cx, 14)}${tx(cx + 8, 22, "y")}
  <circle class="exf-dot" cx="${cx}" cy="${cy}" r="3"/><circle class="exf-dot" cx="${cx + d}" cy="${cy}" r="2"/>
  <line class="exf-ink" x1="${cx}" y1="${cy}" x2="${f1(cx - a * 0.866)}" y2="${f1(cy - a * 0.5)}"/>${tx(96, 82, "a")}
  <line class="exf-ink" x1="${cx + d}" y1="${cy}" x2="${f1(cx + d + b * 0.707)}" y2="${f1(cy - b * 0.707)}"/>${tx(cx + d + 12, 104, "b")}
  ${dim(cx, cx + d, 148, "d")}`);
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
  "e42-8.1": { svg: coil81, cap: "Il filo indefinito, lungo x, con la corrente i; la bobina PQRS nel suo piano, con il lato PQ a distanza y; la corrente della bobina va da Q a P, a S, a R. Ridisegnata da slide 4.2 p. 55." },
  "e42-8.2": { svg: wires82, cap: "I due fili, a distanza 2a, paralleli all'asse x che esce dal foglio: nel filo 1 la corrente esce, nel filo 2 entra. Il magnete parte da O lungo l'asse z. Ridisegnata da slide 4.2 p. 61." },
  "e42-8.3": { svg: wires83, cap: "I due fili, a distanza 2a, paralleli all'asse x che esce dal foglio; in tutti e due la corrente esce dal foglio. Ridisegnata da slide 4.2 p. 64." },
  "e42-8.4": { svg: triangle84, cap: "I tre fili ai vertici del triangolo equilatero di lato 2a, con la corrente uscente dal foglio (lungo x); P è il vertice sull'asse z, C il centro. Ridisegnata da slide 4.2 p. 33." },
  "e42-8.6": { svg: semis86, cap: "I circuiti 1 e 2: semicirconferenze di raggi a e b con centro O, unite da tratti sull'asse y; le frecce danno il verso della corrente; l'asse x esce dal foglio. Ridisegnata da slide 4.2 p. 12." },
  "e42-8.7": { svg: sheet87, cap: "La sezione della lamina, larga 2a e spessa h, con j entrante nel foglio; l'ago sta sull'asse y a distanza y₀, con m lungo y; il campo lì punta lungo x. Ridisegnata da slide 4.2 p. 42." },
  "e42-8.8": { svg: strip88, cap: "La striscia di larghezza h nel piano xy, con il bordo sull'asse y e la corrente i lungo y; l'ago con m lungo x sta sull'asse x a distanza x dal bordo. Ridisegnata da slide 4.2 p. 47." },
  "e42-8.10": { svg: amp810, cap: "I due cilindri (raggi R e R/2 disegnati) con i₁ uscente e i₂ entrante; in alto il percorso C₁, in basso C₂, tutti e due in senso orario; la linea doppia unisce le due parti di ogni percorso. Ridisegnata da slide 4.2 p. 2." },
  "e42-8.11": { svg: hollow811, cap: "La sezione del conduttore cavo: la corrente, uscente dal foglio, passa nella corona fra a e b; r è la distanza dall'asse. Ridisegnata da slide 4.2 p. 4." },
  "e42-8.12": { svg: cavity812, cap: "La sezione del conduttore di raggio a, con la corrente uscente dal foglio, e la cavità di raggio b con l'asse a distanza d lungo x. Ridisegnata da slide 4.2 p. 6." },
};
