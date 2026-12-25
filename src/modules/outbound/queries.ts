import "server-only";
import { all } from "@/server/store";
import { gatewayStatus } from "@/server/gateway";
import { isOptedOut, normalizePhone } from "./service";
import { phoneKey } from "./phone";

export async function whatsappState() {
  const status = await gatewayStatus();
  const names = new Map<string, { type: "customer" | "lead"; id: string; name: string }>();
  for (const c of all("customers")) names.set(`customer:${c.id}`, { type: "customer", id: c.id, name: c.name });
  for (const l of all("leads")) names.set(`lead:${l.id}`, { type: "lead", id: l.id, name: l.company });

  const msgs = all("messages").filter((m) => m.channel === "whatsapp" && !/@(newsletter|broadcast)$/.test(m.address)); // channel posts stored before they were ignored
  const threads = new Map<string, typeof msgs>();
  for (const m of msgs) { const k = m.contactId ? `${m.contactType}:${m.contactId}` : `addr:${phoneKey(m.address)}`; threads.set(k, [...(threads.get(k) ?? []), m]); }
  const conversations = [...threads.entries()].map(([key, list]) => {
    const sorted = [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const who = names.get(key);
    // The number this person last talked to, so a reply goes out from the same one.
    const line = [...sorted].reverse().find((m) => m.subject)?.subject ?? null;
    return { key, line, contact: who ?? null, title: who?.name ?? `+${sorted[0].address}`, last: sorted.at(-1)!, messages: sorted, unreplied: sorted.at(-1)!.direction === "in" };
  }).sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt));

  const out = msgs.filter((m) => m.direction === "out");
  const recipients = [
    ...all("customers").map((c) => ({ type: "customer" as const, id: c.id, name: c.name, phone: c.phone, country: c.country })),
    ...all("leads").filter((l) => l.status !== "converted" && l.phone).map((l) => ({ type: "lead" as const, id: l.id, name: l.company, phone: l.phone, country: l.country })),
  ].map((r) => { const to = normalizePhone(r.phone, r.country); return { ...r, to, optedOut: to ? isOptedOut("whatsapp", to) : false }; }).filter((r) => r.to);

  return {
    status, conversations, recipients,
    stats: { sent: out.filter((m) => m.status !== "failed" && m.status !== "queued").length, delivered: out.filter((m) => m.status === "delivered" || m.status === "read").length, read: out.filter((m) => m.status === "read").length, failed: out.filter((m) => m.status === "failed").length, replies: msgs.filter((m) => m.direction === "in").length },
    optOuts: all("optouts").filter((o) => o.channel === "whatsapp").length,
  };
}
export type WhatsAppState = Awaited<ReturnType<typeof whatsappState>>;
