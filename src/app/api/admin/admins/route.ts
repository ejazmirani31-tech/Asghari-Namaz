import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, requireSuperAdmin } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { parsePermissions, serializePermissions } from "@/lib/roles";

function publicAdmin(user: {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  permissions: string;
  createdAt: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    permissions: parsePermissions(user.permissions),
    createdAt: user.createdAt,
  };
}

// A Super Admin sees all admins. An Admin with "manageAdmins" can view the
// list, but cannot change any role or permission.
export async function GET() {
  const actor = await requireAnyPermission(["manageAdmins"]);
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const admins = await prisma.user.findMany({
    where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } },
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      permissions: true,
      createdAt: true,
    },
  });
  return NextResponse.json(admins.map(publicAdmin));
}

// Promote an existing registered user. Only the Super Admin can do this, and
// the request can never create a second Super Admin.
export async function POST(req: Request) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const email = String(body.email || "").trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (user.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "super admin is protected" }, { status: 400 });
  }
  if (user.role === "ADMIN") {
    return NextResponse.json({ error: "already admin" }, { status: 409 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      role: "ADMIN",
      permissions: serializePermissions(body.permissions),
      sessionVersion: { increment: 1 },
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      permissions: true,
      createdAt: true,
    },
  });
  await audit(actor, "admin_promoted", { targetId: updated.id, targetEmail: updated.email });
  return NextResponse.json(publicAdmin(updated));
}
