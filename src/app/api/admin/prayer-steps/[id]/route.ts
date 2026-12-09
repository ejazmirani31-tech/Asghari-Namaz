import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function guard() {
  const s = await getSession();
  if (!s || s.role !== "SUPER_ADMIN") return null;
  return s;
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = await req.json();
  const step = await prisma.prayerStep.update({ where: { id }, data });
  return NextResponse.json(step);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.prayerStep.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
