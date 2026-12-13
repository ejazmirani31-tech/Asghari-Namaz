import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { audit } from "@/lib/audit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const token = String(body.token || "");
    const password = String(body.password || "");
    if (!token) return NextResponse.json({ error: "bad token" }, { status: 400 });
    if (password.length < 8) return NextResponse.json({ error: "weak password" }, { status: 400 });

    const item = await prisma.passwordReset.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: true },
    });
    if (!item || item.usedAt || item.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "expired" }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: item.userId },
        data: { passwordHash: await hashPassword(password), sessionVersion: { increment: 1 } },
      }),
      prisma.passwordReset.update({ where: { id: item.id }, data: { usedAt: new Date() } }),
      prisma.passwordReset.deleteMany({ where: { userId: item.userId, id: { not: item.id } } }),
    ]);
    await audit(item.user, "password_reset_completed", {
      targetId: item.userId,
      targetEmail: item.user.email,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
