import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";

// One row per Wudu action, with its own image row. The action id is the step
// id, so a replaced image touches only that step.
export async function GET() {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const steps = await prisma.step.findMany({
    where: { section: "wudu" },
    orderBy: { order: "asc" },
    select: {
      id: true,
      order: true,
      titleUr: true,
      published: true,
      poseKey: true,
      media: { select: { id: true, url: true, altUr: true, displayMode: true, zoom: true, offsetX: true, offsetY: true } },
    },
  });
  return NextResponse.json({ steps }, { headers: { "Cache-Control": "no-store" } });
}

// Attaches a picture row to one Wudu step. The step becomes visible only when
// it has a picture.
export async function POST(req: Request) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const stepId = String(body.stepId || "");
  const mediaId = body.mediaId ? String(body.mediaId) : null;
  if (!stepId) return NextResponse.json({ error: "bad step" }, { status: 400 });

  if (mediaId) {
    const media = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!media) return NextResponse.json({ error: "photo not found" }, { status: 404 });
  }
  const step = await prisma.step.update({
    where: { id: stepId },
    data: { mediaId, published: Boolean(mediaId) },
  });
  return NextResponse.json({ ok: true, id: step.id });
}
