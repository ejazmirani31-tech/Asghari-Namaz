import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET() {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const prayers = await prisma.prayer.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(prayers);
}

export async function POST(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await req.json();
  const prayer = await prisma.prayer.create({ data });
  return NextResponse.json(prayer);
}
