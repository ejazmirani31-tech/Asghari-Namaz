import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const prayerKey = url.searchParams.get("prayerKey");
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  const where: any = { fiqh };
  if (prayerKey) where.prayerKey = prayerKey;
  const units = await prisma.unit.findMany({ where, orderBy: { order: "asc" } });
  return NextResponse.json(units);
}