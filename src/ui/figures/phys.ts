// SVG helpers for the physics figures. Colours come only from CSS variables (--st-ink, --st-mut, --pos, --neg, --ph-hl),
// through the classes ph-ink, ph-mut, ph-pos, ph-neg, ph-hl and currentColor: never a fixed black.
// Shapes: ph-ln (thin stroke), ph-dash (dashed), ph-fill (light fill), ph-thick (thick arrow), ph-tx (text), ph-b (bold),
// ph-strike (struck-out text).

import { esc } from "../dom";

export interface PointCharge { x: number; y: number; q: number }

const r1 = (x: number): number => Math.round(x * 10) / 10;
/** Class of a sign: positive, negative or neutral. */
export const signCls = (q: number): string => q > 0 ? "ph-pos" : q < 0 ? "ph-neg" : "ph-mut";

/** Arrow from (x1,y1) to (x2,y2); cls = colour class (ph-ink by default) plus any extra class. */
export function arrow(x1: number, y1: number, x2: number, y2: number, cls = "ph-ink"): string {
  const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1), h = Math.min(9, L * .45), w = h * .5;
  const bx = x2 - h * Math.cos(a), by = y2 - h * Math.sin(a);
  const p1 = [bx + w * Math.sin(a), by - w * Math.cos(a)], p2 = [bx - w * Math.sin(a), by + w * Math.cos(a)];
  return `<g class="ph-arrow ${cls}"><line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(bx)}" y2="${r1(by)}" stroke="currentColor"/>` +
    `<path d="M${r1(x2)},${r1(y2)} L${r1(p1[0])},${r1(p1[1])} L${r1(p2[0])},${r1(p2[1])} z" fill="currentColor"/></g>`;
}

/** Arrowhead only, tip at (x,y), pointing along angle a (radians). */
export function head(x: number, y: number, a: number, h = 7, cls = "ph-ink"): string {
  const w = h * .5, bx = x - h * Math.cos(a), by = y - h * Math.sin(a);
  return `<path class="${cls}" d="M${r1(x)},${r1(y)} L${r1(bx + w * Math.sin(a))},${r1(by - w * Math.cos(a))} L${r1(bx - w * Math.sin(a))},${r1(by + w * Math.cos(a))} z" fill="currentColor"/>`;
}

/** A point charge: a disc in the colour of its sign, with + or − on it. */
export function charge(x: number, y: number, q: number): string {
  const r = q ? Math.min(14, 9 + 2 * Math.log2(Math.max(1, Math.abs(q)))) : 8;
  return `<g class="ph-q ${signCls(q)}"><circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" fill="currentColor"/>` +
    (q ? `<text x="${r1(x)}" y="${r1(y + 4.5)}" text-anchor="middle">${q > 0 ? "+" : "−"}</text>` : "") + `</g>`;
}

/** Field of point charges at (x,y), Coulomb 1/r² in the drawing plane (arbitrary units). */
export function fieldAt(charges: PointCharge[], x: number, y: number): [number, number] {
  let ex = 0, ey = 0;
  for (const c of charges) {
    const dx = x - c.x, dy = y - c.y, d2 = dx * dx + dy * dy;
    if (d2 < 1e-6) continue;
    const k = c.q / (d2 * Math.sqrt(d2));
    ex += k * dx; ey += k * dy;
  }
  return [ex, ey];
}

export interface FieldLineOpts {
  /** Lines per unit charge (default 8). */
  per?: number;
  /** Integration step in drawing units (default 3). */
  ds?: number;
  /** Maximum steps per line (default 500). */
  max?: number;
  /** Start radius around a charge (default 11). */
  r0?: number;
  /** Drawing box [x0, y0, x1, y1] (default the whole viewBox). */
  box?: [number, number, number, number];
  /** Colour class of the lines (default ph-mut). */
  cls?: string;
  /** Arrowheads in the middle of each line (default true). */
  arrows?: boolean;
  /** Angle of the first line, radians (default 0). */
  phase?: number;
}

/**
 * Field lines of point charges: they start from the positive charges (from the negative ones, backwards, when there
 * is no positive charge) and stop on a charge of the other sign or at the edge of the box.
 */
export function fieldLines(charges: PointCharge[], opts: FieldLineOpts = {}): string {
  const { per = 8, ds = 3, max = 500, r0 = 11, box = [0, 0, 360, 310], cls = "ph-mut", arrows = true, phase = 0 } = opts;
  const pos = charges.filter(c => c.q > 0), back = !pos.length, src = back ? charges.filter(c => c.q < 0) : pos;
  const dir = back ? -1 : 1, sinks = charges.filter(c => (back ? c.q > 0 : c.q < 0));
  let out = "";
  for (const s of src) {
    const n = Math.max(1, Math.round(per * Math.abs(s.q)));
    for (let k = 0; k < n; k++) {
      const a = phase + 2 * Math.PI * k / n;
      let x = s.x + r0 * Math.cos(a), y = s.y + r0 * Math.sin(a);
      const pts: [number, number][] = [[x, y]];
      for (let j = 0; j < max; j++) {
        // midpoint step along the unit field direction
        const [ex, ey] = fieldAt(charges, x, y), e = Math.hypot(ex, ey);
        if (!e) break;
        const mx = x + dir * ds / 2 * ex / e, my = y + dir * ds / 2 * ey / e;
        const [fx, fy] = fieldAt(charges, mx, my), f = Math.hypot(fx, fy);
        if (!f) break;
        x += dir * ds * fx / f; y += dir * ds * fy / f;
        pts.push([x, y]);
        if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) break;
        if (sinks.some(c => Math.hypot(x - c.x, y - c.y) < r0 * .8)) break;
      }
      if (pts.length < 2) continue;
      out += `<path class="ph-fl ${cls}" d="M${pts.map(p => r1(p[0]) + "," + r1(p[1])).join(" L")}" fill="none" stroke="currentColor"/>`;
      if (arrows && pts.length > 8) {
        const m = Math.floor(pts.length / 2), [ax, ay] = pts[m - 2], [bx, by] = pts[m + 1];
        // the arrow follows E: backwards lines were traced against it
        out += head(pts[m][0], pts[m][1], Math.atan2(by - ay, bx - ax) + (back ? Math.PI : 0), 7, cls + " ph-fla");
      }
    }
  }
  return out;
}

/** Text at (x,y): a = anchor (start, middle, end), sz = font size, extra classes in cls (ph-b for bold). */
export function tx(x: number, y: number, s: string, cls = "ph-ink", a: "start" | "middle" | "end" = "start", sz = 12): string {
  return `<text class="ph-tx ${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" font-size="${sz}">${esc(s)}</text>`;
}

/** Text made of runs, each with its own classes: [[text, cls], …] (a run without cls takes the text's class). */
export function txRuns(x: number, y: number, runs: [string, string?][], cls = "ph-ink", a: "start" | "middle" | "end" = "start", sz = 12): string {
  return `<text class="ph-tx ${cls}" x="${r1(x)}" y="${r1(y)}" text-anchor="${a}" font-size="${sz}">` +
    runs.map(([t, c]) => c ? `<tspan class="ph-tx ${c}">${esc(t)}</tspan>` : esc(t)).join("") + `</text>`;
}

/** Straight line; cls = colour class plus ph-dash for a dashed line. */
export function ln(x1: number, y1: number, x2: number, y2: number, cls = "ph-mut"): string {
  return `<line class="ph-ln ${cls}" x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" stroke="currentColor"/>`;
}

/** Polyline through the points (closed with z when close is true); add ph-fill to cls for a light fill. */
export function poly(pts: [number, number][], cls = "ph-mut", close = false): string {
  return `<path class="ph-ln ${cls}" d="M${pts.map(p => r1(p[0]) + "," + r1(p[1])).join(" L")}${close ? " z" : ""}" stroke="currentColor"${cls.includes("ph-fill") ? ` fill="currentColor"` : ` fill="none"`}/>`;
}

/** Circle outline (ph-fill in cls also fills it lightly). */
export function circ(cx: number, cy: number, r: number, cls = "ph-mut"): string {
  return `<circle class="ph-ln ${cls}" cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" stroke="currentColor"${cls.includes("ph-fill") ? ` fill="currentColor"` : ` fill="none"`}/>`;
}

/** Ellipse outline. */
export function ell(cx: number, cy: number, rx: number, ry: number, cls = "ph-mut"): string {
  return `<ellipse class="ph-ln ${cls}" cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(ry)}" stroke="currentColor" fill="none"/>`;
}

/** A probe point (where the field is measured): a small open ring with its label. */
export function probe(x: number, y: number, label = "P"): string {
  return `<circle class="ph-ln ph-ink" cx="${r1(x)}" cy="${r1(y)}" r="4" stroke="currentColor" fill="none"/>` + tx(x + 7, y - 7, label, "ph-ink ph-b");
}

/** A vector perpendicular to the page (field, current, velocity): ⊙ out of the page when out is true, ⊗ into it. */
export function dotCross(x: number, y: number, out: boolean, cls = "ph-mut", r = 6): string {
  const d = r * .6;
  return `<g class="${cls}"><circle class="ph-ln" cx="${r1(x)}" cy="${r1(y)}" r="${r1(r)}" stroke="currentColor" fill="none"/>` +
    (out ? `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(r * .3)}" fill="currentColor"/>`
      : `<path class="ph-ln" d="M${r1(x - d)},${r1(y - d)} L${r1(x + d)},${r1(y + d)} M${r1(x - d)},${r1(y + d)} L${r1(x + d)},${r1(y - d)}" stroke="currentColor" fill="none"/>`) + `</g>`;
}
