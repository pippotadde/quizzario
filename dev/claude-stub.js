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
  const db = {
    doc(path) {
      // Same grammar as the real runtime: a document path has an even number of segments.
      const n = String(path).split("/").length;
      if (n % 2) throw new TypeError(`document path needs an even number of segments, got ${n}: ${path}`);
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
