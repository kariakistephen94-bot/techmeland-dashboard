import "server-only";
import { all, find, update, log } from "@/server/store";
import { connectedNumbers, gatewayStatus, sendText, GatewayError } from "@/server/gateway";
import { isOptedOut } from "@/modules/outbound/service";
import { emailConnected, sendEmail } from "@/modules/outbound/email";

/**
 * Sends a campaign's queued messages one at a time, slowly, from this process. Safety rails: opt-outs are re-checked
 * per message, a daily cap applies across all campaigns, the campaign pauses itself if the channel drops or sends keep
 * failing, and pause/cancel take effect before the next message. Progress lives in the message log, so a restart resumes
 * where it stopped (see `resumeRunners`, called when the campaigns pages load).
 */
export const DAILY_CAP = Number(process.env.DAILY_SEND_CAP ?? 150);
const g = globalThis as unknown as { __tmRunners?: Set<string> };
const running = (g.__tmRunners ??= new Set());
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const sentToday = () => { const d = new Date().toISOString().slice(0, 10); return all("messages").filter((m) => m.direction === "out" && m.status !== "queued" && m.status !== "failed" && m.createdAt.slice(0, 10) === d).length; };

function pause(id: string, reason: string) {
  update("campaigns", id, { state: "paused", status: "paused", pauseReason: reason });
}

export function startRunner(id: string) {
  if (running.has(id)) return;
  running.add(id);
  void loop(id).catch((e) => pause(id, `Stopped by an error: ${e instanceof Error ? e.message : "unknown"}`)).finally(() => running.delete(id));
}

export const resumeRunners = () => { for (const c of all("campaigns")) if (!c.demo && c.state === "sending") startRunner(c.id); };

async function loop(id: string) {
  let streak = 0;
  for (;;) {
    const c = find("campaigns", id);
    if (!c || c.state !== "sending") return;
    const next = all("messages").filter((m) => m.campaignId === id && m.status === "queued").sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (!next) { update("campaigns", id, { state: "completed", status: "completed" }); return; }
    if (sentToday() >= DAILY_CAP) return pause(id, `Daily limit of ${DAILY_CAP} messages reached. Resume tomorrow.`);

    // A campaign keeps to the number or email account it was started with. It pauses if that drops; it never moves to another one.
    let sender: string | undefined;
    if (c.channel === "whatsapp") {
      sender = connectedNumbers(await gatewayStatus()).find((n) => n.number === c.audience?.from)?.id;
      if (!sender) return pause(id, `${c.audience?.from ? `+${c.audience.from}` : "WhatsApp"} isn't connected. Link it again, then resume.`);
    } else if (!emailConnected(c.audience?.from)) return pause(id, `${c.audience?.from ?? "Email"} isn't connected. Connect it again, then resume.`);
    if (isOptedOut(c.channel, next.address)) { update("messages", next.id, { status: "failed", error: "Opted out before this message was sent.", updatedAt: new Date().toISOString() }); continue; }

    try {
      const r = c.channel === "whatsapp" ? await sendText(sender!, next.address, next.text) : await sendEmail(c.audience!.from!, next.address, next.subject ?? c.subject ?? c.name, next.text);
      update("messages", next.id, { status: "sent", providerId: r.id, ...(c.channel === "whatsapp" && { subject: c.audience!.from }), updatedAt: new Date().toISOString(), createdAt: new Date().toISOString() });
      if (next.contactId) log(next.contactType === "lead" ? "lead" : "customer", next.contactId, c.channel, `${c.channel === "whatsapp" ? "WhatsApp" : "Email"} sent: ${c.name}`);
      streak = 0;
    } catch (e) {
      const msg = e instanceof GatewayError || e instanceof Error ? e.message : "Send failed.";
      update("messages", next.id, { status: "failed", error: msg, updatedAt: new Date().toISOString() });
      if (++streak >= 5) return pause(id, "Five sends in a row failed, so the campaign paused. Check the connection, then resume.");
    }
    await sleep(4000 + Math.random() * 5000); // human-paced; the gateway enforces its own minimum gap as well
  }
}
