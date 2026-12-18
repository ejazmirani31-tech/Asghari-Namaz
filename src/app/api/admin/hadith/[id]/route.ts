import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { pickHadithFields } from "@/lib/hadithFields";
import { audit } from "@/lib/audit";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const data = pickHadithFields(body) as Record<string, unknown>;
  if (!Object.keys(data).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  const current = await prisma.hadith.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "not found" }, { status: 404 });
  const nextApproved = "approved" in data ? Boolean(data.approved) : current.approved;
  const nextPublished = "published" in data ? Boolean(data.published) : current.published;
  if (nextPublished && !nextApproved) {
    return NextResponse.json({ error: "approve before publish" }, { status: 400 });
  }
  if ("arabic" in data && !String(data.arabic || "").trim()) {
    return NextResponse.json({ error: "arabic required" }, { status: 400 });
  }
  if ("textUr" in data && !String(data.textUr || "").trim()) {
    return NextResponse.json({ error: "urdu required" }, { status: 400 });
  }
  const h = await prisma.hadith.update({ where: { id }, data: data as never });
  await audit(actor, "hadith_updated", { targetId: h.id, detail: h.reference });
  return NextResponse.json(h);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requireSuperAdmin();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.hadith.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.hadith.delete({ where: { id } });
  await audit(actor, "hadith_deleted", { targetId: id, detail: current.reference });
  return NextResponse.json({ ok: true });
}
