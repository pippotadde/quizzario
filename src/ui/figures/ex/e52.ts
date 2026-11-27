// Figures of deck 5.2 (Elettrodinamica), redrawn from the slides. Same rules as e32.ts: colours are CSS classes
// (.exf-*), labels are plain text with Unicode symbols. Field marks: × enters the page, • leaves it (.exf-fx, .exf-fd).
import { arrow, dim, head, svg, tx } from "./e32";

const f1 = (v: number) => v.toFixed(1);
/** Subscript after a letter (tspan shifted down), as in e42. */
const sub = (b: string, s: string) => `${b}<tspan dy="4" font-size="11">${s}</tspan>`;
/** A field that enters the page: small cross at each point. */
const crosses = (pts: number[][]) => pts.map(([x, y]) => `<path class="exf-fx" d="M${x - 4} ${y - 4}l8 8m0 -8l-8 8"/>`).join("");
/** A field that leaves the page: small dot at each point. */
const dots = (pts: number[][]) => pts.map(([x, y]) => `<circle class="exf-fd" cx="${x}" cy="${y}" r="2.6"/>`).join("");
const grid = (xs: number[], ys: number[]) => ys.flatMap(y => xs.map(x => [x, y]));
/** A conductor drawn thick in the accent colour. */
const wire = (x1: number, y1: number, x2: number, y2: number) => `<line class="exf-wire" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`;
const line = (x1: number, y1: number, x2: number, y2: number) => `<line class="exf-ink" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}"/>`;
/** Double-headed dimension along any direction, label at (lx, ly). */
const dimL = (x1: number, y1: number, x2: number, y2: number, t: string, lx: number, ly: number, anchor = "start") =>
  `${line(x1, y1, x2, y2)}${head(x1, y1, x1 - x2, y1 - y2)}${head(x2, y2, x2 - x1, y2 - y1)}${tx(lx, ly, t, anchor)}`;
/** Resistor zigzag from (x1, y) to (x2, y) with six teeth in the middle 60 px. */
function resistorH(x1: number, x2: number, y: number): string {
  const m = (x1 + x2) / 2, a = m - 30;
  const teeth = [0, 1, 2, 3, 4, 5].map(k => `L${a + 5 + 10 * k} ${y + (k % 2 ? 6 : -6)}`).join("");
  return `<path class="exf-line" d="M${x1} ${y}H${a}${teeth}L${a + 60} ${y}H${x2}"/>`;
}
function resistorV(x: number, y1: number, y2: number): string {
  const m = (y1 + y2) / 2, a = m - 30;
  const teeth = [0, 1, 2, 3, 4, 5].map(k => `L${x + (k % 2 ? 6 : -6)} ${a + 5 + 10 * k}`).join("");
  return `<path class="exf-line" d="M${x} ${y1}V${a}${teeth}L${x} ${a + 60}V${y2}"/>`;
}

/** Problem 10.1: infinite wire with current i up; case 1 the rod b parallel to the wire at distance r moves away with v;
 * case 2 the rod perpendicular to the wire, near end at r, moves with v parallel to i (slide 5.2 pp. 2 and 4). */
function rods101(): string {
  const w1 = 44, w2 = 196;
  const wireUp = (x: number) => `${line(x, 22, x, 222)}${wire(x, 150, x, 112)}${head(x, 104, 0, -1)}${tx(x - 8, 136, "i", "end")}`;
  return svg(320, 232, "Due casi affiancati. In tutti e due un filo verticale porta la corrente i verso l'alto; a sinistra del filo B esce dal foglio, a destra entra. Caso 1: la sbarretta lunga b è parallela al filo a distanza r e si allontana con velocità v. Caso 2: la sbarretta è perpendicolare al filo, l'estremo vicino a distanza r, e si muove con velocità v verso l'alto", `
  <text class="exf-sm" x="${w1 + 52}" y="16" text-anchor="middle">caso 1</text><text class="exf-sm" x="${w2 + 64}" y="16" text-anchor="middle">caso 2</text>
  ${wireUp(w1)}${dots([[w1 - 22, 52]])}${tx(w1 - 22, 40, "B", "middle")}
  ${crosses(grid([78, 132], [44, 212]))}${tx(105, 49, "B", "middle")}
  ${wire(104, 84, 104, 160)}${tx(96, 127, "b", "end")}
  ${arrow(112, 122, 150, 122)}${tx(140, 112, "v", "middle")}
  ${dim(w1, 104, 186, "r")}
  ${wireUp(w2)}${dots([[w2 - 22, 52]])}${tx(w2 - 22, 40, "B", "middle")}
  ${crosses(grid([238, 292], [44, 212]))}${tx(265, 49, "B", "middle")}
  ${wire(232, 140, 300, 140)}
  ${arrow(266, 132, 266, 86)}${tx(276, 100, "v")}
  ${dim(w2, 232, 166, "r")}${dim(232, 300, 190, "b")}`);
}

/** Square loop entering the region x ≥ 0 (crosses, B entering); extra = what each problem adds (slide 5.2 pp. 6 and 13). */
function loopField(label: string, extra: string): string {
  const ox = 140, oy = 196;
  return svg(320, 236, label, `
  ${crosses(grid([206, 256], [40, 92, 144]))}${crosses([[206, 220], [256, 220]])}${tx(170, 44, "B")}
  ${arrow(ox, oy, 304, oy)}${tx(306, oy + 22, "x", "end")}
  ${arrow(ox, oy, ox, 18)}${tx(ox + 8, 26, "y")}
  <rect class="exf-wire" x="70" y="66" width="110" height="110"/>${tx(60, 126, "b", "end")}
  ${extra}`);
}
/** Problem 10.2: the loop moves with v along x (slide 5.2 p. 6). */
const loop102 = () => loopField("Assi x e y; per x positivo il campo B entra nel foglio. La spira quadrata di lato b, a cavallo dell'asse y, entra nel campo muovendosi con velocità v lungo x",
  `${arrow(64, 40, 112, 40)}${tx(52, 45, "v", "end")}`);
/** Problem 10.4: the same loop, B = αx; E on the front side (up) and the force F (opposite to the motion) as on slide 5.2 p. 13. */
const loop104 = () => loopField("Assi x e y; per x positivo il campo B, entrante nel foglio, vale αx. La spira quadrata di lato b entra nel campo lungo x; accanto al lato anteriore il campo elettromotore E verso l'alto e la forza F verso sinistra, contraria al moto",
  `${arrow(192, 140, 192, 96)}${tx(200, 124, "E")}${arrow(240, 170, 200, 170)}${tx(222, 162, "F", "middle")}`);

/** Problem 10.6: incline seen obliquely; rails at distance b rising at α, the bar across them, generator at the low end,
 * B vertical (slide 5.2 p. 16). */
function incline106(): string {
  const A = [26, 96], S = [0.906, 0.423], D = [0.72, -0.5], L = 196, W = 112;
  const at = (s: number, w: number) => [A[0] + S[0] * s + D[0] * w, A[1] + S[1] * s + D[1] * w];
  const [lf, lb, hb] = [at(L, 0), at(L, W), at(0, W)], ground = lf[1];
  const [bf, bb] = [at(36, 0), at(36, W)], [df, db] = [at(92, 0), at(92, W)];
  const g = [(lf[0] + lb[0]) / 2 + 14, (lf[1] + lb[1]) / 2 + 12], gr = 15;
  const p = (q: number[]) => `${f1(q[0])} ${f1(q[1])}`;
  return svg(320, 214, "Piano inclinato visto di sbieco: le due guide, a distanza b, salgono verso sinistra con l'angolo α sull'orizzontale; la sbarra è appoggiata di traverso sulle guide; in basso a destra le guide sono collegate al generatore ℰ; il campo B è verticale verso l'alto", `
  <path class="exf-zone" d="M${p(A)}L${p(lf)}L${p(lb)}L${p(hb)}Z"/>
  <path class="exf-zone" d="M${p(A)}L${p(lf)}L${A[0]} ${f1(ground)}Z"/>
  ${line(10, ground, lf[0] + 6, ground)}${line(A[0], A[1], A[0], ground)}
  <path class="exf-line" stroke-width="3" d="M${p(A)}L${p(lf)}M${p(hb)}L${p(lb)}"/>${line(A[0], A[1], hb[0], hb[1])}${line(lf[0], lf[1], lb[0], lb[1])}
  ${wire(bf[0], bf[1], bb[0], bb[1])}
  ${dimL(df[0], df[1], db[0], db[1], "b", (df[0] + db[0]) / 2 + 8, (df[1] + db[1]) / 2 + 16)}
  ${line(lf[0], lf[1], g[0] - 11, g[1] + 5)}${line(lb[0], lb[1], g[0] + 4, g[1] - gr)}
  <circle class="exf-neg" cx="${f1(g[0])}" cy="${f1(g[1])}" r="${gr}"/>${tx(g[0], g[1] + 5, "ℰ", "middle")}
  <path class="exf-line" d="M${p([lf[0] - 34, ground])}A34 34 0 0 1 ${p([lf[0] - 34 * S[0], ground - 34 * S[1]])}"/>${tx(lf[0] - 46, ground - 4, "α", "end")}
  ${arrow(300, 104, 300, 24)}${tx(292, 34, "B", "end")}`);
}

/** Problem 10.7: two vertical rails closed at the top by R, the rod falls with v, B entering (slide 5.2 p. 21). */
function rails107(): string {
  const xl = 110, xr = 210, yb = 150;
  return svg(320, 270, "Due guide verticali a distanza b, chiuse in alto dal resistore R; la sbarretta orizzontale scende lungo le guide con velocità v verso il basso; il campo B entra nel foglio", `
  <rect class="exf-zone" x="${xl - 6}" y="40" width="12" height="222"/><rect class="exf-zone" x="${xr - 6}" y="40" width="12" height="222"/>
  ${resistorH(xl, xr, 26)}${line(xl, 26, xl, 40)}${line(xr, 26, xr, 40)}${tx(160, 18, "R", "middle")}
  ${crosses(grid([70, 250], [66, 120, 180, 236]))}${crosses(grid([136, 184], [66, 236]))}${tx(160, 72, "B", "middle")}
  ${dim(xl + 6, xr - 6, 112, "b")}
  ${wire(xl - 8, yb, xr + 8, yb)}
  ${arrow(160, 158, 160, 206)}${tx(170, 198, "v")}`);
}

/** Problem 10.9: metal disc of radius a, B leaving the page, ω counter-clockwise; sliding contacts at the centre and at
 * the edge close the circuit on R (slide 5.2 p. 29). */
function disc109(): string {
  const cx = 200, cy = 118, R = 76, ra = -20 * Math.PI / 180, wr = 92;
  const ax = cx + R * Math.cos(ra), ay = cy + R * Math.sin(ra);
  const pw = (a: number) => [cx + wr * Math.cos(a * Math.PI / 180), cy + wr * Math.sin(a * Math.PI / 180)];
  const [w0, w1] = [pw(-8), pw(-98)];
  return svg(320, 232, "Disco metallico di raggio a con il campo B uscente dal foglio, che gira con velocità angolare ω in verso antiorario; un filo parte dal centro, passa per il resistore R a sinistra e torna al contatto strisciante sul bordo in basso", `
  <circle class="exf-zone" cx="${cx}" cy="${cy}" r="${R}"/>
  ${dots([[176, 84], [228, 80], [176, 156], [228, 156]])}
  ${line(cx, cy, ax, ay)}<circle class="exf-dot" cx="${cx}" cy="${cy}" r="3"/>${tx(240, 124, "a")}
  <path class="exf-line" d="M${cx} ${cy}C${cx - 30} ${cy + 16} ${cx - 50} ${cy - 22} ${cx - 80} ${cy - 6}S80 ${cy - 18} 50 ${cy - 10}V116"/>
  ${resistorV(50, 116, 186)}${tx(38, 156, "R", "end")}
  <path class="exf-line" d="M50 186V214H${cx}V${cy + R + 6}"/><circle class="exf-dot" cx="${cx}" cy="${cy + R + 4}" r="3"/>
  <path class="exf-line" d="M${f1(w0[0])} ${f1(w0[1])}A${wr} ${wr} 0 0 0 ${f1(w1[0])} ${f1(w1[1])}"/>${head(w1[0] - 2, w1[1] + 0.2, -1, 0.17)}
  ${tx(270, 30, "ω")}${tx(290, 132, "B")}`);
}

/** Problem 10.13: two semicircles of radius a in perpendicular planes, rotating about their common diameter (axis with ω);
 * B perpendicular to the axis (slide 5.2 p. 44). */
function halves1013(): string {
  const O = [160, 148], u = [0.894, -0.447], a = 72;
  const P1 = [O[0] - a * u[0], O[1] - a * u[1]], P2 = [O[0] + a * u[0], O[1] + a * u[1]];
  return svg(320, 232, "Due semicirconferenze di raggio a con lo stesso diametro, in due piani perpendicolari: una sta sopra l'asse, l'altra davanti, sotto l'asse; l'asse di rotazione è inclinato e porta la freccia ω; il campo B arriva dall'alto a sinistra, perpendicolare all'asse", `
  ${arrow(26, 216, 300, 79)}${tx(300, 100, "ω", "end")}
  <path class="exf-body" d="M${f1(P1[0])} ${f1(P1[1])}C${f1(P1[0] - 20)} ${f1(P1[1] - 70)} ${O[0] - 34} ${O[1] - a} ${O[0]} ${O[1] - a}C${O[0] + 46} ${O[1] - a} ${f1(P2[0] + 12)} ${f1(P2[1] - 34)} ${f1(P2[0])} ${f1(P2[1])}"/>
  <path class="exf-zone" d="M${f1(P1[0])} ${f1(P1[1])}C${f1(P1[0] + 20)} ${f1(P1[1] + 42)} ${f1(P2[0] - 10)} ${f1(P2[1] + 104)} ${f1(P2[0])} ${f1(P2[1])}Z"/>
  <path class="exf-line" d="M${f1(P1[0])} ${f1(P1[1])}C${f1(P1[0] + 20)} ${f1(P1[1] + 42)} ${f1(P2[0] - 10)} ${f1(P2[1] + 104)} ${f1(P2[0])} ${f1(P2[1])}"/>
  ${line(O[0], O[1], O[0], O[1] - a)}${tx(O[0] - 8, O[1] - 30, "a", "end")}
  ${line(O[0], O[1], 180.5, 195.5)}${tx(178, 178, "a")}
  <circle class="exf-dot" cx="${O[0]}" cy="${O[1]}" r="2.5"/>
  ${arrow(34, 24, 84, 62)}${tx(48, 22, "B")}`);
}

/** Problem 10.15: large coil 1 (radius R) on a meter; small coil 2 with current i moving along the common axis x (slide 5.2 p. 49). */
function coils1015(): string {
  const c1 = [96, 100], k = [0.84, 0.54], c2 = [c1[0] + 132 * k[0], c1[1] + 132 * k[1]];
  return svg(320, 250, "Bobina 1 grande, vista di sbieco, con il raggio R e i fili che vanno al misuratore in basso; dal suo centro parte l'asse x, inclinato verso il basso a destra; sull'asse c'è la bobina 2, piccola, percorsa dalla corrente i", `
  <ellipse class="exf-edge" cx="${c1[0]}" cy="${c1[1]}" rx="34" ry="78"/>
  ${line(c1[0], c1[1], 66, 132)}${tx(86, 128, "R")}
  ${line(c1[0] - 5, 177, c1[0] - 5, 202)}${line(c1[0] + 5, 177, c1[0] + 5, 202)}
  <circle class="exf-neg" cx="${c1[0]}" cy="216" r="14"/>${arrow(c1[0] - 5, 225, c1[0] + 5, 207)}
  ${arrow(c1[0], c1[1], 300, 231)}${tx(304, 248, "x", "end")}
  <ellipse class="exf-edge" cx="${f1(c2[0])}" cy="${f1(c2[1])}" rx="9" ry="15"/>
  ${line(c2[0], c2[1] + 15, c2[0], c2[1] + 30)}${arrow(c2[0] - 12, c2[1] + 48, c2[0] - 12, c2[1] + 24)}${tx(c2[0] - 20, c2[1] + 46, "i", "end")}
  ${tx(54, 32, "1", "end")}${tx(c2[0] + 18, c2[1] - 14, "2")}`);
}

/** Problem 10.16: oblique infinite wire with i(t); rectangular loop in its plane, near side parallel at distance r (slide 5.2 p. 25). */
function loop1016(): string {
  const w0 = [24, 226], w = [0.723, -0.69], ad = [0.96, 0.28];
  const at = (s: number) => [w0[0] + w[0] * s, w0[1] + w[1] * s];
  const W0 = at(84), Q1 = [W0[0] + 40 * ad[0], W0[1] + 40 * ad[1]];
  const Q2 = [Q1[0] + 124 * w[0], Q1[1] + 124 * w[1]], Q4 = [Q1[0] + 62 * ad[0], Q1[1] + 62 * ad[1]];
  const Q3 = [Q4[0] + 124 * w[0], Q4[1] + 124 * w[1]];
  const [i1, i2] = [at(196), at(236)], end = at(306);
  const p = (q: number[]) => `${f1(q[0])} ${f1(q[1])}`;
  return svg(320, 240, "Filo rettilineo inclinato con la corrente i(t) verso l'alto a destra; nel suo piano, a destra, la spira rettangolare con i lati b paralleli al filo e i lati a che se ne allontanano; il lato vicino dista r dal filo", `
  ${line(w0[0], w0[1], end[0], end[1])}${wire(i1[0], i1[1], i2[0], i2[1])}${head(i2[0] + 6 * w[0], i2[1] + 6 * w[1], w[0], w[1])}
  ${tx(i1[0] - 8, i1[1] - 8, "i(t)", "end")}
  <path class="exf-line" d="M${p(Q1)}L${p(Q2)}L${p(Q3)}L${p(Q4)}Z"/>
  ${dimL(W0[0] + 2, W0[1], Q1[0] - 2, Q1[1], "r", (W0[0] + Q1[0]) / 2 - 6, W0[1] + 26, "middle")}
  ${tx((Q1[0] + Q4[0]) / 2, (Q1[1] + Q4[1]) / 2 + 22, "a", "middle")}
  ${tx((Q3[0] + Q4[0]) / 2 + 14 * ad[0], (Q3[1] + Q4[1]) / 2 + 14 * ad[1] + 5, "b")}`);
}

/** Problem 10.21: cylindrical region of radius R seen from above, B (crosses) at t = 0⁺; r1 inside, r2 outside (slide 5.2 p. 35). */
function region1021(): string {
  const cx = 140, cy = 116, R = 90;
  const pt = (deg: number, l: number) => [cx + l * Math.cos(deg * Math.PI / 180), cy + l * Math.sin(deg * Math.PI / 180)];
  const [pR, p1, p2] = [pt(155, R), pt(-12, 62), pt(28, 150)];
  return svg(320, 232, "Regione circolare di raggio R vista dall'alto, con il campo B entrante nel foglio a t = 0⁺; dal centro partono il raggio R, la distanza r1 di un punto interno e la distanza r2 di un punto esterno", `
  <circle class="exf-zone" cx="${cx}" cy="${cy}" r="${R}"/>
  ${crosses([[104, 70], [180, 64], [100, 170], [176, 176]])}${tx(206, 52, "B")}
  ${line(cx, cy, pR[0], pR[1])}${tx(98, 128, "R", "middle")}
  ${arrow(cx, cy, p1[0], p1[1])}${tx(p1[0] - 10, p1[1] - 10, sub("r", "1"), "middle")}
  ${arrow(cx, cy, p2[0], p2[1])}${tx(p2[0] - 8, p2[1] + 20, sub("r", "2"), "middle")}
  <circle class="exf-dot" cx="${cx}" cy="${cy}" r="3"/>`);
}

/** Problem 10.23: generator ℰ feeding a parallel-plate capacitor with circular plates at distance d (slide 5.2 p. 54). */
function capacitor1023(): string {
  const gx = 60, gy = 120, top = 96, bot = 144;
  return svg(320, 224, "Il generatore ℰ di tensione alternata, a sinistra, è collegato con due fili alle armature del condensatore, a destra, che distano d; R è segnato vicino all'armatura in basso", `
  <circle class="exf-neg" cx="${gx}" cy="${gy}" r="18"/><path class="exf-line" d="M${gx - 10} ${gy}q5 -9 10 0t10 0"/>${tx(gx - 26, gy + 5, "ℰ", "end")}
  <path class="exf-line" d="M${gx} ${gy - 18}V40H210V${top}"/><path class="exf-line" d="M${gx} ${gy + 18}V200H210V${bot}"/>
  <line class="exf-ink" stroke-width="3" x1="160" y1="${top}" x2="262" y2="${top}"/><line class="exf-ink" stroke-width="3" x1="160" y1="${bot}" x2="262" y2="${bot}"/>
  ${tx(224, 172, "R")}
  ${arrow(288, 56, 288, top - 3)}${arrow(288, 184, 288, bot + 3)}${tx(296, 125, "d")}`);
}

export const FIGS_E52: Record<string, { svg: () => string; cap: string }> = {
  "e52-10.1": { svg: rods101, cap: "Caso 1, a sinistra: la sbarretta lunga b, parallela al filo a distanza r, si allontana con velocità v. Caso 2, a destra: la sbarretta è perpendicolare al filo, con l'estremo vicino a distanza r, e si muove con v parallela alla corrente i. Il campo B del filo esce dal foglio a sinistra ed entra a destra. Ridisegnata da slide 5.2 pp. 2 e 4." },
  "e52-10.2": { svg: loop102, cap: "La spira quadrata di lato b entra con velocità v nella regione x ≥ 0, dove il campo B entra nel foglio. Ridisegnata da slide 5.2 p. 6." },
  "e52-10.4": { svg: loop104, cap: "La spira quadrata di lato b entra nella regione x ≥ 0, dove il campo B, entrante nel foglio, vale αx; E è il campo elettromotore sul lato anteriore, F la forza sulla spira. Ridisegnata da slide 5.2 p. 13." },
  "e52-10.6": { svg: incline106, cap: "Le due guide, a distanza b, salgono con l'angolo α sull'orizzontale e portano la sbarra di traverso; in basso sono collegate al generatore ℰ; il campo B è verticale. Ridisegnata da slide 5.2 p. 16." },
  "e52-10.7": { svg: rails107, cap: "Le due guide verticali, a distanza b, sono chiuse in alto dal resistore R; la sbarretta scende con velocità v; il campo B entra nel foglio. Ridisegnata da slide 5.2 p. 21." },
  "e52-10.9": { svg: disc109, cap: "Il disco di raggio a gira con velocità angolare ω in verso antiorario; il campo B esce dal foglio; i contatti al centro e al bordo chiudono il circuito sul resistore R. Ridisegnata da slide 5.2 p. 29." },
  "e52-10.13": { svg: halves1013, cap: "I due semicerchi di raggio a stanno in piani perpendicolari e ruotano attorno al diametro comune, l'asse con ω; il campo B è perpendicolare all'asse. Ridisegnata da slide 5.2 p. 44." },
  "e52-10.15": { svg: coils1015, cap: "La bobina 1, di raggio R, è collegata al misuratore; la bobina 2, piccola e percorsa dalla corrente i, si muove lungo l'asse x comune. Ridisegnata da slide 5.2 p. 49." },
  "e52-10.16": { svg: loop1016, cap: "Il filo con la corrente i(t) e, nel suo piano, la spira rettangolare: i lati b sono paralleli al filo, i lati a perpendicolari, e il lato vicino è a distanza r. Ridisegnata da slide 5.2 p. 25." },
  "e52-10.21": { svg: region1021, cap: "La regione cilindrica di raggio R vista dall'alto; le × sono il campo B a t = 0⁺, quando entra nel foglio; r₁ cade dentro la regione, r₂ fuori. Ridisegnata da slide 5.2 p. 35." },
  "e52-10.23": { svg: capacitor1023, cap: "Il generatore ℰ alimenta il condensatore ad armature circolari, a distanza d. Nella figura delle slide R è segnato vicino all'armatura: la soluzione lo usa come raggio delle armature. Ridisegnata da slide 5.2 p. 54." },
};
