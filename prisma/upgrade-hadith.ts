// Adds the Hadith table and the verified starter hadiths to a bundled SQLite
// database (prisma/seed.db by default, or paths passed on the command line).
//
//   npx tsx prisma/upgrade-hadith.ts
//   npx tsx prisma/upgrade-hadith.ts prisma/seed.db prisma/dev.db
//
// Uses sql.js from mobile/node_modules so no server database is needed.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { HADITH_CONTENT } from "../src/lib/hadithContent";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const require = createRequire(path.join(root, "mobile", "package.json"));
const initSqlJs = require("sql.js");

const CREATE_SQL = `CREATE TABLE IF NOT EXISTS "Hadith" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "order" INTEGER NOT NULL DEFAULT 0,
  "arabic" TEXT NOT NULL,
  "textUr" TEXT NOT NULL,
  "textEn" TEXT NOT NULL DEFAULT '',
  "textSk" TEXT NOT NULL DEFAULT '',
  "reference" TEXT NOT NULL DEFAULT '',
  "grade" TEXT NOT NULL DEFAULT '',
  "approved" BOOLEAN NOT NULL DEFAULT false,
  "published" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
)`;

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
    const hasTable = Boolean(db.exec("SELECT name FROM sqlite_master WHERE type='table' AND name='Hadith'")[0]);
    db.run(CREATE_SQL);
    const count = Number(db.exec('SELECT COUNT(*) FROM "Hadith"')[0]?.values?.[0]?.[0] ?? 0);
    let inserted = 0;
    if (count === 0) {
      const now = Date.now();
      for (const h of HADITH_CONTENT) {
        db.run(
          'INSERT INTO "Hadith" ("id","order","arabic","textUr","textEn","textSk","reference","grade","approved","published","createdAt","updatedAt") VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
          [
            `hadith_seed_${String(h.order).padStart(2, "0")}`,
            h.order,
            h.arabic,
            h.textUr,
            h.textEn,
            h.textSk,
            h.reference,
            h.grade,
            1,
            1,
            now,
            now,
          ],
        );
        inserted++;
      }
    }
    fs.writeFileSync(dbPath, Buffer.from(db.export()));
    db.close();
    console.log(`${path.relative(root, dbPath)}: table=${hasTable ? "existing" : "created"} inserted=${inserted}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
