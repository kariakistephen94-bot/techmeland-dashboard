import "server-only";
import { all, find } from "@/server/store";
import { resumeRunners, DAILY_CAP } from "./runner";
import type { Campaign } from "@/server/types";
import { phoneKey } from "@/modules/outbound/phone";

/** Real campaigns derive every number from the message log; sample campaigns keep their stored (fictional) numbers and are flagged. */
export function campaignStats(id: string) {
  const out = all("messages").filter((m) => m.campaignId === id);
  const sent = out.filter((m) => !["queued", "failed"].includes(m.status));
  const c = find("campaigns", id);
  const addrs = new Set(out.map((m) => m.channel === "whatsapp" ? phoneKey(m.address) : m.address));
  const since = c?.startedAt ?? "";
  const replies = all("messages").filter((m) => m.direction === "in" && m.createdAt >= since && addrs.has(phoneKey(m.address))).length;
  return { recipients: out.length, queued: out.filter((m) => m.status === "queued").length, sent: sent.length, delivered: out.filter((m) => ["delivered", "read"].includes(m.status)).length, read: out.filter((m) => m.status === "read").length, failed: out.filter((m) => m.status === "failed").length, replies };
}

/** A campaign with real figures from the message log (sample campaigns keep their stored ones). */
export const campaignFigures = (c: Campaign): Campaign => {
  if (c.demo) return c;
  const { sent, delivered, read, replies, failed } = campaignStats(c.id);
  return { ...c, sent, delivered, read, replies, failed };
};

export function listCampaigns() {
  resumeRunners();
  return all("campaigns").map((c) => ({ ...c, live: c.demo ? null : campaignStats(c.id) })).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}
export type CampaignRow = ReturnType<typeof listCampaigns>[number];

export function getCampaign(id: string) {
  resumeRunners();
  const c = find("campaigns", id);
  if (!c || c.demo) return null;
  const names = new Map([...all("customers").map((x) => [`customer:${x.id}`, x.name] as const), ...all("leads").map((x) => [`lead:${x.id}`, x.company] as const)]);
  const messages = all("messages").filter((m) => m.campaignId === id).map((m) => ({ ...m, who: (m.contactType === "unknown" ? undefined : names.get(`${m.contactType}:${m.contactId}` as `customer:${string}`)) ?? m.address })).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { campaign: c, stats: campaignStats(id), messages, dailyCap: DAILY_CAP };
}
