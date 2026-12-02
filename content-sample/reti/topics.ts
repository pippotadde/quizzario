// Sample topics with their two labels (short, long) and the CSS colour used for each one.
import type { LayerId, TopicId } from "../../shared/content-types";

export const TOPICS: Record<TopicId, [short: string, long: string]> = {
  T1: ["Basi", "Che cos'è una rete e come inoltra i dati"],
  T2: ["Strati", "Pila di protocolli e buste dei dati"],
};
export const TL: Record<TopicId, LayerId> = { T1: "gen", T2: "gen" };
