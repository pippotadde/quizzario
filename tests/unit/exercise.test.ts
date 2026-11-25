import { describe, expect, test } from "vitest";
import { parseNum, checkNum } from "../../shared/exercise";

describe("parseNum", () => {
  test("parseNum accepts phone notations", () => {
    for (const s of ["4,5·10^4", "4,5*10^4", "4.5e4", "4,5 × 10⁴", "45000"]) expect(parseNum(s), s).toBeCloseTo(45000, 6);
    for (const s of ["-3,2e-5", "−3,2·10⁻⁵"]) expect(parseNum(s), s).toBeCloseTo(-3.2e-5, 12);
    expect(parseNum("-10^4")).toBe(-10000);
    expect(parseNum("−10³")).toBe(-1000);
    for (const s of ["abc", "", "4,5,6", "1e", "2^3", "4,5 10^4"]) expect(parseNum(s), s).toBeNull();
  });
});

describe("checkNum", () => {
  test("checkNum within 2%", () => {
    expect(checkNum("45900", 45000)).toEqual({ kind: "ok" });
    expect(checkNum("46000", 45000)).toMatchObject({ kind: "ko", hint: "" });
  });
  test("checkNum diagnoses power of ten and sign", () => {
    expect(checkNum("4,5e3", 45000)).toMatchObject({ kind: "ko", hint: "pow10" });
    expect(checkNum("-45000", 45000)).toMatchObject({ kind: "ko", hint: "sign" });
  });
  test("checkNum garbage is nan", () => {
    expect(checkNum("abc", 45000)).toEqual({ kind: "nan" });
  });
  test("zero answer", () => {
    expect(checkNum("0", 0)).toEqual({ kind: "ok" });
    expect(checkNum("0,1", 0).kind).toBe("ko");
  });
});
