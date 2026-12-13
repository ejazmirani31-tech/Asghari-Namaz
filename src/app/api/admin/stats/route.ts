import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

// Small counter endpoint for the dashboard. Any active admin may see counts,
// even when no content permission is assigned.
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [totalUsers, activeUsers, deactivatedUsers, totalAdmins] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { status: "ACTIVE" } }),
    prisma.user.count({ where: { status: "DEACTIVATED" } }),
    prisma.user.count({ where: { role: { in: ["SUPER_ADMIN", "ADMIN"] } } }),
  ]);

  return NextResponse.json({ totalUsers, activeUsers, deactivatedUsers, totalAdmins });
}
