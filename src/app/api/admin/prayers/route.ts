import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function guard() {
  const s = await getSession();
  if (!s || s.role !== "SUPER_ADMIN") return null;
  return s;
}

export async function GET() {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const prayers = await prisma.prayer.findMany({ orderBy: { order: "asc" }, include: { _count: { select: { steps: true } } } });
  return NextResponse.json(prayers);
}

export async function POST(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await req.json();
  const prayer = await prisma.prayer.create({ data });
  return NextResponse.json(prayer);
}
