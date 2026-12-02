// Sample class exercises. EX_LIST is the list of exercise ids per deck.
import type { Deck, Exercise } from "../../../shared/content-types";
import { E01 } from "./e01";

export const EXERCISES: Exercise[] = [...E01];

export const EX_LIST: Record<Deck, string[]> = {
  "3.2": ["s1"],
  "4.2": [],
  "5.2": [],
  "6.2": [],
};
