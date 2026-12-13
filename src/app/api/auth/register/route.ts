import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, createToken, COOKIE_NAME } from "@/lib/auth";
import { audit } from "@/lib/audit";

const MIN_PASSWORD = 8;

async function registrationOpen() {
  const setting = await prisma.setting.findUnique({ where: { key: "allowRegistration" } });
  return !setting || setting.value !== "false";
}

// A new account is always a normal USER. Role is never accepted from the
// public request, so registration cannot create an admin.
export async function POST(req: Request) {
  try {
    if (!(await registrationOpen())) {
      return NextResponse.json({ error: "registration closed" }, { status: 403 });
    }
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (name.length < 2) return NextResponse.json({ error: "bad name" }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "bad email" }, { status: 400 });
    }
    if (password.length < MIN_PASSWORD) {
      return NextResponse.json({ error: "weak password" }, { status: 400 });
    }

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) return NextResponse.json({ error: "email exists" }, { status: 409 });

    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash: await hashPassword(password),
        role: "USER",
        status: "ACTIVE",
        permissions: "{}",
      },
    });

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
      email: user.email,
      name: user.name,
    });
    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    await audit(user, "register", { targetId: user.id, targetEmail: user.email });
    return res;
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
