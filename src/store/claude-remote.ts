// Remote for the claude.ai artifact: one document per user in the artifact database.
// Document paths need an even number of segments: data/users/<id>/<doc> (checked in step 0).
import type { State } from "../../shared/state";
import type { DocRef } from "../ui/globals";
import type { Remote } from "./remote";

const copy = (s: State): State => JSON.parse(JSON.stringify(s)) as State;

/** `docName`: the subject's document (Subject.remoteDoc). */
export function claudeRemote(runtime: Window["claude"], timeoutMs: number, docName: string): Remote {
  let ref: DocRef | null = null;
  return {
    async connect(onRemote, onStatus) {
      if (!runtime || !runtime.use) { onStatus("local"); return; }
      const [db, user] = await Promise.all([runtime.use("db"), runtime.use("user")]);
      const id = user && await user.id();
      if (!db || !id) { onStatus("login"); return; }
      const doc = db.doc("data/users/" + id + "/" + docName);
      onStatus("connecting");
      const timer = setTimeout(() => onStatus("unreachable"), timeoutMs);
      doc.onSnapshot(snap => {
        if (!snap.metadata || !snap.metadata.fromCache) clearTimeout(timer);
        // our own write echoed before the server confirms it: nothing new to read
        if (snap.metadata && snap.metadata.hasPendingWrites) return;
        ref = doc;
        onRemote(snap.exists ? snap.data() : null);
      }, () => { clearTimeout(timer); onStatus("unavailable"); });
    },
    async push(s) {
      if (!ref) throw new Error("not connected");
      await ref.set(copy(s));
    },
    flush(s) {
      // no keepalive for this database: set() starts now; if the tab dies first,
      // the data is in localStorage and goes out at the next start
      if (ref) ref.set(copy(s)).catch(() => {});
    },
  };
}
