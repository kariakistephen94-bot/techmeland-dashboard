import { NextResponse } from "next/server";
import { settled } from "@/server/store";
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
  if (m.from.endsWith("@g.us")) return NextResponse.json({ ok: true, ignored: "group" }); // groups aren't contacts
  handleInbound(m);
  await settled(); // answer only once the message is stored
  return NextResponse.json({ ok: true });
}
