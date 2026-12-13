import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function GET() {
  if (!(await requireUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await prisma.tasbeeh.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(items);
}
