import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const prayers = await prisma.prayer.findMany({
    orderBy: { order: "asc" },
    select: { id: true, key: true, nameUr: true, nameEn: true, nameSk: true, rakats: true, categoryUr: true, categoryEn: true, introUr: true, introEn: true },
  });
  return NextResponse.json(prayers);
}
