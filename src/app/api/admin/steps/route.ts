import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const section = url.searchParams.get("section");
  const prayerKey = url.searchParams.get("prayerKey");
  const fiqh = url.searchParams.get("fiqh");
  const where: Prisma.StepWhereInput = {};
  if (section) where.section = section;
  if (prayerKey) where.prayerKey = prayerKey;
  if (fiqh) where.fiqh = fiqh;
  const steps = await prisma.step.findMany({ where, orderBy: { order: "asc" }, include: { media: true } });
  return NextResponse.json(steps);
}

export async function POST(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const data = await req.json();
  const published = Boolean(data.published);
  if (published && !data.mediaId) return NextResponse.json({ error: "photo required" }, { status: 400 });
  if (data.mediaId) {
    const media = await prisma.media.findUnique({ where: { id: String(data.mediaId) } });
    if (!media) return NextResponse.json({ error: "photo not found" }, { status: 404 });
    data.poseKey = media.poseKey ?? "";
  }
  const step = await prisma.step.create({ data: { ...data, published } });
  return NextResponse.json(step);
}
