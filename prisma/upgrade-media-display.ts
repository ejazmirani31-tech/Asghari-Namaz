// Adds saved Fit/Crop display columns to the Media table of a bundled SQLite
// database (prisma/seed.db by default, or paths passed on the command line).
//
//   npx tsx prisma/upgrade-media-display.ts
//   npx tsx prisma/upgrade-media-display.ts prisma/seed.db prisma/dev.db
//
// Uses sql.js from mobile/node_modules so no server database is needed.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const require = createRequire(path.join(root, "mobile", "package.json"));
const initSqlJs = require("sql.js");

const COLUMNS: [string, string][] = [
  ["displayMode", "TEXT NOT NULL DEFAULT 'fit'"],
  ["zoom", "REAL NOT NULL DEFAULT 1"],
  ["offsetX", "REAL NOT NULL DEFAULT 0"],
  ["offsetY", "REAL NOT NULL DEFAULT 0"],
];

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
    const info = db.exec('PRAGMA table_info("Media")')[0];
    const existing = new Set<string>((info?.values ?? []).map((row: any[]) => String(row[1])));
    let added = 0;
    for (const [name, definition] of COLUMNS) {
      if (existing.has(name)) continue;
      db.run(`ALTER TABLE "Media" ADD COLUMN "${name}" ${definition}`);
      added++;
    }
    fs.writeFileSync(dbPath, Buffer.from(db.export()));
    db.close();
    console.log(`${path.relative(root, dbPath)}: columnsAdded=${added}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
