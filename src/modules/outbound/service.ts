import "server-only";
import { all, find, insert, update, trim, newId, log, CURRENT_USER } from "@/server/store";
import type { Message, MessageStatus } from "@/server/types";
import { normalizePhone, phoneKey } from "./phone";

/* ---------- opt-outs: checked before every send, on every channel ---------- */

export const isOptedOut = (channel: "whatsapp" | "email", address: string) => {
  const a = channel === "whatsapp" ? phoneKey(address) : address.trim().toLowerCase();
  return all("optouts").some((o) => o.channel === channel && (channel === "whatsapp" ? phoneKey(o.address) === a : o.address === a));
};

export function addOptOut(channel: "whatsapp" | "email", address: string, reason: string) {
  if (isOptedOut(channel, address)) return;
  insert("optouts", { id: newId("oo"), channel, address: channel === "email" ? address.trim().toLowerCase() : address, reason, at: new Date().toISOString() });
}

/** Words that mean "stop messaging me". Matched on the whole message so a sentence containing "stop" doesn't count. */
export const isStopMessage = (t: string | null | undefined) => !!t && /^\s*(stop|unsubscribe|opt[\s-]?out|cancel|remove me|do not (contact|message) me)\s*[.!]*\s*$/i.test(t);

/* ---------- contacts ---------- */

export type Contact = { type: "customer" | "lead"; id: string; name: string; contactName: string; phone: string; email: string; country: string };

export function contactByPhone(digits: string): Contact | null {
  const k = phoneKey(digits);
  if (k.length < 7) return null;
  const c = all("customers").find((x) => phoneKey(x.phone) === k);
  if (c) return { type: "customer", id: c.id, name: c.name, contactName: c.contactName, phone: c.phone, email: c.email, country: c.country };
  const l = all("leads").find((x) => x.phone && phoneKey(x.phone) === k);
  return l ? { type: "lead", id: l.id, name: l.company, contactName: l.contactName, phone: l.phone, email: l.email, country: l.country } : null;
}

export function getContact(type: "customer" | "lead", id: string): Contact | null {
  const r = type === "customer" ? find("customers", id) : find("leads", id);
  if (!r) return null;
  return type === "customer"
    ? { type, id, name: (r as { name: string }).name, contactName: r.contactName, phone: r.phone, email: r.email, country: r.country }
    : { type, id, name: (r as { company: string }).company, contactName: r.contactName, phone: r.phone, email: r.email, country: r.country };
}

/* ---------- message log ---------- */

export function recordMessage(m: Omit<Message, "id" | "createdAt" | "updatedAt" | "by"> & { by?: string }) {
  const now = new Date().toISOString();
  const row: Message = { id: newId("m"), createdAt: now, updatedAt: now, by: CURRENT_USER, ...m };
  insert("messages", row, { prepend: true });
  return row;
}

const RANK: Record<MessageStatus, number> = { queued: 0, failed: 0, sent: 1, delivered: 2, read: 3 };

/**
 * Apply a status from the gateway without ever moving a message backwards: sent < delivered < read.
 * "failed" only applies while nothing better has been seen, and a later receipt overrides an earlier failure.
 */
export function applyStatus(providerId: string, status: MessageStatus, errorText?: string) {
  const m = all("messages").find((x) => x.providerId === providerId);
  if (!m) return false;
  if (status === "failed") { if (RANK[m.status] >= 2) return true; }
  else if (RANK[status] <= RANK[m.status] && m.status !== "failed") return true;
  update("messages", m.id, { status, updatedAt: new Date().toISOString(), ...(status === "failed" ? { error: errorText ?? "WhatsApp rejected the message." } : { error: undefined }) });
  return true;
}

/** Idempotency for webhook retries. Keeps the last 5,000 event ids. */
export function seenEvent(id: string) {
  if (all("statusevents").some((e) => e.id === id)) return true;
  insert("statusevents", { id, at: new Date().toISOString() }, { prepend: true });
  trim("statusevents", 5000);
  return false;
}

export function handleInbound(msg: { id: string; from: string; text: string | null; pushName: string | null; timestamp: number | null; type: string | null; phoneResolution?: string; account?: string | null }) {
  const digits = msg.from.replace(/@.*/, "");
  const resolved = msg.phoneResolution !== "unresolved";
  const contact = resolved ? contactByPhone(digits) : null;
  // Before the "already stored" check: on a retry, the message may have been saved but not the opt-out.
  if (resolved && isStopMessage(msg.text)) addOptOut("whatsapp", digits, "Replied STOP");
  if (all("messages").some((m) => m.providerId === msg.id && m.direction === "in")) return; // already stored
  const at = msg.timestamp ? new Date(msg.timestamp * 1000).toISOString() : new Date().toISOString();
  const row = recordMessage({
    channel: "whatsapp", direction: "in", contactType: contact?.type ?? "unknown", contactId: contact?.id ?? null, address: resolved ? digits : msg.from,
    text: msg.text ?? `[${msg.type ?? "unsupported message"}]`, status: "read", providerId: msg.id, by: "system", subject: msg.account ?? undefined,
  });
  update("messages", row.id, { createdAt: at, updatedAt: at });
  if (contact) {
    log(contact.type, contact.id, "whatsapp", "WhatsApp reply", msg.text ?? undefined);
    if (contact.type === "lead") { const l = find("leads", contact.id); if (l) update("leads", l.id, { lastContactAt: at, status: l.status === "new" ? "contacted" : l.status }); }
  }
}

export { normalizePhone };
