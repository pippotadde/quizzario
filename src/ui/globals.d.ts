// The claude.ai runtime, present only inside a published artifact (and in dev/claude-stub.js).
export {};
declare global {
  interface Window {
    claude?: { use(name: string): Promise<any> };
  }
}
