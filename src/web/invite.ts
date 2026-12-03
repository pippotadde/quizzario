// Invite link: #invito=<code>. Read once and removed from the address bar at once.
export function takeInvite(
  loc: Pick<Location, "hash" | "pathname" | "search">,
  hist: Pick<History, "replaceState" | "state">,
): string | null {
  const params = new URLSearchParams(loc.hash.replace(/^#/, ""));
  if (!params.has("invito")) return null;
  hist.replaceState(hist.state, "", loc.pathname + loc.search);
  return params.get("invito") || null;
}
