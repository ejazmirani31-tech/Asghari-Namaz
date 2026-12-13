import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const step = await prisma.step.findUnique({ where: { id }, include: { media: true } });
  if (!step) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(step);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const actor = await requirePermission("manageContent");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const data = await req.json();
  if (actor.role !== "SUPER_ADMIN" && !actor.permissions.includes("manageAudio")) {
    delete data.audioUrl;
    delete data.audioUrlSk;
    delete data.audioUrlAr;
  }
  if (data.published) {
    const current = await prisma.step.findUnique({ where: { id }, select: { mediaId: true } });
    if (!current) return NextResponse.json({ error: "not found" }, { status: 404 });
    const mediaId = "mediaId" in data ? data.mediaId : current.mediaId;
    if (!mediaId) return NextResponse.json({ error: "photo required" }, { status: 400 });
  }
  if (data.mediaId) {
    const media = await prisma.media.findUnique({ where: { id: String(data.mediaId) } });
    if (!media) return NextResponse.json({ error: "photo not found" }, { status: 404 });
    data.poseKey = media.poseKey ?? "";
  }
  const step = await prisma.step.update({ where: { id }, data, include: { media: true } });
  return NextResponse.json(step);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageContent"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  await prisma.step.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}