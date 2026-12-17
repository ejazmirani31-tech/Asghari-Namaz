// Copies the existing app's media and data snapshot into the mobile web root.
// The files stay in their original folders (repo root public/ and prisma/), so
// the same content is used by the web app and the Android app.
import { cpSync, existsSync, mkdirSync, copyFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const mobile = join(here, "..");
const repo = join(mobile, "..");
const pub = join(mobile, "public");

for (const dir of ["audio", "images", "uploads"]) {
  const src = join(repo, "public", dir);
  const dst = join(pub, dir);
  if (!existsSync(src)) {
    console.warn("missing source folder:", src);
    continue;
  }
  rmSync(dst, { recursive: true, force: true });
  cpSync(src, dst, { recursive: true });
  console.log("copied", dir);
}

mkdirSync(join(pub, "offline"), { recursive: true });
const db = join(repo, "prisma", "seed.db");
if (!existsSync(db)) throw new Error("missing prisma/seed.db");
copyFileSync(db, join(pub, "offline", "seed.db"));
console.log("copied offline/seed.db");

const sqlDist = join(mobile, "node_modules", "sql.js", "dist");
for (const name of ["sql-wasm.wasm", "sql-wasm-browser.wasm"]) {
  const wasm = join(sqlDist, name);
  if (!existsSync(wasm)) throw new Error(`sql.js is not installed (missing ${name})`);
  copyFileSync(wasm, join(pub, name));
  console.log("copied", name);
}

const icon = join(repo, "src", "app", "icon.svg");
if (existsSync(icon)) copyFileSync(icon, join(pub, "icon.svg"));
