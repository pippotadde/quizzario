// Types for dev/leak-check.mjs (imported by the unit tests).
export type Match = { path: string; commit: string; phrase: string; source: string };
export function normalize(text: string): string[];
export function phrasesFrom(dirs: string[]): Map<string, string>;
export function scanRepo(repo: string, phrases: Map<string, string>, allow: string[]): { blocked: Match[]; allowed: Match[] };
