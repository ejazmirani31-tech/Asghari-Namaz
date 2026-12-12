import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { pickKhutbaFields } from "@/lib/khutbaFields";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const data = pickKhutbaFields(body);
  if (!Object.keys(data).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  const k = await prisma.khutba.update({ where: { id }, data });
  return NextResponse.json(k);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.khutba.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
