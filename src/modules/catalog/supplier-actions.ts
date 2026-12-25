"use server";
import { revalidatePath } from "next/cache";
import { all, find, insert, update, remove, newId, saved } from "@/server/store";
import type { ActionResult } from "./actions";

export type SupplierInput = { name: string; country: string; contactName: string; email: string; phone: string; leadTimeDays: number };

export async function saveSupplier(input: SupplierInput, id?: string): Promise<ActionResult<{ id: string }>> {
  const v = { name: input.name.trim(), country: input.country.trim(), contactName: input.contactName.trim(), email: input.email.trim(), phone: input.phone.trim(), leadTimeDays: input.leadTimeDays };
  const fields: Record<string, string> = {};
  if (!v.name) fields.name = "Enter the supplier's name.";
  else if (all("suppliers").some((s) => s.id !== id && s.name.toLowerCase() === v.name.toLowerCase())) fields.name = "This supplier is already on your list.";
  if (v.email && !/^\S+@\S+\.\S+$/.test(v.email)) fields.email = "Enter a valid email address.";
  if (!(Number.isInteger(v.leadTimeDays) && v.leadTimeDays >= 0)) fields.leadTimeDays = "Enter whole days, or 0 if you don't know.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  if (id) {
    const before = find("suppliers", id);
    if (!before) return { ok: false, error: "Supplier not found." };
    update("suppliers", id, v);
    if (before.name !== v.name) for (const p of all("products").filter((x) => x.supplierId === id)) update("products", p.id, { manufacturer: v.name });
  } else { id = newId("s"); insert("suppliers", { id, ...v }); }
  revalidatePath("/suppliers"); revalidatePath("/products");
  return saved({ ok: true, data: { id } });
}

export async function deleteSupplier(id: string): Promise<ActionResult> {
  const n = all("products").filter((p) => p.supplierId === id).length;
  if (n) return { ok: false, error: `${n} product${n === 1 ? " uses" : "s use"} this supplier. Change ${n === 1 ? "its" : "their"} supplier first.` };
  remove("suppliers", id);
  revalidatePath("/suppliers");
  return saved({ ok: true });
}
