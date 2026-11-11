import type { PanelData, SceneDef, Step, StepTable } from "./types";
import { $, esc } from "../dom";
import { PK } from "./kit";

/* ===== Scena 6 · Indirizzi IP, maschere, CIDR e longest prefix (fase 4) ===== */
PK.ip = ["IP", "#62a8ff"];
export const ipN = (s: string): number => s.split(".").reduce((a, b) => a * 256 + +b, 0);
export const ipS = (n: number) => [24, 16, 8, 0].map(k => Math.floor(n / 2 ** k) % 256).join(".");
export const ipMask = (p: number) => p <= 0 ? 0 : 2 ** 32 - 2 ** (32 - p);
export const ipAnd = (a: number, m: number) => (a & m) >>> 0;
export const ipBc = (a: number, p: number) => (ipAnd(a, ipMask(p)) + 2 ** (32 - p) - 1);
export const ipBit = (v: number, i: number) => Math.floor(v / 2 ** (31 - i)) % 2;
export const ipClass = (a: number) => { const f = Math.floor(a / 2 ** 24); return f < 128 ? "A" : f < 192 ? "B" : f < 224 ? "C" : f < 240 ? "D (multicast)" : "E (riservata)"; };
/** A row of the longest-prefix table. */
interface IpRow { pre: string; p: number; r: string; ok: boolean }
export const IPC = { ip: "130.192.15.200", p: 25 };
export function ipBits(pn: PanelData) {
  const a = ipN(pn.ip), p = pn.p, m = ipMask(p), n = ipAnd(a, m), OW = 78, G = 4, X0 = 18, bw = OW / 8, bx = (i: number) => X0 + Math.floor(i / 8) * (OW + G) + (i % 8) * bw;
  const NET = ["#16305e", "#62a8ff"], HOST = ["#3d2a10", "#ffb454"];
  const row = (y: number, v: number, kind: string) => { let h = ""; for (let i = 0; i < 32; i++) { const b = ipBit(v, i), net = i < p;
      const [f, s] = kind === "mask" ? (b ? NET : ["none", "#2a3e6e"]) : kind === "res" ? (net ? ["#173f30", "#4fe0a8"] : ["none", "#4fe0a8"]) : (net ? NET : HOST);
      h += `<rect x="${bx(i) + .5}" y="${y}" width="${bw - 1.2}" height="15" rx="2" fill="${f}" stroke="${s}" stroke-width="1"/><text x="${bx(i) + bw / 2}" y="${y + 11}" text-anchor="middle" style="font-size:8.5px">${b}</text>`; } return h; };
  const lab = (y: number, l: string, r: string) => `<text class="wlab" x="${X0}" y="${y - 5}">${l}</text><text class="wix" x="342" y="${y - 5}" text-anchor="end" style="font-size:10px;fill:var(--st-ink)">${r}</text>`;
  const ys = pn.and ? [136, 176, 216] : [140, 186], yb = ys[ys.length - 1] + 20;
  let s = "";
  if (p > 0) s += `<text class="wix" x="${(X0 + bx(p - 1) + bw) / 2}" y="118" text-anchor="middle" style="fill:#62a8ff">RETE · ${p} bit</text>`;
  if (p < 32) s += `<text class="wix" x="${(bx(p) + 342) / 2}" y="118" text-anchor="middle" style="fill:#ffb454">HOST · ${32 - p}</text>`;
  if (p > 0 && p < 32) { const x = bx(p) - (p % 8 ? 0 : G / 2); s += `<line x1="${x}" y1="122" x2="${x}" y2="${yb}" stroke="#f7d154" stroke-dasharray="3 3" stroke-width="1.4"/>`; }
  s += lab(ys[0], "INDIRIZZO", pn.ip) + row(ys[0], a, "addr");
  s += lab(ys[1], "MASCHERA /" + p, ipS(m)) + row(ys[1], m, "mask");
  if (pn.and) s += lab(ys[2], "AND → NETWORK ID", ipS(n)) + row(ys[2], n, "res");
  const h = 32 - p;
  const fy = pn.and ? 252 : 236;
  s += `<text class="wix" x="${X0}" y="${fy}" style="font-size:10px">Network ID ${ipS(n)} · broadcast ${ipS(ipBc(a, p))}</text><text class="wix" x="${X0}" y="${fy + 14}" style="font-size:10px">2${String(h).split("").map(c => "⁰¹²³⁴⁵⁶⁷⁸⁹"[+c]).join("")} = ${(2 ** h).toLocaleString("it-IT")} indirizzi${h >= 2 ? ` · ${(2 ** h - 2).toLocaleString("it-IT")} host` : ""}</text>`;
  s += `<g class="wleg"><rect x="18" y="281" width="10" height="8" rx="2" fill="${NET[0]}" stroke="${NET[1]}"/><text x="32" y="288">bit di rete</text><rect x="100" y="281" width="10" height="8" rx="2" fill="${HOST[0]}" stroke="${HOST[1]}"/><text x="114" y="288">bit di host</text>${pn.and ? `<rect x="180" y="281" width="10" height="8" rx="2" fill="#173f30" stroke="#4fe0a8"/><text x="194" y="288">risultato dell'AND</text>` : ""}</g>`;
  return s;
}
export function ipPanel(pn: PanelData | undefined) {
  if (!pn) return "";
  if (pn.k === "calc") return ipBits({ ip: IPC.ip, p: IPC.p, and: true });
  if (pn.k === "bits") return ipBits(pn);
  const T = (x: number, y: number, t: string, st: string, an?: string|undefined) => `<text x="${x}" y="${y}"${an ? ` text-anchor="${an}"` : ""} style="font-size:10.5px;${st || ""}">${t}</text>`;
  let s = "";
  if (pn.k === "classes") {
    const C = [12, 46, 98, 172, 220, 290], H = ["CL.", "BIT", "1° BYTE", "MASCH.", "RETI", "HOST"];
    const R = [["A", "0", "1–126", "/8", "126", "16,7 mln"], ["B", "10", "128–191", "/16", "16.384", "65.534"], ["C", "110", "192–223", "/24", "2,1 mln", "254"], ["D", "1110", "224–239", "—", "multicast", "—"]];
    H.forEach((h, j) => s += `<text class="wlab" x="${C[j]}" y="124">${h}</text>`);
    R.forEach((r, k) => { const y = 148 + k * 28; if (r[0] === pn.hl) s += `<rect x="8" y="${y - 15}" width="344" height="22" rx="5" fill="#ffb454" opacity=".14" stroke="#ffb454"/>`;
      r.forEach((v, j) => s += T(C[j], y, v, j === 0 ? "font-weight:700" : "")); });
    s += T(12, 268, "130 = 10000010: inizia con 10 → classe B", "fill:var(--st-mut)");
  } else if (pn.k === "subnet") {
    s += `<rect x="18" y="114" width="324" height="26" rx="5" fill="#16305e" stroke="#62a8ff"/>` + T(180, 131, "130.192.0.0/16 (classe B): 1 rete, 65.534 host", "font-size:10px", "middle");
    s += `<path d="M180 144v14" stroke="#f7d154" stroke-width="1.6"/><text class="wix" x="188" y="155" style="fill:#f7d154">subnet mask /24</text>`;
    ["130.192.1.0", "130.192.2.0", "130.192.3.0", "… fino a 255"].forEach((t, k) => { const x = 18 + k * 82;
      s += `<rect x="${x}" y="164" width="78" height="30" rx="5" fill="#0e1730" stroke="#62a8ff"/>` + T(x + 39, 177, t, "font-size:9.5px", "middle") + T(x + 39, 189, k < 3 ? "/24" : "256 sottoreti", "font-size:9px;fill:var(--st-mut)", "middle") +
        (k < 3 ? `<path d="M${x + 39} 194v12" stroke="#2a3e6e"/>` + T(x + 39, 218, "LAN " + (k + 1), "font-size:9.5px;fill:var(--st-mut)", "middle") : ""); });
    const seg: [number, number, string, string, string][] = [[0, 16, "#16305e", "#62a8ff", "rete (classe B) · 16"], [16, 24, "#2c1f52", "#b597ff", "subnet · 8"], [24, 32, "#3d2a10", "#ffb454", "host · 8"]];
    for (const [a, b, f, st, l] of seg) { const x = 18 + a * 324 / 32, w = (b - a) * 324 / 32; s += `<rect x="${x}" y="238" width="${w - 2}" height="18" rx="3" fill="${f}" stroke="${st}"/>` + T(x + w / 2, 251, l, "font-size:9.5px", "middle"); }
    s += `<text class="wlab" x="18" y="233">MASCHERA 255.255.255.0 SU UNA CLASSE B</text>`;
  } else if (pn.k === "hosts") {
    const C = [12, 50, 164, 216, 290], H = ["PREF.", "MASCHERA", "BIT H.", "INDIRIZZI", "HOST"];
    H.forEach((h, j) => s += `<text class="wlab" x="${C[j]}" y="122">${h}</text>`);
    [23, 24, 25, 26].forEach((p, k) => { const y = 142 + k * 22, h = 32 - p;
      if ((pn.hl || []).includes(p)) s += `<rect x="8" y="${y - 14}" width="344" height="20" rx="5" fill="#ffb454" opacity=".14" stroke="#ffb454"/>`;
      [ "/" + p, ipS(ipMask(p)), String(h), String(2 ** h), String(2 ** h - 2)].forEach((v, j) => s += T(C[j], y, v, j === 0 ? "font-weight:700" : "")); });
    s += `<text class="wlab" x="18" y="230">/25: GLI ULTIMI 7 BIT, DA .0 A .127</text>`;
    s += `<rect x="18" y="236" width="30" height="22" rx="4" fill="#4a1d1d" stroke="#ff7b6b"/><rect x="50" y="236" width="260" height="22" rx="4" fill="#173f30" stroke="#4fe0a8"/><rect x="312" y="236" width="30" height="22" rx="4" fill="#4a1d1d" stroke="#ff7b6b"/>` +
      T(33, 251, ".0", "font-size:9.5px", "middle") + T(180, 251, "126 host: da .1 a .126", "", "middle") + T(327, 251, ".127", "font-size:9.5px", "middle") +
      T(33, 272, "rete", "font-size:9px;fill:#ff7b6b", "middle") + T(327, 272, "broadcast", "font-size:9px;fill:#ff7b6b", "middle");
  } else if (pn.k === "valid") {
    const R: [string, string, number][] = [["130.192.55.0/16", "host = ultimi 16 bit: 55.0", 0], ["130.192.55.0/24", "host = ultimo byte: 0", 1], ["130.192.16.0/20", "16 = 0001|0000 → host tutti 0", 1], ["130.192.16.0/24", "host = ultimo byte: 0", 1],
      ["192.168.16.0/16", "host = ultimi 16 bit: 16.0", 0], ["192.168.16.0/20", "16 = 0001|0000 → host tutti 0", 1], ["130.192.36.128/25", "128 = 1|0000000 → host tutti 0", 1], ["13.0.0.0/8", "host = ultimi 24 bit: 0.0.0", 1]];
    s += `<text class="wlab" x="14" y="120">INDIRIZZO/PREFISSO</text><text class="wlab" x="140" y="120">BIT DI HOST</text><text class="wlab" x="346" y="120" text-anchor="end">ID?</text>`;
    R.forEach(([a, why, ok], k) => { const y = 140 + k * 19, col = ok ? "#4fe0a8" : "#ff7b6b";
      if (!ok) s += `<rect x="8" y="${y - 13}" width="344" height="18" rx="4" fill="#ff7b6b" opacity=".12"/>`;
      s += T(14, y, a, "font-weight:700") + T(140, y, why, "font-size:10px;fill:var(--st-mut)") + T(342, y, ok ? "✓" : "✕", `fill:${col};font-weight:700`, "end"); });
  } else if (pn.k === "agg") {
    ["130.192.0.0/24", "130.192.1.0/24", "130.192.2.0/24", "130.192.3.0/24"].forEach((t, k) => { const y = 120 + k * 26;
      s += `<rect x="18" y="${y}" width="124" height="20" rx="4" fill="#0e1730" stroke="#62a8ff"/>` + T(80, y + 14, t, "font-size:10px", "middle") + `<path d="M142 ${y + 10} L200 172" stroke="#2a3e6e" fill="none"/>`; });
    s += `<rect x="204" y="158" width="138" height="28" rx="5" fill="#173f30" stroke="#4fe0a8"/>` + T(273, 176, "130.192.0.0/22", "font-weight:700", "middle") +
      T(273, 150, "1 riga nei router lontani", "font-size:9.5px;fill:#4fe0a8", "middle") + T(18, 236, "4 reti contigue, stessa zona", "font-size:9.5px;fill:var(--st-mut)");
    s += `<text class="wlab" x="18" y="256">TERZO BYTE: 0, 1, 2, 3</text>` + T(18, 272, "000000|00 · 000000|01 · 000000|10 · 000000|11", "font-size:10px") +
      T(18, 288, "16 + 6 = 22 bit uguali → prefisso comune /22", "font-size:10px;fill:#4fe0a8");
  } else if (pn.k === "lpm") {
    const d = ipN(pn.dst), rows = pn.rows.map(([pre, p]: [string, number]) => { const r = ipAnd(d, ipMask(p)); return { pre, p, r: ipS(r), ok: r === ipN(pre) }; });
    const best = rows.filter((r: IpRow) => r.ok).sort((a: { p: number; }, b: { p: number; }) => b.p - a.p)[0];
    s += `<text class="wlab" x="14" y="118">DESTINAZIONE</text>` + T(100, 118, pn.dst + "  (200 = 1100 1000)", "font-weight:700");
    s += `<text class="wlab" x="14" y="142">RIGA DELLA TABELLA</text><text class="wlab" x="160" y="142">DEST AND MASCHERA</text><text class="wlab" x="346" y="142" text-anchor="end">?</text>`;
    rows.forEach((r: IpRow, k: number) => { const y = 164 + k * 24, win = pn.win && r === best;
      if (win) s += `<rect x="8" y="${y - 15}" width="344" height="22" rx="5" fill="#4fe0a8" opacity=".14" stroke="#4fe0a8"/>`;
      s += T(14, y, `${r.pre}/${r.p}`, "font-weight:700") + T(160, y, r.r, "font-size:10px;fill:var(--st-mut)") + T(342, y, r.ok ? (win ? "✓ vince" : "✓") : "✕", `fill:${r.ok ? "#4fe0a8" : "#ff7b6b"};font-weight:700`, "end"); });
    s += T(14, 272, pn.win ? `Prefisso più lungo tra quelli che corrispondono: /${best.p}` : `Corrispondono ${rows.filter((r: IpRow) => r.ok).length} righe su ${rows.length}: quale si usa?`, `font-size:10px;fill:${pn.win ? "#4fe0a8" : "#f7d154"}`);
  }
  return s;
}
/* calcolatore dell'ultimo passo */
export function ipParse(ip: string, pm: string): { err: string } | { err?: undefined; ip: string; p: number } {
  const okIp = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(ip);
  if (!okIp || okIp.slice(1).some(x => +x > 255)) return { err: "Indirizzo non valido: scrivi 4 numeri da 0 a 255 separati da punti." };
  let p: number; const t = pm.trim().replace(/^\//, "");
  if (/^\d{1,2}$/.test(t)) p = +t;
  else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(t)) { const m = ipN(t), bits = m.toString(2).padStart(32, "0"); if (t.split(".").some((x) => +x > 255) || !/^1*0*$/.test(bits)) return { err: "Maschera non valida: deve essere una fila di 1 seguita da una fila di 0 (es. 255.255.255.128)." }; p = bits.indexOf("0") < 0 ? 32 : bits.indexOf("0"); }
  else return { err: "Scrivi il prefisso (es. /25) oppure la maschera (es. 255.255.255.128)." };
  if (p > 32) return { err: "Il prefisso va da /0 a /32." };
  return { ip: okIp.slice(1).map(Number).join("."), p };
}
export function ipCalcOut() {
  const a = ipN(IPC.ip), p = IPC.p, n = ipAnd(a, ipMask(p)), b = ipBc(a, p), h = 32 - p;
  const R = [["Maschera", `${ipS(ipMask(p))} = /${p}`], ["Network ID (AND)", ipS(n)], ["Broadcast", ipS(b)], ["Host utilizzabili", h >= 2 ? `${ipS(n + 1)} – ${ipS(b - 1)}` : "nessuno (/31 e /32 sono casi speciali)"],
    ["Indirizzi · host", `2^${h} = ${(2 ** h).toLocaleString("it-IT")} · ${h >= 2 ? (2 ** h - 2).toLocaleString("it-IT") : 0} host`], ["Classe (vecchio schema)", ipClass(a)],
    [`${IPC.ip}/${p} è un network ID?`, a === n ? "sì: i bit di host sono tutti 0" : "no: i bit di host non sono tutti 0"]];
  return `<dl>${R.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
}
export const IPCALC = {
  html: () => `<div class="ipcalc"><label>Indirizzo IP<input id="icIp" type="text" inputmode="decimal" autocomplete="off" value="${esc(IPC.ip)}"></label><label>Prefisso o maschera<input id="icP" type="text" inputmode="decimal" autocomplete="off" value="/${IPC.p}"></label><div class="icout" id="icOut">${ipCalcOut()}</div></div>`,
  bind() {
    const go = () => { const r = ipParse($<HTMLInputElement>("icIp").value, $<HTMLInputElement>("icP").value);
      if (r.err !== undefined) { $("icOut").innerHTML = `<div class="icerr">${esc(r.err)}</div>`; return; }
      IPC.ip = r.ip; IPC.p = r.p; $("icOut").innerHTML = ipCalcOut(); if ($("scWin")) $("scWin").innerHTML = ipPanel({ k: "calc" }); };
    $("icIp").oninput = go; $("icP").oninput = go;
  }
};
export const ip: SceneDef = (() => {
  const nodes = [{ id: "H", name: "Host H", sub: "130.192.2.10/24", x: 54, y: 54, icon: "pc" }, { id: "R", name: "Router", sub: "tabella di routing", x: 180, y: 54, icon: "router" },
    { id: "N", name: "Destinazione", sub: "130.192.15.128/25", x: 300, y: 54, icon: "cloud" }];
  const links = [{ id: "H-R", a: "H", b: "R" }, { id: "R-N", a: "R", b: "N" }];
  const SX = "Nessun pacchetto in viaggio: qui si ragiona sui bit dell'indirizzo.";
  const RT: [string, number][] = [["0.0.0.0", 0], ["130.192.14.128", 25], ["130.192.0.0", 16], ["130.192.15.128", 25]];
  const tab = (t: string, r: StepTable["r"]): StepTable[] => [{ id: "t", t, r }];
  const dg = (ttl: number) => [{ k: "IP", L: 3, b: 20, name: "IPv4", sum: `130.192.2.10 → 130.192.15.200, TTL ${ttl}`, f: [["src", "Indirizzo IP sorgente", "130.192.2.10"], ["dst", "Indirizzo IP destinazione", "130.192.15.200"], ["ttl", "Time to live (TTL)", String(ttl)]] }];
  const rtTab = (win: boolean) => tab("Tabella di routing", RT.map(([a, p]) => { const ok = ipAnd(ipN("130.192.15.200"), ipMask(p)) === ipN(a); return [`${a}/${p}`, ok ? (win && p === 25 ? "corrisponde, vince" : "corrisponde") : "no", win && ok && p === 25]; }));
  const steps: Step[] = [
    { at: "H", sl: "32 bit", title: "Un indirizzo IPv4: 32 bit, due parti", pkt: [], sx: SX, pn: { k: "bits", ip: "130.192.2.10", p: 24 },
      tb: tab("Host H", [["Indirizzo", "130.192.2.10"], ["Maschera", "255.255.255.0 = /24"], ["Parte di rete", "24 bit → 130.192.2"], ["Parte di host", "8 bit → 10"]]),
      text: "Ogni interfaccia ha un indirizzo IPv4 di **32 bit**, scritto come 4 numeri da 0 a 255 (un byte ciascuno): 130.192.2.10.|I primi bit identificano la **rete** (network ID), gli altri l'**host** dentro quella rete. La lunghezza **totale è sempre fissa**, 32 bit, ma il **confine** tra le due parti **varia**: lo dice la maschera, qui /24 (24 bit di rete, 8 di host). Quindi rete e host hanno lunghezza variabile.|Questi indirizzi non li mettono i costruttori delle schede (quelli sono i MAC): li assegna chi gestisce la rete." },
    { at: "H", sl: "le classi", title: "Le classi: il confine deciso dai primi bit", pkt: [], sx: SX, pn: { k: "classes", hl: "C" },
      tb: tab("Classi IPv4", [["A · /8", "poche reti, 16,7 mln di host"], ["B · /16", "16.384 reti, 65.534 host"], ["C · /24", "2,1 mln di reti, 254 host"], ["D", "multicast"]]),
      text: "Nell'indirizzamento **a classi** il confine tra rete e host era deciso dai **primi bit** dell'indirizzo.|**Classe A** (primo bit 0, maschera naturale /8): **poche reti**, ognuna con moltissimi host. **Classe B** (inizia con 10, /16): una via di mezzo. **Classe C** (inizia con 110, /24): **molte reti**, ognuna con al massimo **254 host**. **Classe D** (1110): indirizzi **multicast**.|130.192.2.10 inizia con 130 = 10000010: è di classe B." },
    { at: "R", sl: "subnetting", title: "Subnet mask: una classe B divisa in più reti fisiche", pkt: [], sx: SX, pn: { k: "subnet" },
      tb: tab("Subnetting di 130.192.0.0", [["Senza subnet", "/16, una rete, 65.534 host"], ["Con maschera /24", "256 sottoreti da 254 host"], ["Ogni sottorete", "una rete fisica (LAN) diversa"]]),
      text: "130.192.0.0 è una rete di classe B: con la maschera naturale /16 sarebbe **una sola rete** da 65.534 host. Con una **subnet mask** più lunga, per esempio /24, l'amministratore la **divide in più sottoreti**, ognuna su una **rete fisica diversa** (una LAN per piano o per edificio).|I bit «presi in prestito» dalla parte di host numerano le sottoreti: qui 16 di rete + 8 di subnet + 8 di host.|Attenzione: una maschera con 24 bit a 1 è la maschera naturale della classe C, ma **può essere** anche quella di una classe B (o A) divisa in sottoreti. Dalla sola maschera la classe non si capisce." },
    { at: "H", sl: "AND con la maschera", title: "Network ID: AND bit per bit con la maschera", pkt: [], sx: SX, pn: { k: "bits", ip: "121.8.2.5", p: 8, and: true },
      tb: tab("AND logico", [["Indirizzo", "121.8.2.5"], ["Maschera", "255.0.0.0 = /8"], ["AND → Network ID", "121.0.0.0"], ["Broadcast", "121.255.255.255"]]),
      text: "Il **network ID** si trova con l'**AND bit per bit** tra indirizzo e maschera: dove la maschera ha 1 il bit resta com'è, dove ha 0 diventa 0.|Esempio: 121.8.2.5 con maschera **255.0.0.0** (/8). Il primo byte resta 121, gli altri tre diventano 0: network ID = **121.0.0.0**.|Scorciatoia: con maschere fatte di byte interi (255 o 0) si tengono i byte sotto il 255 e si azzerano quelli sotto lo 0. Il **broadcast** della rete è l'opposto: bit di host tutti a 1 (121.255.255.255)." },
    { at: "H", sl: "quanti host", title: "Quanti host: 2ʰ − 2", pkt: [], sx: SX, pn: { k: "hosts", hl: [23, 24, 25] },
      tb: tab("Dimensione delle reti", [["/25 = 255.255.255.128", "7 bit, 128 indirizzi, 126 host"], ["200 stazioni", "servono 8 bit di host → /24"], ["512 indirizzi = 2⁹", "9 bit di host → /23"]]),
      text: "Con h bit di host ci sono **2ʰ indirizzi**, ma due non vanno agli host: quello con i bit di host **tutti a 0** è il **network ID**, quello **tutti a 1** è il **broadcast**. Quindi **host = 2ʰ − 2**.|Maschera 255.255.255.128 = /25: h = 7, 128 indirizzi, **126 host**.|Al contrario, dalle stazioni al prefisso: 200 stazioni chiedono h = 8 (2⁸ − 2 = 254 ≥ 200), quindi almeno un **/24**; un /25 ne ha 126, un /26 62. Una rete di 512 indirizzi: 512 = 2⁹, h = 9, prefisso 32 − 9 = **/23**." },
    { at: "H", sl: "network ID valido?", title: "È un network ID? I bit di host devono essere tutti 0", pkt: [], sx: SX, pn: { k: "valid" },
      tb: tab("Verifica", [["130.192.55.0/16", "no: host = 55.0"], ["192.168.16.0/16", "no: host = 16.0"], ["130.192.16.0/20", "sì: 16 = 0001 0000"], ["130.192.36.128/25", "sì: 128 = 1 0000000"]]),
      text: "Un indirizzo con prefisso /p è un **network ID** solo se tutti i bit **dopo i primi p** sono **0**. Basta guardare il byte in cui cade il confine e quelli che seguono.|130.192.55.0**/16**: i bit di host sono gli ultimi 16, cioè «55.0». 55 non è 0: **non** è un network ID (lo sarebbe 130.192.0.0/16). Con **/24** i bit di host sono solo l'ultimo byte, che è 0: va bene.|130.192.16.0**/20**: il confine cade dentro il terzo byte. 16 = 0001 0000: i primi 4 bit (0001) sono di rete, gli ultimi 4 (0000) di host e sono zero, quindi è un network ID. Lo stesso per 192.168.16.0/20, mentre 192.168.16.0/16 no." },
    { at: "R", sl: "CIDR e aggregazione", title: "CIDR: prefissi di qualsiasi lunghezza, indirizzi aggregabili", pkt: [], sx: SX, pn: { k: "agg" },
      tb: tab("Tabella di un router lontano", [["Senza aggregare", "4 righe /24"], ["Con CIDR", "1 riga: 130.192.0.0/22", true]]),
      text: "Con le classi si sprecavano indirizzi: chi aveva 2.000 host era troppo grande per una C (254) e riceveva una B (65.534). Il **CIDR** (classless) elimina le classi: il prefisso può avere **qualsiasi lunghezza** e si scrive /p. Ognuno riceve un blocco della misura giusta: **uso efficiente dello spazio di indirizzamento**.|Gli indirizzi non sono casuali: si assegnano **a blocchi contigui**, seguendo **topologia e geografia** (registri regionali, poi provider, poi clienti). Così un router lontano **aggrega** quattro reti /24 vicine in una sola riga /22.|Meno righe nelle tabelle: è questa **aggregabilità** che rende IP **scalabile** su una rete grande come Internet." },
    { at: "R", sl: "arriva un datagram", title: "Il router confronta la destinazione con ogni riga", pkt: dg(64), pn: { k: "lpm", dst: "130.192.15.200", rows: RT },
      moves: [{ p: ["H", "R"], c: "ip" }], fr: { from: "H", to: "R", c: "ip", t: "0,000", src: "130.192.2.10", dst: "130.192.15.200", proto: "IP", info: "Datagram verso 130.192.15.200" }, tb: rtTab(false),
      text: "Arriva un datagram per **130.192.15.200**. Per ogni riga della tabella il router fa l'**AND** della destinazione con la maschera della riga e confronta il risultato con il prefisso.|0.0.0.0/0 (la **default**) corrisponde sempre. 130.192.0.0/16: i primi 16 bit sono 130.192, corrisponde. 130.192.15.128/25: 200 = 1100 1000 inizia con 1 come 128, corrisponde (la riga copre da .128 a .255). 130.192.14.128/25: il terzo byte è 14, non 15, **non** corrisponde." },
    { at: "R", sl: "prefisso più lungo", title: "Vince il prefisso più lungo", pkt: dg(63), ch: ["IP.ttl"], pn: { k: "lpm", dst: "130.192.15.200", rows: RT, win: true },
      moves: [{ p: ["R", "N"], c: "ip" }], fr: { from: "R", to: "N", c: "ip", t: "0,002", src: "130.192.2.10", dst: "130.192.15.200", proto: "IP", info: "Inoltrato con la riga 130.192.15.128/25" }, tb: rtTab(true),
      text: "Corrispondono tre righe. Il router usa quella con il **prefisso più lungo** (longest prefix match): **/25** batte /16, che batte /0. Più bit uguali vuol dire una rete più piccola e più precisa.|La default 0.0.0.0/0 si usa solo quando non corrisponde nient'altro.|Prima di inoltrare il router decrementa il TTL, come nella scena dell'incapsulamento." },
    { at: "H", sl: "prova tu", title: "Calcolatore: prova con i tuoi numeri", pkt: [], sx: "Scrivi indirizzo e prefisso qui sotto: il disegno sopra si aggiorna.", pn: { k: "calc" }, ui: IPCALC,
      text: "Scrivi un indirizzo e un prefisso (/25) o una maschera (255.255.255.128). Il disegno sopra mostra i bit di rete e di host e l'AND; qui sotto trovi network ID, broadcast, host utilizzabili e se l'indirizzo è un network ID. Prova con i numeri dei quiz." }
  ];
  return { id: "ip", title: "Indirizzi IP, maschere e CIDR", tag: "T6 · indirizzi", sub: "32 bit, rete e host, classi, subnet mask, AND con la maschera, numero di host, network ID, CIDR, longest prefix. Con un calcolatore.",
    nodes, links, steps, lanes: ["H", "R", "N"], topo: true, panel: st => ipPanel(st.pn), sniff: [{ id: "all", label: "Tutti", test: () => true }], defSniff: "all" };
})();
