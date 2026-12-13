import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { PERMISSION_KEYS, parsePermissions, serializePermissions } from "@/lib/roles";

// Only the Super Admin assigns or revokes individual admin permissions.
export async function GET() {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, status: true, permissions: true },
  });
  return NextResponse.json(
    admins.map((a) => ({
      id: a.id,
      email: a.email,
      name: a.name,
      status: a.status,
      permissions: parsePermissions(a.permissions),
    })),
  );
}

export async function POST(req: Request) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const userId = String(body.userId || "");
  const raw = Array.isArray(body.permissions) ? body.permissions : [];
  const keys = raw.filter((k: unknown) => (PERMISSION_KEYS as readonly string[]).includes(String(k)));

  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role !== "ADMIN") {
    return NextResponse.json({ error: "not an admin" }, { status: 400 });
  }

  await prisma.user.update({
    where: { id: userId },
    data: { permissions: serializePermissions(keys) },
  });
  await audit(actor, "permissions_changed", {
    targetId: target.id,
    targetEmail: target.email,
    detail: keys.join(", ") || "none",
  });
  return NextResponse.json({ ok: true, permissions: parsePermissions(serializePermissions(keys)) });
}
