// Platform of the claude.ai build: storage key and remote document from the subject, Mappa inlined as srcdoc.
import { setPlatform } from "./platform";
import { claudeRemote } from "./store/claude-remote";
import MAPPA_HTML from "./mappa/mappa.html?raw";

setPlatform({
  storageKey: s => s.storageKey,
  remote: s => claudeRemote(window.claude, 10000, s.remoteDoc),
  mappaFrame: f => { f.srcdoc = MAPPA_HTML; },
});
