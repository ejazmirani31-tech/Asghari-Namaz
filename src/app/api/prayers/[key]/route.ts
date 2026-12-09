import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const prayer = await prisma.prayer.findUnique({
    where: { key },
    include: { steps: { orderBy: { order: "asc" } } },
  });
  if (!prayer) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(prayer);
}
