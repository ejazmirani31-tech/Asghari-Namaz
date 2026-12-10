import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const k = await prisma.khutba.findFirst({ orderBy: { createdAt: "asc" } });
  return NextResponse.json(k || null);
}