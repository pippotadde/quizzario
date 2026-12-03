// Start-up shared by the builds: styles, wiring of every screen (in the order the old
// single script ran it), first render, then the test hook. The entry point sets the platform first.
import "./styles/app.css";
import "./styles/math.css";
import { S, save, pool, challengePick, initStore, store, hist, markSaved, sessions, setPref } from "./ui/store";
import { migrate, type HistEntry } from "../shared/state";
import { QUIZ, BY, TOPICS, SCLINK, SCTODO, COURSE, CO_BY, CO_CHAPTERS, EXERCISES } from "./ui/data";
import { initTheme } from "./ui/theme";
import { renderHome, initHome } from "./ui/home";
import { MPT, mapReady, mapCur, mapSend, openMappa, initMappa } from "./ui/mappa";
import { tabSync, navNow, route, initNav } from "./ui/nav";
import { R, answer, start, initQuiz } from "./ui/quiz";
import { initQuizSide } from "./ui/quizside";
import { SCENES } from "./ui/scenes/index";
import { SC, openScene, scClose, scGo, scRenderPF, scResolve, scTab, initScenesEngine } from "./ui/scenes/engine";
import { FIGURES } from "./ui/figures/index";
import { FG, openFigure, figClose, figGo, initFiguresEngine } from "./ui/figures/engine";
import { coCur, coMark, coQuizzes, openCorso, initCorso } from "./ui/corso";
import { SUBJECT, initSubject } from "./ui/subject";
import { initEsercizi, openEsercizi } from "./ui/esercizi";

initStore();
initSubject();
initTheme();
initHome();
initMappa();
initNav();
initQuiz();
initQuizSide();
initScenesEngine();
initFiguresEngine();
initCorso();
initEsercizi();

renderHome();
tabSync("home");
if (navNow()) route(navNow());

// Test hook: the only way Playwright tests reach app internals (no reliance on globals).
// Getters for bindings that get reassigned.
window.__qz = {
  get S() { return S; }, get R() { return R; }, get SC() { return SC; }, get FG() { return FG; },
  get DEVICE() { return store.device; }, store, SUBJECT, get mapReady() { return mapReady; }, get mapCur() { return mapCur; }, get coCur() { return coCur; },
  QUIZ, BY, MPT, SCENES, FIGURES, SCLINK, SCTODO, TOPICS, COURSE, CO_BY, CO_CHAPTERS, EXERCISES,
  answer, challengePick, coMark, coQuizzes, mapSend, openCorso, openEsercizi, openMappa, openScene, openFigure, figClose, figGo, pool,
  hist, markSaved, sessions, setPref,
  /** Tests only: sets one quiz's history from a version 1 entry {ok, ko, last, at}, then saves. */
  setHist(n: number, e: HistEntry) { S.h[n] = migrate({ h: { [n]: e } }).h[n]; save(); },
  renderHome, save, scClose, scGo, scRenderPF, scResolve, scTab, start
};
