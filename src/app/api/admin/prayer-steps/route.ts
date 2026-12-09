import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

async function guard() {
  const s = await getSession();
  if (!s || s.role !== "SUPER_ADMIN") return null;
  return s;
}

export async function GET(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const prayerId = url.searchParams.get("prayerId");
  const steps = await prisma.prayerStep.findMany({
    where: prayerId ? { prayerId } : undefined,
    orderBy: { order: "asc" },
  });
  return NextResponse.json(steps);
}

export async function POST(req: Request) {
  if (!(await guard())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await req.json();
  const step = await prisma.prayerStep.create({ data });
  return NextResponse.json(step);
}
