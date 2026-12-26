import "server-only";
import { all } from "@/server/store";
import { CATEGORIES } from "./stock";

/** The checks every product must pass, however it is saved. A price of 0 means "not set": the website then says "Get a price". */
export function checkProduct(v: { name: string; category: string; price: number }) {
  const fields: Record<string, string> = {};
  if (!v.name.trim()) fields.name = "Enter a product name.";
  else if (v.name.length > 160) fields.name = "Use a shorter name.";
  if (!CATEGORIES.includes(v.category as (typeof CATEGORIES)[number])) fields.category = "Choose a category.";
  if (!(v.price >= 0 && v.price < 1e12)) fields.price = "Enter a price, or leave it empty.";
  return fields;
}

const PREFIX: Record<(typeof CATEGORIES)[number], string> = {
  "Diagnostic Equipment": "DX", "Patient Monitoring Equipment": "PM", "Surgical Equipment": "SG", "Hospital Furniture": "HF",
  "Laboratory Equipment": "LB", "Medical Consumables": "MC", "Imaging Equipment": "IM", "Respiratory Equipment": "RS",
};
/** The next free code, e.g. PM-1630. */
export function nextSku(category: string) {
  const top = Math.max(1000, ...all("products").map((p) => Number(p.sku.split("-")[1]) || 0));
  return `${PREFIX[category as (typeof CATEGORIES)[number]] ?? "PR"}-${top + 1}`;
}

/** The product's web address. It never changes later, so links keep working, and no two products share one. */
export function uniqueSlug(name: string) {
  const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80).replace(/-$/, "") || "product";
  const taken = new Set(all("products").map((p) => p.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

/** On an order or quotation, so it can't be deleted without breaking history. */
export const onDocuments = (id: string) =>
  all("orders").some((o) => o.items.some((i) => i.productId === id)) || all("quotations").some((q) => q.items.some((i) => i.productId === id));
