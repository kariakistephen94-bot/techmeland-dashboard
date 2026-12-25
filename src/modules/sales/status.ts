import type { Order, Quotation } from "@/server/types";

/** Today's date in Lagos as "YYYY-MM-DD", comparable with the stored due and valid-until dates. */
export const todayLagos = (now = new Date()) => now.toLocaleDateString("en-CA", { timeZone: "Africa/Lagos" });

/**
 * Overdue and expired depend on today's date, so they are worked out on every read instead of being stored: an unpaid
 * invoice is overdue the day after its due date, and an open quotation expires the day after its valid-until date.
 */
export function withInvoiceStatus<T extends Order>(o: T, today = todayLagos()): T {
  const late = (o.invoice.status === "pending" || o.invoice.status === "partial") && o.invoice.dueDate.slice(0, 10) < today;
  return late ? { ...o, invoice: { ...o.invoice, status: "overdue" } } : o;
}
export function withQuotationStatus<T extends Quotation>(q: T, today = todayLagos()): T {
  const lapsed = (q.status === "draft" || q.status === "sent") && q.validUntil.slice(0, 10) < today;
  return lapsed ? { ...q, status: "expired" } : q;
}
