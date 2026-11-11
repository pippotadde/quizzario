import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

/* ===== Scena 15 · Mezzi trasmissivi e velocità (fase 4, blocco 10) ===== */
export function mediaPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  let s = "";
  if (pn.diff) {
    const X0 = 40, W = 300, n = 8, w = W / n, sig = [1, -1, 1, 1, -1, 1, -1, -1], noise = (k: number) => [0, 6, -4, 10, 2, -8, 5, 0][k];
    const path = (y0: number, sg: number) => sig.map((v, k) => `${k ? "L" : "M"}${X0 + k * w},${y0 - sg * v * 12 - noise(k)}L${X0 + (k + 1) * w},${y0 - sg * v * 12 - noise(k)}`).join("");
    s += T(8, 104, "Una coppia: stesso segnale con segno opposto", "fill:#f7d154;font-weight:700;font-size:11px");
    s += T(8, 136, "filo a", "fill:#62a8ff;font-size:9px") + `<path d="${path(132, 1)}" fill="none" stroke="#62a8ff" stroke-width="2"/>`;
    s += T(8, 176, "filo b", "fill:#ffb454;font-size:9px") + `<path d="${path(172, -1)}" fill="none" stroke="#ffb454" stroke-width="2"/>`;
    s += T(X0 + W / 2, 198, "il disturbo (ondulazione) arriva uguale su a e b", "fill:#ff8fb1;font-size:9px", "middle");
    s += T(8, 226, "a − b", "fill:#4fe0a8;font-size:9px;font-weight:700") + `<path d="${sig.map((v, k) => `${k ? "L" : "M"}${X0 + k * w},${222 - v * 14}L${X0 + (k + 1) * w},${222 - v * 14}`).join("")}" fill="none" stroke="#4fe0a8" stroke-width="2.4"/>`;
  }
  if (pn.mk) {
    const X = (v: number) => 30 + v * 25.5, y = 210;
    s += T(8, 104, pn.t || "Velocità massima, ordine di grandezza", "fill:#f7d154;font-weight:700;font-size:11px");
    s += `<line x1="30" y1="${y}" x2="340" y2="${y}" stroke="#7d8fb8"/>`;
    ([[0, "1 bit/s"], [3, "kbit/s"], [6, "Mbit/s"], [9, "Gbit/s"], [12, "Tbit/s"]] as [number, string][]).forEach(([v, l]) => s += `<line x1="${X(v)}" y1="${y - 4}" x2="${X(v)}" y2="${y + 4}" stroke="#7d8fb8"/>` + T(X(v), y + 16, l, "fill:var(--st-mut);font-size:9px", "middle"));
    pn.mk.forEach(([lab, lo, hi, col, hl]: [string, number, number, string, boolean], k: number) => { const yy = 120 + k * 18;
      s += `<rect x="${X(lo)}" y="${yy}" width="${Math.max(6, X(hi) - X(lo))}" height="11" rx="3" fill="${col}" fill-opacity="${hl ? .95 : .35}" stroke="${col}"/><line x1="${X(hi)}" y1="${yy + 11}" x2="${X(hi)}" y2="${y}" stroke="${col}" stroke-opacity="${hl ? .7 : .2}" stroke-dasharray="2 3"/>` +
        T(X(lo) - 4, yy + 9.5, lab, `font-size:9.5px;fill:${hl ? col : "var(--st-mut)"};font-weight:${hl ? 700 : 400}`, "end"); });
  }
  if (pn.dist) {
    s += T(8, 104, "Distanza senza amplificatori (km, scala logaritmica)", "fill:#f7d154;font-weight:700;font-size:11px");
    const X = (v: number) => 96 + (v + 1) * 41;
    ([[-1, "0,1"], [0, "1"], [1, "10"], [2, "100"], [3, "1000"], [4, "10⁴"], [5, "10⁵"]] as [number, string][]).forEach(([v, l]) => s += `<line x1="${X(v)}" y1="116" x2="${X(v)}" y2="212" stroke="#22325a" stroke-dasharray="2 3"/>` + T(X(v), 224, l, "fill:var(--st-mut);font-size:9px", "middle"));
    pn.dist.forEach(([lab, v, txt, col, hl]: [string, number, string, string, boolean], k: number) => { const yy = 120 + k * 23;
      s += T(8, yy + 11, lab, `font-size:10px;fill:${hl ? col : "var(--st-ink)"};font-weight:${hl ? 700 : 400}`) + `<rect x="${X(-1)}" y="${yy + 1}" width="${X(v) - X(-1)}" height="13" rx="3" fill="${col}" fill-opacity="${hl ? .9 : .45}"/>` + T(Math.min(X(v) + 4, 300), yy + 11, txt, "fill:var(--st-ink);font-size:9px"); });
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const media: SceneDef = (() => {
  const nodes = [{ id: "T", name: "Trasmettitore", short: "Tx", sub: "", x: 56, y: 46, icon: "pc" }, { id: "R", name: "Ricevitore", short: "Rx", sub: "", x: 304, y: 46, icon: "pc" }];
  const links = [{ id: "T-R", a: "T", b: "R" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const C = { dp: "#62a8ff", cx: "#ffb454", fo: "#4fe0a8", wf: "#c792ea" };
  const MK = (h: string) => [["Doppino", 8.5, 10, C.dp, h === "dp"], ["Coassiale", 6, 8.5, C.cx, h === "cx"], ["Wi-Fi", 9, 9.7, C.wf, h === "wf"], ["Fibra", 10, 12.3, C.fo, h === "fo"]];
  const st = (o: StepIn): Step => Object.assign({ at: "T", pkt: [], sx: "Nessuna trama: qui conta il mezzo fisico." }, o);
  const steps: Step[] = [
    st({ sl: "i mezzi", title: "Mezzi trasmissivi: guidati e non guidati", pn: { mk: MK(""), lines: ["Ogni mezzo ha la sua velocità massima tipica", "Agli esami si chiede l'ordine di grandezza"] },
      tb: tab("Mezzi trasmissivi", [["Guidati, elettrici", "doppino (UTP), cavo coassiale"], ["Guidati, ottici", "fibra ottica"], ["Non guidati", "canale radio (hertziano): Wi-Fi, cellulare, satellite"], ["Domande tipiche", "ordine di grandezza della velocità, distanza senza amplificatori"]]),
      text: "Il segnale viaggia su un **mezzo trasmissivo**. I mezzi **guidati** lo portano lungo un cavo: **doppino** e **cavo coassiale** (elettrici), **fibra ottica** (luce). I mezzi **non guidati** lo irradiano nello spazio: il **canale radio** o hertziano (Wi-Fi, cellulare, satellite).|Ogni mezzo ha una **velocità massima tipica** e una **distanza** che il segnale percorre prima di dover essere amplificato. Le domande d'esame chiedono quasi sempre l'**ordine di grandezza**: bit/s, kbit/s, Mbit/s, Gbit/s o Tbit/s." }),
    st({ sl: "UTP: differenziale", title: "Doppino UTP: il segnale è la differenza tra i due fili", pn: { diff: 1, lines: ["Il ricevitore misura a − b: il disturbo comune sparisce", "Grazie all'intreccio i disturbi arrivano uguali"] },
      tb: tab("Doppino UTP (Unshielded Twisted Pair)", [["Struttura", "4 coppie di fili di rame intrecciati, senza schermo"], ["Segnale", "differenza di tensione tra i due fili della stessa coppia", true], ["Disturbi", "arrivano uguali sui due fili e si cancellano"], ["Non usa", "la terra come riferimento, né una calza (non c'è)"]]),
      text: "Il **doppino** è fatto di coppie di fili di rame **intrecciati**. UTP vuol dire **Unshielded**: **non schermato**, quindi **niente calza metallica**.|La trasmissione è **differenziale**: sul filo a va il segnale, sul filo b lo stesso con segno opposto, e il ricevitore guarda la **differenza di tensione tra i due fili della stessa coppia**. Un disturbo esterno arriva **uguale** su entrambi (l'intreccio serve a questo) e nella differenza **si cancella**.|Quindi non si confrontano coppie diverse, e non si usa la terra come riferimento." }),
    st({ sl: "doppino: Gbit/s", title: "Doppino: fino all'ordine dei Gbit/s", pn: { mk: MK("dp"), lines: ["Gigabit Ethernet su cat 5e/6, 10 Gbit/s su cat 6a", "Doppino → ordine dei Gbit/s"] },
      tb: tab("Velocità sul doppino", [["ADSL sulla linea telefonica", "Mbit/s, su qualche km"], ["Ethernet su UTP cat 5e/6", "1 Gbit/s fino a 100 m", true], ["Cat 6a", "10 Gbit/s fino a 100 m"]]),
      text: "Sul doppino moderno si arriva all'**ordine dei Gbit/s**: **Gigabit Ethernet** su cavo di categoria 5e o 6, e anche 10 Gbit/s su categoria 6a, su distanze fino a 100 m.|Le velocità da Mbit/s sono quelle dell'**ADSL**, che usa il vecchio doppino telefonico su distanze di chilometri. Ma la domanda chiede la **massima**: Gbit/s." }),
    st({ sl: "coassiale: Mbit/s", title: "Cavo coassiale: centinaia di Mbit/s, ordine dei Mbit/s", pn: { mk: MK("cx"), lines: ["Conduttore centrale + calza metallica", "Nei lucidi: centinaia di Mbit/s → ordine Mbit/s"] },
      tb: tab("Cavo coassiale", [["Struttura", "conduttore centrale, isolante, calza metallica, guaina"], ["Pregio", "la calza scherma dai disturbi"], ["Velocità nei lucidi", "fino a qualche centinaio di Mbit/s", true], ["Uso", "vecchie Ethernet, TV via cavo"]]),
      text: "Il **cavo coassiale** ha un **conduttore centrale** circondato da isolante e da una **calza metallica** che fa da schermo. Era usato nelle prime Ethernet e nella TV via cavo.|Nei lucidi del corso la sua velocità arriva a **qualche centinaio di Mbit/s**: l'ordine di grandezza da segnare è quindi **Mbit/s**. Attenzione a non confonderlo col doppino moderno, che nei lucidi sta sopra (Gbit/s)." }),
    st({ sl: "fibra: Tbit/s", title: "Fibra ottica: fino all'ordine dei Tbit/s", pn: { mk: MK("fo"), lines: ["Più lunghezze d'onda nella stessa fibra (WDM)", "Fibra → ordine dei Tbit/s, il mezzo più veloce"] },
      tb: tab("Fibra ottica", [["Segnale", "luce in un nucleo di vetro"], ["Attenuazione", "bassissima (decimi di dB al km)"], ["Disturbi elettromagnetici", "immune"], ["Velocità", "ordine dei Tbit/s con WDM", true], ["Amplificatori", "servono comunque, ogni decine di km"]]),
      text: "La **fibra ottica** porta **luce** in un nucleo di vetro. Ha **attenuazione bassissima** ed è **immune ai disturbi elettromagnetici**.|È il mezzo più veloce: usando **più lunghezze d'onda** insieme nella stessa fibra (**WDM**, multiplazione a divisione di lunghezza d'onda) si arriva all'**ordine dei Tbit/s**.|Anche lei però, sulle lunghe tratte, ha bisogno di **amplificatori ottici** ogni qualche decina di km." }),
    st({ sl: "Wi-Fi: Gbit/s", title: "Wi-Fi oggi: alcuni Gbit/s", pn: { mk: MK("wf"), lines: ["802.11ac / ax (Wi-Fi 5 / 6): fino a qualche Gbit/s", "Wi-Fi oggi → alcuni Gbit/s"] },
      tb: tab("Velocità del Wi-Fi", [["Vecchi standard (802.11b/g)", "decine di Mbit/s"], ["802.11ac / ax", "alcuni Gbit/s (teorici)", true], ["Centinaia di Gbit/s o Tbit/s", "solo la fibra"]]),
      text: "Il **Wi-Fi** è un mezzo radio condiviso. I vecchi standard arrivavano a **decine di Mbit/s**; quelli recenti, **802.11ac** e **802.11ax** (Wi-Fi 5 e 6), arrivano in teoria ad **alcuni Gbit/s**, usando canali larghi, modulazioni dense e più antenne (MIMO).|Centinaia di Gbit/s o Tbit/s restano fuori portata: sono da fibra." }),
    st({ sl: "distanza", title: "Distanza senza amplificatori: vince la radio", pn: { dist: [["Doppino", 0.5, "qualche km (ADSL)", C.dp], ["Coassiale", 0.5, "qualche km", C.cx], ["Fibra", 2, "decine–100 km", C.fo], ["Satellite", 4.56, "36 000 km", C.wf, 1]], lines: ["Un satellite geostazionario sta a 36 000 km", "Nessun amplificatore lungo la tratta: la radio"] },
      tb: tab("Senza amplificazione lungo la tratta", [["Doppino", "pochi km: attenua molto"], ["Coassiale", "attenua meno, ma distanze limitate"], ["Fibra", "decine di km, poi amplificatori ottici"], ["Radio / satellite", "migliaia di km, nulla in mezzo", true]]),
      text: "Qui la domanda non è la velocità ma la **distanza** che il segnale fa **senza essere amplificato lungo la tratta**.|I mezzi guidati attenuano in proporzione alla lunghezza del cavo: il **doppino** pochi km, il **coassiale** poco di più, la **fibra** decine di km prima di un **amplificatore ottico**.|Il **canale hertziano** (radio, satellite) non ha niente in mezzo: un satellite geostazionario sta a **36 000 km** dalla Terra e il collegamento li copre senza amplificatori lungo la tratta. Vince la radio." }),
    st({ at: "R", sl: "riepilogo", title: "Riepilogo: ordini di grandezza da ricordare", pn: { mk: MK("all").map((m) => [m[0], m[1], m[2], m[3], true]), lines: ["Coassiale Mbit/s · doppino e Wi-Fi Gbit/s · fibra Tbit/s", "Più lontano senza amplificatori: radio e satellite"] },
      tb: tab("Da ricordare", [["Doppino (UTP)", "Gbit/s · segnale differenziale nella coppia"], ["Coassiale", "Mbit/s (centinaia) · calza schermante"], ["Fibra ottica", "Tbit/s · bassa attenuazione, immune ai disturbi"], ["Wi-Fi", "alcuni Gbit/s"], ["Distanza senza amplificatori", "radio, satellite", true]]),
      text: "Gli ordini di grandezza secondo i lucidi: **coassiale** Mbit/s (centinaia), **doppino** Gbit/s, **Wi-Fi** alcuni Gbit/s, **fibra** Tbit/s.|Il doppino trasmette con la **differenza di tensione tra i due fili della stessa coppia**. La **distanza maggiore senza amplificazione** si copre col **canale hertziano** (radio, satellite)." })
  ];
  return { id: "media", title: "Mezzi trasmissivi e velocità", tag: "T3 · livello fisico", sub: "Doppino UTP e trasmissione differenziale, coassiale, fibra con WDM, Wi-Fi: ordini di grandezza della velocità e distanza senza amplificatori.",
    nodes, links, steps, lanes: ["T", "R"], topo: true, panel: s2 => mediaPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
