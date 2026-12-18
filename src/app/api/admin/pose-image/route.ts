import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { FIQH_KEYS, type FiqhKey } from "@/lib/prayerSequence";
import { POSES } from "@/lib/mediaPoses";

type ImageInfo = {
  mediaId: string;
  url: string;
  altUr: string;
  count: number;
  displayMode: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
};

function emptyByFiqh() {
  const out: Record<string, ImageInfo | null> = {};
  for (const fiqh of FIQH_KEYS) out[fiqh] = null;
  return out;
}

// One row per prayer action, with the picture that each method uses now and
// how many steps use it. The image admin section reads this list.
export async function GET() {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const steps = await prisma.step.findMany({
    where: { section: "salah" },
    select: {
      fiqh: true,
      poseKey: true,
      media: { select: { id: true, url: true, altUr: true, displayMode: true, zoom: true, offsetX: true, offsetY: true } },
    },
  });

  const byPose = new Map<string, Record<string, ImageInfo | null>>();
  for (const step of steps) {
    if (!step.poseKey) continue;
    const row = byPose.get(step.poseKey) ?? emptyByFiqh();
    if (step.media) {
      const current = row[step.fiqh] ?? {
        mediaId: step.media.id,
        url: step.media.url,
        altUr: step.media.altUr,
        displayMode: step.media.displayMode,
        zoom: step.media.zoom,
        offsetX: step.media.offsetX,
        offsetY: step.media.offsetY,
        count: 0,
      };
      current.count += 1;
      row[step.fiqh] = current;
    }
    byPose.set(step.poseKey, row);
  }

  const poses = POSES.filter((p) => p.key.startsWith("salah_")).map((pose) => ({
    poseKey: pose.key,
    label: pose.label,
    byFiqh: byPose.get(pose.key) ?? emptyByFiqh(),
  }));

  return NextResponse.json({ poses }, { headers: { "Cache-Control": "no-store" } });
}

// Uses one picture for every step of a prayer action in one method. When the
// admin asks for all three methods, each method gets its own media row with the
// same picture, so a later replacement of one method cannot change the others.
export async function POST(req: Request) {
  if (!(await requirePermission("manageImages"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const poseKey = String(body.poseKey || "");
  const fiqh = String(body.fiqh || "");
  const mediaId = body.mediaId ? String(body.mediaId) : null;
  if (!poseKey) return NextResponse.json({ error: "bad pose" }, { status: 400 });
  if (fiqh !== "all" && !(FIQH_KEYS as string[]).includes(fiqh)) {
    return NextResponse.json({ error: "bad fiqh" }, { status: 400 });
  }
  if (mediaId) {
    const media = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!media) return NextResponse.json({ error: "photo not found" }, { status: 404 });
  }

  if (fiqh === "all") {
    if (!mediaId) {
      const result = await prisma.step.updateMany({
        where: { section: "salah", poseKey },
        data: { mediaId: null, published: false },
      });
      return NextResponse.json({ ok: true, updated: result.count });
    }
    const source = await prisma.media.findUnique({ where: { id: mediaId } });
    if (!source) return NextResponse.json({ error: "photo not found" }, { status: 404 });

    let updated = 0;
    for (const key of FIQH_KEYS) {
      const found = await prisma.media.findFirst({ where: { poseKey, fiqh: key, url: source.url } });
      const own = found
        ? await prisma.media.update({
            where: { id: found.id },
            data: {
              altUr: source.altUr,
              displayMode: source.displayMode,
              zoom: source.zoom,
              offsetX: source.offsetX,
              offsetY: source.offsetY,
            },
          })
        : await prisma.media.create({
            data: {
              url: source.url,
              kind: "photo",
              poseKey,
              fiqh: key,
              altUr: source.altUr,
              displayMode: source.displayMode,
              zoom: source.zoom,
              offsetX: source.offsetX,
              offsetY: source.offsetY,
            },
          });
      const result = await prisma.step.updateMany({
        where: { section: "salah", poseKey, fiqh: key },
        data: { mediaId: own.id, published: true },
      });
      updated += result.count;
    }
    return NextResponse.json({ ok: true, updated });
  }

  const result = await prisma.step.updateMany({
    where: { section: "salah", poseKey, fiqh: fiqh as FiqhKey },
    data: { mediaId, published: Boolean(mediaId) },
  });
  return NextResponse.json({ ok: true, updated: result.count });
}
