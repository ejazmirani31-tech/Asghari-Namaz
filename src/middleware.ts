import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

// First gate for every /admin page. The admin layout checks the session again
// on the server, so a page is protected even when no fixed secret is set.
const CONFIGURED_SECRET = process.env.JWT_SECRET;
const DEV_SECRET = "dev-secret-change-me-please-32chars-min";
const SECRET =
  CONFIGURED_SECRET || (process.env.NODE_ENV !== "production" ? DEV_SECRET : "");

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/admin/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?mode=admin";
    return NextResponse.redirect(url);
  }

  const token = req.cookies.get("asghari_session")?.value;
  const toLogin = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?mode=admin";
    return NextResponse.redirect(url);
  };
  if (!token) return toLogin();
  if (!SECRET) return NextResponse.next();

  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(SECRET));
    if (payload.role !== "SUPER_ADMIN") return toLogin();
  } catch {
    return toLogin();
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
