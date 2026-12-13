// Creates the one designated Super Admin and closes older Super Admin rows.
//
// The password is never hardcoded. Set SUPER_ADMIN_PASSWORD (preferred) or
// ADMIN_PASSWORD in .env.local, then run:
//   DATABASE_URL="file:./dev.db" npx tsx prisma/provision-auth.ts --apply
//   DATABASE_URL="file:./seed.db" npx tsx prisma/provision-auth.ts --apply

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { existsSync, readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

const prisma = new PrismaClient();
const apply = process.argv.includes("--apply");
const SUPER_ADMIN_EMAIL = (process.env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com").toLowerCase();

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] !== undefined) continue;
    let value = raw.trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

function initialPassword() {
  const configured = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (configured && configured.length >= 8) return { password: configured, generated: false };
  const generated = randomBytes(18).toString("base64url");
  return { password: generated, generated: true };
}

async function main() {
  const existing = await prisma.user.findUnique({ where: { email: SUPER_ADMIN_EMAIL } });
  const others = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN", email: { not: SUPER_ADMIN_EMAIL } },
    select: { id: true, email: true },
  });

  console.log(`Super Admin email: ${SUPER_ADMIN_EMAIL}`);
  console.log(`Account: ${existing ? "exists" : "will be created"}`);
  console.log(`Other Super Admin rows: ${others.length}`);
  console.log(
    `Password source: ${process.env.SUPER_ADMIN_PASSWORD ? "SUPER_ADMIN_PASSWORD" : process.env.ADMIN_PASSWORD ? "ADMIN_PASSWORD" : "generated"}`,
  );

  if (!apply) {
    console.log("Dry run. Add --apply to write the changes.");
    return;
  }

  const { password, generated } = initialPassword();
  const passwordHash = await bcrypt.hash(password, 12);

  const superAdmin = await prisma.user.upsert({
    where: { email: SUPER_ADMIN_EMAIL },
    create: {
      email: SUPER_ADMIN_EMAIL,
      name: "Super Admin",
      passwordHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      permissions: "{}",
    },
    update: {
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      permissions: "{}",
      passwordHash,
      sessionVersion: { increment: 1 },
    },
  });

  // Only one account may hold unrestricted access. Old Super Admin accounts
  // are kept, but demoted and deactivated so an old password cannot be used.
  for (const old of others) {
    await prisma.user.update({
      where: { id: old.id },
      data: {
        role: "ADMIN",
        status: "DEACTIVATED",
        permissions: "{}",
        sessionVersion: { increment: 1 },
      },
    });
    console.log(`Closed older Super Admin: ${old.email}`);
  }

  // The stored hash now matches the configured password again, so the older
  // "password changed in Settings" mark must not block the login path.
  await prisma.setting.deleteMany({ where: { key: "superAdminPasswordChangedAt" } });

  await prisma.auditLog.create({
    data: {
      actorId: superAdmin.id,
      actorEmail: superAdmin.email,
      action: "super_admin_provisioned",
      targetId: superAdmin.id,
      targetEmail: superAdmin.email,
      detail: others.length ? `Closed ${others.length} older Super Admin account(s)` : "Initial Super Admin",
    },
  });

  console.log("Super Admin is ready. The password is the configured owner password.");
  if (generated) {
    console.log("No owner password was configured. One-time generated password:");
    console.log(password);
    console.log("Save it now. Change it after the first login.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
