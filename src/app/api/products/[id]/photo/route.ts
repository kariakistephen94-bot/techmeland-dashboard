import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/server/auth";
import { find, log, saved, update } from "@/server/store";
import { MAX_PHOTO_BYTES, storePhoto } from "@/server/photos";
import { MAX_PHOTOS, ownPhotos, toColumns } from "@/modules/catalog/photo-list";

export const dynamic = "force-dynamic";

/** Adds one photo after the others. The body is the picture itself. A route instead of a server action, because those stop at 1 MB. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });
  if (!(await currentUser())) return fail("Sign in again, then retry.", 401);
  const { id } = await params;
  const product = find("products", id);
  if (!product) return fail("Product not found.", 404);
  const full = `A product can have up to ${MAX_PHOTOS} photos. Remove one first.`;
  if (ownPhotos(product).length >= MAX_PHOTOS) return fail(full, 409);
  if (!(Number(req.headers.get("content-length")) <= MAX_PHOTO_BYTES)) return fail("That photo is too big. The limit is 5 MB.", 413);
  const bytes = Buffer.from(await req.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return fail("That photo is too big. The limit is 5 MB.", 413);
  try {
    const image = await storePhoto(bytes, product.slug);
    const now = find("products", id); // it may have changed while the photo was uploading
    if (!now) return fail("Product not found.", 404);
    if (ownPhotos(now).length >= MAX_PHOTOS) return fail(full, 409);
    update("products", id, toColumns([...ownPhotos(now), image]));
  } catch (e) {
    return fail(e instanceof Error && e.name === "Error" ? e.message : "The photo couldn't be stored. Try again in a moment.", 502);
  }
  log("product", id, "edit", "Photo added");
  revalidatePath("/products", "layout");
  const result = await saved({ ok: true });
  return NextResponse.json(result, { status: result.ok ? 200 : 502 });
}
