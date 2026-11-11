import type { SceneDef } from "./types";
// Registry of the animated scenes, in the order of the scene list.

import { incaps } from "./incaps";
import { lan } from "./lan";
import { arq } from "./arq";
import { tcp } from "./tcp";
import { mac } from "./mac";
import { ip } from "./ip";
import { saf } from "./saf";
import { topo } from "./topo";
import { comm } from "./comm";
import { route } from "./route";
import { l2 } from "./l2";
import { dhcp } from "./dhcp";
import { wifi } from "./wifi";
import { linecode } from "./linecode";
import { media } from "./media";
import { mux } from "./mux";
import { frag } from "./frag";
import { mail } from "./mail";
import { stream } from "./stream";
import { access } from "./access";
import { seqnum } from "./seqnum";
import { nat } from "./nat";
import { web } from "./web";
import { sig } from "./sig";
import { radio } from "./radio";
import { winperf } from "./winperf";
import { bridge } from "./bridge";

export const SCENES: Record<string, SceneDef> = {
  incaps, lan, arq, tcp, mac, ip, saf, topo, comm, route, l2, dhcp, wifi, linecode, media, mux, frag, mail, stream, access, seqnum, nat, web, sig, radio, winperf, bridge
};
