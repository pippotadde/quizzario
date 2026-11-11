// Challenge mode (B12): 50% weak, 30% due for review, 20% new; at most 30% from one topic.
// Review intervals grow with the right answers in a row (estimated as ok - ko, S format unchanged).
import type { Quiz } from "../../shared/content-types";
import type { HistEntry } from "../../shared/state";
import { shuffle, type Rng } from "./random";

export const CH_DAYS = [1, 3, 7, 14, 30];
export type Mix = { weak: number; due: number; new: number };

export function challengePick(
  all: readonly Quiz[], k: number, hist: (n: number) => HistEntry | undefined,
  now: number = Date.now(), rng: Rng = Math.random,
): Quiz[] & { mix: Mix } {
  const tk: Record<string, number> = {}, tt: Record<string, number> = {};
  for (const q of all) { const h = hist(q.n); if (!h) continue; tk[q.t] = (tk[q.t] || 0) + h.ko; tt[q.t] = (tt[q.t] || 0) + h.ok + h.ko; }
  // topic error rate, smoothed towards 30% so a single mistake does not mark a whole topic
  const topic = (t: string) => 0.5 + 2 * ((tk[t] || 0) + 1.5) / ((tt[t] || 0) + 5);
  const w = (q: Quiz) => topic(q.t) * (q.ex ? 1.5 : 1);
  const weak: [Quiz, number][] = [], due: [Quiz, number][] = [], fresh: [Quiz, number][] = [], early: [Quiz, number][] = [];
  for (const q of all) {
    const h = hist(q.n);
    if (!h) { fresh.push([q, w(q)]); continue; }
    if (h.last === "ko" || h.ko >= h.ok) { weak.push([q, w(q) * (1 + h.ko + (h.last === "ko" ? 2 : 0))]); continue; }
    const wait = CH_DAYS[Math.min(h.ok - h.ko, CH_DAYS.length) - 1] * 864e5, late = h.at ? (now - h.at) / wait : 1;
    (late >= 1 ? due : early).push([q, w(q) * late]);
  }
  const order = (l: [Quiz, number][]) => l.map(([q, x]) => ({ q, key: Math.pow(rng(), 1 / Math.max(x, 0.05)) })).sort((a, b) => b.key - a.key).map(x => x.q);
  const nWeak = Math.round(k * 0.5), nDue = Math.round(k * 0.3);
  const groups: [keyof Mix, Quiz[], number][] = [["weak", order(weak), nWeak], ["due", order(due), nDue], ["new", order(fresh), k - nWeak - nDue], ["due", order(early), 0]];
  const cap = Math.max(3, Math.ceil(k * 0.3)), per: Record<string, number> = {}, taken = new Set<number>(), out: Quiz[] = [], mix: Mix = { weak: 0, due: 0, new: 0 };
  const fill = (g: keyof Mix, list: Quiz[], n: number, capped: boolean) => {
    for (const q of list) {
      if (n <= 0 || out.length >= k) return;
      if (taken.has(q.n) || (capped && (per[q.t] || 0) >= cap)) continue;
      taken.add(q.n); per[q.t] = (per[q.t] || 0) + 1; out.push(q); mix[g]++; n--;
    }
  };
  for (const [g, list, n] of groups) fill(g, list, n, true);          // each group its share
  for (const [g, list] of groups) fill(g, list, k - out.length, true); // short groups: others fill in
  for (const [g, list] of groups) fill(g, list, k - out.length, false); // too few topics: drop the cap
  return Object.assign(shuffle(out, rng), { mix });
}
