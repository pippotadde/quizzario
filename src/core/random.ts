export type Rng = () => number;

/** Fisher–Yates shuffle into a new array. */
export function shuffle<T>(a: readonly T[], rng: Rng = Math.random): T[] {
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
