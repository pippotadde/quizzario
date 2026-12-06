// Types for dev/check-deploy.mjs (imported by the unit tests).
export type RawResponse = { status: number; location?: string };
export function rawRequest(baseUrl: string, path: string): Promise<RawResponse>;
export function checkDeploy(
  baseUrl: string,
  headersText: string,
  contentFile: string,
  f?: typeof fetch,
  raw?: (baseUrl: string, path: string) => Promise<RawResponse>,
): Promise<string[]>;
