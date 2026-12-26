import "server-only";
import { randomBytes } from "node:crypto";

/**
 * Product photos in Supabase Storage. The bucket is public, so the website can show them, but only this server (with the
 * secret key) can add to it. Every upload gets a new address and old files are kept: pages cached elsewhere still use them.
 */
const BUCKET = "product-photos";
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

/** What the file really is, from its first bytes, whatever its name or label says. */
function kind(b: Buffer): { ext: string; type: string } | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

async function storage(path: string, contentType: string, body: BodyInit, extra: Record<string, string> = {}) {
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const res = await fetch(`${process.env.SUPABASE_URL!.replace(/\/+$/, "")}/storage/v1/${path}`, {
    method: "POST",
    headers: { apikey: key, ...(key.startsWith("sb_") ? {} : { authorization: `Bearer ${key}` }), "content-type": contentType, ...extra },
    body, cache: "no-store", signal: AbortSignal.timeout(60_000),
  });
  return { ok: res.ok, message: res.ok ? "" : (await res.text()).slice(0, 300) };
}

/** Stores the photo and returns its public address. Throws an Error whose message can be shown to the user. */
export async function storePhoto(bytes: Buffer, slug: string): Promise<string> {
  if (!process.env.SUPABASE_URL) throw new Error("Photos need Supabase, which isn't connected here.");
  const k = kind(bytes);
  if (!k) throw new Error("That file isn't a JPG, PNG or WebP picture.");
  const name = `${slug.replace(/[^a-z0-9-]/g, "").slice(0, 60) || "product"}-${randomBytes(5).toString("hex")}.${k.ext}`;
  const put = () => storage(`object/${BUCKET}/${name}`, k.type, new Uint8Array(bytes), { "cache-control": "max-age=31536000" });
  let r = await put();
  if (!r.ok && /bucket not found/i.test(r.message)) {
    // First photo ever: make the bucket, then try again.
    const made = await storage("bucket", "application/json", JSON.stringify({
      id: BUCKET, name: BUCKET, public: true, file_size_limit: MAX_PHOTO_BYTES, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
    }));
    if (!made.ok) console.error("[photos] could not create the bucket:", made.message);
    r = await put();
  }
  if (!r.ok) { console.error("[photos] upload refused:", r.message); throw new Error("Supabase didn't accept the photo. Try again in a moment."); }
  return `${process.env.SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${BUCKET}/${name}`;
}
