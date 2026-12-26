import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { appUrl } from "@/lib/app-url";
import { currentUser } from "@/server/auth";
import { authUrl, emailStatus } from "@/modules/outbound/email";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const status = emailStatus();
  if (!status.configured) return NextResponse.redirect(appUrl("/email?error=not_configured", req));
  const state = randomBytes(16).toString("hex");
  const res = NextResponse.redirect(authUrl(state));
  res.cookies.set("tm_oauth", state, { httpOnly: true, sameSite: "lax", secure: process.env.APP_URL?.startsWith("https:"), maxAge: 600, path: "/api/email" });
  return res;
}
