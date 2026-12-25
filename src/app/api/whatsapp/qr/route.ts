import { NextResponse } from "next/server";
import { currentUser } from "@/server/auth";
import { gatewayStatus, pairingQr } from "@/server/gateway";

export const dynamic = "force-dynamic";

/**
 * Pairing QR for the signed-in owner only. `?id=` says which number is being linked. A QR links a phone to this business, so it is never cached,
 * never served without a valid session cookie, and never logged.
 */
export async function GET(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const status = await gatewayStatus();
  const id = new URL(req.url).searchParams.get("id");
  const pairing = status.reachable && status.numbers.find((n) => n.id === id && n.state === "qr");
  const qr = pairing ? await pairingQr(pairing.id).catch(() => null) : null;
  return NextResponse.json({ status, qr }, { headers: { "cache-control": "no-store" } });
}
