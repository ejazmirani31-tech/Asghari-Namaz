import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAnyPermission, requirePermission } from "@/lib/auth";
import { isSaveError, saveImage } from "@/lib/uploads";
import { normalizeImageDisplay } from "@/lib/mediaDisplay";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  if (!(await requireAnyPermission(["manageImages", "manageContent"]))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const media = await prisma.media.findMany({ orderBy: { createdAt: "desc" } });
  return NextResponse.json(media, { headers: NO_STORE });
}

export async function POST(req: Request) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const form = await req.formData();
  const file = form.get("file") as File | null;
  if (!file) return NextResponse.json({ error: "no file" }, { status: 400 });
  const poseKey = String(form.get("poseKey") || "");
  const fiqh = String(form.get("fiqh") || "hanafi");
  const altUr = String(form.get("altUr") || "");
  const display = normalizeImageDisplay({
    displayMode: form.get("displayMode"),
    zoom: form.get("zoom"),
    offsetX: form.get("offsetX"),
    offsetY: form.get("offsetY"),
  });

  const saved = await saveImage(file, poseKey);
  if (isSaveError(saved)) return NextResponse.json({ error: saved.error }, { status: saved.status });

  const media = await prisma.media.create({
    data: {
      url: saved.url,
      kind: "photo",
      poseKey: poseKey || null,
      fiqh,
      altUr,
      displayMode: display.displayMode,
      zoom: display.zoom,
      offsetX: display.offsetX,
      offsetY: display.offsetY,
    },
  });
  return NextResponse.json(media);
}
