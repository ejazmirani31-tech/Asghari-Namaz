import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// The app shows only published khutbas, in their saved order.
export async function GET() {
  const khutbas = await prisma.khutba.findMany({
    where: { published: true },
    orderBy: [{ order: "asc" }, { createdAt: "asc" }],
  });
  return NextResponse.json(khutbas);
}
