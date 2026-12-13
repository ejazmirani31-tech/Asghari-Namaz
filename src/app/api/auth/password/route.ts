import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  COOKIE_NAME,
  createToken,
  hashPassword,
  requireSuperAdmin,
  verifyPassword,
} from "@/lib/auth";
import { audit } from "@/lib/audit";
import { configuredOwnerPasswordMatches, markOwnerPasswordChanged } from "@/lib/owner";

const MIN_LENGTH = 8;
// bcrypt ignores the bytes after 72, so a longer password would not be safer.
const MAX_BYTES = 72;

// The Super Admin changes their own password from Settings. No reset email is
// needed: the current password is the proof, and the new one is written now.
export async function POST(req: Request) {
  try {
    const actor = await requireSuperAdmin();
    if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

    const body = await req.json();
    const current = String(body.currentPassword || "");
    const next = String(body.newPassword || "");
    if (!current || !next) return NextResponse.json({ error: "missing" }, { status: 400 });
    if (next.length < MIN_LENGTH) return NextResponse.json({ error: "short" }, { status: 400 });
    if (Buffer.byteLength(next, "utf8") > MAX_BYTES) {
      return NextResponse.json({ error: "long" }, { status: 400 });
    }
    if (next === current) return NextResponse.json({ error: "same" }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: actor.id } });
    if (!user) return NextResponse.json({ error: "not found" }, { status: 404 });
    if (user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }

    // The host setting also counts as the current password, so the owner can
    // change a stale hosted hash without a reset email.
    let ok = await verifyPassword(current, user.passwordHash);
    if (!ok) ok = configuredOwnerPasswordMatches(user, current);
    if (!ok) return NextResponse.json({ error: "wrong current" }, { status: 401 });

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(next), sessionVersion: { increment: 1 } },
    });
    await markOwnerPasswordChanged();
    await audit(actor, "owner_password_changed", {
      targetId: user.id,
      targetEmail: user.email,
      detail: "Changed from the Settings page",
    });

    // The new session version signs out every other device. This browser gets
    // a fresh cookie so the owner stays on the page.
    const token = await createToken({
      id: updated.id,
      email: updated.email,
      role: updated.role,
      name: updated.name,
      sessionVersion: updated.sessionVersion,
    });
    const res = NextResponse.json({ ok: true });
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
