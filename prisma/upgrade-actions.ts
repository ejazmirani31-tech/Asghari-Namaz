// Gives every prayer action its own image row for each fiqh method, links the
// Wudu steps to their pictures, and adds one starter learner account.
//
// Safe to run again: existing rows and admin photos are kept.
//
// Usage:
//   DATABASE_URL="file:./dev.db" npx tsx prisma/upgrade-actions.ts --apply
//   DATABASE_URL="file:./seed.db" npx tsx prisma/upgrade-actions.ts --apply

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { FIQH_KEYS } from "../src/lib/prayerSequence";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");

type StepRow = {
  id: string;
  fiqh: string;
  poseKey: string;
  media: { id: string; url: string; fiqh: string; altUr: string } | null;
};

// Copies the shared picture row for one fiqh, so replacing one method's image
// cannot change the same action in another method.
async function isolateSection(section: "salah" | "jumuah") {
  let created = 0;
  for (const fiqh of FIQH_KEYS) {
    const steps = (await prisma.step.findMany({
      where: { section, fiqh, poseKey: { not: "" } },
      select: {
        id: true,
        fiqh: true,
        poseKey: true,
        media: { select: { id: true, url: true, fiqh: true, altUr: true } },
      },
    })) as StepRow[];

    // One action can appear in many rakats. Work on one pose at a time.
    const poses = new Map<string, StepRow[]>();
    for (const step of steps) {
      const list = poses.get(step.poseKey) ?? [];
      list.push(step);
      poses.set(step.poseKey, list);
    }

    for (const [poseKey, list] of poses) {
      const media = list.find((s) => s.media)?.media;
      if (!media) continue;
      let target = media;
      if (media.fiqh !== fiqh) {
        const existing = await prisma.media.findFirst({
          where: { poseKey, fiqh, url: media.url },
        });
        target =
          existing ??
          (await prisma.media.create({
            data: { url: media.url, kind: "photo", poseKey, fiqh, altUr: media.altUr },
          }));
        if (!existing) created += 1;
      }
      const ids = list.map((s) => s.id);
      await prisma.step.updateMany({
        where: { id: { in: ids } },
        data: { mediaId: target.id, published: true },
      });
    }
  }
  console.log(`${section}: created ${created} per-fiqh image rows`);
}

async function fixWudu() {
  const steps = await prisma.step.findMany({
    where: { section: "wudu" },
    select: {
      id: true,
      media: { select: { id: true, poseKey: true, url: true, altUr: true, fiqh: true } },
    },
  });
  let fixed = 0;
  for (const step of steps) {
    if (!step.media) continue;
    const poseKey = step.media.poseKey || `wudu_step`;
    await prisma.step.update({
      where: { id: step.id },
      data: {
        mediaId: step.media.id,
        poseKey,
        published: true,
      },
    });
    fixed += 1;
  }
  console.log(`wudu: linked ${fixed} steps to their own pictures`);
}

async function ensureLearner() {
  const email = (process.env.LEARNER_EMAIL || "user@asgharinamaz.local").toLowerCase();
  const password = process.env.LEARNER_PASSWORD || "UserNamaz!2026";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`learner ${email} exists`);
    return;
  }
  await prisma.user.create({
    data: {
      email,
      name: "Learner",
      role: "USER",
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log(`learner ${email} created`);
}

async function main() {
  if (!apply) {
    console.log("Dry run. Add --apply to write the changes.");
    return;
  }
  await isolateSection("salah");
  await isolateSection("jumuah");
  await fixWudu();
  await ensureLearner();
  console.log("Actions are ready.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
