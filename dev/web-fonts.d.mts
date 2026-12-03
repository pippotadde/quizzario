// Types for dev/web-fonts.mjs (imported by the unit tests).
export const FONTS: { pkg: string; css: string }[];
export function webFonts(
  root: string,
  base?: string,
): { css: string; files: { name: string; path: string }[] };
