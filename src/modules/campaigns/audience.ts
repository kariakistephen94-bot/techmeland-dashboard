import "server-only";
import { all } from "@/server/store";
import type { Campaign } from "@/server/types";
import { isOptedOut } from "@/modules/outbound/service";
import { normalizePhone } from "@/modules/outbound/phone";

export type Audience = NonNullable<Campaign["audience"]>;
export type Recipient = { type: "customer" | "lead"; id: string; name: string; contactName: string; address: string };

/**
 * Who a campaign would reach, worked out from the CRM right now. Anyone without a usable address, anyone who opted out,
 * and duplicates (two records sharing one number) are left out, and counted so the sender can see why.
 */
export function resolveAudience(channel: "whatsapp" | "email", a: Audience) {
  const rows = a.kind === "customers"
    ? all("customers").filter((c) => !a.statuses.length || a.statuses.includes(c.status)).map((c) => ({ type: "customer" as const, id: c.id, name: c.name, contactName: c.contactName, phone: c.phone, email: c.email, country: c.country }))
    : all("leads").filter((l) => l.status !== "converted" && (!a.statuses.length || a.statuses.includes(l.status))).map((l) => ({ type: "lead" as const, id: l.id, name: l.company, contactName: l.contactName, phone: l.phone, email: l.email, country: l.country }));
  const scoped = a.country ? rows.filter((r) => r.country === a.country) : rows;
  const seen = new Set<string>();
  const eligible: Recipient[] = [];
  let noAddress = 0, optedOut = 0, duplicates = 0;
  for (const r of scoped) {
    const address = channel === "whatsapp" ? normalizePhone(r.phone, r.country) : /^\S+@\S+\.\S+$/.test(r.email) ? r.email.trim().toLowerCase() : null;
    if (!address) { noAddress++; continue; }
    if (isOptedOut(channel, address)) { optedOut++; continue; }
    if (seen.has(address)) { duplicates++; continue; }
    seen.add(address);
    eligible.push({ type: r.type, id: r.id, name: r.name, contactName: r.contactName, address });
  }
  return { eligible, total: scoped.length, noAddress, optedOut, duplicates };
}

/** {{name}} is the contact's first name (or "there"), {{company}} the organisation. */
export function renderTemplate(body: string, r: Pick<Recipient, "name" | "contactName">) {
  const first = r.contactName.trim().split(/\s+/)[0] || "there";
  return body.replace(/\{\{\s*name\s*\}\}/gi, first).replace(/\{\{\s*company\s*\}\}/gi, r.name);
}
