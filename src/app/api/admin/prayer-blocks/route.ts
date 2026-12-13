import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { audit } from "@/lib/audit";
import { FIQH_KEYS, type FiqhKey } from "@/lib/prayerSequence";
import { blockAudio } from "@/lib/prayerRecitations";

type StepRow = {
  id: string;
  blockKey: string;
  titleUr: string;
  titleEn: string;
  arabic: string;
  poseKey: string;
  audioUrlAr: string;
  order: number;
  prayerKey: string | null;
};

function split(value: string) {
  return value.split(/[\s|,]+/).filter(Boolean);
}

function isFiqh(value: string): value is FiqhKey {
  return (FIQH_KEYS as string[]).includes(value);
}

// One card per recitation block: takbeer, Fatiha, ruku and so on. The prayer
// audio and Quran audio sections read this list.
export async function GET(req: Request) {
  if (!(await requirePermission("manageAudio"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const fiqh = url.searchParams.get("fiqh") || "hanafi";
  if (!isFiqh(fiqh)) return NextResponse.json({ error: "bad fiqh" }, { status: 400 });

  const steps = (await prisma.step.findMany({
    where: { section: "salah", fiqh },
    orderBy: { order: "asc" },
    select: {
      id: true,
      blockKey: true,
      titleUr: true,
      titleEn: true,
      arabic: true,
      poseKey: true,
      audioUrlAr: true,
      order: true,
      prayerKey: true,
    },
  })) as StepRow[];

  const groups = new Map<
    string,
    {
      blockKey: string;
      titleUr: string;
      titleEn: string;
      arabic: string;
      poseKey: string;
      steps: number;
      files: string[];
      defaultFiles: string[];
    }
  >();

  for (const step of steps) {
    if (!step.blockKey || step.blockKey === "unit" || step.blockKey === "niyyah") continue;
    const group = groups.get(step.blockKey) ?? {
      blockKey: step.blockKey,
      titleUr: step.titleUr,
      titleEn: step.titleEn,
      arabic: step.arabic,
      poseKey: step.poseKey,
      steps: 0,
      files: [],
      defaultFiles: blockAudio(step.blockKey),
    };
    group.steps += 1;
    const files = split(step.audioUrlAr);
    if (files.length && group.files.length === 0) group.files = files;
    groups.set(step.blockKey, group);
  }

  return NextResponse.json({ fiqh, blocks: Array.from(groups.values()) });
}

// Sets, adds or removes the recorded audio of one block in every rakat of the
// selected fiqh method.
export async function POST(req: Request) {
  const actor = await requirePermission("manageAudio");
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const fiqh = String(body.fiqh || "");
  const blockKey = String(body.blockKey || "");
  const action = String(body.action || "set");
  if (!isFiqh(fiqh) || !blockKey) return NextResponse.json({ error: "bad request" }, { status: 400 });

  const steps = await prisma.step.findMany({
    where: { section: "salah", fiqh, blockKey },
    select: { id: true, audioUrlAr: true },
  });
  if (!steps.length) return NextResponse.json({ error: "block not found" }, { status: 404 });

  const given = String(body.audioUrlAr || "").trim();
  if ((action === "set" || action === "append") && given && !/^(https?:\/\/|\/)/.test(given)) {
    return NextResponse.json({ error: "bad audio url" }, { status: 400 });
  }

  const values = new Map<string, string>();
  for (const step of steps) {
    const current = split(step.audioUrlAr);
    let next = step.audioUrlAr;
    if (action === "set") next = given;
    else if (action === "append") next = [...current, ...split(given)].join(" ");
    else if (action === "remove") next = current.filter((f) => f !== given).join(" ");
    else if (action === "reset") next = blockAudio(blockKey).join(" ");
    else return NextResponse.json({ error: "bad action" }, { status: 400 });
    values.set(step.id, next);
  }

  await prisma.$transaction(
    Array.from(values.entries()).map(([id, audioUrlAr]) =>
      prisma.step.update({ where: { id }, data: { audioUrlAr } }),
    ),
  );
  await audit(actor, "prayer_audio_changed", {
    detail: `${fiqh}:${blockKey}:${action}`,
  });

  return NextResponse.json({ ok: true, steps: steps.length });
}
