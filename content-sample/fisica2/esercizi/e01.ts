// Sample exercise: original problem on two point charges. Formulas in $…$ only inside plain string literals.
import type { Exercise } from "../../../shared/content-types";

// k = 1/(4πε0) = 8.99e9; F = k·2e-6·3e-6/0.30² = 0.599 N; E at the midpoint = k(2e-6 + 3e-6)/0.15² = 2.00e6 V/m.
export const E01: Exercise[] = [
  {
    id: "s1", deck: "3.2", page: 1, ch: "f01", sec: "f01-coulomb",
    t: "Due cariche puntiformi: forza e campo nel punto medio",
    q: "Nel vuoto una carica $q_1=2\\ \\mu$C e una carica $q_2=-3\\ \\mu$C distano $d=30$ cm. Trova il modulo della forza fra le due cariche e il modulo del campo elettrico nel punto a metà strada.",
    parts: [
      {
        k: "a", q: "Quanto vale la forza fra $q_1$ e $q_2$, in modulo?", ans: 0.599, unit: "N",
        show: "$F\\simeq0.599$ N, attrattiva perché le cariche hanno segno opposto",
      },
      {
        k: "b", q: "Quanto vale il campo nel punto medio, in modulo?", ans: 2.0e6, unit: "V/m",
        show: "$E\\simeq2.00\\cdot10^{6}$ V/m, diretto verso $q_2$",
      },
    ],
    hint: "Per la forza basta la legge di **Coulomb**. Nel punto medio i due campi hanno la **stessa direzione**: ragiona sul verso di ciascuno prima di sommarli.",
    steps: [
      {
        t: "La forza con la legge di Coulomb",
        body: [
          ["f", "$$F=k\\,\\frac{|q_1|\\,|q_2|}{d^2}=8.99\\cdot10^{9}\\cdot\\frac{6\\cdot10^{-12}}{0.09}\\ \\text{N}\\simeq0.599\\ \\text{N}$$", "Con $k=8.99\\cdot10^{9}$ N m²/C². Il prodotto delle cariche è negativo, quindi la forza è attrattiva."],
        ],
        why: ["Le cariche sono puntiformi e nel vuoto, quindi la legge di Coulomb si applica così com'è."],
      },
      {
        t: "Il campo nel punto medio",
        body: [
          ["p", "Ciascuna carica dista $d/2=0.15$ m dal punto medio. Il campo di $q_1$ punta lontano da $q_1$, cioè verso $q_2$; il campo di $q_2$, negativa, punta verso $q_2$. I due vettori sono concordi e i moduli si sommano."],
          ["f", "$$E=k\\,\\frac{|q_1|+|q_2|}{(d/2)^2}\\simeq2.00\\cdot10^{6}\\ \\text{V/m}$$", "Somma dei due contributi, entrambi diretti verso $q_2$."],
        ],
        why: ["Vale la sovrapposizione dei campi.", "Con cariche di segno opposto i campi nel punto medio non si cancellano, si rinforzano."],
      },
    ],
    src: "Esercizio originale scritto per il campione pubblico dell'app.",
  },
];
