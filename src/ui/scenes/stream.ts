import type { PanelData, SceneDef, Step, StepTable, Frame } from "./types";
import { esc } from "../dom";

export function streamPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`, H = "fill:#f7d154;font-weight:700;font-size:11px";
  let s = "";
  if (pn.k === "jit" || pn.k === "play") {
    const DL = [60, 95, 70, 130, 80, 65, 110, 75], X = (t: number) => 70 + t * 0.95, d = pn.d;
    s += T(8, 108, pn.k === "jit" ? "Inviati ogni 20 ms, arrivano con ritardi diversi" : `Playout delay ${d} ms dopo l'invio`, H);
    ([["inviato", 130], ["arrivato", 170]] as [string, number][]).concat(pn.k === "play" ? [["riprodotto", 212]] : []).forEach(([l, y]) => s += T(8, y + 4, l, "fill:var(--st-mut);font-size:9px") + `<line x1="66" y1="${y}" x2="352" y2="${y}" stroke="#22325a"/>`);
    DL.forEach((dl, k) => { const ts = k * 20, ta = ts + dl, late = d && dl > d, col = late ? "#ff8fb1" : "#62a8ff";
      s += `<circle cx="${X(ts)}" cy="130" r="4" fill="#62a8ff"/><line x1="${X(ts)}" y1="134" x2="${X(ta)}" y2="166" stroke="${col}" stroke-opacity=".6"/><circle cx="${X(ta)}" cy="170" r="4" fill="${col}"/>`;
      if (pn.k === "play") { const tp = ts + d; s += late ? T(X(tp), 216, "✕", "fill:#ff8fb1;font-size:12px;font-weight:700", "middle") : `<rect x="${X(tp) - 7}" y="205" width="16" height="14" rx="2" fill="#4fe0a8" fill-opacity=".8"/>`; } });
    if (pn.k === "play") s += `<line x1="${X(0)}" y1="124" x2="${X(d)}" y2="205" stroke="#f7d154" stroke-dasharray="3 3"/>` + T(X(d) + 4, 200, "d = " + d + " ms", "fill:#f7d154;font-size:9px");
    if (pn.k === "jit") s += T(70, 196, "variazione del ritardo = jitter (60–130 ms)", "fill:#ff8fb1;font-size:9.5px");
  }
  if (pn.k === "delay") {
    s += T(8, 108, "Quanto si può aspettare prima di riprodurre?", H);
    const X = (ms: number) => 40 + Math.log10(ms / 10) * 100;
    ([[10, "10 ms"], [100, "100 ms"], [1000, "1 s"], [10000, "10 s"]] as [number, string][]).forEach(([v, l]) => s += `<line x1="${X(v)}" y1="120" x2="${X(v)}" y2="226" stroke="#22325a" stroke-dasharray="2 3"/>` + T(X(v), 238, l, "fill:var(--st-mut);font-size:9px", "middle"));
    s += `<rect x="${X(10)}" y="132" width="${X(400) - X(10)}" height="16" rx="3" fill="#ff8fb1" fill-opacity=".5"/>` + T(X(10) + 4, 144, "VoIP: sotto 150–400 ms", "fill:var(--st-ink);font-weight:700");
    s += `<rect x="${X(10)}" y="164" width="${X(10000) - X(10)}" height="16" rx="3" fill="#4fe0a8" fill-opacity=".45"/>` + T(X(10) + 4, 176, "Streaming registrato: anche secondi", "fill:var(--st-ink);font-weight:700");
    s += `<line x1="${X(2000)}" y1="122" x2="${X(2000)}" y2="214" stroke="#f7d154" stroke-width="2"/>` + T(X(2000), 226, "2 s", "fill:#f7d154;font-weight:700", "middle") + T(X(2000) - 6, 160, "✕", "fill:#ff8fb1;font-size:12px;font-weight:700", "end") + T(X(2000) + 6, 196, "✓", "fill:#4fe0a8;font-size:12px;font-weight:700");
  }
  if (pn.k === "dash") {
    s += T(8, 108, "DASH: a ogni pezzo il client sceglie la qualità", H);
    const Y = (r: number) => 230 - r * 22, BW = [3.5, 3.2, 1.6, 1.2, 2.4, 4.3, 4.6, 2.2], R = [1, 2, 3.6];
    R.forEach((r, k) => s += `<line x1="60" y1="${Y(r)}" x2="350" y2="${Y(r)}" stroke="#22325a" stroke-dasharray="2 3"/>` + T(56, Y(r) + 3, ["480p", "720p", "1080p"][k], "fill:var(--st-mut);font-size:8.5px", "end"));
    s += `<path d="${BW.map((b, k) => `${k ? "L" : "M"}${64 + k * 36},${Y(b)}L${64 + (k + 1) * 36},${Y(b)}`).join("")}" fill="none" stroke="#7d8fb8" stroke-width="1.5"/>` + T(350, Y(4.6) - 6, "banda", "fill:#7d8fb8;font-size:9px", "end");
    BW.forEach((b, k) => { const r = R.filter(x => x <= b * .9).pop() || R[0]; s += `<rect x="${66 + k * 36}" y="${Y(r)}" width="32" height="${230 - Y(r)}" rx="2" fill="#f7d154" fill-opacity=".45"/>`; });
    s += T(64, 246, "pezzi di qualche secondo, chiesti con HTTP GET", "fill:var(--st-ink);font-size:9.5px");
  }
  if (pn.k === "voip") {
    s += T(8, 108, "Due modi di trasportare i media", H);
    const stk = (x: number, title: string, rows: unknown[], col: string) => { let h = T(x + 70, 128, title, `fill:${col};font-weight:700;font-size:10.5px`, "middle"); rows.forEach((r: unknown, k: number) => h += `<rect x="${x}" y="${136 + k * 24}" width="140" height="20" rx="4" fill="${col}" fill-opacity="${.18 + .1 * k}" stroke="${col}"/>` + T(x + 70, 150 + k * 24, r, "fill:var(--st-ink);font-weight:700", "middle")); return h; };
    s += stk(14, "VoIP (tempo reale)", ["SIP · RTP", "UDP", "IP"], "#ff8fb1") + stk(204, "DASH (registrato)", ["DASH", "HTTP", "TCP", "IP"], "#62a8ff");
    s += T(84, 222, "SIP: sessione · RTP: voce", "fill:var(--st-mut);font-size:8.5px", "middle") + T(274, 246, "niente RTP", "fill:var(--st-mut);font-size:8.5px", "middle");
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const stream: SceneDef = (() => {
  const nodes = [{ id: "S", name: "Sorgente", short: "Sorg.", sub: "", x: 40, y: 46, icon: "server" }, { id: "N", name: "Internet", short: "Rete", sub: "", x: 180, y: 46, icon: "cloud" }, { id: "C", name: "Ricevitore", short: "Ricev.", sub: "", x: 320, y: 46, icon: "pc" }];
  const links = [{ id: "S-N", a: "S", b: "N" }, { id: "N-C", a: "N", b: "C" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const P = ["S", "N", "C"], FR = (c: string, t: string, proto: string, info: string, from?: string|undefined, to?: string|undefined): Frame => ({ from: from || "S", to: to || "C", c, t, src: "sorgente", dst: "ricevitore", proto, info });
  const rtp = { k: "RTP", L: 7, b: 12, name: "RTP", sum: "voce in tempo reale, su UDP", f: [["pt", "Payload type", "tipo di codifica (es. G.711)"], ["seq", "Sequence number", "accorgersi di perdite e disordine"], ["ts", "Timestamp", "quando riprodurre il campione"], ["gar", "Garanzie", "nessuna: né consegna né tempi"]] };
  const udp = { k: "UDP", L: 4, b: 8, name: "UDP", sum: "niente ritrasmissioni", f: [["r", "Ritrasmissione", "no: un pacchetto in ritardo è inutile"]] };
  const voice = { k: "Voce", L: 7, b: 26, name: "20 ms di voce", sum: "un campione audio", f: [["d", "Durata", "20 ms"]] };
  const steps: Step[] = [
    { at: "C", sl: "jitter", title: "Il problema: ritardi variabili (jitter)", pkt: [udp, rtp, voice], moves: [{ p: P, c: "data" }], fr: FR("data", "0,000", "RTP", "voce ogni 20 ms"), pn: { k: "jit", lines: ["Se li suonassi appena arrivano, l'audio salterebbe", "Ritardo variabile = jitter"] },
      tb: tab("Lo streaming", [["Sorgente", "manda pezzi a ritmo costante (es. 20 ms di voce)"], ["Rete", "ogni pacchetto trova code diverse"], ["Jitter", "variazione del ritardo da un pacchetto all'altro", true], ["Ricevitore", "deve riprodurre a ritmo costante"]]),
      text: "In una trasmissione multimediale la sorgente manda i pezzi a **ritmo costante**, per esempio un pacchetto ogni 20 ms di voce.|La rete però li consegna con **ritardi diversi**: ognuno trova code diverse nei router. Questa variazione si chiama **jitter**.|Se il ricevitore riproducesse ogni pezzo appena arriva, l'audio andrebbe a scatti e con buchi." },
    { at: "C", sl: "buffer corto", title: "Playout delay troppo corto: pezzi in ritardo persi", pkt: [], sx: "Qui conta quando il ricevitore riproduce.", pn: { k: "play", d: 90, lines: ["Chi arriva dopo il suo istante di riproduzione è inutile", "Ritardo d troppo piccolo: buchi nell'audio"] },
      tb: tab("Riproduzione con ritardo d", [["Regola", "il pezzo inviato al tempo t si riproduce a t + d"], ["Se arriva prima", "aspetta nel buffer"], ["Se arriva dopo t + d", "è inutile: si scarta", true]]),
      text: "Il ricevitore fissa un **playout delay** d: il pezzo inviato al tempo t viene riprodotto al tempo **t + d**, sempre con lo stesso passo.|Chi arriva prima aspetta in un **buffer**. Chi arriva **dopo** il suo istante è inutile e si scarta: con d = 90 ms qui se ne perdono tre (le ✕)." },
    { at: "C", sl: "playout buffer", title: "Con il playout buffer la riproduzione è continua", pkt: [], sx: "Qui conta quando il ricevitore riproduce.", pn: { k: "play", d: 140, lines: ["Il buffer assorbe il jitter in cambio di un po' di ritardo", "Playout buffer = compensare i ritardi di rete"] },
      tb: tab("Playout buffer", [["Serve a", "compensare i ritardi variabili della rete nello streaming", true], ["Prezzo", "un ritardo iniziale d"], ["Non serve a", "evitare la congestione, fare caching, gestire ritrasmissioni"], ["Dove sta", "nel ricevitore"]]),
      text: "Con d = 140 ms tutti i pezzi arrivano in tempo e l'audio è **continuo**. Il **playout buffer** sta nel ricevitore e serve proprio a **compensare i ritardi variabili della rete** nello streaming.|Il prezzo è un **ritardo iniziale**. Non evita la congestione (non cambia il traffico), non è una cache per accedere prima ai contenuti, e non gestisce ritrasmissioni." },
    { at: "C", sl: "quanto aspettare", title: "Quanto ritardo si può accettare?", pkt: [], sx: "Qui conta quanto ritardo tollera l'applicazione.", pn: { k: "delay", lines: ["Un video registrato può aspettare; una telefonata no", "2 s: sì per lo streaming registrato, no per il VoIP"] },
      tb: tab("Ritardo accettabile", [["VoIP, videochiamata", "sotto 150 ms ottimo, oltre 400 ms la conversazione diventa difficile"], ["Streaming di contenuti memorizzati", "anche qualche secondo: si aspetta solo all'inizio", true], ["Playout delay di 2 s", "va bene per lo streaming registrato, non per il VoIP", true]]),
      text: "Il playout delay si sceglie in base all'applicazione.|Per un **contenuto memorizzato** (un film, un video) aspettare **qualche secondo** all'inizio non dà fastidio: dopo, la riproduzione è fluida.|In una **telefonata** invece ogni battuta arriva in ritardo: sopra i **150 ms** si sente, oltre i **400 ms** si parla uno sopra l'altro. Un playout delay di **2 secondi** va quindi bene per lo streaming registrato ma **non per il VoIP**." },
    { at: "S", sl: "DASH", title: "DASH: streaming adattivo su HTTP", pkt: [{ k: "TCP", L: 4, b: 10, name: "TCP", sum: "affidabile", f: [["p", "Porta", "443 / 80"]] }, { k: "HTTP", L: 7, b: 22, name: "HTTP GET", sum: "chiede un pezzo alla qualità scelta", f: [["get", "GET", "/film/720p/pezzo-0042.m4s"], ["mpd", "Manifest (MPD)", "elenca pezzi e qualità disponibili"]] }],
      moves: [{ p: ["C", "N", "S"], c: "http" }], fr: FR("http", "5,000", "HTTP", "GET pezzo 42 a 720p", "C", "S"), pn: { k: "dash", lines: ["Banda scende → pezzi a bit rate più basso", "Compromesso fra banda disponibile e qualità"] },
      tb: tab("DASH (Dynamic Adaptive Streaming over HTTP)", [["Contenuto", "lo stesso, in più versioni a bit rate diversi", true], ["Pezzi", "di pochi secondi, descritti nel manifest (MPD)"], ["Client", "sceglie la qualità di ogni pezzo in base alla banda"], ["Trasporto", "HTTP su TCP, non RTP", true]]),
      text: "**DASH** (Dynamic Adaptive Streaming over HTTP) è come funzionano YouTube e Netflix. Il video è preparato in **più versioni a bit rate diversi** e tagliato in **pezzi** di pochi secondi.|Il client li chiede uno alla volta con normali **GET HTTP**, e per ognuno sceglie la qualità in base alla **banda** che sta misurando: un **compromesso** fra banda e qualità.|Viaggia su **HTTP**, quindi su **TCP**. Non c'entra con **RTP** e con la telefonia: \"imbustato in RTP per il VoIP\" è falso." },
    { at: "C", sl: "VoIP: SIP e RTP", title: "VoIP: SIP apre la chiamata, RTP porta la voce", pkt: [udp, rtp, voice], moves: [{ p: P, c: "sig" }], fr: FR("sig", "0,000", "SIP", "INVITE: chiama, trova dove è il chiamato"), pn: { k: "voip", lines: ["RTP: numeri di sequenza e timestamp, nessuna garanzia", "SIP = sessioni; RTP = trasporto dei media"] },
      tb: tab("VoIP", [["SIP", "apre e chiude la sessione (INVITE, BYE), trova l'indirizzo del chiamato", true], ["RTP", "porta audio e video: tipo di codifica, numero di sequenza, timestamp", true], ["RTP garantisce i tempi?", "NO: viaggia su UDP, best effort"], ["Ritrasmissioni", "no: un pacchetto di voce in ritardo è inutile"]]),
      text: "Nella telefonia su Internet lavorano due protocolli.|**SIP** è la **segnalazione**: con INVITE **apre** la chiamata, con BYE la **chiude**, e tramite i suoi server **trova l'indirizzo** attuale del chiamato.|**RTP** porta la **voce e il video**: aggiunge **numero di sequenza** e **timestamp**, così il ricevitore si accorge delle perdite e sa quando riprodurre ogni pezzo. Ma **non garantisce** né la consegna né i tempi: viaggia su **UDP**, in best effort. A compensare il jitter ci pensa il playout buffer." },
    { at: "C", sl: "riepilogo", title: "Riepilogo", pkt: [], sx: "Riepilogo: nessun pacchetto nuovo.", pn: { k: "voip", lines: ["Playout buffer: compensa il jitter, costa ritardo", "2 s: streaming sì, VoIP no · RTP non garantisce nulla"] },
      tb: tab("Da ricordare", [["Playout buffer", "compensa i ritardi variabili (jitter)", true], ["Playout delay 2 s", "ok per contenuti memorizzati, non per il VoIP"], ["DASH", "più bit rate, scelta adattiva, su HTTP/TCP"], ["SIP", "apre e chiude, localizza il chiamato"], ["RTP", "audio/video su UDP, nessuna garanzia di tempo reale", true]]),
      text: "Il **playout buffer** compensa il **jitter** in cambio di un ritardo iniziale, accettabile in secondi per lo **streaming registrato** ma non per il **VoIP**.|**DASH** fa streaming adattivo su **HTTP**, scegliendo il bit rate in base alla banda.|Nel **VoIP**, **SIP** apre e chiude le sessioni e trova il chiamato; **RTP** porta i media su UDP senza garantire consegna né tempi." }
  ];
  return { id: "stream", title: "Multimedia: playout buffer, DASH, VoIP", tag: "T8 · applicazione", sub: "Jitter e playout buffer, quanto ritardo tollerano streaming e VoIP, DASH adattivo su HTTP, SIP e RTP.",
    nodes, links, steps, lanes: ["S", "N", "C"], topo: true, panel: s2 => streamPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
