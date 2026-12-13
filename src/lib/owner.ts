import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/prisma";

// The one account that owns the app. The configured host password can open it
// when the hosted database still holds an older hash.
export const OWNER_EMAIL = (process.env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com").toLowerCase();

// Set the first time the owner changes the password inside Settings. From then
// on the stored hash is the only door, so the host setting cannot put the old
// password back.
export const OWNER_PASSWORD_CHANGED_KEY = "superAdminPasswordChangedAt";

export function configuredOwnerPassword() {
  const value = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (!value || value.length < 8) return null;
  return value;
}

export function sameSecret(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function configuredOwnerPasswordMatches(
  user: { email: string; role: string } | null | undefined,
  password: string,
) {
  const configured = configuredOwnerPassword();
  if (!configured || !user) return false;
  if (user.email !== OWNER_EMAIL || user.role !== "SUPER_ADMIN") return false;
  return sameSecret(password, configured);
}

export async function ownerPasswordChangedInApp() {
  try {
    const row = await prisma.setting.findUnique({ where: { key: OWNER_PASSWORD_CHANGED_KEY } });
    return Boolean(row?.value);
  } catch {
    return false;
  }
}

export async function markOwnerPasswordChanged() {
  const value = new Date().toISOString();
  await prisma.setting.upsert({
    where: { key: OWNER_PASSWORD_CHANGED_KEY },
    create: { key: OWNER_PASSWORD_CHANGED_KEY, value },
    update: { value },
  });
}
