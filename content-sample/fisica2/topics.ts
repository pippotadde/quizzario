// Sample topics with their two labels (short, long), the CSS colour of each one and the names of the colour groups.
import type { LayerId, TopicId } from "../../shared/content-types";

export const TOPICS: Record<TopicId, [short: string, long: string]> = {
  F1: ["Cariche", "Cariche elettriche, legge di Coulomb e campo"],
};
export const TL: Record<TopicId, LayerId> = { F1: "l1" };
export const LEVELS: [LayerId, string][] = [["l1", "Elettrostatica"]];
