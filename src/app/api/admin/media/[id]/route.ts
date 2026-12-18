import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { isSaveError, removeStoredFileIfUnused, saveImage } from "@/lib/uploads";
import { normalizeImageDisplay } from "@/lib/mediaDisplay";

// Replaces the picture of one media row and saves its display settings. Every
// step that uses the row shows the new picture at once, because the row id does
// not change and the new file gets a new URL.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.media.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "not found" }, { status: 404 });

  const form = await req.formData();
  const file = form.get("file") as File | null;
  const altUr = form.get("altUr");
  const data: {
    altUr?: string;
    url?: string;
    poseKey?: string;
    fiqh?: string;
    displayMode?: string;
    zoom?: number;
    offsetX?: number;
    offsetY?: number;
  } = {};
  if (altUr !== null) data.altUr = String(altUr);
  const poseKey = form.get("poseKey");
  if (poseKey !== null && String(poseKey)) data.poseKey = String(poseKey);
  const fiqh = form.get("fiqh");
  if (fiqh !== null && String(fiqh)) data.fiqh = String(fiqh);

  const hasDisplay =
    form.get("displayMode") !== null ||
    form.get("zoom") !== null ||
    form.get("offsetX") !== null ||
    form.get("offsetY") !== null;
  if (hasDisplay) {
    const display = normalizeImageDisplay(
      {
        displayMode: form.get("displayMode") ?? current.displayMode,
        zoom: form.get("zoom") ?? current.zoom,
        offsetX: form.get("offsetX") ?? current.offsetX,
        offsetY: form.get("offsetY") ?? current.offsetY,
      },
      normalizeImageDisplay(current),
    );
    data.displayMode = display.displayMode;
    data.zoom = display.zoom;
    data.offsetX = display.offsetX;
    data.offsetY = display.offsetY;
  }

  let replacedUrl: string | null = null;
  if (file) {
    const saved = await saveImage(file, data.poseKey || current.poseKey || "photo");
    if (isSaveError(saved)) return NextResponse.json({ error: saved.error }, { status: saved.status });
    data.url = saved.url;
    if (saved.url !== current.url) replacedUrl = current.url;
  }
  if (!file && !Object.keys(data).length) {
    return NextResponse.json({ error: "nothing to update" }, { status: 400 });
  }

  const media = await prisma.media.update({ where: { id }, data });
  if (replacedUrl) await removeStoredFileIfUnused(replacedUrl);
  return NextResponse.json(media);
}

// Deleting a picture also detaches it from its steps. A step without a picture
// stays hidden, so the app never shows a prayer action without its photo.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const current = await prisma.media.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "not found" }, { status: 404 });
  await prisma.$transaction(async (tx) => {
    await tx.step.updateMany({ where: { mediaId: id }, data: { mediaId: null, published: false } });
    await tx.media.delete({ where: { id } });
  });
  await removeStoredFileIfUnused(current.url);
  return NextResponse.json({ ok: true });
}
