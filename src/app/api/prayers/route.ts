import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const prayers = await prisma.prayer.findMany({
    orderBy: { order: "asc" },
    select: { id: true, key: true, nameUr: true, nameEn: true, nameSk: true, rakats: true, categoryUr: true, categoryEn: true, introUr: true, introEn: true },
  });
  return NextResponse.json(prayers);
}
