// Stored progress rows: a guarded parser, so a corrupt row is read as the default state and never causes a 500.
import { migrate, type State } from "../../../shared/state";

/** The stored JSON, or null when the text is not valid JSON. */
export const parseStored = (data: string): unknown => {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
};

/** Migrates parsed stored data; anything migrate cannot handle becomes its default state. */
export const toState = (raw: unknown): State => {
  try {
    return migrate(raw);
  } catch {
    return migrate(null);
  }
};

/** Parses a stored row; a corrupt one falls back to migrate's default state. */
export const parseRow = (data: string): State => toState(parseStored(data));
