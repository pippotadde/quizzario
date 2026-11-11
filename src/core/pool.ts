import type { Quiz } from "../../shared/content-types";
import type { PrefValues } from "../../shared/state";

/** Quizzes in play: no duplicates, only verified answers and no simulation quizzes if the preferences say so. */
export function pool(quiz: readonly Quiz[], prefs: Pick<PrefValues, "onlyVer" | "keepSim">, extra?: (q: Quiz) => boolean): Quiz[] {
  return quiz.filter(q => !q.dup && (!prefs.onlyVer || q.v === 0) && (!prefs.keepSim || !q.sim) && (!extra || extra(q)));
}
