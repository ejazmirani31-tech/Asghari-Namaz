import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/auth";
import { FIQH_KEYS, type FiqhKey } from "@/lib/prayerSequence";
import { POSES } from "@/lib/mediaPoses";

type ImageInfo = { mediaId: string; url: string; altUr: string; count: number };

function emptyByFiqh() {
  const out: Record<string, ImageInfo | null> = {};
  for (const fiqh of FIQH_KEYS) out[fiqh] = null;
  return out;
}

// One row per prayer action, with the picture that each method uses now and
// how many steps use it. The image admin section reads this list.
export async function GET() {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const steps = await prisma.step.findMany({
    where: { section: "salah" },
    select: {
      fiqh: true,
      poseKey: true,
      media: { select: { id: true, url: true, altUr: true } },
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

  return NextResponse.json({ poses });
}

// Uses one picture for every step of a prayer action in one method (or in all
// methods). The user app reads the same steps, so it shows the new photo at
// the next page load.
export async function POST(req: Request) {
  if (!(await requireSuperAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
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

  const where = {
    section: "salah",
    poseKey,
    ...(fiqh === "all" ? {} : { fiqh: fiqh as FiqhKey }),
  };
  const result = await prisma.step.updateMany({
    where,
    data: { mediaId, published: Boolean(mediaId) },
  });
  return NextResponse.json({ ok: true, updated: result.count });
}
