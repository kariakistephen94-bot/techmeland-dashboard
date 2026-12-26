import "server-only";
import { all, find, insert, remove, update, newId, saved } from "@/server/store";
import { encrypt, decrypt, cryptoConfigured } from "@/server/crypto";

/**
 * Gmail via Google OAuth (send-only scope). Credentials come from env, tokens are encrypted at rest, and nothing here
 * runs unless the owner completed the consent screen. Several accounts can be connected; every send names the one it uses.
 */
export const SCOPES = "https://www.googleapis.com/auth/gmail.send openid email";
const oauthConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && cryptoConfigured());
export const redirectUri = () => `${process.env.APP_URL ?? "http://localhost:3100"}/api/email/callback`;

export const MAX_EMAIL_ACCOUNTS = 5;
const FULL = `You can connect up to ${MAX_EMAIL_ACCOUNTS} email accounts. Disconnect one first.`;

export type EmailStatus = { configured: boolean; max: number; accounts: { id: string; address: string }[] };
/** What pages may know about the connected accounts. Tokens never leave the server. */
export function emailStatus(): EmailStatus {
  const accounts = all("emailaccounts").map(({ id, address }) => ({ id, address })).sort((a, b) => a.address.localeCompare(b.address));
  return { configured: oauthConfigured(), max: MAX_EMAIL_ACCOUNTS, accounts };
}
const accountFor = (address?: string) => all("emailaccounts").find((a) => a.address === address);
export const emailConnected = (address?: string) => Boolean(accountFor(address));

export function authUrl(state: string) {
  const p = new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: redirectUri(), response_type: "code", scope: SCOPES, access_type: "offline", prompt: "select_account consent", state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

async function tokenCall(body: Record<string, string>) {
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, ...body }), signal: AbortSignal.timeout(15000) });
  const j = (await r.json()) as { access_token?: string; refresh_token?: string; id_token?: string; scope?: string; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description ?? "Google refused the request.");
  return j;
}

export async function completeConnect(code: string) {
  const t = await tokenCall({ code, grant_type: "authorization_code", redirect_uri: redirectUri() });
  if (!t.refresh_token) throw new Error("Google didn't return a refresh token. Remove the app from your Google account's connections and try again.");
  // Google lets people untick single permissions, which would connect an account that can't send.
  if (!t.scope?.split(" ").includes("https://www.googleapis.com/auth/gmail.send")) throw new Error("Google didn't give permission to send email. Connect again and tick the box for sending email.");
  const address = String(JSON.parse(Buffer.from(String(t.id_token).split(".")[1], "base64url").toString()).email ?? "").toLowerCase();
  if (!address) throw new Error("Google didn't say which account this is. Try again.");
  const account = { address, tokenCipher: encrypt(t.refresh_token), connectedAt: new Date().toISOString() };
  const existing = all("emailaccounts").find((a) => a.address.toLowerCase() === address);
  if (existing) update("emailaccounts", existing.id, account); // connecting the same account again renews it
  else if (all("emailaccounts").length >= MAX_EMAIL_ACCOUNTS) throw new Error(FULL);
  else insert("emailaccounts", { id: newId("ea"), provider: "google", ...account });
  const r = await saved({ ok: true as const });
  if (!r.ok) throw new Error(r.error);
}

export function disconnectEmail(id: string) {
  const a = find("emailaccounts", id);
  if (a) remove("emailaccounts", id);
  return Boolean(a);
}

export async function sendEmail(from: string, to: string, subject: string, body: string): Promise<{ id: string }> {
  const a = accountFor(from);
  if (!a) throw new Error(`${from} isn't connected.`);
  const { access_token } = await tokenCall({ refresh_token: decrypt(a.tokenCipher), grant_type: "refresh_token" });
  const clean = (s: string) => s.replace(/[\r\n]+/g, " "); // no header injection
  const raw = Buffer.from([`From: ${a.address}`, `To: ${clean(to)}`, `Subject: =?UTF-8?B?${Buffer.from(clean(subject)).toString("base64")}?=`, "MIME-Version: 1.0", 'Content-Type: text/plain; charset="UTF-8"', "", body].join("\r\n")).toString("base64url");
  const r = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", { method: "POST", headers: { authorization: `Bearer ${access_token}`, "content-type": "application/json" }, body: JSON.stringify({ raw }), signal: AbortSignal.timeout(20000) });
  const j = (await r.json()) as { id?: string; error?: { message?: string } };
  if (!r.ok || !j.id) throw new Error(j.error?.message ?? "Gmail rejected the message.");
  return { id: j.id };
}
