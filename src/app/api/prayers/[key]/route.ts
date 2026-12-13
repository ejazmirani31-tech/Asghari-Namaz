import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { key } = await params;
  const prayer = await prisma.prayer.findUnique({ where: { key } });
  if (!prayer) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(prayer);
}