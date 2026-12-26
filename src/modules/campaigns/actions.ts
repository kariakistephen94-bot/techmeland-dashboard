"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/modules/catalog/actions";
import { currentUser } from "@/server/auth";
import { saved, all, find, insert, update, newId, CURRENT_USER } from "@/server/store";
import type { Campaign } from "@/server/types";
import { recordMessage } from "@/modules/outbound/service";
import { connectedNumbers, gatewayStatus } from "@/server/gateway";
import { emailConnected } from "@/modules/outbound/email";
import { resolveAudience, renderTemplate, type Audience } from "./audience";
import { startRunner, DAILY_CAP } from "./runner";

const guard = async (): Promise<ActionResult | null> => ((await currentUser()) ? null : { ok: false, error: "You're signed out. Sign in again." });
const refresh = (id?: string) => { revalidatePath("/campaigns"); if (id) revalidatePath(`/campaigns/${id}`); revalidatePath("/overview"); };

/** Why the campaign's number or email account can't send right now, or null. */
async function senderOff(c: Campaign): Promise<string | null> {
  const from = c.audience?.from;
  if (!from) return `This campaign has no ${c.channel === "whatsapp" ? "number" : "email account"} to send from. Create it again and choose one.`;
  if (c.channel === "email") return emailConnected(from) ? null : `${from} isn't connected. Connect it on the Email page first.`;
  return connectedNumbers(await gatewayStatus()).some((n) => n.number === from) ? null : `+${from} isn't connected. Link it on the WhatsApp page first.`;
}

export async function previewAudience(channel: "whatsapp" | "email", audience: Audience, body: string) {
  const g = await guard(); if (g) return g;
  const r = resolveAudience(channel, audience);
  const first = r.eligible[0];
  return { ok: true as const, data: { eligible: r.eligible.length, total: r.total, noAddress: r.noAddress, optedOut: r.optedOut, duplicates: r.duplicates, sample: first ? { to: first.name, text: renderTemplate(body, first) } : null } };
}

export async function createCampaign(input: { name: string; channel: "whatsapp" | "email"; subject?: string; body: string; audience: Audience }): Promise<ActionResult<{ id: string }>> {
  const g = await guard(); if (g) return g;
  const fields: Record<string, string> = {};
  if (input.name.trim().length < 3) fields.name = "Give the campaign a name.";
  if (input.body.trim().length < 10) fields.body = "Write the message (at least 10 characters).";
  if (input.body.length > 1500) fields.body = "That's too long (1,500 characters max).";
  if (input.channel === "email" && !input.subject?.trim()) fields.subject = "Add an email subject.";
  if (Object.keys(fields).length) return { ok: false, error: "Check the highlighted fields.", fields };
  if (input.channel === "whatsapp" && !connectedNumbers(await gatewayStatus()).some((n) => n.number === input.audience.from)) fields.from = "Choose a connected number to send from.";
  if (input.channel === "email" && !emailConnected(input.audience.from)) fields.from = "Choose a connected email account to send from.";
  if (!/stop/i.test(input.body)) fields.body = "Include a line telling people they can reply STOP to opt out.";
  if (fields.body || fields.from) return { ok: false, error: "Check the highlighted fields.", fields };
  const c: Campaign = {
    id: newId("cp"), name: input.name.trim(), channel: input.channel, status: "draft", state: "draft", segment: `${input.audience.kind}${input.audience.statuses.length ? ` · ${input.audience.statuses.join(", ")}` : ""}${input.audience.country ? ` · ${input.audience.country}` : ""}`,
    recipients: 0, sent: 0, delivered: 0, read: input.channel === "whatsapp" ? 0 : null, opened: null, clicked: null, replies: 0, positive: 0, failed: 0, bounced: null,
    startedAt: new Date().toISOString(), body: input.body.trim(), subject: input.subject?.trim(), audience: input.audience, createdAt: new Date().toISOString(), createdBy: CURRENT_USER,
  };
  insert("campaigns", c, { prepend: true });
  refresh();
  return saved({ ok: true, data: { id: c.id } });
}

/**
 * Starting a campaign messages real people, so it needs explicit confirmation of the exact number of recipients the sender
 * was shown. If the audience changed in the meantime the count won't match and nothing is sent.
 */
export async function startCampaign(id: string, expectedRecipients: number, confirmed: boolean): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  if (!confirmed) return { ok: false, error: "Confirm before sending." };
  const c = find("campaigns", id);
  if (!c || c.demo) return { ok: false, error: "Campaign not found." };
  if (c.state !== "draft") return { ok: false, error: "This campaign has already started." };
  const off = await senderOff(c); if (off) return { ok: false, error: off };
  const r = resolveAudience(c.channel, c.audience!);
  if (r.eligible.length === 0) return { ok: false, error: "No one in this audience can be messaged." };
  if (r.eligible.length !== expectedRecipients) return { ok: false, error: `The audience changed: it's now ${r.eligible.length} people, not ${expectedRecipients}. Review it again.` };
  const base = Date.now();
  // Anyone already queued by an earlier attempt that failed to save is skipped, so nobody is messaged twice.
  const queued = new Set(all("messages").filter((m) => m.campaignId === id).map((m) => m.contactId));
  r.eligible.forEach((p, i) => {
    if (queued.has(p.id)) return;
    recordMessage({ channel: c.channel, direction: "out", contactType: p.type, contactId: p.id, address: p.address, subject: c.subject, text: renderTemplate(c.body!, p), status: "queued", campaignId: c.id });
    const m = all("messages")[0]; update("messages", m.id, { createdAt: new Date(base + i).toISOString() }); // keeps the queue in audience order
  });
  update("campaigns", id, { state: "sending", status: "active", recipients: r.eligible.length, startedAt: new Date().toISOString(), pauseReason: undefined });
  refresh(id);
  const res = await saved({ ok: true as const });
  if (res.ok) startRunner(id); // send only once the queue is safely stored
  return res;
}

export async function setCampaignState(id: string, action: "pause" | "resume" | "cancel", confirmed = false): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  const c = find("campaigns", id);
  if (!c || c.demo) return { ok: false, error: "Campaign not found." };
  if (action === "pause" && c.state === "sending") update("campaigns", id, { state: "paused", status: "paused", pauseReason: "Paused by you." });
  else if (action === "resume" && c.state === "paused") {
    const off = await senderOff(c); if (off) return { ok: false, error: off };
    update("campaigns", id, { state: "sending", status: "active", pauseReason: undefined }); startRunner(id);
  } else if (action === "cancel" && ["sending", "paused", "draft"].includes(c.state ?? "")) {
    if (!confirmed) return { ok: false, error: "Confirm before cancelling." };
    update("campaigns", id, { state: "cancelled", status: "cancelled" });
    for (const m of all("messages").filter((x) => x.campaignId === id && x.status === "queued")) update("messages", m.id, { status: "failed", error: "Campaign cancelled before this was sent.", updatedAt: new Date().toISOString() });
  } else return { ok: false, error: `You can't ${action} a campaign that is ${c.state}.` };
  refresh(id);
  return saved({ ok: true });
}

export const dailyCap = async () => DAILY_CAP;
