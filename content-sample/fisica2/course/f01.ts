// Sample chapter: original text on basic electrostatics. Formulas in $…$ only inside plain string literals.
import type { Block, Chapter } from "../../../shared/content-types";

// One tag per "h" block of the body, in order; quizzes point to a section through `mp`.
const TAGS = ["f01-cariche", "f01-coulomb", "f01-campo"];

const body: Block[] = [
  ["p", "Questo capitolo di esempio mostra come l'app presenta la teoria di Fisica 2, con formule in linea e formule in evidenza. Gli argomenti sono quelli di base dell'elettrostatica."],

  ["h", "La carica elettrica"],
  ["p", "La **carica** è una proprietà della materia che può essere positiva o negativa. Cariche dello stesso segno si respingono, cariche di segno opposto si attraggono. Nel Sistema Internazionale si misura in coulomb, simbolo C."],
  ["def", "Conservazione", "in un sistema isolato la somma algebrica delle cariche **non cambia** nel tempo."],
  ["p", "La carica più piccola libera in natura è quella dell'elettrone, in modulo $e\\simeq1.60\\cdot10^{-19}$ C. Ogni carica osservata è un multiplo intero di $e$."],

  ["h", "La legge di Coulomb"],
  ["p", "Due cariche puntiformi $q_1$ e $q_2$ poste a distanza $r$ nel vuoto si scambiano una forza diretta lungo la retta che le unisce, di modulo"],
  ["f", "$$F=k\\,\\frac{|q_1|\\,|q_2|}{r^2}$$", "La costante $k$ vale $1/(4\\pi\\epsilon_0)$, circa $8.99\\cdot10^{9}$ in unità SI; $\\epsilon_0\\simeq8.85\\cdot10^{-12}$ F/m è la costante dielettrica del vuoto."],
  ["trap", "La forza scala con l'**inverso del quadrato** della distanza: raddoppiando $r$ la forza diventa un quarto, non la metà."],
  ["tip", ["Se le cariche sono più di due, le forze si sommano come vettori.", "Il segno del prodotto $q_1q_2$ dice se la forza è attrattiva o repulsiva."]],

  ["h", "Il campo elettrico"],
  ["p", "Invece di pensare a una forza a distanza, si dice che ogni carica crea attorno a sé un **campo** $\\mathbf E$. Una carica di prova $q_0$ messa in un punto sente la forza $\\mathbf F=q_0\\mathbf E$."],
  ["f", "$$\\mathbf E(\\mathbf r)=\\frac{q}{4\\pi\\epsilon_0\\,r^2}\\,\\hat{\\mathbf r}$$", "Campo di una carica puntiforme $q$ nell'origine, con $\\hat{\\mathbf r}$ versore che punta verso il punto considerato."],
  ["scene", "f01Linee", 1, null, "Le linee di campo danno a colpo d'occhio direzione e intensità del campo."],
  ["ul", ["Il campo si misura in N/C, cioè in V/m.", "Per più cariche vale la **sovrapposizione**, $\\mathbf E=\\sum_i\\mathbf E_i$."]],
];

const heads = body.flatMap((b, k) => (b[0] === "h" ? [k] : []));

const f01: Chapter = {
  id: "f01", n: 1, part: 1, t: "Cariche e campo elettrico",
  sum: "La carica e la sua conservazione, la forza fra due cariche puntiformi e l'idea di campo elettrico.",
  src: "Testo originale scritto per il campione pubblico dell'app.",
  maps: TAGS,
  sec: Object.fromEntries(TAGS.map((t, i) => [t, heads[i]])),
  scenes: ["f01Linee"],
  body,
};

export default f01;
