// Rate-limit key for a client address: IPv4 as is, IPv6 reduced to its /64 (a home line owns the whole /64, so a
// per-address key would give one person billions of buckets). The address is only a key, never logged.
const V4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

const isV4 = (s: string): boolean => {
  const m = V4.exec(s);
  return m !== null && m.slice(1).every((o) => Number(o) <= 255);
};

/** The 8 hextets of an IPv6 address (no zone id), or null when it is not valid. */
const hextets = (addr: string): number[] | null => {
  let s = addr;
  const tail = s.slice(s.lastIndexOf(":") + 1);
  if (tail.includes(".")) {
    // Embedded IPv4 in the last 32 bits.
    if (!isV4(tail)) return null;
    const o = tail.split(".").map(Number);
    s = s.slice(0, s.lastIndexOf(":") + 1) + ((o[0] << 8) | o[1]).toString(16) + ":" + ((o[2] << 8) | o[3]).toString(16);
  }
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const parse = (part: string): string[] => (part === "" ? [] : part.split(":"));
  const head = parse(halves[0]);
  const rest = halves.length === 2 ? parse(halves[1]) : [];
  const missing = 8 - head.length - rest.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...head, ...Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...rest];
  if (!groups.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
};

export const ipKey = (header: string | undefined): string => {
  const value = header?.trim().toLowerCase() ?? "";
  if (isV4(value)) return value;
  const h = value.includes(":") ? hextets(value) : null;
  if (!h) return "none";
  // IPv4-mapped (::ffff:a.b.c.d): the client is that IPv4 address.
  if (h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff) return [h[6] >> 8, h[6] & 255, h[7] >> 8, h[7] & 255].join(".");
  return h.slice(0, 4).map((x) => x.toString(16)).join(":");
};
