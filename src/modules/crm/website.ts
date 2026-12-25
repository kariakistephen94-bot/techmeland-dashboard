import "server-only";
import { all, find, insert, update, newId, CURRENT_USER } from "@/server/store";
import type { Lead } from "@/server/types";
import { normalizePhone, phoneKey } from "@/modules/outbound/phone";
import { todayLagos } from "@/modules/sales/status";

/**
 * Quote requests and contact messages from the public website become leads.
 *
 * Someone we already know (same email or phone, or the same organisation) is not added twice: the request goes on their
 * timeline. Their saved details are never changed, because anyone can type anything into a public form; what was typed is
 * kept in the timeline entry. Every request also creates a follow-up due the same day, so it shows on the Overview.
 */
export type Enquiry = {
  kind: "quote" | "contact"; reference: string; name: string; organization: string; email: string; phone: string;
  product: string; productName: string; quantity: number | null; subject: string; message: string;
};

const text = (v: unknown, max: number) => (typeof v === "string" ? v : "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);

/** Returns null when the body isn't a usable enquiry. */
export function parseEnquiry(raw: unknown): Enquiry | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.kind !== "quote" && r.kind !== "contact") return null;
  const qty = Number(r.quantity);
  const e: Enquiry = {
    kind: r.kind, reference: text(r.reference, 40), name: text(r.name, 120), organization: text(r.organization, 160),
    email: text(r.email, 160).toLowerCase(), phone: text(r.phone, 24), product: text(r.product, 160), productName: text(r.productName, 160),
    quantity: Number.isInteger(qty) && qty > 0 && qty <= 100_000 ? qty : null, subject: text(r.subject, 160), message: text(r.requirements ?? r.message, 2000),
  };
  return e.reference && e.name && /^\S+@\S+\.\S+$/.test(e.email) ? e : null;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

function findKnown(e: Enquiry): { type: "customer" | "lead"; id: string } | null {
  const phone = phoneKey(e.phone);
  const byContact = (r: { email: string; phone: string }) => same(r.email, e.email) || (phone.length >= 7 && phoneKey(r.phone) === phone);
  const customer = all("customers").find(byContact) ?? (e.organization ? all("customers").find((c) => same(c.name, e.organization)) : undefined);
  if (customer) return { type: "customer", id: customer.id };
  const lead = all("leads").find(byContact) ?? (e.organization ? all("leads").find((l) => same(l.company, e.organization)) : undefined);
  if (!lead) return null;
  const converted = lead.convertedCustomerId && find("customers", lead.convertedCustomerId);
  return converted ? { type: "customer", id: converted.id } : { type: "lead", id: lead.id };
}

export function receiveEnquiry(e: Enquiry): { type: "customer" | "lead"; id: string; isNew: boolean } {
  const seen = all("activities").find((a) => a.ref === e.reference); // the same request delivered twice
  if (seen) return { type: seen.entityType as "customer" | "lead", id: seen.entityId, isNew: false };

  const now = new Date().toISOString();
  const quote = e.kind === "quote";
  const item = e.product === "multiple" ? "Several products" : e.product === "other" ? "Something not listed" : e.productName;
  const known = findKnown(e);
  let target = known;

  if (!target) {
    const company = e.organization || e.name;
    const phone = normalizePhone(e.phone);
    const lead: Lead = {
      id: newId("l"), company: all("leads").some((l) => same(l.company, company)) ? `${company} (${e.email})` : company, type: "", contactName: e.name, contactRole: "",
      email: e.email, phone: phone ? `+${phone}` : e.phone, website: "", city: "", state: "", country: "Nigeria",
      source: quote ? "Website quote form" : "Website contact form", status: "new", score: quote ? 80 : 60, // they came to us, so they rank above cold leads
      productInterest: all("products").find((p) => p.slug === e.product)?.category ?? "",
      ownerId: CURRENT_USER, verified: false, createdAt: now, lastContactAt: null,
    };
    insert("leads", lead);
    target = { type: "lead", id: lead.id };
  } else if (target.type === "lead" && find("leads", target.id)?.status === "unqualified") {
    update("leads", target.id, { status: "new" });
  }

  const what = quote ? `${e.quantity ?? 1} × ${item}` : e.subject || "General enquiry";
  insert("activities", {
    id: newId("a"), type: "enquiry", entityType: target.type, entityId: target.id, title: quote ? `Quote requested on the website: ${what}` : `Message from the website: ${what}`,
    body: [e.message, `From ${[e.name, e.organization, e.email, e.phone].filter(Boolean).join(", ")}. Reference ${e.reference}.`].filter(Boolean).join("\n"), at: now, by: "system", ref: e.reference,
  }, { prepend: true });
  insert("tasks", {
    id: newId("k"), title: quote ? `Send ${e.name} a price for ${what}` : `Reply to ${e.name}: ${what}`, entityType: target.type, entityId: target.id,
    dueAt: todayLagos(), ownerId: CURRENT_USER, done: false, createdAt: now,
  });
  return { ...target, isNew: !known };
}
