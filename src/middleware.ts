import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PRIVATE_PAGES = ["/learn", "/duas", "/azkar", "/voice"];

function isPrivatePage(pathname: string) {
  return PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// The token cannot know that a Super Admin deactivated the account one second
// ago. Only the database can. The auth endpoint performs that check, so the
// middleware asks it before a protected page is rendered. This also makes the
// redirect a real 307 instead of a redirect thrown after streaming has begun.
async function activeSession(req: NextRequest) {
  const token = req.cookies.get("asghari_session")?.value;
  if (!token) return null;
  try {
    const res = await fetch(new URL("/api/auth/me", req.url), {
      headers: { cookie: `asghari_session=${token}` },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { user?: { role?: string } | null };
    return data.user && data.user.role ? data.user : null;
  } catch {
    return null;
  }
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
    return NextResponse.redirect(url);
  };

  const user = await activeSession(req);
  if (!user) return toLogin(isAdminPage ? "admin" : "user", isAdminPage ? "/admin" : pathname);

  if (isAdminPage && user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
    return toLogin("admin", "/admin");
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/learn/:path*", "/duas/:path*", "/azkar/:path*", "/voice/:path*"],
};
