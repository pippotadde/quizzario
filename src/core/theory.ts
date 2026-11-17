// Theory of a quiz: the Course section that holds the quiz's scene, or at least its chapter.
import type { Block, Chapter, CourseItem, Quiz } from "../../shared/content-types";

export interface Theory {
  ch: Chapter;
  /** Index in ch.body of the section heading ("h" block), or null when only the chapter is known. */
  k: number | null;
}

const chapters = (course: CourseItem[]): Chapter[] => course.filter((c): c is Chapter => !("ck" in c) && !!c.body);

/**
 * Picks the scene block of the quiz's scene (same id) whose step is nearest to the quiz's step,
 * preferring chapters that also list the quiz's Mappa card; its section is the heading above it.
 * Without such a block, the first chapter that lists the Mappa card: its section from the chapter's `sec` tags, if any.
 */
export function findTheory(q: Pick<Quiz, "sc" | "mp">, course: CourseItem[]): Theory | null {
  const chs = chapters(course);
  let best: Theory | null = null, bestScore = Infinity;
  const sc = q.sc;
  if (sc) {
    for (const ch of chs) {
      const own = q.mp && ch.maps?.includes(q.mp) ? 0 : 1000;
      let head: number | null = null;
      for (let i = 0; i < ch.body.length; i++) {
        const b = ch.body[i];
        if (b[0] === "h") head = i;
        else if (b[0] === "scene" && b[1] === sc.id) {
          const score = own + Math.abs(b[2] - sc.step);
          if (score < bestScore) { best = { ch, k: head }; bestScore = score; }
        }
      }
    }
  }
  if (best) return best;
  const ch = q.mp ? chs.find(c => c.maps?.includes(q.mp)) : undefined;
  return ch ? { ch, k: ch.sec?.[q.mp] ?? null } : null;
}

/** The blocks of a section: from its heading up to the next heading, scenes left out. */
export function sectionBlocks(ch: Chapter, k: number): Block[] {
  const out: Block[] = [];
  for (let i = k + 1; i < ch.body.length && ch.body[i][0] !== "h"; i++) if (ch.body[i][0] !== "scene") out.push(ch.body[i]);
  return out;
}
