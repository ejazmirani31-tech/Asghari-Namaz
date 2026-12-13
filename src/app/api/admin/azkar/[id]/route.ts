import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { filterAzkarFields } from "@/lib/adminFilters";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requireAnyPermission(["manageContent", "manageAudio"]);
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = filterAzkarFields(actor, await req.json());
  if (!data || !Object.keys(data).length) {
    return NextResponse.json({ error: "forbidden fields" }, { status: 403 });
  }
  const item = await prisma.azkar.update({ where: { id }, data: data as never });
  await audit(actor, "azkar_updated", { targetId: item.id, targetEmail: item.titleUr });
  return NextResponse.json(item);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageContent");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const item = await prisma.azkar.delete({ where: { id } });
  await audit(actor, "azkar_deleted", { targetId: id, targetEmail: item.titleUr });
  return NextResponse.json({ ok: true });
}
