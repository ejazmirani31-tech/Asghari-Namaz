import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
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

let cachedKey: Uint8Array | null = null;

// A random key kept on the server. A public default string could be used to
// forge an admin cookie, so a live site without JWT_SECRET gets a key that
// nobody outside the server can read.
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
  if (cachedKey) return cachedKey;
  const configured = process.env.JWT_SECRET;
  if (configured) {
    cachedKey = new TextEncoder().encode(configured);
    return cachedKey;
  }
  if (process.env.NODE_ENV !== "production") {
    cachedKey = new TextEncoder().encode(DEV_SECRET);
    return cachedKey;
  }
  cachedKey = new TextEncoder().encode(serverSecret());
  return cachedKey;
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
