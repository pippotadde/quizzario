// Types for dev/legal-pages.mjs (imported by the unit tests).
export const CONTACT_EMAIL: string;
export const PAGES_UPDATED: string;
export const PAGE_CSP: string;
export const EXTERNAL_LINKS: string[];
export const PAGES: { name: string; title: string }[];
export function legalPages(root: string): { file: string; html: string }[];
export function pagesCss(fontsCss: string): string;
