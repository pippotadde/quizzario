import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

/* ===== Scena 27 · Bridge: partizione della LAN e bridge in parallelo a un router (fase 4, blocco 22) ===== */
export function bridgePanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const HL = "#f7d154", OK = "#4fe0a8", KO = "#ff6b81", BL = "#62a8ff", PU = "#c792ea", OR = "#ffb454", MU = "var(--st-mut)", IN = "var(--st-ink)";
  let s = "";
  const lan = (x1: number, x2: number, y: number, c: string, lab: string, n: number, top?: string|undefined) => { s += `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="${c}" stroke-width="3"/>`; lab.split("|").forEach((l, k: number) => s += top ? T(top === "s" ? x1 : x2, y - 10, l, `fill:${c};font-size:9px;font-weight:700`, top === "s" ? "start" : "end") : T((x1 + x2) / 2, y + 32 + k * 12, l, `fill:${c};font-size:9px;font-weight:${k ? 400 : 700}`, "middle"));
    for (let k = 0; k < n; k++) { const x = x1 + 8 + k * (x2 - x1 - 16) / (n - 1); s += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 10}" stroke="${c}"/><rect x="${x - 5}" y="${y + 10}" width="10" height="8" rx="1.5" fill="${c}" fill-opacity=".6"/>`; } };
  const box = (x: number, y: number, w: number, t: string, c: string) => `<rect x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="5" fill="var(--st-bg)"/><rect x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="5" fill="${c}" fill-opacity=".2" stroke="${c}"/>` + T(x, y + 4, t, `fill:${c};font-weight:700;font-size:9.5px`, "middle");
  if (pn.part) {
    s += T(8, 104, "Una LAN da 10 nodi divisa in due da un bridge", `fill:${HL};font-weight:700;font-size:11px`);
    lan(16, 152, 150, BL, "segmento 1|dominio di collisione 1", 5); lan(208, 344, 150, OK, "segmento 2|dominio di collisione 2", 5);
    s += `<line x1="152" y1="150" x2="208" y2="150" stroke="${HL}" stroke-width="2"/>` + box(180, 150, 46, "Bridge", HL);
    s += T(180, 222, "riceve, controlla, inoltra: store-and-forward → un po' di ritardo", `fill:${MU};font-size:9px`, "middle") + T(180, 238, "trasparente: i nodi non cambiano configurazione", `fill:${MU};font-size:9px`, "middle");
  }
  if (pn.loc) {
    s += T(8, 104, "Il guadagno dipende da dove va il traffico", `fill:${HL};font-weight:700;font-size:11px`);
    const bar = (y: number, lab: string, loc: number, c: string) => { const W = 170; s += T(8, y + 12, lab, `fill:${IN};font-size:9.5px;font-weight:700`);
      s += `<rect x="112" y="${y}" width="${W * loc}" height="16" rx="3" fill="${OK}" fill-opacity=".55"/><rect x="${112 + W * loc}" y="${y}" width="${W * (1 - loc)}" height="16" rx="3" fill="${KO}" fill-opacity=".45"/>`;
      s += T(112, y + 30, `locale ${Math.round(loc * 100)}% · attraversa il bridge ${Math.round((1 - loc) * 100)}%`, `fill:${MU};font-size:8.5px`) + T(338, y + 12, c, `fill:${loc > .5 ? OK : KO};font-weight:700;font-size:9.5px`, "end"); };
    bar(122, "traffico locale", .85, "meglio");
    bar(170, "traffico misto", .5, "poco");
    bar(218, "tutto incrociato", 0, "no");
    s += T(112, 118, "■ resta nel suo segmento", `fill:${OK};font-size:8.5px`) + T(230, 118, "■ passa dal bridge", `fill:${KO};font-size:8.5px`);
  }
  if (pn.par) {
    const toR = pn.par === 1;
    s += T(8, 104, toR ? "MAC di destinazione = router → inoltra il router" : "MAC di destinazione = host di B → inoltra il bridge", `fill:${HL};font-weight:700;font-size:11px`);
    lan(16, 140, 180, BL, "LAN A", 3, "s"); lan(220, 344, 180, OK, "LAN B", 3, "e");
    s += `<line x1="140" y1="180" x2="160" y2="180" stroke="${BL}" stroke-width="2"/><line x1="200" y1="180" x2="220" y2="180" stroke="${OK}" stroke-width="2"/>`;
    s += `<path d="M150,180 V136 H164" fill="none" stroke="#7d8fb8"/><path d="M210,180 V136 H196" fill="none" stroke="#7d8fb8"/><path d="M150,180 V226 H164" fill="none" stroke="#7d8fb8"/><path d="M210,180 V226 H196" fill="none" stroke="#7d8fb8"/>`;
    s += `<circle cx="24" cy="194" r="5" fill="${HL}"/>` + T(24, 222, "mittente", `fill:${HL};font-size:8.5px`, "middle");
    const p = toR ? "M24,194 L150,226 L210,226 L336,194" : "M24,194 L150,136 L210,136 L336,194";
    s += `<path d="${p}" fill="none" stroke="${HL}" stroke-width="2" stroke-dasharray="5 3"/>`;
    s += box(180, 136, 34, "B1", toR ? MU : HL) + box(180, 226, 34, "R1", toR ? HL : MU);
    s += T(180, toR ? 254 : 118, toR ? "inoltra: è il suo MAC (gateway)" : "inoltra: quel MAC sta dall'altra parte", `fill:${HL};font-size:9px;font-weight:700`, "middle");
    s += T(180, toR ? 118 : 254, toR ? "filtra: il MAC del router sta sulla LAN A" : "ignora: il MAC non è il suo", `fill:${MU};font-size:9px`, "middle");
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const bridge: SceneDef = (() => {
  const nodes = [{ id: "A", name: "LAN A", short: "A", sub: "segmento 1", x: 48, y: 46, icon: "switch" }, { id: "B", name: "Bridge", short: "Br", sub: "trasparente", x: 180, y: 46, icon: "switch" }, { id: "C", name: "LAN B", short: "B", sub: "segmento 2", x: 312, y: 46, icon: "switch" }];
  const links = [{ id: "A-B", a: "A", b: "B" }, { id: "B-C", a: "B", b: "C" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "B", pkt: [], sx: "Qui conta dove passa il traffico, non i campi della trama." }, o);
  const steps: Step[] = [
    st({ sl: "partizione con bridge", title: "Dividere una LAN con un bridge trasparente", pn: { part: 1, lines: ["Due segmenti, due domini di collisione", "Il bridge aggiunge un ritardo, i nodi non si accorgono di nulla"] },
      tb: tab("Cosa cambia con il bridge", [["Domini di collisione", "separati: uno per segmento"], ["Ritardo", "in più per le trame che attraversano il bridge (store-and-forward)"], ["Configurazione dei nodi", "nessuna modifica: il bridge è trasparente"], ["Dominio di broadcast", "uno solo: i broadcast passano"]]),
      text: "Una LAN Ethernet condivisa con **10 nodi** viene divisa in **due segmenti** collegati da un **bridge trasparente**.|Il bridge **separa i domini di collisione**: due nodi di segmenti diversi possono trasmettere insieme senza collidere. Riceve ogni trama per intero, la controlla e solo dopo la inoltra: le trame che lo attraversano subiscono un **ritardo in più**.|È **trasparente**: impara da solo dove stanno gli indirizzi MAC, quindi i nodi **non vanno riconfigurati**." }),
    st({ sl: "località del traffico", title: "Le prestazioni migliorano solo se il traffico è locale", pn: { loc: 1, lines: ["Traffico che resta nel segmento → i due segmenti lavorano in parallelo", "Traffico che attraversa il bridge → nessun guadagno, solo ritardo"] },
      tb: tab("Quale affermazione è falsa?", [["Il bridge separa i domini di collisione", "vera"], ["Il bridge aggiunge ritardo fra nodi di segmenti diversi", "vera"], ["Non serve riconfigurare i nodi", "vera"], ["Migliora il traffico smaltito in qualunque condizione", "FALSA: dipende dalla distribuzione del traffico", true]]),
      text: "Il guadagno nasce dal fatto che i due segmenti possono lavorare **in parallelo**. Se la maggior parte del traffico **resta nel proprio segmento**, ognuno ha meno contesa e meno collisioni: il traffico smaltito **migliora**.|Se invece quasi tutte le trame vanno **dall'altra parte**, ogni trama occupa **entrambi** i segmenti e in più aspetta nel bridge: nessun guadagno, solo ritardo.|Quindi **non** è vero che le prestazioni migliorano **in qualunque condizione**: dipende da come il traffico è distribuito fra i nodi." }),
    st({ at: "A", sl: "in parallelo: verso il router", title: "Bridge e router in parallelo: decide il MAC di destinazione", pn: { par: 1, lines: ["L'host manda la trama al MAC del router (il suo gateway)", "Il router inoltra, il bridge la filtra"] },
      tb: tab("Pacchetto IP da LAN A a LAN B", [["MAC destinazione = router", "inoltra il router R1"], ["MAC destinazione = host di B", "inoltra il bridge B1"], ["Quindi", "o il bridge o il router, secondo il MAC di destinazione", true], ["Mai", "entrambi: ognuno guarda il MAC e agisce solo se lo riguarda"]]),
      text: "Le LAN A e B sono collegate **sia** dal bridge B1 **sia** dal router R1, e tutti e due conoscono tutti gli indirizzi. Chi inoltra il pacchetto?|Dipende dall'**indirizzo MAC di destinazione** della trama. Se l'host ha messo il **MAC del router**, per esempio perché lo usa come gateway, la trama è indirizzata a R1: il **router** la inoltra. Il bridge sa che quel MAC sta sulla LAN A e la **filtra**." }),
    st({ at: "C", sl: "in parallelo: verso l'host", title: "Se il MAC è quello dell'host di B, inoltra il bridge", pn: { par: 2, lines: ["L'host manda la trama direttamente al MAC dell'host di B", "Il bridge inoltra, il router la ignora"] },
      tb: tab("Pacchetto IP da LAN A a LAN B", [["MAC destinazione = host di B", "inoltra il bridge B1", true], ["Il router", "non è il destinatario della trama: la ignora"], ["Risposta corretta", "o il bridge o il router, a seconda del MAC di destinazione", true]]),
      text: "Se invece la trama ha come destinazione il **MAC dell'host della LAN B** (per esempio perché l'host lo ha trovato con ARP, attraverso il bridge), il **bridge** vede che quel MAC sta dall'altra parte e la **inoltra**. Il router la ignora: non è indirizzata a lui.|Quindi il pacchetto passa **o dal bridge o dal router**, mai da entrambi, a seconda dell'**indirizzo MAC di destinazione**." }),
    st({ sl: "riepilogo", title: "Riepilogo: bridge", pn: { part: 1, lines: ["Bridge: domini di collisione separati, ritardo, trasparente", "Guadagno solo con traffico locale · in parallelo decide il MAC"] },
      tb: tab("Da ricordare", [["Bridge", "separa i domini di collisione, aggiunge ritardo, è trasparente"], ["Prestazioni", "migliorano solo se il traffico resta nei segmenti", true], ["Bridge e router in parallelo", "inoltra chi è indicato dal MAC di destinazione", true]]),
      text: "Un **bridge** separa i domini di collisione, aggiunge un po' di **ritardo** ed è **trasparente** per i nodi. Il traffico smaltito migliora solo se il traffico è **locale** ai segmenti.|Con bridge e router **in parallelo**, a inoltrare è il bridge o il router secondo l'**indirizzo MAC di destinazione** della trama." })
  ];
  return { id: "bridge", title: "Bridge: partizione della LAN e località del traffico", tag: "T5 · LAN", sub: "Domini di collisione, ritardo e trasparenza del bridge, quando conviene davvero, bridge e router in parallelo.",
    nodes, links, steps, lanes: ["A", "B", "C"], topo: true, panel: s2 => bridgePanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
