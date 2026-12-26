import { NextResponse } from "next/server";
import { currentUser } from "@/server/auth";
import { appUrl } from "@/lib/app-url";
import { completeConnect } from "@/modules/outbound/email";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url); const back = (q: string) => NextResponse.redirect(appUrl(`/email?${q}`, req));
  if (!(await currentUser())) return NextResponse.redirect(appUrl("/login", req));
  const state = req.headers.get("cookie")?.match(/tm_oauth=([0-9a-f]+)/)?.[1];
  if (!state || state !== u.searchParams.get("state")) return back("error=state");
  const code = u.searchParams.get("code");
  if (!code) return back("error=denied");
  try { await completeConnect(code); } catch (e) { return back(`error=${encodeURIComponent(e instanceof Error ? e.message : "failed")}`); }
  return back("connected=1");
}
