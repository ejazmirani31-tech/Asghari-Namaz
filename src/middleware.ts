import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PRIVATE_PAGES = ["/learn", "/duas", "/azkar", "/voice"];

function isPrivatePage(pathname: string) {
  return PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// This check is only a fast door. The real check is in the page layouts
// (admin, learn, duas, azkar, voice): they read the session, look the account up
// in the database and send a signed-out or deactivated visitor to the login
// page. A fetch to /api/auth/me from here used to fail behind host protection
// and then sent a signed-in Super Admin back to the login page.
function hasSessionCookie(req: NextRequest) {
  return Boolean(req.cookies.get("asghari_session")?.value);
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname === "/admin/login") {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?mode=admin";
    return NextResponse.redirect(url);
  }

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/");
  const privatePage = isPrivatePage(pathname);
  if (!isAdminPage && !privatePage) return NextResponse.next();

  const toLogin = (mode: "admin" | "user", next = pathname) => {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?mode=${mode}&next=${encodeURIComponent(next + (search || ""))}`;
    const res = NextResponse.redirect(url);
    // A cached redirect would keep sending a signed-in admin to the login page.
    res.headers.set("cache-control", "no-store");
    return res;
  };

  if (!hasSessionCookie(req)) {
    return toLogin(isAdminPage ? "admin" : "user", isAdminPage ? "/admin" : pathname);
  }

  const res = NextResponse.next();
  if (isAdminPage) res.headers.set("cache-control", "no-store");
  return res;
}

export const config = {
  matcher: ["/admin/:path*", "/learn/:path*", "/duas/:path*", "/azkar/:path*", "/voice/:path*"],
};
