// Replaces English text in the Saraiki fields of prisma/seed.db with real
// Saraiki translations. Arabic and Urdu fields are not touched.
//
//   npx tsx prisma/upgrade-saraiki.ts
//
// Uses sql.js from mobile/node_modules so no server database is needed.

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import {
  SARAIKI_BLOCKS,
  SARAIKI_WUDU,
  SARAIKI_PRAYERS,
  SARAIKI_DUAS,
  SARAIKI_AZKAR,
  SARAIKI_TASBEEH,
  saraikiUnitTitle,
  saraikiUnitText,
} from "../src/lib/saraikiContent";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const require = createRequire(path.join(root, "mobile", "package.json"));
const initSqlJs = require("sql.js");
const dbPath = path.join(root, "prisma", "seed.db");

async function main() {
  const SQL = await initSqlJs();
  const db = new SQL.Database(fs.readFileSync(dbPath));
  const stats: Record<string, number> = {};
  const bump = (key: string, n = 1) => (stats[key] = (stats[key] || 0) + n);

  const all = (sql: string) => {
    const res = db.exec(sql)[0];
    if (!res) return [] as Record<string, any>[];
    return res.values.map((v: any[]) => Object.fromEntries(res.columns.map((c: string, i: number) => [c, v[i]])));
  };

  // Salah and Jumuah steps. Jumuah already has Saraiki and its blockKey/text
  // are not part of SARAIKI_BLOCKS, so only update rows we have a map for.
  for (const row of all("SELECT id, section, blockKey, titleUr, titleSk, textUr, textSk FROM Step")) {
    let titleSk: string | undefined;
    let textSk: string | undefined;
    if (row.section === "salah") {
      if (row.blockKey === "unit") {
        const m = String(row.titleUr).match(/^(\S+)\s+(\d+)\s+رکعات شروع/);
        if (m) {
          titleSk = saraikiUnitTitle(m[1], Number(m[2]));
          textSk = saraikiUnitText(m[1], Number(m[2]));
        }
      } else {
        const block = SARAIKI_BLOCKS[row.blockKey];
        if (block) {
          titleSk = block.title;
          textSk = block.text;
        }
      }
    }
    if (titleSk && textSk && (row.titleSk !== titleSk || row.textSk !== textSk)) {
      db.run("UPDATE Step SET titleSk = ?, textSk = ? WHERE id = ?", [titleSk, textSk, row.id]);
      bump(row.section === "wudu" ? "step_wudu" : "step_salah");
    }
  }

  // Wudu steps (11 rows, one per order).
  for (const row of all("SELECT id, \"order\" AS ord, titleSk, textSk FROM Step WHERE section = 'wudu'")) {
    const sk = SARAIKI_WUDU[Number(row.ord) - 1];
    if (sk && (row.titleSk !== sk.title || row.textSk !== sk.text)) {
      db.run("UPDATE Step SET titleSk = ?, textSk = ? WHERE id = ?", [sk.title, sk.text, row.id]);
      bump("wudu");
    }
  }

  for (const row of all("SELECT key, nameSk, introSk FROM Prayer")) {
    const sk = SARAIKI_PRAYERS[row.key];
    if (sk && (row.nameSk !== sk.name || row.introSk !== sk.intro)) {
      db.run("UPDATE Prayer SET nameSk = ?, introSk = ? WHERE key = ?", [sk.name, sk.intro, row.key]);
      bump("prayer");
    }
  }

  for (const row of all("SELECT id, titleEn, titleSk, bodySk FROM Dua")) {
    const sk = SARAIKI_DUAS[row.titleEn];
    if (sk && (row.titleSk !== sk.title || row.bodySk !== sk.body)) {
      db.run("UPDATE Dua SET titleSk = ?, bodySk = ? WHERE id = ?", [sk.title, sk.body, row.id]);
      bump("dua");
    }
  }

  for (const row of all("SELECT id, titleEn, titleSk, bodySk FROM Azkar")) {
    const sk = SARAIKI_AZKAR[row.titleEn];
    if (sk && (row.titleSk !== sk.title || row.bodySk !== sk.body)) {
      db.run("UPDATE Azkar SET titleSk = ?, bodySk = ? WHERE id = ?", [sk.title, sk.body, row.id]);
      bump("azkar");
    }
  }

  for (const row of all("SELECT id, nameEn, nameSk FROM Tasbeeh")) {
    const name = SARAIKI_TASBEEH[row.nameEn];
    if (name && row.nameSk !== name) {
      db.run("UPDATE Tasbeeh SET nameSk = ? WHERE id = ?", [name, row.id]);
      bump("tasbeeh");
    }
  }

  fs.writeFileSync(dbPath, Buffer.from(db.export()));
  console.log("Updated prisma/seed.db:", stats);

  // Verify no Latin letters remain in any Saraiki field of the content tables.
  const checks: [string, string][] = [
    ["Step titleSk", "SELECT COUNT(*) FROM Step WHERE titleSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Step textSk", "SELECT COUNT(*) FROM Step WHERE textSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Dua titleSk", "SELECT COUNT(*) FROM Dua WHERE titleSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Dua bodySk", "SELECT COUNT(*) FROM Dua WHERE bodySk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Azkar titleSk", "SELECT COUNT(*) FROM Azkar WHERE titleSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Azkar bodySk", "SELECT COUNT(*) FROM Azkar WHERE bodySk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Tasbeeh nameSk", "SELECT COUNT(*) FROM Tasbeeh WHERE nameSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Prayer nameSk", "SELECT COUNT(*) FROM Prayer WHERE nameSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Prayer introSk", "SELECT COUNT(*) FROM Prayer WHERE introSk GLOB '*[A-Za-z][A-Za-z]*'"],
    ["Khutba titleSk/textSk", "SELECT COUNT(*) FROM Khutba WHERE titleSk GLOB '*[A-Za-z][A-Za-z]*' OR textSk GLOB '*[A-Za-z][A-Za-z]*'"],
  ];
  for (const [label, sql] of checks) {
    console.log(label, "English rows:", db.exec(sql)[0].values[0][0]);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
