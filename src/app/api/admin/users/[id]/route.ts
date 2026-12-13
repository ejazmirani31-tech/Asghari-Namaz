import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { serializePermissions } from "@/lib/roles";

function selectUser() {
  return {
    id: true,
    email: true,
    name: true,
    role: true,
    status: true,
    permissions: true,
    createdAt: true,
  } as const;
}

// A user manager can edit a normal USER. The Super Admin row is always
// protected. Only the Super Admin can change a role or permissions, and
// nobody can promote an account to SUPER_ADMIN.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageUsers");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "super admin is protected" }, { status: 403 });
  }
  if (target.role === "ADMIN" && actor.role !== "SUPER_ADMIN") {
    // An Admin can never edit an Admin row, including their own, so an Admin
    // cannot grant permissions or escape the modules the Super Admin assigned.
    return NextResponse.json({ error: "admin account is protected" }, { status: 403 });
  }

  const body = await req.json();
  const data: {
    name?: string | null;
    passwordHash?: string;
    status?: string;
    role?: string;
    permissions?: string;
    sessionVersion?: { increment: number };
  } = {};
  const changed: string[] = [];

  if ("name" in body) {
    data.name = String(body.name || "").trim() || null;
    changed.push("name");
  }

  const password = String(body.password || "");
  if (password) {
    if (password.length < 8) return NextResponse.json({ error: "weak password" }, { status: 400 });
    data.passwordHash = await hashPassword(password);
    data.sessionVersion = { increment: 1 };
    changed.push("password");
  }

  if ("status" in body) {
    const status = String(body.status || "");
    if (status !== "ACTIVE" && status !== "DEACTIVATED") {
      return NextResponse.json({ error: "bad status" }, { status: 400 });
    }
    if (target.id === actor.id) {
      return NextResponse.json({ error: "cannot change your own status" }, { status: 400 });
    }
    data.status = status;
    data.sessionVersion = { increment: 1 };
    changed.push(`status:${status}`);
  }

  if ("role" in body || "permissions" in body) {
    if (actor.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "only super admin can change roles" }, { status: 403 });
    }
    if ("role" in body) {
      const role = String(body.role || "");
      if (role !== "USER" && role !== "ADMIN") {
        return NextResponse.json({ error: "bad role" }, { status: 400 });
      }
      data.role = role;
      data.sessionVersion = { increment: 1 };
      changed.push(`role:${role}`);
      if (role === "USER") data.permissions = "{}";
    }
    if ("permissions" in body) {
      const nextRole = data.role ?? target.role;
      if (nextRole !== "ADMIN") {
        return NextResponse.json({ error: "permissions need an admin account" }, { status: 400 });
      }
      data.permissions = serializePermissions(body.permissions);
      changed.push("permissions");
    }
  }

  if (!Object.keys(data).length) {
    return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  }

  const user = await prisma.user.update({ where: { id }, data, select: selectUser() });
  await audit(actor, "user_updated", {
    targetId: user.id,
    targetEmail: user.email,
    detail: changed.join(", "),
  });
  return NextResponse.json(user);
}

// Removing an account is separate from deactivation and is limited to the
// Super Admin and to normal USER accounts.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageUsers");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (actor.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "only super admin can delete" }, { status: 403 });
  }

  const { id } = await params;
  if (id === actor.id) return NextResponse.json({ error: "cannot delete yourself" }, { status: 400 });
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role !== "USER") {
    return NextResponse.json({ error: "admin account is protected" }, { status: 400 });
  }
  await prisma.user.delete({ where: { id } });
  await audit(actor, "user_deleted", { targetId: target.id, targetEmail: target.email });
  return NextResponse.json({ ok: true });
}
