"use server";
import { revalidatePath } from "next/cache";
import { saved, all, find, insert, update, newId, log, CURRENT_USER } from "@/server/store";
import type { LineItem, Order, OrderStatus, Quotation, Stage } from "@/server/types";
import { STAGES } from "@/server/types";
import type { ActionResult } from "@/modules/catalog/actions";
import { withQuotationStatus } from "./status";

const refresh = () => ["/sales", "/overview", "/products", "/customers"].forEach((p) => revalidatePath(p));
/** Next sequential document number: one more than the highest existing (e.g. ORD-1173 → 1174), never reusing a number. */
const nextNumber = (existing: string[], start: number) => Math.max(start - 1, ...existing.map((n) => Number(n.replace(/\D/g, "")) || 0)) + 1;
const sum = (items: LineItem[]) => items.reduce((s, i) => s + i.qty * i.unitPrice, 0);

export async function moveOpportunity(id: string, stage: Stage): Promise<ActionResult> {
  const o = find("opportunities", id);
  if (!o) return { ok: false, error: "Opportunity not found." };
  if (!STAGES.includes(stage)) return { ok: false, error: "Unknown stage." };
  if (o.stage === stage) return { ok: true };
  update("opportunities", id, { stage, lastActivityAt: new Date().toISOString() });
  log("opportunity", id, "stage", `Moved to ${stage[0].toUpperCase() + stage.slice(1)}`, `From ${o.stage}`);
  refresh();
  return saved({ ok: true });
}

export async function saveOpportunity(input: { title: string; customerId: string; value: number; expectedClose: string }): Promise<ActionResult<{ id: string }>> {
  const fields: Record<string, string> = {};
  const c = find("customers", input.customerId);
  if (!input.title.trim()) fields.title = "Name the deal.";
  if (!c) fields.customerId = "Choose a customer.";
  if (!(input.value > 0)) fields.value = "Enter an expected value.";
  if (!input.expectedClose) fields.expectedClose = "Pick an expected close date.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  const row = { id: newId("op"), title: input.title.trim(), customerId: c!.id, leadId: null, company: c!.name, contactName: c!.contactName, value: input.value, stage: "new" as Stage, ownerId: c!.ownerId, source: "Existing customer", createdAt: new Date().toISOString(), expectedClose: input.expectedClose, lastActivityAt: new Date().toISOString() };
  insert("opportunities", row);
  log("opportunity", row.id, "created", "Opportunity created");
  refresh();
  return saved({ ok: true, data: { id: row.id } });
}

/** Builds line items from product ids, snapshotting today's price so later price changes don't rewrite history. The same product on several lines becomes one line. */
function buildItems(lines: { productId: string; qty: number }[]): { items: LineItem[]; error?: string } {
  const items: LineItem[] = [];
  for (const l of lines) {
    const p = find("products", l.productId);
    if (!p) return { items, error: "A product on this document no longer exists." };
    if (!(p.price > 0)) return { items, error: `${p.name} has no price yet. Set one on its product page first.` };
    if (!Number.isInteger(l.qty) || l.qty < 1) return { items, error: `Quantity for ${p.name} must be at least 1.` };
    const same = items.find((i) => i.productId === p.id);
    if (same) same.qty += l.qty;
    else items.push({ productId: p.id, name: p.name, sku: p.sku, qty: l.qty, unitPrice: p.price });
  }
  if (!items.length) return { items, error: "Add at least one product." };
  return { items };
}

export async function createQuotation(input: { customerId: string; lines: { productId: string; qty: number }[]; discountPct: number; validDays: number; notes: string }): Promise<ActionResult<{ id: string }>> {
  if (!find("customers", input.customerId)) return { ok: false, error: "Choose a customer." };
  if (!(input.discountPct >= 0 && input.discountPct <= 30)) return { ok: false, error: "Discount must be between 0% and 30%." };
  const { items, error } = buildItems(input.lines);
  if (error) return { ok: false, error };
  const subtotal = sum(items);
  const n = nextNumber(all("quotations").map((x) => x.number), 180);
  const q: Quotation = {
    id: newId("q"), number: `QT-${String(n).padStart(4, "0")}`, customerId: input.customerId, opportunityId: null, ownerId: CURRENT_USER, items,
    discountPct: input.discountPct, subtotal, total: Math.round(subtotal * (1 - input.discountPct / 100)), status: "draft",
    validUntil: new Date(Date.now() + input.validDays * 86_400_000).toISOString().slice(0, 10), createdAt: new Date().toISOString(), notes: input.notes.trim(),
  };
  insert("quotations", q);
  log("customer", q.customerId, "note", `Quotation ${q.number} drafted`, `${items.length} item(s)`);
  refresh();
  return saved({ ok: true, data: { id: q.id } });
}

/** Only a draft or sent quotation that is still valid can change. Returns the reason when it can't. */
function notOpen(q: Quotation): string | null {
  const { status } = withQuotationStatus(q);
  if (status === "accepted") return "This quotation was already accepted.";
  if (status === "declined") return "This quotation was declined. Create a new one instead.";
  if (status === "expired") return "This quotation has expired. Create a new one so the prices are current.";
  return null;
}

export async function setQuotationStatus(id: string, status: "sent" | "declined"): Promise<ActionResult> {
  const q = find("quotations", id);
  if (!q) return { ok: false, error: "Quotation not found." };
  const blocked = notOpen(q);
  if (blocked) return { ok: false, error: blocked };
  update("quotations", id, { status });
  log("customer", q.customerId, status === "sent" ? "email" : "note", `Quotation ${q.number} ${status}`);
  refresh();
  return saved({ ok: true });
}

/** Accepting a quotation creates the order, reserves stock and closes the linked deal as won, all or nothing. */
export async function acceptQuotation(id: string): Promise<ActionResult<{ orderId: string }>> {
  const q = find("quotations", id);
  if (!q) return { ok: false, error: "Quotation not found." };
  const blocked = notOpen(q);
  if (blocked) return { ok: false, error: blocked };
  // Add up each product first: older quotations can list the same one on several lines.
  const needed = new Map<string, { name: string; qty: number }>();
  for (const i of q.items) needed.set(i.productId, { name: i.name, qty: (needed.get(i.productId)?.qty ?? 0) + i.qty });
  for (const [productId, n] of needed) {
    const p = find("products", productId);
    if (!p || p.stock < n.qty) return { ok: false, error: `Not enough stock for ${n.name}: ${p?.stock ?? 0} available, ${n.qty} needed. Record a receipt first.` };
  }
  const now = new Date().toISOString();
  const number = nextNumber(all("orders").map((x) => x.number), 1040);
  const discount = q.subtotal - q.total;
  const order: Order = {
    id: newId("o"), number: `ORD-${number}`, customerId: q.customerId, ownerId: q.ownerId, items: q.items, subtotal: q.subtotal, discount, total: q.total,
    status: "processing", createdAt: now,
    invoice: { number: `INV-${number}`, issuedAt: now, dueDate: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10), status: "pending", amountPaid: 0 },
  };
  insert("orders", order, { prepend: false });
  for (const i of q.items) {
    const p = find("products", i.productId)!;
    update("products", p.id, { stock: p.stock - i.qty });
    insert("inventory", { id: newId("t"), productId: p.id, type: "sale", qty: -i.qty, reason: `Sold on ${order.number}`, ref: order.id, at: now, by: CURRENT_USER });
  }
  update("quotations", id, { status: "accepted" });
  if (q.opportunityId) update("opportunities", q.opportunityId, { stage: "won", lastActivityAt: now });
  log("customer", q.customerId, "order", `Order ${order.number} placed`, `From quotation ${q.number}`);
  refresh();
  return saved({ ok: true, data: { orderId: order.id } });
}

const FLOW: Record<OrderStatus, OrderStatus[]> = { processing: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [] };

export async function setOrderStatus(id: string, status: OrderStatus): Promise<ActionResult> {
  const o = find("orders", id);
  if (!o) return { ok: false, error: "Order not found." };
  if (!FLOW[o.status].includes(status)) return { ok: false, error: `An order that is ${o.status} can't move to ${status}.` };
  if (status === "cancelled") {
    // Put the stock back and void the invoice. Money already received stays on record, because it may need refunding.
    for (const i of o.items) {
      const p = find("products", i.productId);
      if (p) { update("products", p.id, { stock: p.stock + i.qty }); insert("inventory", { id: newId("t"), productId: p.id, type: "return", qty: i.qty, reason: `Cancelled ${o.number}`, ref: o.id, at: new Date().toISOString(), by: CURRENT_USER }); }
    }
    update("orders", id, { status, invoice: { ...o.invoice, status: "void" } });
  } else update("orders", id, { status });
  log("customer", o.customerId, "order", `Order ${o.number} ${status}`);
  refresh();
  return saved({ ok: true });
}

export async function recordPayment(orderId: string, amount: number): Promise<ActionResult> {
  const o = find("orders", orderId);
  if (!o) return { ok: false, error: "Order not found." };
  if (o.invoice.status === "void") return { ok: false, error: "This invoice is void." };
  const owed = o.total - o.invoice.amountPaid;
  if (!(amount > 0)) return { ok: false, error: "Enter an amount above zero." };
  if (amount > owed) return { ok: false, error: `That's more than the ₦${owed.toLocaleString("en-NG")} still owed.` };
  const paid = o.invoice.amountPaid + amount;
  update("orders", orderId, { invoice: { ...o.invoice, amountPaid: paid, status: paid >= o.total ? "paid" : "partial" } });
  log("customer", o.customerId, "payment", `₦${amount.toLocaleString("en-NG")} received on ${o.invoice.number}`, paid >= o.total ? "Invoice paid in full" : "Partial payment");
  refresh();
  return saved({ ok: true });
}
