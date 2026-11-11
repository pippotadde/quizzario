import type { PanelData, SceneDef, Step, StepIn, StepTable } from "./types";
import { esc } from "../dom";

export function accessPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  const T = (x: number, y: number, t: unknown, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10px;${st || ""}">${esc(t)}</text>`;
  const CU = "#ffb454", FO = "#4fe0a8", HL = "#f7d154";
  let s = "";
  if (pn.net !== undefined) {
    s += T(8, 104, "Casa ← rete di accesso → centrale", `fill:${HL};font-weight:700;font-size:11px`);
    const X0 = 100, X1 = 330, rows: [string, [number, number, string, string][], string][] = [["ADSL", [[0, 1, CU, "rame, qualche km"]], "adsl"], ["FTTC + VDSL", [[0, .18, CU, "rame"], [.18, 1, FO, "fibra fino alla cabina"]], "fttc"], ["FTTH", [[0, 1, FO, "fibra fino a casa"]], "ftth"]];
    rows.forEach(([lab, segs, id], k) => { const y = 132 + k * 40, on = !pn.net || pn.net === id;
      s += T(8, y + 4, lab, `fill:${on ? "var(--st-ink)" : "var(--st-mut)"};font-weight:${pn.net === id ? 700 : 400}`);
      segs.forEach(([a, b, c, t]) => { const xa = X0 + a * (X1 - X0), xb = X0 + b * (X1 - X0);
        s += `<line x1="${xa}" y1="${y}" x2="${xb}" y2="${y}" stroke="${c}" stroke-width="${c === FO ? 3 : 5}" stroke-opacity="${on ? 1 : .3}"${c === CU ? "" : ""}/>` + T((xa + xb) / 2, y + 15, t, `fill:${on ? c : "var(--st-mut)"};font-size:9px`, "middle"); });
      s += `<circle cx="${X0}" cy="${y}" r="4" fill="var(--st-ink)" fill-opacity="${on ? 1 : .3}"/><rect x="${X1 - 4}" y="${y - 5}" width="9" height="10" rx="2" fill="var(--st-ink)" fill-opacity="${on ? 1 : .3}"/>`;
      if (id === "fttc") s += `<rect x="${X0 + .18 * (X1 - X0) - 4}" y="${y - 6}" width="8" height="12" rx="2" fill="${HL}" fill-opacity="${on ? 1 : .3}"/>`;
    });
    s += T(X0, 242, "casa", "fill:var(--st-mut);font-size:9px", "middle") + T(X1, 242, "centrale", "fill:var(--st-mut);font-size:9px", "middle") + T(X0 + .18 * (X1 - X0), 242, "cabina", `fill:${HL};font-size:9px`, "middle");
  }
  if (pn.spec) {
    const asym = pn.spec === 2, y = 214, X = (f: number) => 40 + f * 290;
    s += T(8, 104, asym ? "ADSL: tanta banda in discesa, poca in salita" : "Lo spettro del doppino diviso in bande", `fill:${HL};font-weight:700;font-size:11px`);
    s += `<line x1="36" y1="${y}" x2="340" y2="${y}" stroke="#7d8fb8"/>` + T(340, y + 14, "frequenza →", "fill:var(--st-mut);font-size:9px", "end");
    const bands: [number, number, string, string, string][] = [[0, .03, "#c792ea", "voce", "0–4 kHz"], [.07, .2, "#62a8ff", "upload", "↑ salita"], [.22, 1, FO, "download", "↓ discesa"]];
    bands.forEach(([a, b, c, lab, sub], k) => { const h = k === 0 ? 46 : asym ? (k === 1 ? 26 : 70) : 52, on = !asym || k > 0;
      s += `<rect x="${X(a)}" y="${y - h}" width="${X(b) - X(a)}" height="${h}" rx="3" fill="${c}" fill-opacity="${on ? .55 : .25}" stroke="${c}"/>` +
        T((X(a) + X(b)) / 2 + (k === 0 ? 4 : 0), y - h - 14, lab, `fill:${c};font-weight:700;font-size:9.5px`, "middle") + T((X(a) + X(b)) / 2 + (k === 0 ? 4 : 0), y - h - 4, sub, "fill:var(--st-mut);font-size:8.5px", "middle"); });
    if (!asym) s += T(X(.015), y + 26, "filtro passa-basso → telefono", "fill:#c792ea;font-size:9px") + T(X(.015), y + 39, "filtro passa-alto → modem", `fill:${FO};font-size:9px`);
    else s += T(X(.61), y - 30, "fino a ~20 Mbit/s", "fill:var(--st-ink);font-size:9.5px;font-weight:700", "middle") + T(X(.135), y + 26, "~1 Mbit/s", "fill:#62a8ff;font-size:9.5px;font-weight:700", "middle");
  }
  if (pn.rate) {
    s += T(8, 104, "Bit rate e lunghezza del rame (valori indicativi)", `fill:${HL};font-weight:700;font-size:11px`);
    const X = (km: number) => 52 + km / 3 * 280, Y = (m: number) => 232 - m / 100 * 104;
    s += `<line x1="52" y1="232" x2="336" y2="232" stroke="#7d8fb8"/><line x1="52" y1="232" x2="52" y2="122" stroke="#7d8fb8"/>`;
    [0, 1, 2, 3].forEach(k => s += T(X(k), 245, k + " km", "fill:var(--st-mut);font-size:9px", "middle"));
    [0, 50, 100].forEach(m => s += T(46, Y(m) + 3, String(m), "fill:var(--st-mut);font-size:9px", "end"));
    s += T(46, 116, "Mbit/s", "fill:var(--st-mut);font-size:9px", "end");
    const vd: number[][] = [[0, 100], [.2, 95], [.4, 70], [.7, 45], [1, 30], [1.5, 15], [2, 8]], ad = [[0, 22], [1, 18], [2, 11], [3, 5]];
    const path = (p: number[][]) => p.map(([k, m], i) => `${i ? "L" : "M"}${X(k)},${Y(m)}`).join("");
    s += `<rect x="${X(0)}" y="122" width="${X(.3) - X(0)}" height="110" fill="${HL}" fill-opacity=".1"/>` + T(X(.3) + 4, 136, "← rame corto", `fill:${HL};font-size:8.5px`);
    s += `<path d="${path(vd)}" fill="none" stroke="${FO}" stroke-width="2.4"/>` + T(X(.75), Y(52), "VDSL2", `fill:${FO};font-weight:700`);
    s += `<path d="${path(ad)}" fill="none" stroke="${CU}" stroke-width="2.2"/>` + T(X(2.2), Y(20), "ADSL2+", `fill:${CU};font-weight:700`);
  }
  if (pn.pon) {
    s += T(8, 104, "FTTx: la fibra si divide con splitter passivi", `fill:${HL};font-weight:700;font-size:11px`);
    const box = (x: number, y: number, w: number, t: string, c: string) => `<rect x="${x}" y="${y - 11}" width="${w}" height="22" rx="5" fill="${c}" fill-opacity=".18" stroke="${c}"/>` + T(x + w / 2, y + 4, t, `fill:${c};font-size:9.5px;font-weight:700`, "middle");
    s += box(276, 176, 58, "OLT", FO) + T(305, 198, "centrale", "fill:var(--st-mut);font-size:8.5px", "middle");
    s += `<line x1="276" y1="176" x2="196" y2="176" stroke="${FO}" stroke-width="3"/>`;
    s += `<polygon points="196,176 172,164 172,188" fill="none" stroke="${HL}" stroke-width="1.6"/>` + T(184, 205, "splitter", `fill:${HL};font-size:9px`, "middle") + T(184, 216, "passivo", `fill:${HL};font-size:9px`, "middle");
    const ends: [number, string, string, string, number][] = [[134, "ONT", "FTTH: fibra fino a casa", FO, 0], [176, "ONT", "FTTB: fibra fino all'edificio", FO, 0], [218, "ONU", "FTTC: ONU in cabina", HL, 1]];
    ends.forEach(([y, t, lab, c, cu]) => { s += `<line x1="172" y1="176" x2="128" y2="${y}" stroke="${FO}" stroke-width="2"/>` + box(88, y, 40, t, c);
      if (cu) s += `<line x1="88" y1="${y}" x2="36" y2="${y}" stroke="${CU}" stroke-width="4"/>` + T(62, y + 18, "rame VDSL", `fill:${CU};font-size:8.5px`, "middle");
      s += T(cu ? 8 : 34, y - 15, lab, "fill:var(--st-mut);font-size:8.5px"); });
  }
  const n = (pn.lines || []).length, y0 = 300 - n * 15;
  (pn.lines || []).forEach((l: unknown, k: number) => s += T(10, y0 + k * 15, l, k === n - 1 ? "fill:#4fe0a8;font-weight:700" : "fill:var(--st-ink)"));
  return s;
}
export const access: SceneDef = (() => {
  const nodes = [{ id: "U", name: "Casa", short: "Casa", sub: "modem / ONT", x: 48, y: 46, icon: "pc" }, { id: "K", name: "Cabina", short: "Cab", sub: "armadio di strada", x: 180, y: 46, icon: "switch" }, { id: "C", name: "Centrale", short: "Centr", sub: "DSLAM / OLT", x: 312, y: 46, icon: "router" }];
  const links = [{ id: "U-K", a: "U", b: "K" }, { id: "K-C", a: "K", b: "C" }];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const st = (o: StepIn): Step => Object.assign({ at: "U", pkt: [], sx: "Nessuna trama: qui conta come arriva il collegamento fino a casa." }, o);
  const steps: Step[] = [
    st({ sl: "la rete di accesso", title: "Rete di accesso: l'ultimo tratto fino a casa", pn: { net: "", lines: ["Rame dalla centrale, fibra fino alla cabina o fino a casa", "Più la fibra si avvicina, più il rame è corto"] },
      tb: tab("Reti di accesso", [["Rete di accesso", "il tratto fra l'utente e la prima centrale dell'operatore"], ["ADSL", "doppino telefonico dalla centrale, qualche km"], ["FTTC + VDSL", "fibra fino alla cabina di strada, poi rame corto"], ["FTTH", "fibra fino a casa"]]),
      text: "La **rete di accesso** è l'ultimo tratto, quello che collega la casa dell'utente alla **centrale** dell'operatore. Dopo la centrale comincia la rete di trasporto, tutta in fibra.|Le tecnologie cambiano per **quanta fibra** arriva verso casa. Con l'**ADSL** si usa il **doppino telefonico** dalla centrale, lungo anche qualche km. Con **FTTC** la fibra arriva fino alla **cabina di strada** e da lì il rame è corto (**VDSL**). Con **FTTH** la fibra arriva **fino a casa**." }),
    st({ sl: "voce e dati: FDM", title: "DSL: voce e dati sullo stesso doppino, in frequenza", pn: { spec: 1, lines: ["Voce in basso, dati in alto, sullo stesso doppino", "Separate in frequenza → multiplazione di frequenza"] },
      tb: tab("Voce e dati sul doppino", [["Voce (telefono)", "frequenze basse, 0–4 kHz"], ["Dati (DSL)", "frequenze più alte, da decine di kHz in su"], ["Filtro (splitter)", "passa-basso verso il telefono, passa-alto verso il modem"], ["Tecnica", "multiplazione di frequenza (FDM)", true], ["Non è accesso multiplo", "sulla linea c'è un solo utente, si dividono due servizi"]]),
      text: "Sullo stesso **doppino** viaggiano insieme la **voce** del telefono e i **dati** DSL. Non si alternano nel tempo: occupano **bande di frequenza diverse**. La voce sta in basso, fino a circa **4 kHz**, i dati sopra.|A casa e in centrale un **filtro** (splitter) separa le due bande: il **passa-basso** va al telefono, il **passa-alto** al modem.|Dividere un mezzo in bande per più flussi è **multiplazione di frequenza**. Non è **accesso multiplo**: sulla linea c'è **un solo utente**, quello che si divide sono due servizi." }),
    st({ sl: "ADSL asimmetrica", title: "ADSL: asimmetrica, pensata per chi naviga", pn: { spec: 2, lines: ["Più banda in discesa (download) che in salita (upload)", "Utente residenziale: telefona e naviga come client"] },
      tb: tab("ADSL (Asymmetric DSL)", [["Asimmetrica", "banda in discesa molto più larga di quella in salita"], ["Download", "fino a circa 20 Mbit/s (ADSL2+)"], ["Upload", "circa 1 Mbit/s"], ["Pensata per", "utente residenziale: fonia e dati, accede al web come client", true], ["Non adatta a", "un server web (deve inviare tanto), collegare LAN lontane"]]),
      text: "La **A** di ADSL vuol dire **Asymmetric**: la banda per scaricare (**download**) è molto più larga di quella per inviare (**upload**).|È fatta apposta per l'**utente residenziale**: telefona sulla stessa linea e usa il **web come client**, cioè manda richieste piccole e riceve pagine, immagini e video grandi.|Un **fornitore di servizi web** con i suoi server deve invece **inviare** tanto: l'upload ridotto è il contrario di quello che gli serve. E per **collegare reti locali lontane** servono collegamenti simmetrici e veloci." }),
    st({ sl: "rame corto, bit rate alto", title: "VDSL: veloce solo se il rame è corto", pn: { rate: 1, lines: ["Il rame attenua di più le frequenze alte e i tratti lunghi", "Rame corto → più banda → modulazione a bit rate più alto"] },
      tb: tab("Perché VDSL vuole il rame corto", [["Attenuazione del rame", "cresce con la lunghezza e con la frequenza"], ["VDSL2", "usa frequenze fino a decine di MHz"], ["Rame corto (centinaia di m)", "le frequenze alte arrivano ancora: modulazione a bit rate più alto", true], ["Non c'entrano", "ritardo end-to-end, costi di posa, numero di nodi"]]),
      text: "Il doppino **attenua** il segnale tanto di più quanto è **lungo** e quanto è **alta la frequenza**. Sulle linee lunghe le frequenze alte arrivano troppo deboli e coperte dai disturbi.|La **VDSL** ottiene velocità alte usando una banda molto larga, fino a **decine di MHz**. Questo funziona solo se il rame è **corto**, qualche centinaio di metri: per questo la VDSL parte dalla **cabina di strada**, raggiunta dalla fibra.|Con il rame corto si può usare **più banda** e una **modulazione più densa**, quindi un **bit rate più alto**. Il ritardo su poche centinaia di metri è trascurabile, e costi o numero di nodi non c'entrano." }),
    st({ at: "C", sl: "FTTx: fibra passiva", title: "FTTx: distribuzione in fibra passiva, rame solo in fondo", pn: { pon: 1, lines: ["Splitter passivi: dividono la luce senza alimentazione", "Fibra passiva + (opzionale) ultimo tratto in rame"] },
      tb: tab("FTTx (Fiber To The x)", [["x", "C = cabina, B = edificio, H = casa"], ["Distribuzione", "rete ottica passiva (PON): splitter senza alimentazione", true], ["Ultimo tratto", "in rame solo se la fibra non arriva a casa (FTTC, FTTB)", true], ["Non è", "sempre fibra attiva, né rame con fibra in fondo"]]),
      text: "**FTTx** vuol dire **Fiber To The x**: la fibra arriva fino alla **cabina** (FTTC), all'**edificio** (FTTB) o fino a **casa** (FTTH).|La distribuzione è una **rete ottica passiva** (PON): dalla centrale (**OLT**) una fibra arriva a uno **splitter passivo**, che divide la luce fra più utenti **senza alimentazione** e senza apparati attivi in mezzo.|Se la fibra non arriva fino a casa, l'**ultimo tratto** è in **rame**: per esempio con FTTC dalla cabina parte la VDSL. Quindi fibra passiva e, **opzionalmente**, un segmento terminale in rame. Non il contrario." }),
    st({ at: "U", sl: "riepilogo", title: "Riepilogo: reti di accesso", pn: { net: "", lines: ["DSL: voce e dati in FDM · ADSL asimmetrica per chi naviga", "VDSL: rame corto · FTTx: fibra passiva + rame opzionale"] },
      tb: tab("Da ricordare", [["DSL", "voce e dati separati in frequenza (FDM), non accesso multiplo"], ["ADSL", "asimmetrica: utente residenziale che naviga come client"], ["VDSL", "bit rate alto solo con rame corto, dalla cabina"], ["FTTx", "distribuzione in fibra passiva, ultimo tratto in rame opzionale", true]]),
      text: "Sul **doppino** voce e dati convivono in **bande di frequenza diverse**: è multiplazione di frequenza. L'**ADSL** è **asimmetrica**, pensata per l'utente di casa che scarica dal web.|La **VDSL** è veloce solo con **rame corto**, perché così può usare più banda. Con **FTTx** la distribuzione è in **fibra passiva** e il rame, se c'è, è solo l'ultimo tratto." })
  ];
  return { id: "access", title: "Reti di accesso: DSL e FTTx", tag: "T3 · livello fisico", sub: "Voce e dati sul doppino in frequenza, ADSL asimmetrica, VDSL e lunghezza del rame, FTTx con fibra passiva.",
    nodes, links, steps, lanes: ["U", "K", "C"], topo: true, panel: s2 => accessPanel(s2.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
