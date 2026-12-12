// Rebuilds the complete rakat-by-rakat prayer sequence for Hanafi,
// Ahl-e-Hadith and Ahl-e-Tashie. Existing photos and admin audio are kept.
//
//   npx tsx prisma/upgrade-salah.ts           (dry run, shows the plan)
//   npx tsx prisma/upgrade-salah.ts --apply   (writes the database)

import { PrismaClient } from "@prisma/client";
import {
  buildPrayerSteps,
  recitationKey,
  FIQH_KEYS,
  type FiqhKey,
} from "../src/lib/prayerSequence";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");
const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const UNITS: Record<string, { kind: string; count: number; note: string }[]> = {
  fajr: [
    { kind: "sunnat", count: 2, note: "" },
    { kind: "fard", count: 2, note: "" },
  ],
  zuhr: [
    { kind: "sunnat", count: 4, note: "" },
    { kind: "fard", count: 4, note: "" },
    { kind: "sunnat", count: 2, note: "" },
  ],
  asr: [{ kind: "fard", count: 4, note: "" }],
  maghrib: [
    { kind: "fard", count: 3, note: "" },
    { kind: "sunnat", count: 2, note: "" },
  ],
  isha: [
    { kind: "fard", count: 4, note: "" },
    { kind: "sunnat", count: 2, note: "" },
    { kind: "witr", count: 3, note: "" },
  ],
};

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

  const hanafiMedia = await prisma.media.findMany({ where: { fiqh: "hanafi" } });
  const hanafiByPose = new Map(hanafiMedia.map((m) => [m.poseKey ?? "", m.id]));

  for (const fiqh of FIQH_KEYS as FiqhKey[]) {
    const ownMedia = await prisma.media.findMany({ where: { fiqh } });
    const mediaByPose = new Map(ownMedia.map((m) => [m.poseKey ?? "", m.id]));

    for (const prayerKey of PRAYERS) {
      const existing = await prisma.step.findMany({
        where: { section: "salah", prayerKey, fiqh },
      });

      // Photos that the admin already chose for this fiqh stay with the pose.
      for (const s of existing) {
        if (s.mediaId && s.poseKey) mediaByPose.set(s.poseKey, s.mediaId);
      }

      // Recorded audio in the current steps, keyed by the Arabic recitation,
      // so an uploaded male recording survives the upgrade.
      const audioByRecitation = new Map<
        string,
        { audioUrl: string; audioUrlSk: string; audioUrlAr: string }
      >();
      for (const s of existing) {
        if (!s.audioUrl && !s.audioUrlSk && !s.audioUrlAr) continue;
        const key = recitationKey(s.arabic);
        if (key) {
          audioByRecitation.set(key, {
            audioUrl: s.audioUrl,
            audioUrlSk: s.audioUrlSk,
            audioUrlAr: s.audioUrlAr,
          });
        }
      }

      const built = buildPrayerSteps(prayerKey, fiqh);
      const withMedia = built.filter((s) => mediaByPose.has(s.poseKey) || hanafiByPose.has(s.poseKey)).length;
      const withAudio = built.filter((s) => s.audioUrls.length).length;

      console.log(
        `${fiqh} ${prayerKey}: ${existing.length} -> ${built.length} steps ` +
          `(${withMedia} with photo, ${withAudio} with audio, ${audioByRecitation.size} uploads kept)`,
      );

      if (!apply) continue;

      await prisma.$transaction(async (tx) => {
        await tx.step.deleteMany({ where: { section: "salah", prayerKey, fiqh } });
        for (const s of built) {
          const mediaId = mediaByPose.get(s.poseKey) ?? hanafiByPose.get(s.poseKey) ?? null;
          const audio = audioByRecitation.get(recitationKey(s.arabic));
          await tx.step.create({
            data: {
              section: "salah",
              prayerKey,
              fiqh,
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
              poseKey: s.poseKey,
              blockKey: s.blockKey,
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

    // The rakat structure of every method.
    if (apply) {
      const count = await prisma.unit.count({ where: { fiqh } });
      if (count === 0) {
        for (const prayerKey of PRAYERS) {
          let order = 1;
          for (const u of UNITS[prayerKey] ?? []) {
            await prisma.unit.create({
              data: { prayerKey, fiqh, kind: u.kind, count: u.count, note: u.note, order: order++ },
            });
          }
        }
      }
    }
  }

  console.log(apply ? "Database updated." : "Dry run only. Add --apply to write.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
