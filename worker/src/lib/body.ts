// JSON request bodies with a hard size cap, before and after optional gzip decompression.

/** Body cap in bytes, applied to the raw body and again to the decompressed body. */
export const MAX_BODY = 512 * 1024;

/** Cap for the small JSON bodies of register, login and account deletion. */
export const SMALL_BODY = 4096;

export class BodyError extends Error {
  constructor(readonly code: "too_large" | "bad_json" | "bad_encoding") {
    super(code);
    this.name = "BodyError";
  }
}

/**
 * Reads a stream into one buffer, cancelling it as soon as more than `maxBytes` arrive.
 * Errors from the stream itself (e.g. a corrupt gzip stream) become `onError`.
 */
async function readCapped(stream: ReadableStream<Uint8Array>, maxBytes: number, onError: BodyError): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    let step: ReadableStreamReadResult<Uint8Array>;
    try {
      step = await reader.read();
    } catch {
      throw onError;
    }
    if (step.done) break;
    total += step.value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new BodyError("too_large");
    }
    chunks.push(step.value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of chunks) {
    out.set(c, at);
    at += c.byteLength;
  }
  return out;
}

/** Parses the request body as JSON (identity or gzip), at most `maxBytes` raw and decompressed. */
export async function readJson(req: Request, maxBytes: number): Promise<unknown> {
  const encoding = (req.headers.get("Content-Encoding") ?? "identity").trim().toLowerCase();
  if (encoding !== "identity" && encoding !== "gzip") throw new BodyError("bad_encoding");
  const declared = Number(req.headers.get("Content-Length") ?? "0");
  if (declared > maxBytes) throw new BodyError("too_large");
  if (!req.body) throw new BodyError("bad_json");

  // The raw body is at most maxBytes, so buffering it is bounded; the decompressed one is only ever streamed.
  let bytes = await readCapped(req.body, maxBytes, new BodyError("bad_json"));
  if (encoding === "gzip") {
    const inflated = new Response(bytes).body!.pipeThrough(new DecompressionStream("gzip"));
    bytes = await readCapped(inflated, maxBytes, new BodyError("bad_encoding"));
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true, ignoreBOM: false }).decode(bytes));
  } catch {
    throw new BodyError("bad_json");
  }
}

/** Like readJson, but returns the BodyError instead of throwing it (other errors still throw). */
export async function tryReadJson(req: Request, maxBytes: number): Promise<unknown> {
  try {
    return await readJson(req, maxBytes);
  } catch (e) {
    if (e instanceof BodyError) return e;
    throw e;
  }
}
