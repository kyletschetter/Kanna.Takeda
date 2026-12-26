// Turns a raw API/GitHub error into something a human can act on. The technical
// string is kept for the boot error's details drawer and short toasts.
export function friendlyError(raw: unknown): { msg: string; detail: string } {
  const s = String(raw ?? "");
  const detail = s.length > 300 ? s.slice(0, 300) + "…" : s;
  if (/-> 401|bad credentials/i.test(s))
    return {
      msg: "GitHub turned the token away — GITHUB_TOKEN is missing or expired. Set a fresh fine-grained token (Contents read/write) in Cloudflare Pages, then redeploy so the new secret takes effect.",
      detail: s,
    };
  if (/-> 403/i.test(s))
    return { msg: "GitHub rejected the token's permissions — it needs Contents read/write on this repo.", detail: s };
  if (/-> 404/i.test(s))
    return { msg: "GitHub path not found — check the repo name and that the branch exists.", detail: s };
  if (/-> 422/i.test(s))
    return {
      msg: "GitHub rejected the commit — usually a stale file sha. Switch environment and back, then try again.",
      detail: s,
    };
  if (/^HTTP \d+$/i.test(s.trim()))
    return { msg: `The admin API answered ${s.trim()} — a Functions error on our side.`, detail: s };
  if (!s) return { msg: "Something went wrong.", detail: "" };
  return { msg: s.split("\n")[0].slice(0, 180), detail: s };
}