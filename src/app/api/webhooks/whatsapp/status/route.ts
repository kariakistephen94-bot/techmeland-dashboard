import { NextResponse } from "next/server";
import { confirmWrites, dbTrusted } from "@/server/store";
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
  if (!(await dbTrusted())) return NextResponse.json({ error: "not saved, try again" }, { status: 503 }); // the gateway retries
  applyStatus(e.message_id, e.status as MessageStatus); // unknown message ids are accepted and ignored, per the gateway's contract
  const duplicate = seenEvent(e.event_id); // recorded after the receipt, which only ever moves forward, so a retry can't skip it
  if (await confirmWrites()) return NextResponse.json({ error: "not saved, try again" }, { status: 503 });
  if (duplicate) return NextResponse.json({ ok: true, duplicate: true });
  return NextResponse.json({ ok: true });
}
