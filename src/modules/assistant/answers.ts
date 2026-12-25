import "server-only";
import { all, isDemo } from "@/server/store";
import { campaignFigures } from "@/modules/campaigns/queries";
import { stockState } from "@/modules/catalog/stock";
import { nairaShort, naira, relative } from "@/lib/format";
import { matchTopic, HELP, type Answer, type Topic, type ChartSpec } from "./topics";

/**
 * Medi's read-only tools. Each topic is a fixed, whitelisted query over the workspace: the assistant (or the voice
 * agent) can ask for a topic by name but can never run arbitrary queries, and nothing here writes or sends.
 */
type Draft = Omit<Answer, "demo">;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const m = (n: number) => Math.round((n / 1e6) * 10) / 10;

function revenue(): Draft {
  const now = new Date();
  const buckets: { label: string; value: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = all("orders").filter((o) => o.status !== "cancelled" && new Date(o.createdAt).getFullYear() === d.getFullYear() && new Date(o.createdAt).getMonth() === d.getMonth()).reduce((s, o) => s + o.total, 0);
    buckets.push({ label: MONTHS[d.getMonth()], value: m(value) });
  }
  const cur = buckets[5], prev = buckets[4], best = buckets.slice(0, 5).reduce((a, b) => (b.value > a.value ? b : a));
  const dayOfMonth = now.getDate();
  return {
    topic: "revenue", title: "Revenue by month (₦M)",
    text: `Revenue so far this month is ₦${cur.value} million after ${dayOfMonth} days. Last month closed at ₦${prev.value} million, and ${best.label} is the strongest of the earlier months at ₦${best.value} million.`,
    chart: { kind: "area", unit: "naira-m", points: buckets },
    reading: `Monthly order revenue over six months, in millions of naira: ${buckets.map((b) => `${b.label} ${b.value}`).join(", ")}. The latest month is only partly complete.`,
  };
}

function lowStock(): Draft {
  const low = all("products").filter((p) => ["low_stock", "out_of_stock"].includes(stockState(p))).sort((a, b) => a.stock / a.minStock - b.stock / b.minStock);
  if (!low.length) return { topic: "low_stock", text: "Nothing is below its minimum stock level right now." };
  const worst = low[0];
  return {
    topic: "low_stock", title: "Below minimum stock",
    text: `${low.length} product${low.length === 1 ? " is" : "s are"} below minimum. ${worst.name} is the most urgent, with ${worst.stock} left against a minimum of ${worst.minStock}.`,
    chart: { kind: "bars", unit: "count", items: low.slice(0, 5).map((p) => ({ label: `${p.name} · ${p.sku}`, value: p.stock, max: p.minStock, tone: p.stock / p.minStock < 0.5 ? "danger" as const : "warning" as const })) },
    reading: `Units in stock against the minimum level: ${low.slice(0, 5).map((p) => `${p.name} ${p.stock} of ${p.minStock}`).join("; ")}.`,
  };
}

function hotLeads(): Draft {
  const top = all("leads").filter((l) => !["converted", "unqualified"].includes(l.status)).sort((a, b) => b.score - a.score).slice(0, 3);
  const now = Date.now();
  if (!top.length) return { topic: "hot_leads", text: "There are no open leads yet. Add one, or find some with Lead Finder." };
  return {
    topic: "hot_leads", title: "Hottest leads",
    text: `${top.length === 1 ? "Your hottest lead is" : `Your ${top.length} hottest leads are`} ${top.map((l) => l.company).join(", ")}. ${top[0].company} leads with a score of ${top[0].score}${top[0].lastContactAt ? `, last contacted ${relative(top[0].lastContactAt, now)}` : ""}.`,
    chart: { kind: "list", rows: top.map((l) => ({ primary: l.company, secondary: [l.city, l.source].filter(Boolean).join(" · "), value: String(l.score), tone: "success" as const, badge: "Score" })) },
    reading: top.map((l) => `${l.company}, score ${l.score}, from ${l.source}`).join(". ") + ".",
  };
}

function campaigns(channel: "whatsapp" | "email"): Draft {
  const rows = all("campaigns").filter((c) => c.channel === channel).map(campaignFigures);
  const rate = (c: (typeof rows)[number]) => (c.sent ? (c.replies / c.sent) * 100 : 0);
  const sorted = [...rows].sort((a, b) => rate(b) - rate(a));
  const best = sorted[0];
  const topic: Topic = channel === "whatsapp" ? "whatsapp_campaigns" : "email_replies";
  if (!best) return { topic, text: `There are no ${channel} campaigns yet.` };
  return {
    topic, title: `${channel === "whatsapp" ? "WhatsApp" : "Email"} reply rate by campaign`,
    text: `${best.name} has the best reply rate at ${rate(best).toFixed(1)}%: ${best.replies} replies from ${best.sent} sent${best.demo ? `, ${best.positive} of them positive` : ""}.`,
    chart: { kind: "bars", unit: "percent", items: sorted.map((c, i) => ({ label: c.name, value: Math.round(rate(c) * 10) / 10, tone: i === 0 ? "primary" as const : "plum" as const })) },
    reading: sorted.map((c) => `${c.name}: ${rate(c).toFixed(1)} percent, ${c.replies} replies from ${c.sent} sent`).join("; ") + ".",
  };
}

function followUps(): Draft {
  const today = new Date().toISOString().slice(0, 10);
  const customers = Object.fromEntries(all("customers").map((c) => [c.id, c.name]));
  const leads = Object.fromEntries(all("leads").map((l) => [l.id, l.company]));
  const due = all("tasks").filter((t) => !t.done && t.dueAt.slice(0, 10) <= today).sort((a, b) => a.dueAt.localeCompare(b.dueAt));
  const atRisk = all("customers").filter((c) => c.status === "at_risk");
  const rows = [
    ...due.slice(0, 4).map((t) => ({ primary: t.title, secondary: customers[t.entityId] ?? leads[t.entityId] ?? "—", value: t.dueAt.slice(0, 10) < today ? "Overdue" : "Today", tone: (t.dueAt.slice(0, 10) < today ? "danger" : "warning") as "danger" | "warning" })),
    ...atRisk.slice(0, 2).map((c) => ({ primary: c.name, secondary: "No order in 75+ days", value: "At risk", tone: "warning" as const })),
  ];
  if (!rows.length) return { topic: "follow_ups", text: "No follow-ups are due and no customers are at risk." };
  return {
    topic: "follow_ups", title: "Needs a follow-up",
    text: `${due.length} follow-up${due.length === 1 ? " is" : "s are"} due or overdue, and ${atRisk.length} customer${atRisk.length === 1 ? " is" : "s are"} at risk of going quiet. Start with: ${rows[0].primary}.`,
    chart: { kind: "list", rows },
    reading: rows.map((r) => `${r.primary}, ${r.secondary}, ${r.value}`).join(". ") + ".",
  };
}

function pendingOrders(): Draft {
  const customers = Object.fromEntries(all("customers").map((c) => [c.id, c.name]));
  const proc = all("orders").filter((o) => o.status === "processing");
  const shipped = all("orders").filter((o) => o.status === "shipped").length;
  const unpaid = all("orders").filter((o) => ["overdue", "pending", "partial"].includes(o.invoice.status));
  const owed = unpaid.reduce((s, o) => s + o.total - o.invoice.amountPaid, 0);
  return {
    topic: "pending_orders", title: "Orders in progress",
    text: `${proc.length} orders are still processing and ${shipped} are on the way. ${unpaid.length} invoices are unpaid, ${naira(owed)} in total.`,
    chart: { kind: "list", rows: proc.slice(0, 5).map((o) => ({ primary: `${o.number} · ${customers[o.customerId] ?? "—"}`, secondary: o.items.map((i) => `${i.qty}× ${i.name}`).join(", ").slice(0, 60), value: nairaShort(o.total), tone: "neutral" as const })) },
    reading: `${proc.length} processing, ${shipped} shipped. ${unpaid.length} unpaid invoices worth ${nairaShort(owed)}.`,
  };
}

function conversions(): Draft {
  const opps = all("opportunities");
  const stages = ["new", "contacted", "qualified", "proposal", "negotiation", "won", "lost"] as const;
  const won = opps.filter((o) => o.stage === "won"), lost = opps.filter((o) => o.stage === "lost");
  const closed = won.length + lost.length;
  const leadsConverted = all("leads").filter((l) => l.status === "converted").length;
  return {
    topic: "conversions", title: "Opportunities by stage",
    text: `${won.length} deals won worth ${nairaShort(won.reduce((s, o) => s + o.value, 0))}${closed ? `, a ${Math.round((won.length / closed) * 100)}% win rate on closed deals` : ""}. ${leadsConverted} leads have converted to customers.`,
    chart: { kind: "bars", unit: "count", items: stages.map((s) => ({ label: s[0].toUpperCase() + s.slice(1), value: opps.filter((o) => o.stage === s).length, tone: s === "won" ? "primary" as const : s === "lost" ? "danger" as const : "plum" as const })) },
    reading: stages.map((s) => `${s} ${opps.filter((o) => o.stage === s).length}`).join(", ") + ".",
  };
}

const BUILDERS: Partial<Record<Topic, () => Draft>> = {
  revenue, low_stock: lowStock, hot_leads: hotLeads, whatsapp_campaigns: () => campaigns("whatsapp"), email_replies: () => campaigns("email"),
  follow_ups: followUps, pending_orders: pendingOrders, conversions,
};

export const answerTopic = (topic: Topic): Answer => ({ ...(BUILDERS[topic]?.() ?? { topic: "help" as const, text: HELP }), demo: isDemo() });
export const answerQuestion = (q: string): Answer => answerTopic(matchTopic(q));
export type { ChartSpec };
