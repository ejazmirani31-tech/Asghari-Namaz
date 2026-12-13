import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createToken, COOKIE_NAME } from "@/lib/auth";
import { audit } from "@/lib/audit";

// Two doors:
//   mode "admin" -> Super Admin or an Admin with assigned permissions
//   mode "user"  -> normal learner account
// A deactivated account gets no session cookie.
export async function POST(req: Request) {
  try {
    const { email, password, mode } = await req.json();
    const door = mode === "user" ? "user" : "admin";
    if (!email || !password) return NextResponse.json({ error: "missing" }, { status: 400 });

    const normalized = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (!user) return NextResponse.json({ error: "invalid" }, { status: 401 });
    const ok = await verifyPassword(String(password), user.passwordHash);
    if (!ok) return NextResponse.json({ error: "invalid" }, { status: 401 });

    if (user.status !== "ACTIVE") {
      return NextResponse.json({ error: "deactivated" }, { status: 403 });
    }
    if (door === "admin" && user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
      return NextResponse.json({ error: "not admin" }, { status: 403 });
    }
    if (door === "user" && user.role !== "USER") {
      return NextResponse.json({ error: "not user" }, { status: 403 });
    }

    const token = await createToken({
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      sessionVersion: user.sessionVersion,
    });
    const res = NextResponse.json({
      ok: true,
      role: user.role,
      name: user.name,
      email: user.email,
    });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    if (user.role !== "USER") {
      await audit(user, "admin_login", { targetId: user.id, targetEmail: user.email });
    }
    return res;
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
