import { NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// A user manager can create a one-time reset link and give it to the user.
// This works without an email provider. The Super Admin account is protected.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageUsers");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "super admin is protected" }, { status: 403 });
  }
  if (target.role === "ADMIN" && actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "admin account is protected" }, { status: 403 });
  }

  await prisma.passwordReset.deleteMany({ where: { userId: target.id, usedAt: null } });
  const token = randomBytes(32).toString("base64url");
  await prisma.passwordReset.create({
    data: {
      userId: target.id,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    },
  });

  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  const url = `${base.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
  await audit(actor, "password_reset_link_created", {
    targetId: target.id,
    targetEmail: target.email,
  });
  return NextResponse.json({ ok: true, url, expiresInMinutes: 30 });
}
