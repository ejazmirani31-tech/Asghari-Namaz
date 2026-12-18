import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const section = url.searchParams.get("section");
  const prayerKey = url.searchParams.get("prayerKey");
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  const where: Prisma.StepWhereInput = { fiqh, published: true, media: { isNot: null } };
  if (section) where.section = section;
  if (prayerKey) where.prayerKey = prayerKey;
  const steps = await prisma.step.findMany({ where, orderBy: { order: "asc" }, include: { media: true } });
  return NextResponse.json(steps, { headers: { "Cache-Control": "no-store" } });
}
