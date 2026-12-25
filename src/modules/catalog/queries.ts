import "server-only";
import { all, find } from "@/server/store";
import { stockState } from "./stock";

export function listProducts() {
  const sold = new Map<string, number>();
  for (const o of all("orders")) if (o.status !== "cancelled") for (const i of o.items) sold.set(i.productId, (sold.get(i.productId) ?? 0) + i.qty * i.unitPrice);
  const suppliers = Object.fromEntries(all("suppliers").map((s) => [s.id, s.name]));
  return all("products").map((p) => ({ ...p, state: stockState(p), revenue: sold.get(p.id) ?? 0, supplierName: suppliers[p.supplierId ?? ""] ?? "—" }));
}
export type ProductRow = ReturnType<typeof listProducts>[number];

export function getProduct(id: string) {
  const p = find("products", id);
  if (!p) return null;
  const supplier = find("suppliers", p.supplierId ?? "") ?? null;
  const history = all("inventory").filter((t) => t.productId === id).sort((a, b) => b.at.localeCompare(a.at));
  const customers = Object.fromEntries(all("customers").map((c) => [c.id, c.name]));
  const orders = all("orders")
    .filter((o) => o.items.some((i) => i.productId === id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((o) => { const line = o.items.find((i) => i.productId === id)!; return { id: o.id, number: o.number, customerId: o.customerId, customer: customers[o.customerId] ?? "—", qty: line.qty, total: line.qty * line.unitPrice, status: o.status, createdAt: o.createdAt }; });
  const unitsSold = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.qty, 0);
  const revenue = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.total, 0);
  return { product: { ...p, state: stockState(p) }, supplier, history, orders, unitsSold, revenue };
}

export const supplierOptions = () => all("suppliers").map((s) => ({ id: s.id, name: s.name }));
export const productOptions = () => all("products").filter((p) => p.status === "active").map((p) => ({ id: p.id, name: p.name, sku: p.sku, price: p.price, stock: p.stock }));
