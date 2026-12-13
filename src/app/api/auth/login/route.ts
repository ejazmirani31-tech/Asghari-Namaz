import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { verifyPassword, hashPassword, createToken, COOKIE_NAME } from "@/lib/auth";
import { audit } from "@/lib/audit";

const OWNER_EMAIL = (process.env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com").toLowerCase();

function sameSecret(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

// The hosted demo runs on a copy of the shipped database, so the stored hash
// can be older than the password in the host settings. The configured owner
// password always opens the Super Admin account, and the stored hash is then
// replaced with it. Only the one Super Admin email can use this path.
async function healOwnerPassword(
  user: { id: string; email: string; role: string },
  password: string,
) {
  const configured = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (!configured || configured.length < 8) return false;
  if (user.email !== OWNER_EMAIL || user.role !== "SUPER_ADMIN") return false;
  if (!sameSecret(password, configured)) return false;

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(password) },
  });
  await audit(user, "super_admin_password_synced", {
    targetId: user.id,
    targetEmail: user.email,
    detail: "Stored hash replaced with the configured owner password",
  });
  return true;
}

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
    const submitted = String(password);
    let ok = await verifyPassword(submitted, user.passwordHash);
    if (!ok) ok = await healOwnerPassword(user, submitted);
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
