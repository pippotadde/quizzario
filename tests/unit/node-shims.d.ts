// Minimal typings for the Node built-ins used by tests/unit/content-dir.test.ts, docs.test.ts, web-fonts.test.ts, leak-check.test.ts and content-mode.ts (the project has no @types/node).
declare module "node:child_process" {
  export function execFileSync(file: string, args: string[], options: { cwd?: string; encoding: "utf8" }): string;
  export function spawnSync(command: string, args: string[], options: { encoding: "utf8" }): { status: number | null; stdout: string; stderr: string };
}
declare module "node:fs" {
  export function existsSync(path: string): boolean;
  export function readdirSync(path: string): string[];
  export function statSync(path: string): { isDirectory(): boolean };
  export function readFileSync(path: string): Uint8Array & { readUInt32BE(offset: number): number };
  export function readFileSync(path: string, encoding: "utf8"): string;
  export function mkdirSync(path: string, options?: { recursive?: boolean }): void;
  export function mkdtempSync(prefix: string): string;
  export function rmSync(path: string, options?: { recursive?: boolean; force?: boolean }): void;
  export function writeFileSync(path: string, data: string): void;
}
declare module "node:os" {
  export function tmpdir(): string;
}
declare module "node:path" {
  export function dirname(path: string): string;
  export function join(...parts: string[]): string;
  export function resolve(...parts: string[]): string;
  export function relative(from: string, to: string): string;
}
declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}
declare module "node:http" {
  export function createServer(handler: (req: { url?: string }, res: { statusCode: number; end(): void }) => void): {
    listen(port: number, host: string, cb: () => void): void;
    address(): { port: number } | string | null;
    close(): void;
  };
}
