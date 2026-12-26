// The login screen: password form (when ADMIN_PASSWORD is configured) and the
// GitHub OAuth link (when the OAuth app is configured), plus the ?err= mapping.
import { api, getJSON } from "./store.ts";
import { esc, toast } from "./dom.ts";
import type { Session } from "./types.ts";

const OAUTH_ERRORS: Record<string, string> = {
  "oauth-state": "GitHub sign-in expired â€” try again.",
  "oauth-config": "GitHub sign-in is not configured yet.",
  "oauth-exchange": "GitHub sign-in failed at the token exchange.",
  "oauth-user": "Could not read the GitHub profile.",
  "oauth-allowlist": "That GitHub account is not on the admin allowlist.",
};

export function renderLogin(root: HTMLElement, session: Session) {
  const err = new URLSearchParams(location.search).get("err");
  const canPassword = session.passwordConfigured;
  root.innerHTML = `
    <div class="adm-login">
      <div class="adm-login-card">
        <p class="adm-wordmark">Kanna Takeda</p>
        <h1 class="adm-login-title">Admin</h1>
        ${err ? `<p class="adm-login-err">${esc(OAUTH_ERRORS[err] || "Sign-in failed.")}</p>` : ""}
        ${canPassword ? `
          <form class="adm-login-form" id="adm-login-form">
            <label class="adm-label" for="adm-password">Password</label>
            <input class="adm-input" id="adm-password" type="password" autocomplete="current-password" />
            <button class="adm-btn adm-btn-solid" type="submit">Enter</button>
          </form>` : `
          <p class="adm-login-note">No password is configured yet. Set <code>ADMIN_PASSWORD</code> (or <code>ADMIN_PASSWORD_HASH</code>) in the Cloudflare Pages secrets to enable it.</p>`}
        ${session.github ? `
          <div class="adm-login-sep"><span>or</span></div>
          <a class="adm-btn adm-btn-ghost adm-login-github" href="${api("github/start")}">Sign in with GitHub</a>` : ""}
      </div>
    </div>`;
  const form = root.querySelector("#adm-login-form") as HTMLFormElement | null;
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = root.querySelector("#adm-password") as HTMLInputElement;
      const btn = form.querySelector("button") as HTMLButtonElement;
      btn.disabled = true;
      try {
        const { ok, data } = await getJSON("login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: input.value }),
        });
        if (ok) location.reload();
        else {
          toast(data.error === "no password configured" ? "No password configured yet." : "Wrong password.");
          btn.disabled = false;
          input.focus();
        }
      } catch {
        toast("Login failed â€” network error.");
        btn.disabled = false;
      }
    });
  }
}