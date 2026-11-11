/* Dev-only stub of the claude.ai runtime (window.claude.use "db", "user" and "downloads").
   Backed by localStorage so two tabs of the same browser context behave like two devices.
   NEVER include this file in the published index.html: dev/serve.js injects it at serve time. */
(function () {
  const PREFIX = "claudeStub:";
  const listeners = {}; // path -> [cb]
  const read = path => { try { const s = localStorage.getItem(PREFIX + path); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  const snap = (path, pending) => {
    const d = read(path);
    return { exists: d !== null, data: () => (d === null ? undefined : JSON.parse(JSON.stringify(d))), metadata: { fromCache: false, hasPendingWrites: !!pending } };
  };
  const fire = (path, pending) => (listeners[path] || []).forEach(cb => { try { cb(snap(path, pending)); } catch (e) { console.error(e); } });
  const cfg = () => { try { return JSON.parse(localStorage.getItem(PREFIX + "config") || "{}"); } catch (e) { return {}; } };
  window.addEventListener("storage", e => {
    if (e.key && e.key.startsWith(PREFIX) && e.key !== PREFIX + "config") fire(e.key.slice(PREFIX.length), false);
  });
  // config.serverDb: the document lives in dev/serve.js (/__db/...), shared by separate browser
  // contexts; changes arrive by polling every 100 ms. window.__stubSetCount counts set() calls.
  const serverDoc = path => {
    const url = "/__db/" + encodeURIComponent(path);
    const wrap = d => ({ exists: d !== null, data: () => (d === null ? undefined : JSON.parse(JSON.stringify(d))), metadata: { fromCache: false, hasPendingWrites: false } });
    return {
      onSnapshot(cb, err) {
        let rev = -1, stop = false;
        const tick = async () => {
          if (stop) return;
          if (!cfg().offline) {
            try {
              const r = await fetch(url, { cache: "no-store" });
              const d = await r.json();
              if (d.rev !== rev) { rev = d.rev; cb(wrap(d.data)); }
            } catch (e) { if (err) err(e); return; }
          }
          setTimeout(tick, 100);
        };
        tick();
        return () => { stop = true; };
      },
      async set(obj) {
        if (cfg().offline) throw new Error("stub offline");
        window.__stubSetCount = (window.__stubSetCount || 0) + 1;
        const r = await fetch(url, { method: "PUT", body: JSON.stringify(obj), keepalive: true });
        if (!r.ok) throw new Error("stub put " + r.status);
      },
      async delete() { throw new Error("not supported by the server stub"); }
    };
  };
  const db = {
    doc(path) {
      // Same grammar as the real runtime: a document path has an even number of segments.
      const n = String(path).split("/").length;
      if (n % 2) throw new TypeError(`document path needs an even number of segments, got ${n}: ${path}`);
      if (cfg().serverDb) return serverDoc(path);
      return {
        onSnapshot(cb, err) {
          const c = cfg();
          if (c.offline) { setTimeout(() => err && err(new Error("stub offline")), 10); return () => {}; }
          (listeners[path] = listeners[path] || []).push(cb);
          setTimeout(() => cb(snap(path, false)), c.delay || 20);
          return () => { listeners[path] = (listeners[path] || []).filter(x => x !== cb); };
        },
        async get() { return snap(path, false); },
        async set(obj) {
          if (cfg().offline) throw new Error("stub offline");
          window.__stubSetCount = (window.__stubSetCount || 0) + 1;
          try { localStorage.setItem(PREFIX + path, JSON.stringify(obj)); } catch (e) { throw e; }
          fire(path, true); setTimeout(() => fire(path, false), 0);
        },
        async delete() {
          if (cfg().offline) throw new Error("stub offline");
          localStorage.removeItem(PREFIX + path);
          fire(path, false);
        }
      };
    }
  };
  const user = { async id() { return cfg().userId || "dev-user"; } };
  // downloads: records each save in window.__stubSaves; config.downloads = "declined" (or another error code) rejects; config.noDownloads hides it
  const downloads = {
    async save(req) {
      const code = cfg().downloads;
      if (code) throw { code, message: "stub " + code };
      (window.__stubSaves = window.__stubSaves || []).push({ filename: req.filename, data: typeof req.data === "string" ? req.data : await new Response(req.data).text() });
      return { status: "saved" };
    }
  };
  window.claude = { async use(name) {
    const c = cfg(); if (c.noRuntime) return null;
    return name === "db" ? db : name === "user" ? user : name === "downloads" && !c.noDownloads ? downloads : null;
  } };
})();
