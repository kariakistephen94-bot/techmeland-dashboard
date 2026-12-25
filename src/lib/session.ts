/**
 * Signed session cookie. Uses Web Crypto so it runs in middleware (edge) and in server actions alike.
 * The cookie holds only {email, expiry} signed with AUTH_SECRET; nothing secret is stored in it.
 */
export const COOKIE = "tm_session";
const MAX_AGE_S = 60 * 60 * 12;
const enc = new TextEncoder();

const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function key(secret: string) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function signSession(email: string, secret: string) {
  const body = b64(enc.encode(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + MAX_AGE_S })));
  const sig = b64(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body)));
  return `${body}.${sig}`;
}

export async function verifySession(token: string | undefined, secret: string): Promise<{ email: string } | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    // crypto.subtle.verify compares in constant time.
    if (!(await crypto.subtle.verify("HMAC", await key(secret), unb64(sig), enc.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(unb64(body))) as { email: string; exp: number };
    return p.exp > Date.now() / 1000 ? { email: p.email } : null;
  } catch { return null; }
}
export const SESSION_MAX_AGE = MAX_AGE_S;
