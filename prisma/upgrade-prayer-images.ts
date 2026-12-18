// Adds distinct prayer action pictures to a bundled SQLite database
// (prisma/seed.db by default, or paths passed on the command line), and links
// every Salah step to the correct picture for its prayer and action.
//
//   npx tsx prisma/upgrade-prayer-images.ts
//   npx tsx prisma/upgrade-prayer-images.ts prisma/seed.db prisma/dev.db
//
// Uses sql.js from mobile/node_modules so no server database is needed.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  PRAYER_POSE_IMAGES,
  stepPoseKeyFor,
} from "../src/lib/prayerPoseImages";
import { POSES } from "../src/lib/mediaPoses";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const require = createRequire(path.join(root, "mobile", "package.json"));
const initSqlJs = require("sql.js");

const FIQH_KEYS = ["hanafi", "ahle_hadith", "ahle_tashee"];
const labels = new Map(POSES.map((p) => [p.key, p.label]));

function rows(db: any, sql: string, params: any[] = []): any[] {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const out: any[] = [];
    while (stmt.step()) out.push(stmt.getAsObject());
    return out;
  } finally {
    stmt.free();
  }
}

async function main() {
  const args = process.argv.slice(2);
  const targets = args.length ? args : [path.join("prisma", "seed.db")];
  const SQL = await initSqlJs();

  for (const target of targets) {
    const dbPath = path.isAbsolute(target) ? target : path.join(root, target);
    if (!fs.existsSync(dbPath)) {
      console.log("missing database, skipped:", dbPath);
      continue;
    }
    const db = new SQL.Database(fs.readFileSync(dbPath));
    let mediaAdded = 0;
    let mediaUpdated = 0;
    let stepsUpdated = 0;
    const now = Date.now();

    for (const fiqh of FIQH_KEYS) {
      for (const [poseKey, image] of Object.entries(PRAYER_POSE_IMAGES)) {
        const existing = rows(
          db,
          'SELECT id, url FROM "Media" WHERE poseKey=? AND fiqh=? ORDER BY createdAt ASC LIMIT 1',
          [poseKey, fiqh],
        )[0];
        if (existing) {
          // Keep a picture that the admin already uploaded.
          if (!String(existing.url).startsWith("/api/files/") && existing.url !== image) {
            db.run('UPDATE "Media" SET url=?, altUr=? WHERE id=?', [
              image,
              labels.get(poseKey) || "",
              existing.id,
            ]);
            mediaUpdated++;
          }
        } else {
          db.run(
            'INSERT INTO "Media" ("id","url","kind","poseKey","fiqh","altUr","displayMode","zoom","offsetX","offsetY","createdAt") VALUES (?,?,?,?,?,?,?,?,?,?,?)',
            [
              `med_${fiqh}_${poseKey}`,
              image,
              "photo",
              poseKey,
              fiqh,
              labels.get(poseKey) || "",
              "fit",
              1,
              0,
              0,
              now,
            ],
          );
          mediaAdded++;
        }
      }
    }

    const mediaByPose = new Map<string, string>();
    for (const m of rows(db, 'SELECT id, poseKey, fiqh FROM "Media" ORDER BY createdAt ASC')) {
      const key = `${m.fiqh}:${m.poseKey}`;
      if (!mediaByPose.has(key)) mediaByPose.set(key, m.id);
    }

    const steps = rows(
      db,
      'SELECT id, prayerKey, fiqh, poseKey, blockKey, mediaId, published FROM "Step" WHERE section=?',
      ["salah"],
    );
    for (const s of steps) {
      const poseKey = stepPoseKeyFor(String(s.prayerKey), String(s.blockKey), String(s.poseKey));
      const mediaId = mediaByPose.get(`${s.fiqh}:${poseKey}`) ?? null;
      if (s.poseKey === poseKey && s.mediaId === mediaId && Number(s.published) === (mediaId ? 1 : 0)) continue;
      db.run(
        'UPDATE "Step" SET poseKey=?, mediaId=?, published=?, updatedAt=? WHERE id=?',
        [poseKey, mediaId, mediaId ? 1 : 0, now, s.id],
      );
      stepsUpdated++;
    }

    fs.writeFileSync(dbPath, Buffer.from(db.export()));
    db.close();
    console.log(
      `${path.relative(root, dbPath)}: mediaAdded=${mediaAdded} mediaUpdated=${mediaUpdated} stepsUpdated=${stepsUpdated}`,
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
