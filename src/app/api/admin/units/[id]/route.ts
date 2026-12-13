import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = await req.json();
  const unit = await prisma.unit.update({ where: { id }, data });
  return NextResponse.json(unit);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.unit.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}