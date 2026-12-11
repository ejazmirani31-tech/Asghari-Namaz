// Replaces the short prayer steps in the database with the complete
// rakat-by-rakat sequence. Existing photos and uploaded audio are kept.
//
//   npx tsx prisma/upgrade-salah.ts           (dry run, shows the plan)
//   npx tsx prisma/upgrade-salah.ts --apply   (writes the database)

import { PrismaClient } from "@prisma/client";
import { buildPrayerSteps, recitationKey } from "../src/lib/prayerSequence";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");
const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const FIQH = "hanafi";

function norm(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

async function main() {
  if (apply) {
    const rows = await prisma.step.findMany({ where: { section: "salah" } });
    const { writeFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const backup = join(tmpdir(), `salah-steps-${Date.now()}.json`);
    writeFileSync(backup, JSON.stringify(rows, null, 2));
    console.log("Backup of current steps:", backup);
  }

  const media = await prisma.media.findMany({ where: { fiqh: FIQH } });
  const mediaByPose = new Map(media.map((m) => [m.poseKey ?? "", m.id]));

  for (const prayerKey of PRAYERS) {
    const existing = await prisma.step.findMany({
      where: { section: "salah", prayerKey, fiqh: FIQH },
    });

    // Recorded audio in the current steps, keyed by the Arabic recitation,
    // so an uploaded male recording survives the upgrade.
    const audioByRecitation = new Map<
      string,
      { audioUrl: string; audioUrlSk: string; audioUrlAr: string }
    >();
    const audioByTitle = new Map<string, { audioUrl: string; audioUrlSk: string; audioUrlAr: string }>();
    for (const s of existing) {
      if (!s.audioUrl && !s.audioUrlSk && !s.audioUrlAr) continue;
      const audio = { audioUrl: s.audioUrl, audioUrlSk: s.audioUrlSk, audioUrlAr: s.audioUrlAr };
      const key = recitationKey(s.arabic);
      if (key) audioByRecitation.set(key, audio);
      audioByTitle.set(norm(s.titleUr), audio);
    }

    const built = buildPrayerSteps(prayerKey);
    const withMedia = built.filter((s) => mediaByPose.has(s.poseKey)).length;

    console.log(
      `${prayerKey}: ${existing.length} -> ${built.length} steps ` +
        `(${withMedia} with photo, ${audioByRecitation.size} recorded recitations kept)`,
    );

    if (!apply) continue;

    await prisma.$transaction(async (tx) => {
      await tx.step.deleteMany({ where: { section: "salah", prayerKey, fiqh: FIQH } });
      for (const s of built) {
        const mediaId = mediaByPose.get(s.poseKey) ?? null;
        const audio =
          audioByRecitation.get(recitationKey(s.arabic)) ?? audioByTitle.get(norm(s.titleUr)) ?? null;
        await tx.step.create({
          data: {
            section: "salah",
            prayerKey,
            fiqh: FIQH,
            order: s.order,
            titleUr: s.titleUr,
            titleEn: s.titleEn,
            titleSk: s.titleEn,
            textUr: s.textUr,
            textEn: s.textEn,
            textSk: s.textEn,
            arabic: s.arabic,
            tag: s.tag,
            repetitions: s.repetitions,
            mediaId,
            published: Boolean(mediaId),
            audioUrl: audio?.audioUrl ?? "",
            audioUrlSk: audio?.audioUrlSk ?? "",
            audioUrlAr: audio?.audioUrlAr || s.audioUrls.join(" "),
          },
        });
      }
    });
  }

  console.log(apply ? "Database updated." : "Dry run only. Add --apply to write.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
