// Figures of deck 3.2 (Elettrostatica), redrawn from the slides. Colours are CSS classes (.exf-*) that use the
// theme tokens, so light and dark both work; labels are plain text with Unicode symbols (no LaTeX in SVG).

/** Problem 3.5: indefinite cylinder of radius R, charged in volume with ρ(r); r measured from the axis (slide 3.2 p. 6). */
function cyl35(): string {
  const cx = 150, rx = 62, ry = 16, top = 46, bot = 236;
  const plus = (x: number, y: number) => `<path class="exf-pos" d="M${x - 5} ${y}h10M${x} ${y - 5}v10"/>`;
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

export const FIGS_E32: Record<string, { svg: () => string; cap: string }> = {
  "e32-3.5": { svg: cyl35, cap: "Cilindro indefinito di raggio R, carico in volume con densità ρ(r) = ρ₀(a − br); r è la distanza dall'asse (tratteggiato). Ridisegnata da slide 3.2 p. 6." },
};
