
import type { Header } from "./types";

/* ---------- scene animate (motore stile Protocol Explorer) ----------
   Una scena ha nodi (con icona e, se stack, la pila dei livelli), link e passi. Ogni passo dice dove si trova
   l'azione (at: nodo o [nodo, livello]), quali pacchetti si muovono (moves: percorsi di nodi, c = tipo),
   com'è fatto il pacchetto (pkt), cosa è aggiunto/tolto/cambiato (add, rm, ch), le parentesi PCI/SDU (br),
   le tabelle dopo il passo (tb) e, se è una trama sul filo, la riga del Packet Flow (fr).
   Le scene con varianti (es. switch o bus) hanno build(opt). I quiz si collegano con sc: {id, opt, step, hl, note}. */
export const SL: Record<number, string> = { 7: "App", 4: "Trasp.", 3: "Rete", 2: "Coll.", 1: "Fisico" };
export const SLN: Record<number, string> = { 7: "applicazione", 4: "trasporto", 3: "rete", 2: "collegamento", 1: "fisico" };
export const LCOL = (L: number): string => `var(--c${L})`;
export const PK: Record<string, [name: string, colour: string]> = { arp: ["ARP", "#ffb454"], icmp: ["ICMP", "#4fe0a8"], dns: ["DNS", "#62a8ff"], http: ["HTTP", "#f7d154"], tcp: ["TCP", "#7ee787"], data: ["Dati", "#f7d154"], ack: ["ACK", "#4fe0a8"], sig: ["Segnalazione", "#c792ea"], rt: ["Routing", "#ff8fb1"], ctl: ["Controllo", "#62a8ff"], dhcp: ["DHCP", "#82e0ff"], mail: ["Posta", "#f78c6c"] };
export const SVGNS = "http://www.w3.org/2000/svg";
export const ICON: Record<string, string> = {
  pc: `<rect x="-14" y="-13" width="28" height="18" rx="2"/><rect class="fl" x="-10" y="-9" width="20" height="10" rx="1" opacity=".25"/><path d="M-19 8h38l-3 5h-32z"/>`,
  server: `<rect x="-12" y="-17" width="24" height="9" rx="2"/><rect x="-12" y="-6" width="24" height="9" rx="2"/><rect x="-12" y="5" width="24" height="9" rx="2"/><circle class="fl" cx="7" cy="-12.5" r="1.4"/><circle class="fl" cx="7" cy="-1.5" r="1.4"/><circle class="fl" cx="7" cy="9.5" r="1.4"/>`,
  router: `<path d="M-9 -3v-11M9 -3v-11"/><rect x="-17" y="-4" width="34" height="13" rx="3"/><circle class="fl" cx="-10" cy="2.5" r="1.5"/><circle class="fl" cx="-5" cy="2.5" r="1.5"/><circle class="fl" cx="0" cy="2.5" r="1.5"/>`,
  switch: `<rect x="-19" y="-7" width="38" height="14" rx="3"/><rect class="fl" x="-14" y="-2" width="4" height="4"/><rect class="fl" x="-7" y="-2" width="4" height="4"/><rect class="fl" x="0" y="-2" width="4" height="4"/><rect class="fl" x="7" y="-2" width="4" height="4"/>`,
  cloud: `<path d="M-15 8a7 7 0 0 1 1-14a10 10 0 0 1 19-2a8 8 0 0 1 10 16z"/>`,
  sniff: `<rect x="-14" y="-13" width="28" height="18" rx="2"/><path d="M-19 8h38l-3 5h-32z"/><circle cx="0" cy="-4" r="4.5"/><path d="M3.5 -0.5l4 4"/>`
};
/* intestazioni riusabili */
export interface HeaderBuilders {
  eth(s: string, d: string, type: string): Header;
  fcs(v: string): Header;
  arp(op: number, sm: string, si: string, tm: string, ti: string): Header;
  ip(src: string, dst: string, ttl: number, proto: string, chk: string): Header;
  udp(sp: number, dp: number): Header;
  dns(resp: number | boolean, name: string, ip?: string): Header;
  icmp(reply: number | boolean, seq: number): Header;
}
export const HB: HeaderBuilders = {
  eth: (s, d, type) => ({ k: "Eth", L: 2, b: 14, name: "Ethernet II", sum: `${s} → ${d}`, f: [["dst", "MAC destinazione", d], ["src", "MAC sorgente", s], ["type", "EtherType", type]] }),
  fcs: v => ({ k: "FCS", L: 2, b: 4, tr: 1, name: "FCS (coda)", sum: "CRC su tutta la trama", f: [["crc", "Frame Check Sequence", v + " (CRC-32)"]] }),
  arp: (op, sm, si, tm, ti) => ({ k: "ARP", L: 3, b: 28, name: "ARP", sum: op === 1 ? `Chi ha ${ti}? Lo chiede ${si}` : `${si} è a ${sm}`, f: [["op", "Opcode", op === 1 ? "1 (richiesta)" : "2 (risposta)"], ["smac", "MAC mittente", sm], ["sip", "IP mittente", si], ["tmac", "MAC cercato", tm], ["tip", "IP cercato", ti]] }),
  ip: (src, dst, ttl, proto, chk) => ({ k: "IP", L: 3, b: 20, name: "IPv4", sum: `${src} → ${dst}, TTL ${ttl}`, f: [["ver", "Versione", "4"], ["ihl", "Lunghezza intestazione", "20 byte"], ["ttl", "Time to live (TTL)", String(ttl)], ["proto", "Protocol", proto], ["chk", "Header checksum", chk + " (solo intestazione)"], ["src", "Indirizzo IP sorgente", src], ["dst", "Indirizzo IP destinazione", dst]] }),
  udp: (sp, dp) => ({ k: "UDP", L: 4, b: 8, name: "UDP", sum: `porta ${sp} → ${dp}`, f: [["sp", "Porta sorgente", String(sp)], ["dp", "Porta destinazione", String(dp)], ["len", "Lunghezza", "40 byte"], ["chk", "Checksum", "0x5c21"]] }),
  dns: (resp, name, ip) => ({ k: "DNS", L: 7, b: 32, name: "DNS", sum: resp ? `Risposta: ${name} → ${ip}` : `Domanda: ${name}, tipo A`, f: [["id", "Transaction ID", "0x1a2b"], ["fl", "Tipo", resp ? "risposta" : "domanda (query)"], ["q", "Domanda", name + ", tipo A"]].concat(resp ? [["an", "Risposta", "A " + ip]] : []) }),
  icmp: (reply, seq) => ({ k: "ICMP", L: 3, b: 16, name: "ICMP", sum: reply ? "Echo Reply (tipo 0)" : "Echo Request (tipo 8)", f: [["type", "Type", reply ? "0 (Echo Reply)" : "8 (Echo Request)"], ["code", "Code", "0"], ["id", "Identifier", "0x0001"], ["seq", "Sequence number", String(seq)], ["chk", "Checksum", reply ? "0x55a8" : "0x4da8"]] })
};
