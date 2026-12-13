import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireSuperAdmin } from "@/lib/auth";

// Name and password of a learner account can be changed. The role can never be
// changed, and the Super Admin account is not editable from this page.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role !== "USER") {
    return NextResponse.json({ error: "admin account is protected" }, { status: 400 });
  }

  const body = await req.json();
  const data: { name?: string | null; passwordHash?: string } = {};
  if ("name" in body) data.name = String(body.name || "").trim() || null;
  const password = String(body.password || "");
  if (password) {
    if (password.length < 8) return NextResponse.json({ error: "weak password" }, { status: 400 });
    data.passwordHash = await hashPassword(password);
  }
  if (!Object.keys(data).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });

  const user = await prisma.user.update({
    where: { id },
    data,
    select: { id: true, email: true, name: true, role: true, createdAt: true },
  });
  return NextResponse.json(user);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireSuperAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  if (id === admin.id) return NextResponse.json({ error: "cannot delete yourself" }, { status: 400 });
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (target.role !== "USER") {
    return NextResponse.json({ error: "admin account is protected" }, { status: 400 });
  }
  await prisma.user.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
