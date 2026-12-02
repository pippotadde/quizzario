// Sample chapter: original text on generic networking ideas.
import type { Chapter } from "../../../shared/content-types";

const c01: Chapter = {
  id: "c01", n: 1, part: 1, t: "Primi passi nelle reti",
  sum: "Che cosa fa una rete, due modi di riservare le risorse, la pila di protocolli e le buste che ogni livello aggiunge.",
  src: "Testo originale scritto per il campione pubblico dell'app.",
  maps: ["fond", "commut", "commut-circ", "osi", "osi-pdu"], scenes: ["incaps"],
  body: [
    ["p", "Questo capitolo di esempio mostra come l'app presenta la teoria. Gli argomenti sono generali e servono solo a dare un'idea del formato."],
    ["h", "A che cosa serve una rete"],
    ["p", "Una rete collega dispositivi lontani perché possano scambiarsi dati. Ogni dispositivo collegato si chiama **nodo**; i nodi intermedi che smistano il traffico sono spesso router o switch."],
    ["def", "Protocollo", "insieme di regole condivise che dice **in che formato** sono i messaggi e **che cosa fare** quando ne arriva uno."],
    ["ul", ["Un **host** produce o consuma i dati.", "Un **collegamento** porta i bit da un nodo al vicino.", "Un **nodo intermedio** sceglie verso dove inoltrare."]],
    ["h", "Riservare o condividere"],
    ["p", "Ci sono due grandi strategie. Con il **circuito** le risorse lungo il percorso vengono prenotate prima di parlare e restano libere per quella sola conversazione. Con i **pacchetti** i dati sono spezzati in blocchi che usano le linee solo quando servono."],
    ["tbl", ["Aspetto", "Circuito", "Pacchetti"], [
      ["Prenotazione", "sì, all'inizio", "no"],
      ["Uso delle linee nei silenzi", "sprecato", "lasciato agli altri"],
      ["Ritardo", "costante", "variabile per via delle code"],
    ]],
    ["trap", "Il circuito non è per forza un filo fisico dedicato: può essere una fetta di tempo o di frequenza su una linea condivisa."],
    ["h", "La pila a strati"],
    ["p", "Per tenere sotto controllo la complessità, le funzioni di rete sono divise in **livelli**. Ognuno usa il servizio di quello sotto e lo offre a quello sopra."],
    ["p", "Quando un messaggio scende la pila, ogni livello aggiunge una sua **intestazione** davanti ai dati ricevuti. Il destinatario fa il percorso inverso e toglie le intestazioni una per volta."],
    ["scene", "incaps", 1, null, "Guarda come il trasporto aggiunge la sua intestazione al messaggio dell'applicazione."],
    ["tip", ["Scendendo si aggiunge, salendo si toglie.", "Un livello legge solo la propria intestazione."]],
  ],
};

export default c01;
