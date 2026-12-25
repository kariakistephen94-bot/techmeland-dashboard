import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { timingSafeEqual } from "node:crypto";
import { saved } from "@/server/store";
import { parseEnquiry, receiveEnquiry } from "@/modules/crm/website";

export const dynamic = "force-dynamic";
const eq = (a: string, b: string) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

/** Quote requests and messages from the public website. Authenticated by a shared secret; the website's server calls this, never a browser. */
export async function POST(req: Request) {
  const secret = process.env.WEBSITE_ENQUIRY_SECRET;
  if (!secret || !eq(req.headers.get("x-techmeland-key") ?? "", secret)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const enquiry = parseEnquiry(await req.json().catch(() => null));
  if (!enquiry) return NextResponse.json({ error: "bad enquiry" }, { status: 422 });
  receiveEnquiry(enquiry);
  // Only say yes once the database has it, so the website never thanks a visitor for a request that was lost.
  const result = await saved({ ok: true });
  for (const p of ["/leads", "/customers", "/overview"]) revalidatePath(p);
  return NextResponse.json(result, { status: result.ok ? 200 : 503 });
}
