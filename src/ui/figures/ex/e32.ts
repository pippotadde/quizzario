// Figures of deck 3.2 (Elettrostatica), redrawn from the slides. Colours are CSS classes (.exf-*) that use the
// theme tokens, so light and dark both work; labels are plain text with Unicode symbols (no LaTeX in SVG).

const plus = (x: number, y: number, s = 5) => `<path class="exf-pos" d="M${x - s} ${y}h${2 * s}M${x} ${y - s}v${2 * s}"/>`;
/** A positive point charge: small disc with a plus. */
const charge = (x: number, y: number) => `<circle class="exf-body" cx="${x}" cy="${y}" r="11"/>${plus(x, y)}`;
/** Arrow head at (x, y) pointing in direction (dx, dy). */
function head(x: number, y: number, dx: number, dy: number): string {
  const l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, b = 10, w = 5;
  const p = (a: number, c: number) => `${(a).toFixed(1)} ${(c).toFixed(1)}`;
  return `<path class="exf-head" d="M${p(x, y)}L${p(x - b * ux - w * uy, y - b * uy + w * ux)}L${p(x - b * ux + w * uy, y - b * uy - w * ux)}Z"/>`;
}
const arrow = (x1: number, y1: number, x2: number, y2: number) => `<line class="exf-ink" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>${head(x2, y2, x2 - x1, y2 - y1)}`;
/** Double-headed dimension line with a label above its middle. */
const dim = (x1: number, x2: number, y: number, t: string) =>
  `<line class="exf-ink" x1="${x1 + 2}" y1="${y}" x2="${x2 - 2}" y2="${y}"/>${head(x1, y, -1, 0)}${head(x2, y, 1, 0)}<text class="exf-tx" x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle">${t}</text>`;
const tx = (x: number, y: number, t: string, anchor = "start") => `<text class="exf-tx" x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
const svg = (w: number, h: number, label: string, body: string) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${body}</svg>`;
// shared with the other decks' figures
export { plus, head, arrow, dim, tx, svg };

/** Problem 1.2: four equal positive charges on a square of side 2a in the yz plane, x axis out of the page (slide 3.2 p. 17). */
function square12(): string {
  const L = 70, R = 230, T = 50, B = 210, cx = 150, cy = 130;
  return svg(320, 250, "Quadrato di lato 2a nel piano yz con quattro cariche positive numerate da 1 a 4; l'asse x esce dal foglio nel centro O", `
  <rect class="exf-line" x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>
  ${arrow(cx, cy, 300, cy)}${tx(304, cy + 5, "y", "end")}
  ${arrow(cx, cy, cx, 14)}${tx(cx + 8, 22, "z")}
  <circle class="exf-line" cx="${cx}" cy="${cy}" r="7"/><circle class="exf-dot" cx="${cx}" cy="${cy}" r="2.5"/>
  ${tx(cx - 12, cy + 22, "O", "end")}${tx(cx + 12, cy + 22, "x (esce dal foglio)")}
  ${charge(R, T)}${charge(L, T)}${charge(L, B)}${charge(R, B)}
  ${tx(R + 16, T - 6, "1  (a, a)")}${tx(L - 16, T - 6, "2", "end")}${tx(L - 16, B + 18, "3", "end")}${tx(R + 16, B + 18, "4")}
  ${dim(L, R, B + 30, "2a")}`);
}

/** Problem 1.3: four equal charges on a square of side a; one moves from the corner P1 to P2, middle of the opposite side (slide 3.2 p. 26). */
function square13(): string {
  const L = 90, R = 230, T = 40, B = 180;
  return svg(320, 230, "Quadrato di lato a con quattro cariche uguali; la carica nel vertice P1 in basso a sinistra va nel punto P2, a metà del lato destro", `
  <rect class="exf-line" x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>
  <path class="exf-line exf-dash" d="M${L + 10} ${B - 6}C${L + 70} ${B - 12} ${L + 90} ${(T + B) / 2 + 10} ${R - 4} ${(T + B) / 2}"/>
  ${head(R - 4, (T + B) / 2, 1, -0.15)}
  ${charge(L, T)}${charge(R, T)}${charge(L, B)}${charge(R, B)}
  <circle class="exf-dot" cx="${R}" cy="${(T + B) / 2}" r="4"/>
  ${tx(R + 12, (T + B) / 2 + 5, "P₂")}${tx(L - 4, B + 30, "P₁", "end")}${tx(L - 16, (T + B) / 2 + 5, "a", "end")}`);
}

/** Problem 1.8: charged ring of radius R, particle q0 on the axis at distance x0 from the centre (slide 3.2 p. 28). */
function ring18(): string {
  const cx = 110, cy = 120, rx = 34, ry = 92;
  const pts = [0, 40, 80, 120, 160, 200, 240, 280, 320].map(a => plus(cx + rx * Math.cos(a * Math.PI / 180), cy + ry * Math.sin(a * Math.PI / 180), 4)).join("");
  return svg(320, 240, "Anello carico di raggio R visto di sbieco, asse x orizzontale; la particella q0, negativa, sta sull'asse a distanza x0 dal centro", `
  <ellipse class="exf-edge" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>${pts}
  ${arrow(cx, cy, 300, cy)}${tx(304, cy + 22, "x", "end")}
  <line class="exf-ink" x1="${cx}" y1="${cy}" x2="${cx - 22}" y2="${cy - 70}"/>${tx(cx - 4, cy - 44, "R")}
  <circle class="exf-dot" cx="${cx}" cy="${cy}" r="3"/>${tx(cx - 10, cy + 20, "O", "end")}
  <circle class="exf-neg" cx="196" cy="${cy}" r="10"/><path class="exf-ink" stroke-width="2" d="M190 ${cy}h12"/>${tx(196, cy - 16, "q₀", "middle")}
  ${dim(cx, 196, cy + 46, "x₀")}`);
}

/** Problem 2.1: uniformly charged flat annulus, radii R1 and R2, point P on the axis (slide 3.2 p. 2). */
function annulus21(): string {
  const cx = 100, cy = 120, rx2 = 46, ry2 = 100, rx1 = 30, ry1 = 66;
  const pl = [20, 70, 110, 160, 200, 250, 290, 340].map(a => {
    const t = a * Math.PI / 180, k = 0.5 * (rx1 + rx2) / rx2;
    return plus(cx + rx2 * k * Math.cos(t), cy + ((ry1 + ry2) / 2) * Math.sin(t), 4);
  }).join("");
  return svg(320, 240, "Corona circolare piana carica con raggio interno R1 e raggio esterno R2; l'asse x passa per il centro O e per il punto P", `
  <path class="exf-body" fill-rule="evenodd" d="M${cx - rx2} ${cy}a${rx2} ${ry2} 0 1 0 ${2 * rx2} 0a${rx2} ${ry2} 0 1 0 ${-2 * rx2} 0ZM${cx - rx1} ${cy}a${rx1} ${ry1} 0 1 0 ${2 * rx1} 0a${rx1} ${ry1} 0 1 0 ${-2 * rx1} 0Z"/>${pl}
  ${arrow(cx, cy, 300, cy)}${tx(304, cy + 22, "x", "end")}
  ${arrow(cx, cy, cx - 16, cy - 62)}${tx(cx - 32, cy - 42, "R₁", "end")}
  ${arrow(cx, cy, cx + 14, cy - 96)}${tx(cx + 20, cy - 92, "R₂")}
  <circle class="exf-dot" cx="${cx}" cy="${cy}" r="3"/>${tx(cx - 6, cy + 20, "O", "end")}
  <circle class="exf-dot" cx="230" cy="${cy}" r="4"/>${tx(230, cy - 12, "P", "middle")}`);
}

/** Problem 2.5: charge q in O, charged plane through A at distance d, dipole p halfway, point B at d/4 from O (slide 3.2 pp. 41, 43). */
function plane25(): string {
  const O = 40, A = 264, y = 100, B = O + (A - O) / 4, M = (O + A) / 2;
  const pl = [40, 70, 100, 130, 160].map(v => plus(A + 14, v, 4)).join("");
  return svg(320, 200, "Carica positiva in O, piano carico che passa per A a distanza d; a metà strada il dipolo p punta verso A; l'elettrone parte da A verso O con velocità v A; B dista d/4 da O", `
  <rect class="exf-body" x="${A}" y="20" width="28" height="160"/>${pl}
  <line class="exf-ink" x1="${O}" y1="${y}" x2="${A}" y2="${y}"/>
  ${charge(O, y)}${tx(O, y + 30, "O", "middle")}${tx(A - 6, y + 22, "A", "end")}
  <circle class="exf-dot" cx="${B}" cy="${y}" r="4"/>${tx(B, y - 12, "B", "middle")}
  <line class="exf-wire" x1="${M - 18}" y1="${y}" x2="${M + 10}" y2="${y}"/>${head(M + 20, y, 1, 0)}${tx(M, y - 14, "p", "middle")}
  ${arrow(A - 4, y + 2, A - 48, y + 2)}${tx(A - 30, y - 10, 'v<tspan dy="4" font-size="11">A</tspan>', "middle")}
  ${dim(O, A, y + 60, "d")}`);
}

/** Problem 2.7: two parallel charged planes at x = ∓d/2, origin O halfway, point A at x = −d, a generic point O′ (slide 3.2 p. 31). */
function planes27(): string {
  const y = 110, P1 = 130, P2 = 230, O = 180, Ax = 80;
  const pl = (x: number) => [50, 80, 155, 180].map(v => plus(x + 10, v, 4)).join("");
  return svg(320, 220, "Due piani carichi paralleli, sigma 1 in x = −d/2 e sigma 2 in x = d/2; l'origine O sta in mezzo; in A, x = −d, un protone p con velocità v0 verso i piani; O′ è un punto generico", `
  <rect class="exf-body" x="${P1 - 10}" y="30" width="20" height="160"/>${pl(P1 - 10)}
  <rect class="exf-body" x="${P2 - 10}" y="30" width="20" height="160"/>${pl(P2 - 10)}
  ${arrow(30, y, 306, y)}${tx(306, y + 22, "x", "end")}
  ${tx(P1, 22, "σ₁", "middle")}${tx(P2, 22, "σ₂", "middle")}
  ${charge(Ax, y)}${tx(Ax - 16, y + 5, "A", "end")}${tx(Ax - 12, y - 16, "p", "end")}
  ${arrow(Ax + 12, y - 18, Ax + 36, y - 18)}${tx(Ax + 22, y - 26, 'v<tspan dy="4" font-size="11">0</tspan>', "middle")}
  <circle class="exf-dot" cx="${O}" cy="${y}" r="4"/>${tx(O, y - 12, "O", "middle")}
  <circle class="exf-dot" cx="268" cy="${y}" r="4"/>${tx(268, y - 12, "O′", "middle")}
  ${dim(P1, P2, 206, "d")}${dim(Ax, O, y + 30, "d")}`);
}

/** Problem 4.5: five thin concentric spherical sheets, radii 1–5 cm; wires join 2 with 3 (upper right) and 4 with 5
 * (lower right), radii R1 and R5 drawn from the centre O, as in the slide figure (slide 3.2 p. 44). */
function shells45(): string {
  const c = 140, r = [22, 44, 66, 88, 110];
  const circles = r.map(v => `<circle class="exf-edge" cx="${c}" cy="${c}" r="${v}"/>`).join("");
  const at = (rad: number, deg: number) => [c + rad * Math.cos(deg * Math.PI / 180), c - rad * Math.sin(deg * Math.PI / 180)];
  const wire = (r1: number, r2: number, deg: number) => { const [x1, y1] = at(r1, deg), [x2, y2] = at(r2, deg); return `<line class="exf-wire" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; };
  const radius = (rad: number, deg: number, t: string, dx: number, dy: number) => {
    const [x, y] = at(rad, deg);
    return `<line class="exf-ink" x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>${tx(+((c + x) / 2 + dx).toFixed(1), +((c + y) / 2 + dy).toFixed(1), t, "middle")}`;
  };
  // each number sits just outside its own circle, on rays from −20° to −44° (lower right), like the slide labels
  const labels = r.map((v, i) => { const [x, y] = at(v + 6, -20 - 6 * i); return `<text class="exf-sm" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle">${i + 1}</text>`; }).join("");
  return svg(280, 280, "Cinque sfere concentriche sottili numerate da 1 a 5 dall'interno, con centro O; un filo collega la 2 con la 3 in alto a destra e un altro la 4 con la 5 in basso a destra; sono segnati i raggi R1 ed R5", `
  ${circles}${wire(44, 66, 55)}${wire(88, 110, -65)}
  ${radius(22, 140, 'R<tspan dy="4" font-size="11">1</tspan>', 4, -8)}${radius(110, 210, 'R<tspan dy="4" font-size="11">5</tspan>', 2, 18)}
  ${labels}
  <circle class="exf-dot" cx="${c}" cy="${c}" r="2.5"/>${tx(c + 6, c + 16, "O")}`);
}

export const FIGS_E32: Record<string, { svg: () => string; cap: string }> = {
  "e32-1.2": { svg: square12, cap: "Quattro cariche positive uguali ai vertici di un quadrato di lato 2a nel piano yz; la carica 1 sta in (a, a), l'asse x esce dal foglio nel centro O. Ridisegnata da slide 3.2 p. 17." },
  "e32-1.3": { svg: square13, cap: "Quattro cariche uguali ai vertici di un quadrato di lato a; la carica nel vertice P₁ va in P₂, a metà del lato opposto. Ridisegnata da slide 3.2 p. 26." },
  "e32-1.8": { svg: ring18, cap: "Anello di raggio R con carica q uniforme; la particella q₀, negativa, è spostata di x₀ lungo l'asse. Ridisegnata da slide 3.2 p. 28." },
  "e32-2.1": { svg: annulus21, cap: "Corona circolare piana, raggi R₁ e R₂, carica in modo uniforme; P è un punto dell'asse x. Ridisegnata da slide 3.2 p. 2." },
  "e32-2.5": { svg: plane25, cap: "La carica q in O, il piano carico che passa per A, il dipolo p a metà strada, l'elettrone che parte da A con velocità iniziale diretta verso O, il punto B a distanza d/4 da O. Ridisegnata da slide 3.2 pp. 41 e 43." },
  "e32-2.7": { svg: planes27, cap: "Due piani paralleli carichi, σ₁ = 2σ₂, a distanza d; O sta in mezzo; in A, a distanza d da O, il protone p parte con velocità v₀ verso i piani; O′ è un punto qualsiasi. Ridisegnata da slide 3.2 p. 31." },
  "e32-3.5": { svg: cyl35, cap: "Cilindro indefinito di raggio R, carico in volume con densità ρ(r) = ρ₀(a − br); r è la distanza dall'asse (tratteggiato). Ridisegnata da slide 3.2 p. 6." },
  "e32-4.5": { svg: shells45, cap: "Cinque fogli sferici concentrici di raggi 1, 2, 3, 4, 5 cm; i fili (in colore) collegano la sfera 2 con la 3 e la 4 con la 5; R₁ ed R₅ sono il raggio più piccolo e il più grande, O il centro. Ridisegnata da slide 3.2 p. 44." },
};

/** Problem 3.5: indefinite cylinder of radius R, charged in volume with ρ(r); r measured from the axis (slide 3.2 p. 6). */
function cyl35(): string {
  const cx = 150, rx = 62, ry = 16, top = 46, bot = 236;
  const pluses = [[118, 58], [176, 58], [108, 98], [192, 98], [108, 140], [192, 140], [108, 182], [192, 182], [118, 234], [176, 234]]
    .map(([x, y]) => plus(x, y)).join("");
  return `<svg viewBox="0 0 300 280" role="img" aria-label="Cilindro carico di raggio R con l'asse tratteggiato e la distanza r dall'asse">
  <path class="exf-body" d="M${cx - rx} ${top}V${bot}A${rx} ${ry} 0 0 0 ${cx + rx} ${bot}V${top}Z"/>
  <ellipse class="exf-body" cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}"/>
  <path class="exf-edge exf-dash" d="M${cx - rx} ${bot}A${rx} ${ry} 0 0 1 ${cx + rx} ${bot}"/>
  <line class="exf-axis" x1="${cx}" y1="10" x2="${cx}" y2="272"/>
  ${pluses}
  <line class="exf-ink" x1="${cx}" y1="${top}" x2="${cx + rx - 4}" y2="${top - 12}"/>
  <text class="exf-tx" x="${cx + 18}" y="${top - 16}">R</text>
  <line class="exf-ink" x1="${cx}" y1="160" x2="272" y2="160"/><path class="exf-head" d="M272 155l10 5-10 5z"/>
  <text class="exf-tx" x="284" y="152" text-anchor="end">r</text>
  <text class="exf-tx" x="${cx + 8}" y="124">ρ(r)</text>
</svg>`;
}
