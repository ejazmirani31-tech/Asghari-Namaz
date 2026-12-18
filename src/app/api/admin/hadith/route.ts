import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { pickHadithFields } from "@/lib/hadithFields";
import { audit } from "@/lib/audit";

// Hadith management is limited to the Super Admin. Normal users have read-only
// access through /api/hadith, and other admins cannot change this content.
export async function GET() {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await prisma.hadith.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const data = pickHadithFields(body) as Record<string, unknown>;
  if (!String(data.arabic || "").trim() || !String(data.textUr || "").trim()) {
    return NextResponse.json({ error: "arabic and urdu required" }, { status: 400 });
  }
  if (data.published && !data.approved) {
    return NextResponse.json({ error: "approve before publish" }, { status: 400 });
  }
  const h = await prisma.hadith.create({ data: data as never });
  await audit(actor, "hadith_created", { targetId: h.id, detail: h.reference });
  return NextResponse.json(h);
}
