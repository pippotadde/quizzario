// Figures of deck 6.2 (Onde elettromagnetiche), redrawn from the slides. Same rules as e32.ts: colours are CSS
// classes (.exf-*), labels are plain text with Unicode symbols.
import { arrow, head, svg, tx } from "./e32";

const f1 = (v: number) => v.toFixed(1);

/** Problem 13.3: transmitter at the apex of a cone of solid angle ΔΩ; at distance r the wave crosses the cap A (slide 6.2 p. 14). */
function cone133(): string {
  const ax = 30, ay = 110, ex = 250, h = 50, rx = 18;
  return svg(320, 200, "Il trasmettitore sta nel vertice di un cono di angolo solido ΔΩ; il lato del cono è lungo r e alla sua estremità c'è la calotta A, la superficie curva attraversata dall'onda", `
  <path class="exf-body" d="M${ax} ${ay}L${ex} ${ay - h}A${rx} ${h} 0 0 1 ${ex} ${ay + h}Z"/>
  <ellipse class="exf-edge" cx="${ex}" cy="${ay}" rx="${rx}" ry="${h}"/>
  <circle class="exf-dot" cx="${ax}" cy="${ay}" r="3.5"/>
  ${tx(150, ay + 5, "ΔΩ", "middle")}${tx(130, 78, "r", "middle")}${tx(ex, ay + h + 20, "A (sup. curva)", "middle")}
  <text class="exf-sm" x="12" y="146">trasmettitore</text>`);
}

/** Problem 13.4: point source S in the focus of a conducting paraboloid of aperture 2R; the reflected beam is parallel to the axis (slide 6.2 p. 5). */
function parab134(): string {
  const y0 = 110, v = 60, f = 60, R = 80, d = 60; // axis, vertex x, focal length, half aperture, ray height
  const px = (y: number) => v + (y - y0) ** 2 / (4 * f);
  const mirror = Array.from({ length: 33 }, (_, i) => y0 - R + i * (2 * R) / 32).map((y, i) => `${i ? "L" : "M"}${f1(px(y))} ${f1(y)}`).join("");
  const F = v + f, xm = px(y0 - d);
  const ray = (y: number) => `<line class="exf-ink" x1="${F}" y1="${y0}" x2="${f1(xm)}" y2="${y}"/>${head(F + (xm - F) * 0.55, y0 + (y - y0) * 0.55, xm - F, y - y0)}${arrow(xm, y, 300, y)}`;
  return svg(320, 210, "Paraboloide conduttore visto di lato, con l'apertura di raggio R; la sorgente S sta nel fuoco sull'asse; i raggi partono da S, si riflettono sul paraboloide ed escono paralleli all'asse", `
  <line class="exf-axis" x1="${v - 10}" y1="${y0}" x2="306" y2="${y0}"/>
  ${ray(y0 - d)}${ray(y0 + d)}
  <path class="exf-wire" d="${mirror}"/>
  <line class="exf-ink exf-dash" x1="22" y1="${y0 - R}" x2="${f1(px(y0 - R) - 4)}" y2="${y0 - R}"/>
  ${arrow(30, y0, 30, y0 - R)}${tx(22, y0 - R / 2 + 5, "R", "end")}
  <circle class="exf-dot" cx="${F}" cy="${y0}" r="3.5"/>${tx(F + 8, y0 + 22, "S")}
  ${tx(300, y0 - d - 14, "fascio parallelo", "end")}`);
}

export const FIGS_E62: Record<string, { svg: () => string; cap: string }> = {
  "e62-13.3": { svg: cone133, cap: "Il trasmettitore emette dentro un cono di angolo solido ΔΩ: a distanza r l'onda attraversa la calotta A, con ΔΩ = A/r². Ridisegnata da slide 6.2 p. 14." },
  "e62-13.4": { svg: parab134, cap: "La sorgente S sta nel fuoco del paraboloide di apertura 2R: i raggi riflessi escono paralleli all'asse, in un fascio di sezione πR². Ridisegnata da slide 6.2 p. 5." },
};
