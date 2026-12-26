import "server-only";
import { cookies, headers } from "next/headers";
import { timingSafeEqual } from "node:crypto";
import { COOKIE, SESSION_MAX_AGE, signSession, verifySession } from "@/lib/session";

/** Safari drops Secure cookies on plain http, so they are only relaxed when the app itself is served from this computer. */
const LOCAL_HTTP = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(process.env.APP_URL ?? "");

export const authConfigured = () => Boolean(process.env.AUTH_SECRET && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

const same = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

// Slows down password guessing: after 5 misses, that email is locked out for 5 minutes from the address that missed (x-real-ip,
// set by the proxy), so a stranger can't lock the owner out. In memory, per process.
const misses = new Map<string, { n: number; until: number }>();

export async function signIn(email: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!authConfigured()) return { ok: false, error: "Sign-in isn't configured on the server." };
  const who = email.trim().toLowerCase();
  const key = `${who}|${(await headers()).get("x-real-ip") ?? ""}`;
  if (misses.size > 5000) misses.clear();
  const m = misses.get(key);
  if (m && m.until > Date.now()) return { ok: false, error: "Too many attempts. Try again in a few minutes." };
  const good = same(who, process.env.ADMIN_EMAIL!.toLowerCase()) && same(password, process.env.ADMIN_PASSWORD!);
  if (!good) {
    const n = (m?.n ?? 0) + 1;
    misses.set(key, { n, until: n >= 5 ? Date.now() + 5 * 60_000 : 0 });
    return { ok: false, error: "That email or password isn't right." };
  }
  misses.delete(key);
  (await cookies()).set(COOKIE, await signSession(who, process.env.AUTH_SECRET!), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !LOCAL_HTTP, path: "/", maxAge: SESSION_MAX_AGE });
  return { ok: true };
}

export async function signOut() { (await cookies()).delete(COOKIE); }

/** For route handlers and actions that must never run unauthenticated, in addition to the middleware. */
export async function currentUser() {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return process.env.NODE_ENV === "production" ? null : { email: "dev" };
  return verifySession((await cookies()).get(COOKIE)?.value, secret);
}
