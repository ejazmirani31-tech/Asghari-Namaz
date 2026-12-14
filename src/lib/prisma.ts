import { PrismaClient } from "@prisma/client";
import { copyFileSync, existsSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// The serverless file system is read-only, so a bundled SQLite file cannot be
// opened in place. On Vercel we copy the data file to the writable temp folder
// and run SQLite from there.
export function databaseUrl() {
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  if (!process.env.VERCEL || !url.startsWith("file:")) return url;

  const target = join(tmpdir(), "asghari-namaz.db");
  const candidates = ["prisma/seed.db", "prisma/dev.db", "seed.db"].map((p) =>
    join(process.cwd(), p),
  );

  try {
    const source = candidates.find((p) => existsSync(p));
    if (!source) return url;
    // Copy again when the bundled file is newer, so schema changes reach the app.
    const stale = !existsSync(target) || statSync(source).mtimeMs > statSync(target).mtimeMs;
    if (stale) copyFileSync(source, target);
    return `file:${target}`;
  } catch {
    return url;
  }
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: databaseUrl(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
