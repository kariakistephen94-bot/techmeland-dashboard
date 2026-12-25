import { NextResponse } from "next/server";
import { confirmWrites, dbTrusted } from "@/server/store";
import { timingSafeEqual } from "node:crypto";
import { handleInbound } from "@/modules/outbound/service";

export const dynamic = "force-dynamic";
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Inbound WhatsApp messages from the gateway. Authenticated by a shared secret. */
export async function POST(req: Request) {
  const secret = process.env.WHATSAPP_INBOUND_SECRET;
  if (!secret || !eq(req.headers.get("x-helios-key") ?? "", secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const m = (await req.json().catch(() => null)) as Parameters<typeof handleInbound>[0] | null;
  if (!m?.id || typeof m.from !== "string") return NextResponse.json({ error: "bad message" }, { status: 422 });
  if (/@(g\.us|newsletter|broadcast)$/.test(m.from)) return NextResponse.json({ ok: true, ignored: "not a person" }); // groups, channels and status posts aren't contacts
  // Anything but success makes the gateway keep the message on disk and try again, so a dropped connection loses nothing.
  if (!(await dbTrusted())) return NextResponse.json({ error: "not saved, try again" }, { status: 503 });
  handleInbound(m);
  if (await confirmWrites()) return NextResponse.json({ error: "not saved, try again" }, { status: 503 });
  return NextResponse.json({ ok: true });
}
