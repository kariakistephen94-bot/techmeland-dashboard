import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifySession } from "@/lib/session";

/**
 * Everything requires sign-in except the login page and the gateway webhooks (which carry their own shared secret).
 * No AUTH_SECRET: development stays open so a fresh checkout runs, but production refuses to serve anything.
 */
export async function middleware(req: NextRequest) {
  const secret = process.env.AUTH_SECRET;
  const { pathname } = req.nextUrl;
  if (!secret) {
    if (process.env.NODE_ENV === "production") return new NextResponse("Sign-in is not configured. Set AUTH_SECRET, ADMIN_EMAIL and ADMIN_PASSWORD.", { status: 503 });
    return NextResponse.next();
  }
  if (pathname === "/login" || pathname.startsWith("/api/webhooks/")) return NextResponse.next();
  const user = await verifySession(req.cookies.get(COOKIE)?.value, secret);
  if (user) return NextResponse.next();
  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = pathname === "/" ? "" : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
  return NextResponse.redirect(url);
}

// Skip Next internals and static files (product photos, icons).
export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:jpg|jpeg|png|svg|webp|ico|css|js|map)$).*)"] };
