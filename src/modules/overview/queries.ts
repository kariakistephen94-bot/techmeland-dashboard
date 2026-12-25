import "server-only";
import { all, isDemo } from "@/server/store";
import { campaignFigures } from "@/modules/campaigns/queries";
import { stockState } from "@/modules/catalog/stock";
import { teamMap } from "@/modules/team/queries";
import { withInvoiceStatus } from "@/modules/sales/status";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function overview(now = new Date()) {
  const orders = all("orders").filter((o) => o.status !== "cancelled").map((o) => withInvoiceStatus(o));
  const sameMonth = (iso: string, d: Date) => { const x = new Date(iso); return x.getFullYear() === d.getFullYear() && x.getMonth() === d.getMonth(); };
  const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const months = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1);
    const rows = orders.filter((o) => sameMonth(o.createdAt, d));
    return { label: MONTHS[d.getMonth()], revenue: rows.reduce((s, o) => s + o.total, 0), orders: rows.length };
  });

  const thisMonth = orders.filter((o) => sameMonth(o.createdAt, now)).reduce((s, o) => s + o.total, 0);
  const lastMonth = orders.filter((o) => sameMonth(o.createdAt, prevMonth)).reduce((s, o) => s + o.total, 0);
  const products = all("products").filter((p) => p.status === "active");
  const low = products.filter((p) => ["low_stock", "out_of_stock"].includes(stockState(p)));
  const unpaid = orders.filter((o) => ["pending", "partial", "overdue"].includes(o.invoice.status));
  const overdue = unpaid.filter((o) => o.invoice.status === "overdue");

  const byCategory = new Map<string, number>();
  const prodCat = Object.fromEntries(all("products").map((p) => [p.id, p.category]));
  for (const o of orders) for (const i of o.items) byCategory.set(prodCat[i.productId] ?? "Other", (byCategory.get(prodCat[i.productId] ?? "Other") ?? 0) + i.qty * i.unitPrice);
  const categories = [...byCategory.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);

  const wa = all("campaigns").filter((c) => c.channel === "whatsapp").map(campaignFigures);
  const em = all("campaigns").filter((c) => c.channel === "email").map(campaignFigures);
  const sum = <K extends string>(rows: Record<string, unknown>[], k: K) => rows.reduce((s, r) => s + ((r[k] as number | null) ?? 0), 0);

  const team = teamMap();
  const customers = Object.fromEntries(all("customers").map((c) => [c.id, c.name]));
  const leads = Object.fromEntries(all("leads").map((l) => [l.id, l.company]));
  const label = (t: string, id: string) => (t === "customer" ? customers[id] : t === "lead" ? leads[id] : t === "product" ? all("products").find((p) => p.id === id)?.name : all("opportunities").find((p) => p.id === id)?.title) ?? "—";
  const href = (t: string, id: string) => (t === "customer" ? `/customers/${id}` : t === "lead" ? `/leads/${id}` : t === "product" ? `/products/${id}` : "/sales");
  const activity = all("activities").slice(0, 8).map((a) => ({ id: a.id, type: a.type, title: a.title, who: team[a.by]?.name ?? "System", entity: label(a.entityType, a.entityId), href: href(a.entityType, a.entityId), at: a.at }));

  const hot = all("leads").filter((l) => !["converted", "unqualified"].includes(l.status)).sort((a, b) => b.score - a.score)[0];
  const today = now.toISOString().slice(0, 10);
  const dueTasks = all("tasks").filter((t) => !t.done && t.dueAt.slice(0, 10) <= today);
  const insights: { tone: "danger" | "warning" | "success" | "plum"; title: string; body: string; href: string }[] = [];
  if (overdue.length) insights.push({ tone: "danger", title: `${overdue.length} overdue invoice${overdue.length === 1 ? "" : "s"}`, body: `${overdue.reduce((s, o) => s + o.total - o.invoice.amountPaid, 0).toLocaleString("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 })} to collect.`, href: "/sales?tab=invoices" });
  if (low.length) insights.push({ tone: "warning", title: `${low.length} product${low.length === 1 ? "" : "s"} below minimum stock`, body: `${low.sort((a, b) => a.stock / a.minStock - b.stock / b.minStock)[0].name} is the most urgent.`, href: "/products" });
  if (dueTasks.length) insights.push({ tone: "warning", title: `${dueTasks.length} follow-up${dueTasks.length === 1 ? "" : "s"} due`, body: dueTasks[0].title, href: "/customers" });
  if (hot) insights.push({ tone: "success", title: `Hottest lead: ${hot.company}`, body: `Score ${hot.score}, from ${hot.source}.`, href: `/leads/${hot.id}` });

  return {
    demo: isDemo(),
    kpis: {
      totalRevenue: months.reduce((s, m) => s + m.revenue, 0), thisMonth, lastMonth, totalOrders: orders.length,
      outstanding: unpaid.reduce((s, o) => s + o.total - o.invoice.amountPaid, 0), unpaidCount: unpaid.length, customers: all("customers").length,
      activeLeads: all("leads").filter((l) => ["new", "contacted", "qualified"].includes(l.status)).length,
      unitsInStock: products.reduce((s, p) => s + p.stock, 0), lowStock: low.length,
    },
    months, categories, activity, insights,
    channels: {
      whatsapp: { sent: sum(wa, "sent"), delivered: sum(wa, "delivered"), read: sum(wa, "read"), replies: sum(wa, "replies"), positive: sum(wa, "positive"), failed: sum(wa, "failed") },
      email: { sent: sum(em, "sent"), delivered: sum(em, "delivered"), opened: sum(em, "opened"), clicked: sum(em, "clicked"), replies: sum(em, "replies"), bounced: sum(em, "bounced"), failed: sum(em, "failed") },
    },
  };
}
