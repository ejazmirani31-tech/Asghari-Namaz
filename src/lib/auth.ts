import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  parsePermissions,
  type PermissionKey,
  type Role,
  type AccountStatus,
} from "@/lib/roles";

export const COOKIE_NAME = "asghari_session";

// Used only for local development. It must never sign a live session.
const DEV_SECRET = "dev-secret-change-me-please-32chars-min";
const KEY_FILE = join(tmpdir(), "asghari-session.key");

export type SessionUser = {
  id: string;
  email: string;
  role: string;
  name?: string | null;
  status: AccountStatus | string;
  permissions: PermissionKey[];
  sessionVersion: number;
};

type TokenUser = Pick<SessionUser, "id" | "email" | "role" | "name"> & { sessionVersion: number };

// Only a key that cannot change is cached. A key derived from the owner
// password hash is rebuilt on every call: when the password changes, the hash
// changes, and one warm server instance must not keep signing with the old key
// while the other instances use the new one. That mismatch sent signed-in
// admins back to the login page.
let configuredKey: Uint8Array | null = null;
let devKey: Uint8Array | null = null;

export type SessionKeySource =
  | "JWT_SECRET"
  | "owner-password"
  | "database"
  | "dev"
  | "temp-file";

// The live host runs more than one server instance, and each one has its own
// temp folder. A random key in that folder cannot check a cookie signed by
// another instance, so the login looks successful and the admin page then sends
// the owner back to the login page. When JWT_SECRET is not set, derive one
// fixed key from the owner password the host already holds.
function hostDerivedSecret() {
  const seed = [process.env.SUPER_ADMIN_PASSWORD, process.env.ADMIN_PASSWORD].find(
    (value) => Boolean(value) && String(value).length >= 8,
  );
  if (!seed) return null;
  return createHash("sha256").update(`asghari-session-key|${seed}`).digest("hex");
}

// Every instance starts from the same bundled data file, so the owner's stored
// password hash is the same on every instance and is not public. It makes one
// fixed session key even when the host has no password or JWT_SECRET setting.
// When the owner changes the password, old sessions end. That is correct.
async function databaseDerivedSecret() {
  try {
    const owner = await prisma.user.findFirst({
      where: { role: "SUPER_ADMIN" },
      orderBy: { createdAt: "asc" },
      select: { passwordHash: true },
    });
    if (!owner?.passwordHash) return null;
    return createHmac("sha256", owner.passwordHash).update("asghari-session-key").digest("hex");
  } catch {
    return null;
  }
}

export async function sessionKeySource(): Promise<SessionKeySource> {
  if (process.env.JWT_SECRET) return "JWT_SECRET";
  if (process.env.NODE_ENV !== "production") return "dev";
  if (hostDerivedSecret()) return "owner-password";
  if (await databaseDerivedSecret()) return "database";
  return "temp-file";
}

// Last resort: a random key kept on this server only. A public default string
// could be used to forge an admin cookie, so nobody outside the server can read
// this one. It only holds for one instance.
function serverSecret() {
  try {
    if (existsSync(KEY_FILE)) {
      const saved = readFileSync(KEY_FILE, "utf8").trim();
      if (saved.length >= 32) return saved;
    }
    const value = randomBytes(32).toString("hex");
    writeFileSync(KEY_FILE, value, { mode: 0o600 });
    return value;
  } catch {
    // A read-only temp folder must not break the session check.
    return randomBytes(32).toString("hex");
  }
}

export async function signingKey() {
  const configured = process.env.JWT_SECRET;
  if (configured) {
    configuredKey ??= new TextEncoder().encode(configured);
    return configuredKey;
  }
  if (process.env.NODE_ENV !== "production") {
    devKey ??= new TextEncoder().encode(DEV_SECRET);
    return devKey;
  }
  // One fixed key for every instance, so a session survives the next request.
  // This value may change with the password, so it is never cached.
  const stable = hostDerivedSecret() ?? (await databaseDerivedSecret());
  return new TextEncoder().encode(stable ?? serverSecret());
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createToken(user: TokenUser) {
  return new SignJWT({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name ?? null,
    sessionVersion: user.sessionVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(await signingKey());
}

export async function verifyToken(token: string): Promise<TokenUser | null> {
  try {
    const { payload } = await jwtVerify(token, await signingKey());
    return {
      id: String(payload.id),
      email: String(payload.email),
      role: String(payload.role),
      name: payload.name ? String(payload.name) : null,
      sessionVersion: Number(payload.sessionVersion ?? 0),
    };
  } catch {
    return null;
  }
}

// The token says who signed in. The database decides whether that account is
// still active, still has the same role and still has the same session version.
// A deactivated or changed account is blocked on the next request.
export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const payload = await verifyToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      permissions: true,
      sessionVersion: true,
    },
  });
  if (!user) return null;
  if (user.status !== "ACTIVE") return null;
  if (user.sessionVersion !== payload.sessionVersion) return null;
  if (user.role !== payload.role) {
    // The role changed after this token was signed. Require a fresh login so
    // the old privilege cannot continue.
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    status: user.status,
    permissions: parsePermissions(user.permissions),
    sessionVersion: user.sessionVersion,
  };
}

export async function requireUser() {
  return getSession();
}

export async function requireAdmin() {
  const session = await getSession();
  if (!session) return null;
  if (session.role !== "SUPER_ADMIN" && session.role !== "ADMIN") return null;
  return session;
}

export async function requireSuperAdmin() {
  const session = await getSession();
  if (!session || session.role !== "SUPER_ADMIN") return null;
  return session;
}

export async function requirePermission(permission: PermissionKey) {
  const session = await getSession();
  if (!session) return null;
  if (session.role === "SUPER_ADMIN") return session;
  if (session.role !== "ADMIN") return null;
  if (!session.permissions.includes(permission)) return null;
  return session;
}

export async function requireAnyPermission(permissions: PermissionKey[]) {
  const session = await getSession();
  if (!session) return null;
  if (session.role === "SUPER_ADMIN") return session;
  if (session.role !== "ADMIN") return null;
  if (!permissions.some((p) => session.permissions.includes(p))) return null;
  return session;
}

export function sessionRole(user: SessionUser | null): Role | null {
  return (user?.role as Role) ?? null;
}
