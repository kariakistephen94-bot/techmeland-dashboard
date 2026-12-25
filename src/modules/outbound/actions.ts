"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/modules/catalog/actions";
import { currentUser } from "@/server/auth";
import { randomBytes } from "node:crypto";
import { connectedNumbers, GatewayError, gatewayStatus, labelSession, logoutSession, sendText, startSession } from "@/server/gateway";
import { addOptOut, getContact, isOptedOut, normalizePhone, recordMessage } from "./service";
import { saved, update } from "@/server/store";
import { log } from "@/server/store";

async function guard(): Promise<ActionResult | null> {
  return (await currentUser()) ? null : { ok: false, error: "You're signed out. Sign in again." };
}

const problem = (e: unknown, fallback: string): { ok: false; error: string } => ({ ok: false, error: e instanceof GatewayError ? e.message : fallback });

/** Starts linking another number and returns its id, which the page uses to show that number's code. There is no limit on how many. */
export async function addWhatsAppNumber(label: string): Promise<ActionResult<{ id: string }>> {
  const g = await guard(); if (g) return g as { ok: false; error: string };
  const id = `wa_${randomBytes(8).toString("hex")}`;
  try { await startSession(id); if (label.trim()) await labelSession(id, label); } catch (e) { return problem(e, "Couldn't start linking a number."); }
  revalidatePath("/whatsapp");
  return { ok: true, data: { id } };
}

/** Shows a fresh code for a number that was logged out or never scanned. */
export async function relinkWhatsAppNumber(id: string): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  try { await startSession(id); } catch (e) { return problem(e, "Couldn't start linking this number."); }
  revalidatePath("/whatsapp");
  return { ok: true };
}

export async function renameWhatsAppNumber(id: string, label: string): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  try { await labelSession(id, label); } catch (e) { return problem(e, "Couldn't save the name."); }
  revalidatePath("/whatsapp");
  return { ok: true };
}

/** Unlinks one number on its phone and deletes its saved login. Needs an explicit confirmation from the caller. */
export async function removeWhatsAppNumber(id: string, confirmed: boolean): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  if (!confirmed) return { ok: false, error: "Confirm before unlinking." };
  try { await logoutSession(id); } catch (e) { return problem(e, "Couldn't unlink this number."); }
  revalidatePath("/whatsapp");
  return { ok: true };
}

/**
 * Sends one WhatsApp message to a customer or lead. `confirmed` must be true: the UI shows who it goes to and the exact
 * text first, and the server refuses to send without that confirmation.
 */
export async function sendWhatsAppMessage(input: { contactType: "customer" | "lead"; contactId: string; text: string; from: string; confirmed: boolean }): Promise<ActionResult<{ messageId: string }>> {
  const g = await guard(); if (g) return g;
  if (!input.confirmed) return { ok: false, error: "Confirm the message before sending." };
  const text = input.text.trim();
  if (!text) return { ok: false, error: "Write a message first." };
  if (text.length > 1500) return { ok: false, error: "That's too long for a WhatsApp message (1,500 characters max)." };
  const c = getContact(input.contactType, input.contactId);
  if (!c) return { ok: false, error: "Contact not found." };
  const to = normalizePhone(c.phone, c.country);
  if (!to) return { ok: false, error: `${c.name} has no valid phone number.` };
  if (isOptedOut("whatsapp", to)) return { ok: false, error: `${c.name} opted out of WhatsApp messages. They won't be messaged.` };
  const st = await gatewayStatus();
  if (!st.reachable) return { ok: false, error: st.reason === "not_configured" ? "The WhatsApp gateway isn't configured." : "Can't reach the WhatsApp gateway. Is it running?" };
  if (!connectedNumbers(st).length) return { ok: false, error: "WhatsApp isn't connected. Link a phone on the WhatsApp page first." };
  const sender = connectedNumbers(st).find((n) => n.number === input.from);
  if (!sender) return { ok: false, error: "That number isn't connected right now. Choose another one to send from." };
  try {
    const r = await sendText(sender.id, to, text);
    const m = recordMessage({ channel: "whatsapp", direction: "out", contactType: c.type, contactId: c.id, address: to, text, status: "sent", providerId: r.id, subject: sender.number });
    log(c.type, c.id, "whatsapp", "WhatsApp message sent", text);
    if (c.type === "lead") update("leads", c.id, { lastContactAt: m.createdAt });
    revalidatePath("/whatsapp"); revalidatePath(`/${c.type}s/${c.id}`);
    // Already delivered to WhatsApp: never report this as "not saved", or it would be sent twice. A failed write is logged.
    return { ok: true, data: { messageId: m.id } };
  } catch (e) {
    const msg = e instanceof GatewayError ? e.message : "The message couldn't be sent.";
    recordMessage({ channel: "whatsapp", direction: "out", contactType: c.type, contactId: c.id, address: to, text, status: "failed", error: msg, subject: sender.number });
    revalidatePath("/whatsapp");
    return { ok: false, error: msg };
  }
}

export async function optOutContact(contactType: "customer" | "lead", contactId: string): Promise<ActionResult> {
  const g = await guard(); if (g) return g;
  const c = getContact(contactType, contactId);
  if (!c) return { ok: false, error: "Contact not found." };
  const to = normalizePhone(c.phone, c.country);
  if (to) addOptOut("whatsapp", to, "Marked by your team");
  if (c.email) addOptOut("email", c.email, "Marked by your team");
  log(contactType, contactId, "note", "Marked as opted out of messages");
  revalidatePath("/whatsapp");
  return saved({ ok: true });
}
