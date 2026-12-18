import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { pickKhutbaFields } from "@/lib/khutbaFields";
import { filterKhutbaFields } from "@/lib/adminFilters";
import { audit } from "@/lib/audit";
import { removeStoredFileIfUnused } from "@/lib/uploads";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageContent");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  const data = filterKhutbaFields(actor, pickKhutbaFields(body) as Record<string, unknown>);
  if (!Object.keys(data).length) return NextResponse.json({ error: "nothing to update" }, { status: 403 });
  const before = await prisma.khutba.findUnique({ where: { id }, select: { imageUrl: true } });
  const k = await prisma.khutba.update({ where: { id }, data: data as never });
  if ("imageUrl" in data && before?.imageUrl && before.imageUrl !== k.imageUrl) {
    await removeStoredFileIfUnused(before.imageUrl);
  }
  await audit(actor, "khutba_updated", { targetId: k.id, detail: k.slug });
  return NextResponse.json(k);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const before = await prisma.khutba.findUnique({ where: { id }, select: { imageUrl: true } });
  await prisma.khutba.delete({ where: { id } });
  if (before?.imageUrl) await removeStoredFileIfUnused(before.imageUrl);
  return NextResponse.json({ ok: true });
}
