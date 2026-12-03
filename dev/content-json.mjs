// Content of each subject as JSON, named by content hash. Loads src/content/<id>.ts through an
// in-memory Vite server (same @content alias and math plugin as vite.config.mjs).
import { createHash } from "node:crypto";
import { createServer } from "vite";
import mathPlugin from "./vite-math.mjs";
import { contentDir } from "./content-dir.mjs";

const SOURCES = {
  reti: ["src/content/reti.ts", "retiContent"],
  fisica2: ["src/content/fisica2.ts", "fisica2Content"],
};

/** @returns {Promise<{id: string, file: string, json: string}[]>} */
export async function buildContentJson(root, env = process.env) {
  const server = await createServer({
    configFile: false,
    root,
    plugins: [mathPlugin()],
    resolve: { alias: { "@content": contentDir(root, env) } },
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "silent",
  });
  try {
    const out = [];
    for (const [id, [path, exportName]] of Object.entries(SOURCES)) {
      const mod = await server.ssrLoadModule("/" + path);
      const json = JSON.stringify(mod[exportName]);
      const hash = createHash("sha256").update(json).digest("hex").slice(0, 12);
      out.push({ id, file: `${id}.${hash}.json`, json });
    }
    return out;
  } finally {
    await server.close();
  }
}
