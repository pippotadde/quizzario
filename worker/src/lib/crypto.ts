// Personal codes, HMAC/SHA-256 hashing and session tokens (Web Crypto only).
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32
const enc = new TextEncoder();

const toHex = (buf: ArrayBuffer): string => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

/** QR-XXXX-XXXX-XXXX with 60 random bits. */
export function newPersonalCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const chars = Array.from(bytes, (b) => ALPHABET[b & 31]).join(""); // 256 % 32 == 0: no bias
  return `QR-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

/** The 12 canonical chars of a typed code, or null if it cannot be one. */
export function normalizeCode(input: string): string | null {
  let s = input.toUpperCase().replace(/[-\s]/g, "");
  if (s.length === 14 && s.startsWith("QR")) s = s.slice(2); // prefix only when 12 chars follow
  s = s.replace(/[IL]/g, "1").replace(/O/g, "0");
  return /^[0-9A-HJKMNP-TV-Z]{12}$/.test(s) ? s : null;
}

export async function hmacHex(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}

export async function sha256Hex(msg: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(msg)));
}

/** 32 random bytes, base64url without padding. */
export function newToken(): string {
  const bin = String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Constant time for equal-length inputs; false at once on different lengths. */
export function safeEqual(a: string, b: string): boolean {
  const x = enc.encode(a);
  const y = enc.encode(b);
  if (x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}
