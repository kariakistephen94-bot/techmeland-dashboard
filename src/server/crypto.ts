import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/** AES-256-GCM for OAuth tokens at rest. The key comes from TOKEN_ENCRYPTION_KEY (64 hex chars); never hardcoded. */
const key = () => { const k = process.env.TOKEN_ENCRYPTION_KEY; if (!k || !/^[0-9a-f]{64}$/i.test(k)) throw new Error("TOKEN_ENCRYPTION_KEY must be 64 hex characters."); return Buffer.from(k, "hex"); };
export const cryptoConfigured = () => /^[0-9a-f]{64}$/i.test(process.env.TOKEN_ENCRYPTION_KEY ?? "");
export function encrypt(plain: string) { const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv); const ct = Buffer.concat([c.update(plain, "utf8"), c.final()]); return [iv, c.getAuthTag(), ct].map((b) => b.toString("base64")).join("."); }
export function decrypt(blob: string) { const [iv, tag, ct] = blob.split(".").map((s) => Buffer.from(s, "base64")); const d = createDecipheriv("aes-256-gcm", key(), iv); d.setAuthTag(tag); return Buffer.concat([d.update(ct), d.final()]).toString("utf8"); }
