import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { pickKhutbaFields } from "@/lib/khutbaFields";
import { filterKhutbaFields } from "@/lib/adminFilters";
import { audit } from "@/lib/audit";

export async function GET() {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await prisma.khutba.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] });
  return NextResponse.json(items);
}

export async function POST(req: Request) {
  const actor = await requirePermission("manageContent");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const data = filterKhutbaFields(actor, pickKhutbaFields(body) as Record<string, unknown>);
  if (!data.slug) {
    // The first and the second khutba get a name, so each one is managed alone.
    const count = await prisma.khutba.count();
    data.slug = count === 0 ? "first" : `khutba-${count + 1}`;
    data.order = count + 1;
    data.titleUr = data.titleUr || (count === 0 ? "خطبہ اول" : "خطبہ ثانی");
  }
  const k = await prisma.khutba.create({ data: data as never });
  await audit(actor, "khutba_created", { targetId: k.id, detail: k.slug });
  return NextResponse.json(k);
}
