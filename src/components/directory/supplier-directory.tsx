"use client";
import { Directory } from "./directory";
import { saveSupplier, deleteSupplier } from "@/modules/catalog/supplier-actions";
import type { Supplier } from "@/server/types";

export function SupplierDirectory({ suppliers }: { suppliers: Supplier[] }) {
  return <Directory rows={suppliers.map((s) => ({ ...s, leadTimeDays: String(s.leadTimeDays) }))} noun="supplier" intro="Link products to a supplier to see contacts and lead times when stock runs low."
    columns={[{ key: "name", label: "Supplier", required: true }, { key: "country", label: "Country" }, { key: "contactName", label: "Contact person" }, { key: "email", label: "Email", type: "email" }, { key: "phone", label: "Phone", type: "tel" }, { key: "leadTimeDays", label: "Lead time (days)", type: "number", hint: "Usual days from order to delivery" }]}
    save={(v, id) => saveSupplier({ name: v.name, country: v.country, contactName: v.contactName, email: v.email, phone: v.phone, leadTimeDays: Number(v.leadTimeDays) }, id)} remove={deleteSupplier} />;
}
