import "server-only";
import { all, insert, remove, update, newId } from "@/server/store";
import { encrypt, decrypt, cryptoConfigured } from "@/server/crypto";

/**
 * Gmail via Google OAuth (send-only scope). Credentials come from env, tokens are encrypted at rest, and nothing here
 * runs unless the owner completed the consent screen. Untested against live Google until client credentials exist.
 */
export const SCOPES = "https://www.googleapis.com/auth/gmail.send openid email";
const oauthConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && cryptoConfigured());
export const redirectUri = () => `${process.env.APP_URL ?? "http://localhost:3100"}/api/email/callback`;

export async function emailStatus(): Promise<{ connected: boolean; address?: string; configured: boolean }> {
  const a = all("emailaccounts")[0];
  return { connected: Boolean(a), address: a?.address, configured: oauthConfigured() };
}

export function authUrl(state: string) {
  const p = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: SCOPES, access_type: "offline", prompt: "consent", state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function tokenCall(body: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...body }), signal: AbortSignal.timeout(15000) });
  const j = (await r.json()) as { access_token?: string; refresh_token?: string; id_token?: string; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description ?? "Google refused the request.");
  return j;
}

export async function completeConnect(code: string) {
  const t = await tokenCall({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });
  if (!t.refresh_token) throw new Error("Google didn't return a refresh token. Remove the app from your Google account's connections and try again.");
  const address = String(JSON.parse(Buffer.from(String(t.id_token).split(".")[1], "base64url").toString()).email ?? "");
  for (const a of all("emailaccounts")) remove("emailaccounts", a.id);
  insert("emailaccounts", { id: newId("ea"), provider: "google", address, tokenCipher: encrypt(t.refresh_token), connectedAt: new Date().toISOString() });
}

export function disconnectEmail() { for (const a of all("emailaccounts")) remove("emailaccounts", a.id); }

export async function sendEmail(to: string, subject: string, body: string): Promise<{ id: string }> {
  const a = all("emailaccounts")[0];
  if (!a) throw new Error("Email isn't connected.");
  const { access_token } = await tokenCall({ refresh_token: decrypt(a.tokenCipher), grant_type: "refresh_token" });
  const clean = (s: string) => s.replace(/[\r\n]+/g, " "); // no header injection
  const raw = Buffer.from([`From: ${a.address}`, `To: ${clean(to)}`, `Subject: =?UTF-8?B?${Buffer.from(clean(subject)).toString("base64")}?=`, "MIME-Version: 1.0", 'Content-Type: text/plain; charset="UTF-8"', "", body].join("\r\n")).toString("base64url");
  const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" }, body: JSON.stringify({ raw }), signal: AbortSignal.timeout(20000) });
  const j = (await r.json()) as { id?: string; error?: { message?: string } };
  if (!r.ok || !j.id) throw new Error(j.error?.message ?? "Gmail rejected the message.");
  return { id: j.id };
}
void update;
