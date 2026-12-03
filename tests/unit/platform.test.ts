import { describe, it, expect } from "vitest";
import { platform, setPlatform, type Platform } from "../../src/platform";

describe("platform", () => {
  it("platform() throws before setPlatform", () => {
    expect(() => platform()).toThrow("platform not set");
  });
  it("platform() returns what setPlatform stored", () => {
    const p = { storageKey: () => "k", remote: () => ({}), mappaFrame: () => {} } as unknown as Platform;
    setPlatform(p);
    expect(platform()).toBe(p);
  });
});
