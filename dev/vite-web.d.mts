// Types for dev/vite-web.mjs.
import type { Plugin } from "vite";
export const APP_CSP: string;
export const ROBOTS_TXT: string;
export function mappaPage(html: string, fontsCss: string): { page: string; hash: string };
export function headersFile(mappaScriptHash: string): string;
export function unhashedAssets(fileNames: string[]): string[];
export function webManifest(): object;
export function webPlugin(root: string): Plugin;
