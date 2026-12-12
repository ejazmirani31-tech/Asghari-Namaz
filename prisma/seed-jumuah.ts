// Adds the complete Friday prayer together with the two khutbas.
//
// It is safe to run again: a khutba text that the Super Admin already changed
// is kept, only empty fields are filled. The Jumu'ah steps are rebuilt from
// src/lib/jumuahContent.ts, and their photos come from the media rows that the
// prayer already uses.
//
// Usage:
//   DATABASE_URL="file:./dev.db" npx tsx prisma/seed-jumuah.ts --apply
//   DATABASE_URL="file:./seed.db" npx tsx prisma/seed-jumuah.ts --apply

import { PrismaClient } from "@prisma/client";
import { KHUTBA_CONTENT } from "../src/lib/khutbaContent";
import { buildJumuahSteps } from "../src/lib/jumuahContent";
import { FIQH_KEYS, type FiqhKey } from "../src/lib/prayerSequence";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

async function seedKhutbas() {
  for (const content of KHUTBA_CONTENT) {
    const existing = await prisma.khutba.findFirst({ where: { slug: content.slug } });

    if (existing) {
      await prisma.khutba.update({
        where: { id: existing.id },
        data: {
          order: content.order,
          titleUr: existing.titleUr || content.titleUr,
          titleEn: existing.titleEn || content.titleEn,
          titleSk: existing.titleSk || content.titleSk,
          arabic: existing.arabic || content.arabic,
          textUr: existing.textUr || content.textUr,
          textEn: existing.textEn || content.textEn,
          textSk: existing.textSk || content.textSk,
          sourceRef: existing.sourceRef || content.sourceRef,
        },
      });
      console.log(`khutba ${content.slug}: kept saved text, filled empty fields`);
      continue;
    }

    // The old app had one empty khutba row. Reuse it for the first khutba.
    const legacy =
      content.slug === "first" ? await prisma.khutba.findFirst({ where: { slug: "" } }) : null;
    if (legacy) {
      await prisma.khutba.update({
        where: { id: legacy.id },
        data: {
          slug: content.slug,
          order: content.order,
          titleUr: legacy.titleUr || content.titleUr,
          titleEn: legacy.titleEn || content.titleEn,
          titleSk: legacy.titleSk || content.titleSk,
          arabic: legacy.arabic || content.arabic,
          textUr: legacy.textUr || content.textUr,
          textEn: legacy.textEn || content.textEn,
          textSk: legacy.textSk || content.textSk,
          sourceRef: legacy.sourceRef || content.sourceRef,
        },
      });
      console.log(`khutba ${content.slug}: moved the old row and filled it`);
      continue;
    }

    await prisma.khutba.create({
      data: {
        slug: content.slug,
        order: content.order,
        titleUr: content.titleUr,
        titleEn: content.titleEn,
        titleSk: content.titleSk,
        arabic: content.arabic,
        textUr: content.textUr,
        textEn: content.textEn,
        textSk: content.textSk,
        sourceRef: content.sourceRef,
        published: true,
      },
    });
    console.log(`khutba ${content.slug}: created`);
  }
}

// Every Jumu'ah step needs a picture, because the app hides a step without
// one. These four pictures ship with the app, so a missing row is filled here.
const STARTER_IMAGES: Record<string, { url: string; altUr: string }> = {
  jumuah_prep: { url: "/images/prayer/qiyam.jpg", altUr: "جمعہ کی تیاری" },
  jumuah_mosque: { url: "/images/prayer/qiyam.jpg", altUr: "مسجد" },
  jumuah_khutba_listen: { url: "/images/prayer/tashahhud.jpg", altUr: "خطبہ سننا" },
  jumuah_minbar: { url: "/images/prayer/qiyam.jpg", altUr: "منبر" },
};

async function ensureJumuahMedia() {
  for (const [poseKey, starter] of Object.entries(STARTER_IMAGES)) {
    const found = await prisma.media.findFirst({ where: { poseKey } });
    if (found) continue;
    await prisma.media.create({
      data: { url: starter.url, kind: "photo", poseKey, fiqh: "hanafi", altUr: starter.altUr },
    });
    console.log(`media ${poseKey}: created`);
  }
}

async function seedSteps() {
  const media = await prisma.media.findMany({
    where: { poseKey: { not: null } },
    select: { id: true, url: true, poseKey: true, fiqh: true },
  });
  if (!media.length) {
    throw new Error("No media rows. Run prisma/seed.ts first.");
  }
  const pick = (poseKey: string, fiqh: FiqhKey) =>
    media.find((m) => m.poseKey === poseKey && m.fiqh === fiqh) ??
    media.find((m) => m.poseKey === poseKey) ??
    null;

  const removed = await prisma.step.deleteMany({ where: { section: "jumuah" } });
  console.log(`removed old jumuah steps: ${removed.count}`);

  for (const fiqh of FIQH_KEYS) {
    let created = 0;
    for (const step of buildJumuahSteps(fiqh)) {
      const image = pick(step.poseKey, fiqh);
      await prisma.step.create({
        data: {
          section: "jumuah",
          fiqh,
          order: step.order,
          titleUr: step.titleUr,
          titleEn: step.titleEn,
          titleSk: step.titleSk,
          textUr: step.textUr,
          textEn: step.textEn,
          textSk: step.textSk,
          arabic: step.arabic,
          tag: step.tag,
          poseKey: step.poseKey,
          blockKey: step.blockKey,
          repetitions: step.repetitions,
          audioUrlAr: step.audioUrls.join(" "),
          mediaId: image?.id ?? null,
          imageUrl: image?.url ?? "",
          published: Boolean(image),
        },
      });
      created += 1;
    }
    console.log(`${fiqh}: ${created} jumuah steps`);
  }
}

async function main() {
  if (!apply) {
    console.log("Dry run. Add --apply to write the khutbas and steps.");
    return;
  }
  await seedKhutbas();
  await ensureJumuahMedia();
  await seedSteps();
  console.log("Jumu'ah content is ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
