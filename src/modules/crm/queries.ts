import "server-only";
import { all, find } from "@/server/store";
import { teamMap } from "@/modules/team/queries";
import { withInvoiceStatus, withQuotationStatus } from "@/modules/sales/status";

export function listCustomers() {
  const team = teamMap();
  const orders = all("orders").filter((o) => o.status !== "cancelled");
  const acts = all("activities");
  return all("customers").map((c) => {
    const mine = orders.filter((o) => o.customerId === c.id);
    const lastAct = acts.find((a) => a.entityType === "customer" && a.entityId === c.id);
    const outstanding = mine.reduce((s, o) => (o.invoice.status === "void" ? s : s + (o.total - o.invoice.amountPaid)), 0);
    return {
      ...c, ownerName: team[c.ownerId]?.name ?? "Unassigned", orders: mine.length, totalPurchases: mine.reduce((s, o) => s + o.total, 0),
      outstanding, lastInteraction: lastAct?.at ?? c.createdAt,
    };
  });
}
export type CustomerRow = ReturnType<typeof listCustomers>[number];

export function getCustomer(id: string) {
  const c = find("customers", id);
  if (!c) return null;
  const team = teamMap();
  const orders = all("orders").filter((o) => o.customerId === id).map((o) => withInvoiceStatus(o)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const live = orders.filter((o) => o.status !== "cancelled");
  const timeline = all("activities").filter((a) => (a.entityType === "customer" && a.entityId === id) || (c.fromLeadId && a.entityType === "lead" && a.entityId === c.fromLeadId));
  const tasks = all("tasks").filter((t) => t.entityType === "customer" && t.entityId === id).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const opportunities = all("opportunities").filter((o) => o.customerId === id);
  const quotations = all("quotations").filter((q) => q.customerId === id).map((q) => withQuotationStatus(q));
  const equipment = new Map<string, { name: string; qty: number; last: string }>();
  for (const o of live) for (const i of o.items) { const e = equipment.get(i.productId); equipment.set(i.productId, { name: i.name, qty: (e?.qty ?? 0) + i.qty, last: e && e.last > o.createdAt ? e.last : o.createdAt }); }
  return {
    customer: { ...c, ownerName: team[c.ownerId]?.name ?? "Unassigned" }, orders, timeline, tasks, opportunities, quotations,
    equipment: [...equipment.values()].sort((a, b) => b.last.localeCompare(a.last)),
    totals: { purchases: live.reduce((s, o) => s + o.total, 0), outstanding: live.reduce((s, o) => (o.invoice.status === "void" ? s : s + o.total - o.invoice.amountPaid), 0), orders: live.length },
  };
}

export function listLeads() {
  const team = teamMap();
  return all("leads").map((l) => ({ ...l, ownerName: team[l.ownerId]?.name ?? "Unassigned" }));
}
export type LeadRow = ReturnType<typeof listLeads>[number];

export function getLead(id: string) {
  const l = find("leads", id);
  if (!l) return null;
  const team = teamMap();
  return {
    lead: { ...l, ownerName: team[l.ownerId]?.name ?? "Unassigned" },
    timeline: all("activities").filter((a) => a.entityType === "lead" && a.entityId === id),
    tasks: all("tasks").filter((t) => t.entityType === "lead" && t.entityId === id),
    opportunities: all("opportunities").filter((o) => o.leadId === id),
  };
}
