import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const prayerKey = url.searchParams.get("prayerKey");
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  const where: any = { fiqh };
  if (prayerKey) where.prayerKey = prayerKey;
  const units = await prisma.unit.findMany({ where, orderBy: { order: "asc" } });
  return NextResponse.json(units);
}