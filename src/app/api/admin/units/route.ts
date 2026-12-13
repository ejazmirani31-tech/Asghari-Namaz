import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const prayerKey = url.searchParams.get("prayerKey");
  const fiqh = url.searchParams.get("fiqh");
  const where: any = {};
  if (prayerKey) where.prayerKey = prayerKey;
  if (fiqh) where.fiqh = fiqh;
  const units = await prisma.unit.findMany({ where, orderBy: { order: "asc" } });
  return NextResponse.json(units);
}

export async function POST(req: Request) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await req.json();
  const unit = await prisma.unit.create({ data });
  return NextResponse.json(unit);
}