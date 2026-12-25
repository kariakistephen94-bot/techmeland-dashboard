"use server";
import { revalidatePath } from "next/cache";
import { saved, all, find, insert, update, remove, newId, log, CURRENT_USER } from "@/server/store";
import type { Product } from "@/server/types";
import { CATEGORIES } from "./stock";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string; fields?: Record<string, string> };

export type ProductInput = {
  name: string; sku: string; category: string; brand: string; model: string; summary: string; description: string;
  price: number; cost: number; minStock: number; supplierId: string | null; warrantyMonths: number; status: Product["status"];
  specs: { label: string; value: string }[];
};

function validate(input: ProductInput, id?: string) {
  const fields: Record<string, string> = {};
  if (!input.name.trim()) fields.name = "Enter a product name.";
  if (!/^[A-Z]{2}-\d{3,5}$/.test(input.sku.trim())) fields.sku = "Use the format XX-1234.";
  else if (all("products").some((p) => p.sku === input.sku.trim() && p.id !== id)) fields.sku = "Another product already uses this SKU.";
  if (!CATEGORIES.includes(input.category as (typeof CATEGORIES)[number])) fields.category = "Choose a category.";
  if (!(input.price > 0)) fields.price = "Selling price must be more than zero.";
  if (!(input.cost >= 0)) fields.cost = "Cost can't be negative.";
  if (!(input.minStock >= 0)) fields.minStock = "Minimum stock can't be negative.";
  if (!(Number.isInteger(input.warrantyMonths) && input.warrantyMonths >= 0)) fields.warrantyMonths = "Enter whole months, or 0 for no warranty.";
  if (input.supplierId && !find("suppliers", input.supplierId)) fields.supplierId = "Choose a supplier.";
  return fields;
}

export async function saveProduct(input: ProductInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const fields = validate(input, id);
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  const supplier = input.supplierId ? find("suppliers", input.supplierId) : undefined;
  const clean = { ...input, name: input.name.trim(), sku: input.sku.trim(), specs: input.specs.filter((s) => s.label.trim() && s.value.trim()), supplierId: supplier?.id ?? null, manufacturer: supplier?.name ?? "" };
  if (id) {
    update("products", id, clean);
    log("product", id, "edit", "Product details updated");
  } else {
    const slug = clean.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const row: Product = { ...clean, id: newId("p"), slug, uses: [], stock: 0, image: "", createdAt: new Date().toISOString() };
    insert("products", row);
    log("product", row.id, "created", "Product added to catalogue");
    id = row.id;
  }
  revalidatePath("/products"); revalidatePath(`/products/${id}`);
  return saved({ ok: true, data: { id } });
}

export async function adjustStock(productId: string, qty: number, type: "receipt" | "adjustment" | "return", reason: string): Promise<ActionResult> {
  const p = find("products", productId);
  if (!p) return { ok: false, error: "Product not found." };
  if (!Number.isInteger(qty) || qty === 0) return { ok: false, error: "Enter a whole number other than zero." };
  if (type === "receipt" && qty < 0) return { ok: false, error: "A receipt adds stock; use an adjustment to remove it." };
  if (p.stock + qty < 0) return { ok: false, error: `Only ${p.stock} in stock; you can't remove ${-qty}.` };
  if (!reason.trim()) return { ok: false, error: "Add a short reason for the record." };
  insert("inventory", { id: newId("t"), productId, type, qty, reason: reason.trim(), at: new Date().toISOString(), by: CURRENT_USER });
  update("products", productId, { stock: p.stock + qty });
  log("product", productId, "stock", `${qty > 0 ? "+" : ""}${qty} units (${type})`, reason.trim());
  revalidatePath("/products"); revalidatePath(`/products/${productId}`); revalidatePath("/overview");
  return saved({ ok: true });
}

export async function deleteProduct(id: string): Promise<ActionResult> {
  if (all("orders").some((o) => o.items.some((i) => i.productId === id)) || all("quotations").some((q) => q.items.some((i) => i.productId === id)))
    return { ok: false, error: "This product appears on orders or quotations. Mark it discontinued instead, so history stays intact." };
  remove("products", id);
  revalidatePath("/products");
  return saved({ ok: true });
}
