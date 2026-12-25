import "server-only";
import { all, find } from "@/server/store";
import { teamMap } from "@/modules/team/queries";
import type { Stage } from "@/server/types";
import { withInvoiceStatus, withQuotationStatus } from "./status";

const names = () => Object.fromEntries(all("customers").map((c) => [c.id, c.name]));

export function listOpportunities() {
  const team = teamMap();
  return all("opportunities").map((o) => ({ ...o, ownerName: team[o.ownerId]?.name ?? "Unassigned", href: o.customerId ? `/customers/${o.customerId}` : o.leadId ? `/leads/${o.leadId}` : "#" }));
}
export type OppRow = ReturnType<typeof listOpportunities>[number];

export function listOrders() {
  const c = names(); const team = teamMap();
  return all("orders").map((o) => ({ ...withInvoiceStatus(o), customer: c[o.customerId] ?? "—", ownerName: team[o.ownerId]?.name ?? "—" })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export type OrderRow = ReturnType<typeof listOrders>[number];

export function listQuotations() {
  const c = names();
  return all("quotations").map((q) => ({ ...withQuotationStatus(q), customer: c[q.customerId] ?? "—" })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export type QuotationRow = ReturnType<typeof listQuotations>[number];

export const customerOptions = () => all("customers").map((c) => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));
export const hasStage = (s: string): s is Stage => ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"].includes(s);
export const orderCount = () => all("orders").length;
void find;
