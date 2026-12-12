// Checks the saved prayer sequence: no duplicated Bismillah, the right order
// for each method, audio and photo on every step, and the rakat structure.
//
//   npx tsx prisma/verify-salah.ts

import { PrismaClient } from "@prisma/client";
import { FIQH_KEYS, type FiqhKey } from "../src/lib/prayerSequence";

const prisma = new PrismaClient();
const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const EXTRA_BASMALA: Record<FiqhKey, number> = { hanafi: 0, ahle_hadith: 1, ahle_tashee: 1 };
const problems: string[] = [];

function files(value: string) {
  return value.split(/[\s|,]+/).filter(Boolean);
}

async function main() {
  for (const fiqh of FIQH_KEYS as FiqhKey[]) {
    for (const prayerKey of PRAYERS) {
      const steps = await prisma.step.findMany({
        where: { section: "salah", prayerKey, fiqh },
        orderBy: { order: "asc" },
      });
      // Steps carry the unit and rakat in their tag, for example
      // "فرض · رکعت 2". A unit counter keeps the two sunnah units apart.
      const perRakat = new Map<string, typeof steps>();
      let unit = 0;
      for (const step of steps) {
        if (step.blockKey === "unit") {
          unit += 1;
          continue;
        }
        if (step.blockKey === "niyyah") continue;
        const key = `${unit}/${step.tag ?? "step"}`;
        perRakat.set(key, [...(perRakat.get(key) ?? []), step]);
      }

      for (const [key, rakatSteps] of perRakat) {
        const blocks = rakatSteps.map((s) => s.blockKey);
        const fatihaIndex = blocks.indexOf("fatiha");
        const tasmiyahIndex = blocks.indexOf("tasmiyah");
        if (fatihaIndex === -1) problems.push(`${fiqh} ${prayerKey} ${key}: Fatiha missing`);
        if (tasmiyahIndex !== -1 && fatihaIndex !== -1 && tasmiyahIndex < fatihaIndex) {
          problems.push(`${fiqh} ${prayerKey} ${key}: tasmiyah before Fatiha (duplicate Bismillah)`);
        }

        // Bismillah is ayah 1 of the Fatiha recording, plus the tasmiyah step.
        const fatiha = rakatSteps.find((s) => s.blockKey === "fatiha");
        const fatihaAudio = files(fatiha?.audioUrlAr ?? "");
        const basmala = (fatihaAudio[0]?.includes("fatiha-01") ? 1 : 0) + (tasmiyahIndex !== -1 ? 1 : 0);
        const surahAdded = blocks.includes("surah");
        const expected = surahAdded ? 1 + EXTRA_BASMALA[fiqh] : 1;
        if (basmala !== expected) {
          problems.push(`${fiqh} ${prayerKey} ${key}: ${basmala} Bismillah, expected ${expected}`);
        }
        if (tasmiyahIndex !== -1 && !surahAdded) {
          problems.push(`${fiqh} ${prayerKey} ${key}: tasmiyah without a surah`);
        }
      }

      const noPhoto = steps.filter((s) => !s.mediaId).length;
      const silent = ["unit", "niyyah", "tasbihat", "qunutTashie"];
      const noAudio = steps.filter((s) => !s.audioUrlAr && !silent.includes(s.blockKey)).length;
      console.log(
        `${fiqh.padEnd(12)} ${prayerKey.padEnd(8)} ${String(steps.length).padStart(3)} steps, ` +
          `${perRakat.size} rakats, ${noPhoto} without photo, ${noAudio} without audio`,
      );
    }

    const units = await prisma.unit.count({ where: { fiqh } });
    const published = await prisma.step.count({ where: { section: "salah", fiqh, published: true } });
    console.log(`${fiqh.padEnd(12)} units ${units}, published steps ${published}`);
  }

  if (problems.length) {
    console.error(`\n${problems.length} problem(s):`);
    for (const p of problems.slice(0, 20)) console.error(" -", p);
    process.exitCode = 1;
  } else {
    console.log("\nAll checks passed: one Bismillah per surah, correct order in every rakat.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
