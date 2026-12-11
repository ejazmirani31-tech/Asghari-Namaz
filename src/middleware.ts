import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

// The middleware cannot read the database key, so it checks the signature only
// when a fixed secret is configured. Without one it just checks that a session
// cookie exists; every admin API call verifies the token again on the server.
const CONFIGURED_SECRET = process.env.JWT_SECRET;
const DEV_SECRET = "dev-secret-change-me-please-32chars-min";
const SECRET =
  CONFIGURED_SECRET || (process.env.NODE_ENV !== "production" ? DEV_SECRET : "");

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) return NextResponse.next();
  if (pathname === "/admin/login") return NextResponse.next();

  const token = req.cookies.get("asghari_session")?.value;
  const toLogin = () => {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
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
