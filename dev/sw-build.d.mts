// Types for dev/sw-build.mjs (imported by the unit tests).
import type { SwConfig } from "../src/sw/policy";
export function buildSwCode(root: string): Promise<string>;
export function shellFiles(outDir: string): string[];
export function swConfig(outDir: string): SwConfig;
export function swSource(cfg: SwConfig, code: string): string;
