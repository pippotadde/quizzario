import type { SceneDef, Step, Header } from "./types";
import { HB } from "./kit";

/* ===== Scena 2 · LAN con ARP, ICMP (e DNS), su switch o su bus ===== */
/** What travels in a frame of the LAN scene. */
/** Moves and sniffer row of one frame (flood: the switch sent it to every port). */
type LanFrame = Pick<Step, "moves" | "fr" | "flood">;
interface LanOpts { c: string; src: string; dst: string; proto: string; info: string; mac?: string[]; keep?: string[]; bcTo?: string }
export const lan: SceneDef = {
  id: "lan", title: "LAN: ARP, ping e sniffer", tag: "Livelli 2–3", sub: "Il metodo d'esame passo per passo: nome, AND con la maschera, ARP, traffico vero, cosa vede lo sniffer. Su switch o su bus.",
  vars: [["scen", "Scenario", [["stessa", "Stessa LAN"], ["nome", "Nome, oltre il gateway"], ["web", "Pagina web"]]], ["med", "Mezzo", [["sw", "Switch"], ["bus", "Bus (hub)"]]]],
  def: { scen: "stessa", med: "sw" },
  build(o) {
    const sw = o.med === "sw", nome = o.scen !== "stessa", web = o.scen === "web";
    const MAC: Record<string, string> = { H1: "02:00:00:00:00:0a", H2: "02:00:00:00:00:14", H3: "02:00:00:00:00:1e", R: "02:00:00:00:00:01", RW: "02:00:00:00:01:01", DNS: "02:00:00:00:01:35", WEB: "02:00:00:00:01:50" };
    const IPS: Record<string, string> = { H1: "192.168.1.10", H2: "192.168.1.20", H3: "192.168.1.30", R: "192.168.1.1", DNS: "10.0.0.53", WEB: "10.0.0.80" };
    const PORT: Record<string, number> = { H1: 1, H2: 2, H3: 3, R: 4 }, LANH = ["H1", "H2", "H3", "R"], BC = "ff:ff:ff:ff:ff:ff";
    const nodes = [
      { id: "H1", name: "H1", sub: ".10", x: 46, y: 62, icon: "pc" },
      { id: "H3", name: "H3 sniffer", sub: ".30", x: 46, y: 160, icon: "sniff" },
      { id: "H2", name: "H2", sub: ".20", x: 46, y: 258, icon: "pc" },
      { id: "S", name: sw ? "Switch" : "Bus", sub: sw ? "4 porte" : "hub", x: 150, y: 160, icon: sw ? "switch" : "bus", y1: 62, y2: 258 },
      { id: "R", name: "Router R", short: "R", sub: ".1 gateway", x: 232, y: 160, icon: "router" },
      { id: "C", name: "Internet", sub: "", x: 316, y: 160, icon: "cloud" },
      { id: "DNS", name: "DNS", sub: "10.0.0.53", x: 300, y: 50, icon: "server" },
      { id: "WEB", name: "www.esempio.it", short: "WEB", sub: "10.0.0.80", x: 300, y: 268, icon: "server" }];
    const links = [["H1", "S"], ["H2", "S"], ["H3", "S"], ["R", "S"], ["R", "C"], ["C", "DNS"], ["C", "WEB"]].map(([a, b]) => ({ id: a + "-" + b, a, b }));
    const arpH1: string[][] = [], swT: [string, number][] = [], newRows = new Set<string>();
    const tb = () => { const t = [{ id: "arp", t: "Cache ARP di H1", r: arpH1.map(r => [...r, newRows.has("arp" + r[0])]) }];
      if (sw) t.push({ id: "sw", t: "Tabella dello switch (MAC → porta)", r: swT.map(r => [r[0], "porta " + r[1], newRows.has("sw" + r[0])]) });
      newRows.clear(); return t; };
    const learn = (n: string) => { if (sw && !swT.some(r => r[0] === MAC[n])) { swT.push([MAC[n], PORT[n]]); newRows.add("sw" + MAC[n]); } };
    const arpAdd = (n: string) => { arpH1.push([IPS[n], MAC[n]]); newRows.add("arp" + IPS[n]); };
    let t = 0; const T = () => (t += 0.137 + (t * 7 % 0.09)).toFixed(3).replace(".", ",");
    /* trama sulla LAN: chi la riceve dipende dal mezzo e dalla tabella dello switch */
    const lan = (src: string, dst: string, opts: LanOpts) => {
      const bc = dst === "BC", known = sw && !bc && swT.some(r => r[0] === MAC[dst]);
      learn(src);
      const to = bc || !known ? LANH.filter(n => n !== src) : [dst];
      const keep = opts.keep || (bc ? [] : [dst]);
      const moves = to.map(n => ({ p: [src, "S", n], c: opts.c, drop: !keep.includes(n) }));
      return { moves, fr: { from: src, to: bc && opts.bcTo ? opts.bcTo : dst, c: opts.c, bc: bc ? 1 : 0, on: "lan", seen: to, t: T(), src: opts.src, dst: opts.dst, proto: opts.proto, info: opts.info, mac: opts.mac }, flood: to.length > 1 };
    };
    const wan = (a: string, b: string, opts: LanOpts) => ({ moves: [{ p: a === "R" ? ["R", "C", b] : [a, "C", "R"], c: opts.c }], fr: { from: a, to: b, c: opts.c, on: "wan", seen: [b], t: T(), src: opts.src, dst: opts.dst, proto: opts.proto, info: opts.info, mac: opts.mac } });
    const swTxt = (f: Partial<Step>, dst: string) => sw ? (f.flood ? `Lo switch impara da quale porta arriva il MAC sorgente e, ${dst === "BC" ? "visto il MAC destinazione broadcast" : "non conoscendo ancora la porta della destinazione"}, inoltra la trama su **tutte le porte tranne quella di arrivo** (flooding).` : `Lo switch conosce la porta del MAC di destinazione (lo ha imparato prima): inoltra la trama **solo su quella porta**. Le altre porte non la vedono.`) : `Sul bus il segnale arriva **fisicamente a tutti** gli host: ognuno legge il MAC di destinazione e scarta la trama se non è sua.`;
    const steps: Step[] = [];
    const S = (st: Step) => { st.tb = tb(); steps.push(st); };
    const fcsv = ["0x6a1d2f90", "0x13c0b7e4", "0x9e44a0c1", "0x2b7f19d3", "0xd05c6e28", "0x71aa03bf"]; let fi = 0;
    const F = () => HB.fcs(fcsv[fi++ % fcsv.length]);
    const target = nome ? "R" : "H2";
    if (!nome) {
      S({ at: "H1", sl: "AND: stessa rete", title: "H1 vuole fare ping a 192.168.1.20", pkt: [],
        text: "Il comando ping usa **ICMP**: un Echo Request, a cui si aspetta un Echo Reply. Metodo d'esame:|**1) Serve un nome?** No, c'è già l'IP.|**2) La destinazione è nella mia rete?** 192.168.1.20 AND 255.255.255.0 = 192.168.1.0, la stessa rete di H1. Consegna **diretta**, niente gateway.|**3) Conosco il MAC di H2?** La cache ARP è vuota: serve ARP." });
    } else {
      S({ at: "H1", sl: "serve il DNS", title: web ? "H1 vuole aprire la pagina di www.esempio.it" : "H1 vuole fare ping a www.esempio.it", pkt: [],
        text: "**1) Serve un nome?** Sì: prima bisogna chiedere al **DNS** l'IP di www.esempio.it. H1 conosce l'IP del suo server DNS, 10.0.0.53 (glielo ha dato DHCP).|**2) Il DNS è nella mia rete?** 10.0.0.53 AND 255.255.255.0 = 10.0.0.0, diversa da 192.168.1.0: la domanda va consegnata al **gateway** R (192.168.1.1).|**3) Conosco il MAC di R?** La cache ARP è vuota: serve ARP." });
    }
    let f = lan("H1", "BC", { c: "arp", keep: [target], bcTo: target, src: MAC.H1, dst: "Broadcast", proto: "ARP", info: `Chi ha ${IPS[target]}? Lo chiede ${IPS.H1}` });
    S({ ...f, at: "H1", sl: "ARP richiesta (broadcast)", title: `Richiesta ARP: chi ha ${IPS[target]}?`, pkt: [HB.eth(MAC.H1, BC, "0x0806 (ARP)"), HB.arp(1, MAC.H1, IPS.H1, "00:00:00:00:00:00", IPS[target]), F()],
      text: `H1 chiede in **broadcast** (MAC destinazione ff:ff:ff:ff:ff:ff) il MAC di chi ha l'IP ${IPS[target]}. Il messaggio ARP sta direttamente nella trama Ethernet, senza IP.|${swTxt(f, "BC")}|Tutti leggono l'IP cercato: solo ${nome ? "R" : "H2"} lo riconosce, gli altri scartano. ${nome ? "R **non inoltra il broadcast** fuori dalla LAN." : "Anche R la riceve, ma la scarta e non la inoltra fuori."}` });
    f = lan(target, "H1", { c: "arp", src: MAC[target], dst: MAC.H1, proto: "ARP", info: `${IPS[target]} è a ${MAC[target]}` });
    arpAdd(target);
    S({ ...f, at: target, sl: "ARP risposta", title: `${nome ? "R" : "H2"} risponde con il suo MAC`, pkt: [HB.eth(MAC[target], MAC.H1, "0x0806 (ARP)"), HB.arp(2, MAC[target], IPS[target], MAC.H1, IPS.H1), F()],
      text: `${nome ? "R" : "H2"} risponde in **unicast** a H1. H1 salva la coppia IP–MAC nella cache ARP.|${swTxt(f, "H1")}` });
    const icmpPair = (dstName: string, dstIP: string, viaR: boolean) => {
      const toMac = viaR ? MAC.R : MAC.H2, dstLan = viaR ? "R" : "H2";
      let g: LanFrame = lan("H1", dstLan, { c: "icmp", src: IPS.H1, dst: dstIP, proto: "ICMP", info: "Echo (ping) request", mac: [MAC.H1, toMac] });
      S({ ...g, at: "H1", sl: "Echo Request", title: `Ping: Echo Request verso ${dstName}`, pkt: [HB.eth(MAC.H1, toMac, "0x0800 (IPv4)"), HB.ip(IPS.H1, dstIP, 64, "1 (ICMP)", "0x7c2e"), HB.icmp(0, 1), F()],
        text: `**4) Traffico vero.** H1 manda l'ICMP Echo Request: IP destinazione ${dstIP}, MAC destinazione ${viaR ? "**del gateway R**" : "di H2"}. ICMP sta **direttamente dentro IP** (Protocol = 1): niente TCP, niente UDP, niente porte.|${swTxt(g, dstLan)}` });
      if (viaR) {
        g = wan("R", "WEB", { c: "icmp", src: IPS.H1, dst: dstIP, proto: "ICMP", info: "Echo (ping) request", mac: [MAC.RW, MAC.WEB] });
        S({ ...g, at: "R", sl: "R inoltra (TTL 63)", title: "R inoltra il ping verso Internet", pkt: [HB.eth(MAC.RW, MAC.WEB, "0x0800 (IPv4)"), HB.ip(IPS.H1, dstIP, 63, "1 (ICMP)", "0x7d2e"), HB.icmp(0, 1), F()], ch: ["IP.ttl", "IP.chk"],
          text: "R toglie la busta Ethernet, decrementa il TTL, ricalcola l'header checksum e rimette una busta Ethernet nuova sull'altra interfaccia. Gli IP restano uguali, i MAC cambiano. Questa trama **non passa sulla LAN**: lo sniffer H3 non la vede." });
        g = wan("WEB", "R", { c: "icmp", src: dstIP, dst: IPS.H1, proto: "ICMP", info: "Echo (ping) reply", mac: [MAC.WEB, MAC.RW] });
        S({ ...g, at: "WEB", sl: "Echo Reply", title: `${dstName} risponde con un Echo Reply`, pkt: [HB.eth(MAC.WEB, MAC.RW, "0x0800 (IPv4)"), HB.ip(dstIP, IPS.H1, 64, "1 (ICMP)", "0x7c2e"), HB.icmp(1, 1), F()],
          text: "Il server risponde all'IP sorgente che ha letto, 192.168.1.10. La risposta torna verso il router di H1." });
      }
      g = lan(dstLan, "H1", { c: "icmp", src: dstIP, dst: IPS.H1, proto: "ICMP", info: "Echo (ping) reply", mac: [toMac, MAC.H1] });
      S({ ...g, at: dstLan, sl: viaR ? "R consegna a H1" : "Echo Reply", title: viaR ? "R consegna l'Echo Reply a H1" : "H2 risponde con un Echo Reply", pkt: [HB.eth(toMac, MAC.H1, "0x0800 (IPv4)"), HB.ip(dstIP, IPS.H1, viaR ? 63 : 64, "1 (ICMP)", viaR ? "0x7d2e" : "0x7c2e"), HB.icmp(1, 1), F()],
        text: `${viaR ? "R inoltra la risposta sulla LAN con il MAC di H1 (che conosce dalla richiesta ARP di prima). " : ""}L'Echo Reply arrivato a H1 dimostra che **H1 e ${dstName} si scambiano pacchetti IP in entrambe le direzioni**.|${swTxt(g, "H1")}` });
    };
    if (!nome) icmpPair("H2", IPS.H2, false);
    else {
      let g: LanFrame = lan("H1", "R", { c: "dns", src: IPS.H1, dst: IPS.DNS, proto: "DNS", info: "Query A www.esempio.it", mac: [MAC.H1, MAC.R] });
      S({ ...g, at: "H1", sl: "DNS domanda", title: "Domanda DNS verso il gateway", pkt: [HB.eth(MAC.H1, MAC.R, "0x0800 (IPv4)"), HB.ip(IPS.H1, IPS.DNS, 64, "17 (UDP)", "0x6b10"), HB.udp(53124, 53), HB.dns(0, "www.esempio.it"), F()],
        text: "H1 manda la domanda DNS: **UDP porta 53**. IP destinazione = il server DNS, MAC destinazione = **R**, perché il DNS sta fuori dalla LAN.|" + swTxt(g, "R") });
      g = wan("R", "DNS", { c: "dns", src: IPS.H1, dst: IPS.DNS, proto: "DNS", info: "Query A www.esempio.it", mac: [MAC.RW, MAC.DNS] });
      S({ ...g, at: "R", sl: "R inoltra", title: "R inoltra la domanda al DNS", pkt: [HB.eth(MAC.RW, MAC.DNS, "0x0800 (IPv4)"), HB.ip(IPS.H1, IPS.DNS, 63, "17 (UDP)", "0x6c10"), HB.udp(53124, 53), HB.dns(0, "www.esempio.it"), F()], ch: ["IP.ttl", "IP.chk"],
        text: "R inoltra: TTL −1, nuovo checksum, nuova busta Ethernet. Fuori dalla LAN, quindi H3 non vede niente." });
      g = wan("DNS", "R", { c: "dns", src: IPS.DNS, dst: IPS.H1, proto: "DNS", info: "Risposta A 10.0.0.80", mac: [MAC.DNS, MAC.RW] });
      S({ ...g, at: "DNS", sl: "DNS risposta", title: "Il DNS risponde: 10.0.0.80", pkt: [HB.eth(MAC.DNS, MAC.RW, "0x0800 (IPv4)"), HB.ip(IPS.DNS, IPS.H1, 64, "17 (UDP)", "0x6b10"), HB.udp(53, 53124), HB.dns(1, "www.esempio.it", IPS.WEB), F()],
        text: "Il server DNS risponde con il record **A**: www.esempio.it = 10.0.0.80. Il DNS traduce un **nome in un indirizzo IP**, non in un MAC." });
      g = lan("R", "H1", { c: "dns", src: IPS.DNS, dst: IPS.H1, proto: "DNS", info: "Risposta A 10.0.0.80", mac: [MAC.R, MAC.H1] });
      S({ ...g, at: "R", sl: "R consegna a H1", title: "La risposta DNS arriva a H1", pkt: [HB.eth(MAC.R, MAC.H1, "0x0800 (IPv4)"), HB.ip(IPS.DNS, IPS.H1, 63, "17 (UDP)", "0x6c10"), HB.udp(53, 53124), HB.dns(1, "www.esempio.it", IPS.WEB), F()],
        text: "R consegna la risposta sulla LAN a H1.|" + swTxt(g, "H1") });
      S({ at: "H1", sl: "AND: fuori rete", title: "Ora H1 ha l'IP: di nuovo il metodo", pkt: [],
        text: "**2) 10.0.0.80 è nella mia rete?** No: va al gateway R.|**3) Conosco il MAC di R?** Sì, è già nella cache ARP. **Niente nuova richiesta ARP.** Si passa subito " + (web ? "alla connessione TCP." : "al ping.") });
      if (web) {
        const tH = (sp: number, dp: number, seq: number, ack: number, flags: string): Header => ({ k: "TCP", L: 4, b: 20, name: "TCP", sum: `[${flags}] porta ${sp} → ${dp}`, f: [["sp", "Porta sorgente", String(sp)], ["dp", "Porta destinazione", String(dp)], ["seq", "Sequence number", String(seq)], ["ack", "Acknowledgment number", ack ? String(ack) : "— (flag ACK spento)"], ["flags", "Flag", flags]] });
        const GET = { k: "HTTP", L: 7, b: 30, name: "HTTP", sum: "GET / HTTP/1.1", f: [["met", "Riga di richiesta", "GET / HTTP/1.1"], ["host", "Host", "www.esempio.it"]] };
        const OK = { k: "HTTP", L: 7, b: 40, name: "HTTP", sum: "HTTP/1.1 200 OK", f: [["st", "Riga di stato", "HTTP/1.1 200 OK"], ["ct", "Content-Type", "text/html"]] };
        const hop = (up: number, onLan: number, c: string, info: string, l4: Header, app: { k: string; L: number; b: number; name: string; sum: string; f: string[][]; }|null, sl: string, title: string, text: string) => {
          const proto = c === "http" ? "HTTP" : "TCP", ttl = onLan === up ? 64 : 63;
          const ipS = up ? IPS.H1 : IPS.WEB, ipD = up ? IPS.WEB : IPS.H1;
          let g, m;
          if (onLan) { m = up ? [MAC.H1, MAC.R] : [MAC.R, MAC.H1]; g = up ? lan("H1", "R", { c, src: ipS, dst: ipD, proto, info, mac: m }) : lan("R", "H1", { c, src: ipS, dst: ipD, proto, info, mac: m }); }
          else { m = up ? [MAC.RW, MAC.WEB] : [MAC.WEB, MAC.RW]; g = up ? wan("R", "WEB", { c, src: ipS, dst: ipD, proto, info, mac: m }) : wan("WEB", "R", { c, src: ipS, dst: ipD, proto, info, mac: m }); }
          const pkt = [HB.eth(m[0], m[1], "0x0800 (IPv4)"), HB.ip(ipS, ipD, ttl, "6 (TCP)", ttl === 64 ? "0x5a01" : "0x5b01"), l4].concat(app ? [app] : []).concat([F()]);
          S({ ...g, at: onLan ? (up ? "H1" : "R") : (up ? "R" : "WEB"), sl, title, pkt, ch: ttl === 63 ? ["IP.ttl", "IP.chk"] : [], text: text + (onLan ? "|" + swTxt(g, up ? "R" : "H1") : "") });
        };
        hop(1, 1, "tcp", "[SYN] 50123 → 80", tH(50123, 80, 1000, 0, "SYN"), null, "SYN", "4) TCP: H1 apre la connessione (SYN)",
          "La pagina web viaggia su **HTTP sopra TCP, porta 80**. Prima dei dati TCP apre la connessione: H1 manda un **SYN**. IP destinazione = il server web, MAC destinazione = **R**, come per il DNS.");
        hop(1, 0, "tcp", "[SYN] 50123 → 80", tH(50123, 80, 1000, 0, "SYN"), null, "R inoltra il SYN", "R inoltra il SYN al server", "R toglie la busta Ethernet, TTL −1, nuovo checksum, nuova busta. **Non guarda le porte TCP**: per lui è un datagram come un altro.");
        hop(0, 0, "tcp", "[SYN, ACK] 80 → 50123", tH(80, 50123, 5000, 1001, "SYN, ACK"), null, "SYN-ACK", "Il server risponde SYN-ACK", "Il server accetta la connessione: **SYN-ACK**, con Ack 1001.");
        hop(0, 1, "tcp", "[SYN, ACK] 80 → 50123", tH(80, 50123, 5000, 1001, "SYN, ACK"), null, "R consegna", "Il SYN-ACK arriva a H1", "R consegna il SYN-ACK sulla LAN.");
        hop(1, 1, "tcp", "[ACK] 50123 → 80", tH(50123, 80, 1001, 5001, "ACK"), null, "ACK", "H1 chiude l'handshake (ACK)", "H1 conferma con un **ACK**: handshake a tre vie completo (SYN, SYN-ACK, ACK) e connessione aperta. R lo inoltra al server come gli altri.");
        hop(1, 1, "http", "GET / HTTP/1.1", tH(50123, 80, 1001, 5001, "PSH, ACK"), GET, "HTTP GET", "Ora i dati: la richiesta HTTP", "Solo adesso parte il traffico applicativo: la **GET** di HTTP dentro un segmento TCP verso la porta 80.");
        hop(1, 0, "http", "GET / HTTP/1.1", tH(50123, 80, 1001, 5001, "PSH, ACK"), GET, "R inoltra la GET", "R inoltra la GET", "Stessa cosa di prima: R cambia TTL, checksum e MAC, nient'altro.");
        hop(0, 0, "http", "HTTP/1.1 200 OK", tH(80, 50123, 5001, 1038, "PSH, ACK"), OK, "200 OK", "Il server manda la pagina", "Il server risponde **200 OK** con la pagina. Nello stesso segmento l'Ack conferma i byte della GET.");
        hop(0, 1, "http", "HTTP/1.1 200 OK", tH(80, 50123, 5001, 1038, "PSH, ACK"), OK, "R consegna la pagina", "La pagina arriva a H1", "R consegna la risposta a H1: il browser mostra la pagina. Poi H1 conferma con un ACK e prima o poi la connessione si chiude con i FIN.");
      } else icmpPair("www.esempio.it", IPS.WEB, true);
    }
    const h3 = steps.filter(s => s.fr && s.fr.on === "lan" && (s.fr.seen || []).includes("H3")).length, tot = steps.filter(s => s.fr && s.fr.on === "lan").length;
    S({ at: "H3", sl: "cosa vede H3", title: "5) Cosa ha visto lo sniffer su H3?", pkt: [],
      text: sw ? `Con lo **switch** H3 ha visto **${h3} trama su ${tot}** passate sulla LAN: solo la richiesta ARP in broadcast. Tutte le altre erano unicast verso MAC che lo switch aveva già imparato, quindi sono uscite solo dalla porta giusta.|Lo switch separa i domini di collisione ed elabora tutte le trame che riceve, ma inoltra in modo selettivo.` : `Con il **bus** (o un hub) H3 ha visto **tutte le ${tot} trame** passate sulla LAN: il mezzo è condiviso, il segnale arriva a tutti. Lo sniffer in modalità promiscua le legge anche se non sono sue.|Le trame fuori dalla LAN (oltre il router) non le vede mai: il router non inoltra i broadcast e separa le LAN.` });
    return { nodes, links, steps, lanes: nome ? ["H1", "H2", "H3", "R", "DNS", "WEB"] : ["H1", "H2", "H3", "R"],
      sniff: [{ id: "H3", label: "H3", test: fr => (fr.seen || []).includes("H3") }, { id: "H2", label: "H2", test: fr => (fr.seen || []).includes("H2") }, { id: "all", label: "Tutto", test: () => true }], defSniff: "H3", topo: true };
  }
};
