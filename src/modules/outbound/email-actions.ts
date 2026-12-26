"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/modules/catalog/actions";
import { currentUser } from "@/server/auth";
import { saved } from "@/server/store";
import { disconnectEmail, emailStatus, sendEmail } from "./email";

export async function disconnectEmailAction(id: string, confirmed: boolean): Promise<ActionResult> {
  if (!(await currentUser())) return { ok: false, error: "You're signed out." };
  if (!confirmed) return { ok: false, error: "Confirm first." };
  if (!disconnectEmail(id)) return { ok: false, error: "That account is already disconnected." };
  revalidatePath("/email"); return saved({ ok: true });
}

/** Proves an account can send, by emailing itself. It never goes to a customer or lead, so it isn't in the message log. */
export async function sendTestEmail(id: string): Promise<ActionResult> {
  if (!(await currentUser())) return { ok: false, error: "You're signed out." };
  const a = emailStatus().accounts.find((x) => x.id === id);
  if (!a) return { ok: false, error: "That account isn't connected." };
  try { await sendEmail(a.address, a.address, "Techmeland test email", "This is a test from your Techmeland dashboard. Email sending works."); }
  catch (e) { return { ok: false, error: e instanceof Error ? e.message : "The test couldn't be sent." }; }
  return { ok: true };
}
