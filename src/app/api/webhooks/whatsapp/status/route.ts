import { NextResponse } from "next/server";
import { settled } from "@/server/store";
import { timingSafeEqual } from "node:crypto";
import { applyStatus, seenEvent } from "@/modules/outbound/service";
import type { MessageStatus } from "@/server/types";

export const dynamic = "force-dynamic";
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };
const STATUSES: MessageStatus[] = ["sent", "delivered", "read", "failed"];

/** Delivery and read receipts from the gateway. Authenticated by a shared secret, not by the user session. */
export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_STATUS_SECRET;
  const given = req.headers.get("x-helios-gateway-key") ?? "";
  if (!secret || !eq(given, secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const e = (await req.json().catch(() => null)) as { event_id?: string; event?: string; message_id?: string; status?: string } | null;
  if (!e?.event_id || e.event !== "message_status" || !e.message_id || !STATUSES.includes(e.status as MessageStatus)) return NextResponse.json({ error: "bad event" }, { status: 422 });
  if (seenEvent(e.event_id)) return NextResponse.json({ ok: true, duplicate: true });
  applyStatus(e.message_id, e.status as MessageStatus); // unknown message ids are accepted and ignored, per the gateway's contract
  await settled(); // answer only once the receipt is stored
  return NextResponse.json({ ok: true });
}
