import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  const steps = await prisma.step.findMany({
    where: { section: "wudu", fiqh, published: true, media: { isNot: null } },
    orderBy: { order: "asc" },
    include: { media: true },
  });
  return NextResponse.json(steps);
}