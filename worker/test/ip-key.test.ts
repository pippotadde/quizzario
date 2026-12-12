import { describe, expect, it } from "vitest";
import { ipKey } from "../src/lib/ip-key";

describe("ipKey", () => {
  it("leaves an IPv4 address unchanged", () => {
    expect(ipKey("203.0.113.7")).toBe("203.0.113.7");
  });

  it("keeps the first four hextets of a full IPv6 address", () => {
    expect(ipKey("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd")).toBe("2001:db8:1:2");
  });

  it("gives compressed forms of one /64 the same key", () => {
    expect(ipKey("2001:db8::1")).toBe(ipKey("2001:db8:0:0:abcd::1"));
    expect(ipKey("2001:db8::1")).toBe("2001:db8:0:0");
  });

  it("gives different /64s different keys", () => {
    expect(ipKey("2001:db8:0:1::1")).not.toBe(ipKey("2001:db8:0:2::1"));
  });

  it("ignores letter case", () => {
    expect(ipKey("2001:DB8:ABCD::1")).toBe(ipKey("2001:db8:abcd::1"));
  });

  it("treats an IPv4-mapped address as the IPv4 address", () => {
    expect(ipKey("::ffff:1.2.3.4")).toBe("1.2.3.4");
  });

  it("handles the loopback and the unspecified address", () => {
    expect(ipKey("::1")).toBe("0:0:0:0");
    expect(ipKey("::")).toBe("0:0:0:0");
  });

  it("keeps the /64 of a NAT64 address and rejects a zone id", () => {
    expect(ipKey("64:ff9b::1.2.3.4")).toBe("64:ff9b:0:0");
    expect(ipKey("fe80::1%eth0")).toBe("none");
  });

  it("answers none for a missing or garbage header", () => {
    expect(ipKey(undefined)).toBe("none");
    expect(ipKey("")).toBe("none");
    expect(ipKey("not-an-ip")).toBe("none");
    expect(ipKey("1:2:3:4:5:6:7:8:9")).toBe("none");
    expect(ipKey("1::2::3")).toBe("none");
  });
});
