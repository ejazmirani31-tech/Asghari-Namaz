import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const items = await prisma.tasbeeh.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json(items);
}
