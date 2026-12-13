import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";

// Revoke admin access. The account and its data are kept; it becomes a normal
// USER again. The Super Admin row can never be changed here.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "super admin is protected" }, { status: 400 });
  }
  if (target.role !== "ADMIN") {
    return NextResponse.json({ error: "not admin" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id },
    data: { role: "USER", permissions: "{}", sessionVersion: { increment: 1 } },
  });
  await audit(actor, "admin_revoked", { targetId: target.id, targetEmail: target.email });
  return NextResponse.json({ ok: true });
}
