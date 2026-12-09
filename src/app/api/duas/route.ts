import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const duas = await prisma.dua.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(duas);
}
