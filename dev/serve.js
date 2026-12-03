/* Local dev server: serves the build (dist/claude/index.html) with the claude.ai stub injected (never written to disk).
   Run `npm run build` first; `npm test` and `npm run serve` do it for you.
   QZ_DIST picks another build directory (the smoke suite serves dist/sample). */
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), PORT = +process.env.PORT || 5173;
const BUILD = path.join(ROOT, process.env.QZ_DIST || path.join("dist", "claude"), "index.html");
const page = () => {
  if (!fs.existsSync(BUILD)) throw new Error("missing " + BUILD + ": run `npm run build`");
  return fs.readFileSync(BUILD, "utf8");
};
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json", ".css": "text/css" };
// Shared stub database for tests with two browser contexts (two "devices" with separate localStorage):
// /__db/<document path>, GET -> {rev, data} ({rev: 0, data: null} if missing), PUT body = document. In memory only.
const DB = new Map();
function stubDb(req, res, docPath) {
  if (req.method === "GET") {
    // a missing document is {rev: 0, data: null}, not a 404 (that would log a console error)
    res.writeHead(200, { "content-type": TYPES[".json"], "cache-control": "no-store" });
    return res.end(JSON.stringify(DB.get(docPath) || { rev: 0, data: null }));
  }
  if (req.method === "PUT") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 1e6) req.destroy(); });
    req.on("end", () => {
      try { const prev = DB.get(docPath); DB.set(docPath, { rev: (prev ? prev.rev : 0) + 1, data: JSON.parse(body) }); res.writeHead(204); res.end(); }
      catch (e) { res.writeHead(400); res.end(); }
    });
    return;
  }
  res.writeHead(405); res.end();
}
http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0].split("#")[0]);
  if (url.startsWith("/__db/")) return stubDb(req, res, url.slice(6));
  if (url === "/" || url === "/index.html") {
    const html = page()
      .replace("<head>", '<head><script src="/dev/claude-stub.js"></script>'); // first <head> is the real one; "<body>" also appears inside the bundled Mappa string
    res.writeHead(200, { "content-type": TYPES[".html"], "cache-control": "no-store" }); return res.end(html);
  }
  if (url === "/raw.html") { res.writeHead(200, { "content-type": TYPES[".html"] }); return res.end(page()); }
  const f = path.join(ROOT, path.normalize(url));
  if (!f.startsWith(path.join(ROOT, "dev")) || !fs.existsSync(f)) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f));
}).listen(PORT, "127.0.0.1", () => console.log("http://127.0.0.1:" + PORT));
