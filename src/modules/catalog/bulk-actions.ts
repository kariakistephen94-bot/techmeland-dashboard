"use server";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { all, find, insert, log, newId, remove, saved, update, CURRENT_USER } from "@/server/store";
import type { Product } from "@/server/types";
import { checkProduct, nextSku, onDocuments, uniqueSlug } from "./rules";
import { photosOf, toColumns } from "./photo-list";
import type { ActionResult } from "./actions";

export type BulkRow = { key: string; id?: string; name: string; category: string; price: number; stock: number; status: Product["status"]; summary: string };
export type BulkResult = { key: string; id?: string; fields?: Record<string, string> };
const MAX_ROWS = 200;

/** Saves every row that is complete and says what is wrong with the others. A row without an id is a new product. */
export async function saveProducts(rows: BulkRow[]): Promise<ActionResult<BulkResult[]>> {
  if (rows.length > MAX_ROWS) return { ok: false, error: `Save at most ${MAX_ROWS} products at a time.` };
  const results: BulkResult[] = [];
  for (const row of rows) {
    const values = { name: row.name.trim(), category: row.category, price: row.price, status: row.status === "discontinued" ? "discontinued" as const : "active" as const, summary: row.summary.trim() };
    const fields = checkProduct(values);
    if (!(Number.isInteger(row.stock) && row.stock >= 0 && row.stock < 1e9)) fields.stock = "Enter a whole number.";
    const current = row.id ? find("products", row.id) : undefined;
    if (row.id && !current) fields.name = "This product was deleted. Remove the row.";
    if (Object.keys(fields).length) { results.push({ key: row.key, id: row.id, fields }); continue; }

    let id = row.id;
    if (current) {
      const patch = Object.fromEntries(Object.entries(values).filter(([k, v]) => current[k as keyof typeof values] !== v));
      if (Object.keys(patch).length) { update("products", current.id, patch); log("product", current.id, "edit", "Product details updated"); }
    } else {
      id = newId("p");
      insert("products", {
        ...values, id, slug: uniqueSlug(values.name), sku: nextSku(values.category), brand: "", manufacturer: "", model: "", description: "", specs: [], uses: [],
        cost: 0, stock: 0, minStock: 0, supplierId: null, warrantyMonths: 0, image: "", photos: [], createdAt: new Date().toISOString(),
      });
      log("product", id, "created", "Product added to catalogue");
    }
    const change = row.stock - (current?.stock ?? 0);
    if (change) {
      insert("inventory", { id: newId("t"), productId: id!, type: "adjustment", qty: change, reason: current ? "Stock count updated" : "Opening stock", at: new Date().toISOString(), by: CURRENT_USER });
      update("products", id!, { stock: row.stock });
    }
    results.push({ key: row.key, id });
  }
  revalidatePath("/products", "layout"); revalidatePath("/overview");
  return saved({ ok: true, data: results });
}

/** Deletes what can be deleted. Products on orders or quotations stay, and are named in the answer. */
export async function deleteProducts(ids: string[]): Promise<ActionResult<{ deleted: string[]; kept: string[] }>> {
  const deleted: string[] = [], kept: string[] = [];
  for (const id of new Set(ids)) {
    const p = find("products", id);
    if (p && onDocuments(id)) { kept.push(p.name); continue; }
    if (p) remove("products", id);
    deleted.push(id);
  }
  revalidatePath("/products", "layout");
  return saved({ ok: true, data: { deleted, kept } });
}

/** Changes one photo's place, or removes it. The file itself is kept: pages saved elsewhere may still show it. */
export async function arrangePhoto(productId: string, url: string, move: "main" | "earlier" | "later" | "remove"): Promise<ActionResult> {
  const p = find("products", productId);
  if (!p) return { ok: false, error: "Product not found." };
  let list = photosOf(p);
  const from = list.indexOf(url);
  if (from < 0) return { ok: false, error: "That photo was already removed." };
  list.splice(from, 1);
  if (move !== "remove") list.splice(move === "main" ? 0 : Math.max(0, from + (move === "earlier" ? -1 : 1)), 0, url);
  const sample = `/products/${p.slug}.jpg`;
  if (!list.length && url !== sample && /^[a-z0-9-]+$/.test(p.slug) && existsSync(join(process.cwd(), "public", sample))) list = [sample]; // as on the website
  update("products", productId, toColumns(list));
  if (move === "remove") log("product", productId, "edit", "Photo removed");
  revalidatePath("/products", "layout");
  return saved({ ok: true });
}
