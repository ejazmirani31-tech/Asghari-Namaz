import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Public read-only list for the home dashboard. Only approved hadiths that the
// Super Admin has published are ever returned. The full text is stored in the
// local database, so the Android app works offline.
export async function GET() {
  const hadiths = await prisma.hadith.findMany({
    where: { approved: true, published: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(hadiths);
}
