import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth";
import { FIQH_KEYS, type FiqhKey } from "@/lib/prayerSequence";

type StepRow = {
  id: string;
  fiqh: string;
  blockKey: string;
  titleUr: string;
  titleSk: string;
  textUr: string;
  textSk: string;
  order: number;
};

const FIELDS = ["titleUr", "titleSk", "textUr", "textSk"] as const;
type Field = (typeof FIELDS)[number];

function pickFields(body: Record<string, unknown>) {
  const out: Partial<Record<Field, string>> = {};
  for (const key of FIELDS) {
    if (body[key] !== undefined) out[key] = String(body[key]);
  }
  return out;
}

// One list for the translation editor: prayer phrases by fiqh and block, the
// Wudu and Jumu'ah steps,duas, azkar and the two khutbas.
export async function GET() {
  if (!(await requirePermission("manageTranslations"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const [salah, wudu, jumuah, duas, azkar, khutbas] = await Promise.all([
    prisma.step.findMany({
      where: { section: "salah" },
      orderBy: [{ fiqh: "asc" }, { order: "asc" }],
      select: { id: true, fiqh: true, blockKey: true, titleUr: true, titleSk: true, textUr: true, textSk: true, order: true },
    }),
    prisma.step.findMany({
      where: { section: "wudu" },
      orderBy: { order: "asc" },
      select: { id: true, fiqh: true, blockKey: true, titleUr: true, titleSk: true, textUr: true, textSk: true, order: true },
    }),
    prisma.step.findMany({
      where: { section: "jumuah" },
      orderBy: [{ fiqh: "asc" }, { order: "asc" }],
      select: { id: true, fiqh: true, blockKey: true, titleUr: true, titleSk: true, textUr: true, textSk: true, order: true },
    }),
    prisma.dua.findMany({
      orderBy: { order: "asc" },
      select: { id: true, titleUr: true, titleSk: true, bodyUr: true, bodySk: true },
    }),
    prisma.azkar.findMany({
      orderBy: { order: "asc" },
      select: { id: true, titleUr: true, titleSk: true, bodyUr: true, bodySk: true },
    }),
    prisma.khutba.findMany({
      orderBy: { order: "asc" },
      select: { id: true, titleUr: true, titleSk: true, textUr: true, textSk: true },
    }),
  ]);

  const blocks = new Map<
    string,
    { id: string; fiqh: string; blockKey: string; titleUr: string; titleSk: string; textUr: string; textSk: string; count: number }
  >();
  for (const step of salah as StepRow[]) {
    if (!step.blockKey || step.blockKey === "unit") continue;
    const key = `${step.fiqh}:${step.blockKey}`;
    const row = blocks.get(key) ?? {
      id: key,
      fiqh: step.fiqh,
      blockKey: step.blockKey,
      titleUr: step.titleUr,
      titleSk: step.titleSk,
      textUr: step.textUr,
      textSk: step.textSk,
      count: 0,
    };
    row.count += 1;
    blocks.set(key, row);
  }

  const stepList = (rows: StepRow[]) =>
    rows.map((s) => ({
      id: s.id,
      fiqh: s.fiqh,
      order: s.order,
      titleUr: s.titleUr,
      titleSk: s.titleSk,
      textUr: s.textUr,
      textSk: s.textSk,
    }));

  return NextResponse.json({
    blocks: Array.from(blocks.values()),
    wudu: stepList(wudu as StepRow[]),
    jumuah: stepList(jumuah as StepRow[]),
    duas: duas.map((d) => ({ id: d.id, titleUr: d.titleUr, titleSk: d.titleSk, textUr: d.bodyUr, textSk: d.bodySk })),
    azkar: azkar.map((a) => ({ id: a.id, titleUr: a.titleUr, titleSk: a.titleSk, textUr: a.bodyUr, textSk: a.bodySk })),
    khutbas: khutbas.map((k) => ({ id: k.id, titleUr: k.titleUr, titleSk: k.titleSk, textUr: k.textUr, textSk: k.textSk })),
  });
}

// Saves the Urdu and Saraiki text. A prayer block changes in every rakat of
// that fiqh at once, so the same phrase does not differ between rakats.
export async function POST(req: Request) {
  if (!(await requirePermission("manageTranslations"))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json();
  const kind = String(body.kind || "");
  const fields = pickFields(body);
  if (!Object.keys(fields).length) return NextResponse.json({ error: "nothing to update" }, { status: 400 });

  if (kind === "block") {
    const fiqh = String(body.fiqh || "");
    const blockKey = String(body.blockKey || "");
    if (!(FIQH_KEYS as string[]).includes(fiqh) || !blockKey) {
      return NextResponse.json({ error: "bad block" }, { status: 400 });
    }
    const result = await prisma.step.updateMany({
      where: { section: "salah", fiqh: fiqh as FiqhKey, blockKey },
      data: fields,
    });
    return NextResponse.json({ ok: true, updated: result.count });
  }

  const id = String(body.id || "");
  if (!id) return NextResponse.json({ error: "bad id" }, { status: 400 });

  if (kind === "step") {
    await prisma.step.update({ where: { id }, data: fields });
    return NextResponse.json({ ok: true });
  }
  if (kind === "dua") {
    await prisma.dua.update({
      where: { id },
      data: { titleUr: fields.titleUr, titleSk: fields.titleSk, bodyUr: fields.textUr, bodySk: fields.textSk },
    });
    return NextResponse.json({ ok: true });
  }
  if (kind === "azkar") {
    await prisma.azkar.update({
      where: { id },
      data: { titleUr: fields.titleUr, titleSk: fields.titleSk, bodyUr: fields.textUr, bodySk: fields.textSk },
    });
    return NextResponse.json({ ok: true });
  }
  if (kind === "khutba") {
    await prisma.khutba.update({
      where: { id },
      data: { titleUr: fields.titleUr, titleSk: fields.titleSk, textUr: fields.textUr, textSk: fields.textSk },
    });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "bad kind" }, { status: 400 });
}
