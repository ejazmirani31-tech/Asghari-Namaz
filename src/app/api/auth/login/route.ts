import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createToken, COOKIE_NAME } from "@/lib/auth";

// Two separate doors:
//   mode "admin" -> only the Super Admin role
//   mode "user"  -> only a normal learner account
// A valid account of the other role gets no session cookie.
export async function POST(req: Request) {
  try {
    const { email, password, mode } = await req.json();
    const door = mode === "user" ? "user" : "admin";
    if (!email || !password) return NextResponse.json({ error: "missing" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { email: String(email).trim().toLowerCase() } });
    if (!user) return NextResponse.json({ error: "invalid" }, { status: 401 });
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) return NextResponse.json({ error: "invalid" }, { status: 401 });

    if (door === "admin" && user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "not admin" }, { status: 403 });
    }
    if (door === "user" && user.role !== "USER") {
      return NextResponse.json({ error: "not user" }, { status: 403 });
    }

    const token = await createToken({ id: user.id, email: user.email, role: user.role, name: user.name });
    const res = NextResponse.json({ ok: true, role: user.role, name: user.name });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
