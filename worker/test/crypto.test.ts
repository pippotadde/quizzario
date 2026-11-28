import { describe, expect, it } from "vitest";
import { hmacHex, newPersonalCode, newToken, normalizeCode, safeEqual, sha256Hex } from "../src/lib/crypto";

describe("crypto helpers", () => {
  it("newPersonalCode has the QR-XXXX-XXXX-XXXX shape", () => {
    for (let i = 0; i < 200; i++) expect(newPersonalCode()).toMatch(/^QR-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  });
  it("normalizeCode accepts sloppy input", () => {
    expect(normalizeCode("qr-7k4m-9xpa-2hdt")).toBe("7K4M9XPA2HDT");
    expect(normalizeCode(" QR 7K4M 9XPA 2HDT ")).toBe("7K4M9XPA2HDT");
    expect(normalizeCode("7k4m9xpa2hdt")).toBe("7K4M9XPA2HDT");
    expect(normalizeCode("QR-OIL0-0000-0000")).toBe("011000000000");
  });
  it("normalizeCode strips the QR prefix only when 12 chars follow it", () => {
    expect(normalizeCode("QR7K4M9XPA2H")).toBe("QR7K4M9XPA2H");
    expect(normalizeCode("qr-qr7k-4m9x-pa2h")).toBe("QR7K4M9XPA2H");
    expect(normalizeCode("QR 7K4M  9XPA 2HDT")).toBe("7K4M9XPA2HDT");
  });
  it("normalizeCode rejects wrong length or letters outside the alphabet", () => {
    for (const bad of ["", "QR-7K4M", "QR-7K4M-9XPA-2HDTX", "QR-7K4U-9XPA-2HDT"]) expect(normalizeCode(bad)).toBeNull();
  });
  it("a generated code normalizes back to 12 chars", () => {
    expect(normalizeCode(newPersonalCode())).toMatch(/^[0-9A-HJKMNP-TV-Z]{12}$/);
  });
  it("hmacHex is deterministic and key-dependent", async () => {
    expect(await hmacHex("k", "m")).toBe(await hmacHex("k", "m"));
    expect(await hmacHex("k", "m")).not.toBe(await hmacHex("k2", "m"));
    expect(await hmacHex("k", "m")).toMatch(/^[0-9a-f]{64}$/);
  });
  it("sha256Hex matches the known vector", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("newToken is 43 base64url chars and unique", () => {
    const s = new Set(Array.from({ length: 100 }, newToken));
    expect(s.size).toBe(100);
    for (const t of s) expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
  it("safeEqual compares strings", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
  });
});
