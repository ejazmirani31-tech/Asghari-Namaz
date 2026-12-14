import { NextResponse } from "next/server";
import { prisma, databaseUrl } from "@/lib/prisma";
import {
  configuredOwnerPassword,
  OWNER_EMAIL,
  OWNER_PASSWORD_CHANGED_KEY,
} from "@/lib/owner";
import { sessionKeySource, verifyPassword } from "@/lib/auth";

// Reports why a hosted login fails, as yes/no facts only.
// It never returns a password, a hash or a token.

// A fixed label, so the owner can tell which code the live site is running.
const BUILD = "auth-diagnose-2";

function fileName(url: string) {
  return url.replace(/^file:/, "").split(/[\\/]/).pop() ?? "";
}

export async function GET() {
  const configured = configuredOwnerPassword();
  const keySource = await sessionKeySource();
  const report: Record<string, unknown> = {
    build: BUILD,
    ownerEmail: OWNER_EMAIL,
    settings: {
      ownerPasswordSetInHost: Boolean(configured),
      ownerPasswordLength: configured?.length ?? 0,
      jwtSecretSet: Boolean(process.env.JWT_SECRET),
      // "owner-password" means one fixed session key for every server
      // instance. "temp-file" means a random key per instance: login would
      // not hold. Set JWT_SECRET on the host to fix that.
      sessionKeySource: keySource,
      databaseUrlSet: Boolean(process.env.DATABASE_URL),
      runningOnVercel: Boolean(process.env.VERCEL),
      nodeEnv: process.env.NODE_ENV ?? null,
    },
    database: null,
    error: null,
  };

  try {
    const dbFile = fileName(databaseUrl());
    const owner = await prisma.user.findUnique({ where: { email: OWNER_EMAIL } });
    const mark = await prisma.setting.findUnique({
      where: { key: OWNER_PASSWORD_CHANGED_KEY },
    });
    const userCount = await prisma.user.count();

    report.database = {
      file: dbFile,
      userCount,
      ownerFound: Boolean(owner),
      ownerRole: owner?.role ?? null,
      ownerStatus: owner?.status ?? null,
      // True means the stored hash accepts the owner password from the host
      // settings. False with a set password means the database is older.
      hashAcceptsHostPassword:
        owner && configured ? await verifyPassword(configured, owner.passwordHash) : null,
      passwordChangedInSettings: Boolean(mark?.value),
    };
  } catch (error) {
    report.error = String(error instanceof Error ? error.message : error).slice(0, 300);
  }

  return NextResponse.json(report, { headers: { "cache-control": "no-store" } });
}
