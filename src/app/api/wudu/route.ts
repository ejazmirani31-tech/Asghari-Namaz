import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET(req: Request) {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  const base = { section: "wudu", published: true, media: { isNot: null } };
  let steps = await prisma.step.findMany({
    where: { ...base, fiqh },
    orderBy: { order: "asc" },
    include: { media: true },
  });
  // Wudu is one shared sequence in this app. If a method has no own rows,
  // show the Hanafi sequence (with its managed images) instead of an empty page.
  if (steps.length === 0 && fiqh !== "hanafi") {
    steps = await prisma.step.findMany({
      where: { ...base, fiqh: "hanafi" },
      orderBy: { order: "asc" },
      include: { media: true },
    });
  }
  return NextResponse.json(steps, { headers: { "Cache-Control": "no-store" } });
}
