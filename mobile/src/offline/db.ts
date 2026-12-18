// Offline SQLite database (sql.js / SQLite WASM). The bundled seed.db is copied
// into memory, and every change is saved back to IndexedDB, so data survives
// an application restart and works without any network.
import initSqlJs from "sql.js";
import { idbGet, idbSet } from "./idb";
import { parsePermissions, type PermissionKey } from "@/lib/roles";
import { HADITH_CONTENT } from "@/lib/hadithContent";
import { PRAYER_POSE_IMAGES, stepPoseKeyFor } from "@/lib/prayerPoseImages";
import { POSES } from "@/lib/mediaPoses";

let db: any = null;

export const COLS: Record<string, string[]> = {
  User: [
    "id", "email", "passwordHash", "name", "role", "status", "permissions",
    "sessionVersion", "createdAt", "updatedAt",
  ],
  Prayer: [
    "id", "key", "order", "nameUr", "nameEn", "nameSk", "rakats", "categoryUr",
    "categoryEn", "introUr", "introEn", "introSk", "createdAt", "updatedAt",
  ],
  Step: [
    "id", "section", "prayerKey", "fiqh", "order", "titleUr", "titleEn", "titleSk",
    "textUr", "textEn", "textSk", "arabic", "tag", "repetitions", "imageUrl",
    "poseKey", "blockKey", "audioUrl", "audioUrlSk", "audioUrlAr", "mediaId",
    "published", "createdAt", "updatedAt",
  ],
  Unit: [
    "id", "prayerKey", "fiqh", "kind", "count", "note", "order", "createdAt", "updatedAt",
  ],
  Media: [
    "id", "url", "kind", "poseKey", "fiqh", "altUr", "displayMode", "zoom",
    "offsetX", "offsetY", "createdAt",
  ],
  Dua: [
    "id", "order", "titleUr", "titleEn", "titleSk", "arabic", "translit", "bodyUr",
    "bodyEn", "bodySk", "audioUrl", "audioUrlAr", "category", "createdAt", "updatedAt",
  ],
  Azkar: [
    "id", "order", "titleUr", "titleEn", "titleSk", "arabic", "bodyUr", "bodyEn",
    "bodySk", "count", "audioUrl", "audioUrlAr", "category", "createdAt", "updatedAt",
  ],
  Tasbeeh: [
    "id", "order", "nameUr", "nameEn", "nameSk", "arabic", "target", "audioUrl",
    "audioUrlAr", "createdAt", "updatedAt",
  ],
  Khutba: [
    "id", "slug", "order", "titleUr", "titleEn", "titleSk", "textUr", "textEn",
    "textSk", "arabic", "sourceRef", "audioUrl", "audioUrlUr", "audioUrlSk",
    "imageUrl", "published", "createdAt", "updatedAt",
  ],
  Hadith: [
    "id", "order", "arabic", "textUr", "textEn", "textSk", "reference", "grade",
    "approved", "published", "createdAt", "updatedAt",
  ],
  Setting: ["key", "value"],
  StoredFile: ["id", "name", "mime", "kind", "size", "data", "createdAt"],
  AuditLog: [
    "id", "actorId", "actorEmail", "action", "targetId", "targetEmail", "detail", "createdAt",
  ],
  PasswordReset: ["id", "userId", "tokenHash", "expiresAt", "usedAt", "createdAt"],
};

const HADITH_TABLE_SQL = `CREATE TABLE IF NOT EXISTS "Hadith" (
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

// An installed app keeps its old database in IndexedDB. Add the Hadith table
// and the starter hadiths once, so an update works without clearing app data.
function ensureHadithTable(): boolean {
  const exists = one<any>("SELECT name FROM sqlite_master WHERE type='table' AND name='Hadith'");
  if (exists) return false;
  run(HADITH_TABLE_SQL);
  for (const h of HADITH_CONTENT) {
    insertRow("Hadith", {
      order: h.order,
      arabic: h.arabic,
      textUr: h.textUr,
      textEn: h.textEn,
      textSk: h.textSk,
      reference: h.reference,
      grade: h.grade,
      approved: true,
      published: true,
    });
  }
  return true;
}

// Installed apps keep their old Media table. Add the saved Fit/Crop display
// columns once, so an update works without clearing app data.
function ensureMediaDisplayColumns(): boolean {
  const existing = new Set(all<any>('PRAGMA table_info("Media")').map((row) => row.name));
  if (!existing.size) return false;
  let changed = false;
  const columns: [string, string][] = [
    ["displayMode", "TEXT NOT NULL DEFAULT 'fit'"],
    ["zoom", "REAL NOT NULL DEFAULT 1"],
    ["offsetX", "REAL NOT NULL DEFAULT 0"],
    ["offsetY", "REAL NOT NULL DEFAULT 0"],
  ];
  for (const [name, definition] of columns) {
    if (existing.has(name)) continue;
    run(`ALTER TABLE "Media" ADD COLUMN "${name}" ${definition}`);
    changed = true;
  }
  return changed;
}

const PRAYER_FIQHS = ["hanafi", "ahle_hadith", "ahle_tashee"];
const POSE_LABELS = new Map(POSES.map((p) => [p.key, p.label]));

// Installed apps keep their old prayer image links. Add the prayer action
// pictures once and link every Salah step to the correct picture for its
// prayer and action. A picture uploaded by the admin (/api/files/) is kept.
function ensurePrayerImages(): boolean {
  const stepTable = one<any>("SELECT name FROM sqlite_master WHERE type='table' AND name='Step'");
  const mediaTable = one<any>("SELECT name FROM sqlite_master WHERE type='table' AND name='Media'");
  if (!stepTable || !mediaTable) return false;
  let changed = false;

  for (const fiqh of PRAYER_FIQHS) {
    for (const [poseKey, image] of Object.entries(PRAYER_POSE_IMAGES)) {
      const existing = one<any>(
        'SELECT id, url FROM "Media" WHERE poseKey=? AND fiqh=? ORDER BY createdAt ASC LIMIT 1',
        [poseKey, fiqh],
      );
      if (existing) {
        if (!String(existing.url).startsWith("/api/files/") && existing.url !== image) {
          run('UPDATE "Media" SET url=?, altUr=? WHERE id=?', [
            image,
            POSE_LABELS.get(poseKey) || "",
            existing.id,
          ]);
          changed = true;
        }
      } else {
        insertRow("Media", {
          url: image,
          kind: "photo",
          poseKey,
          fiqh,
          altUr: POSE_LABELS.get(poseKey) || "",
          displayMode: "fit",
          zoom: 1,
          offsetX: 0,
          offsetY: 0,
        });
        changed = true;
      }
    }
  }

  const mediaByPose = new Map<string, string>();
  for (const m of all<any>('SELECT id, poseKey, fiqh FROM "Media" ORDER BY createdAt ASC')) {
    const key = `${m.fiqh}:${m.poseKey}`;
    if (!mediaByPose.has(key)) mediaByPose.set(key, m.id);
  }

  const steps = all<any>(
    'SELECT id, prayerKey, fiqh, poseKey, blockKey, mediaId, published FROM "Step" WHERE section=?',
    ["salah"],
  );
  for (const s of steps) {
    const poseKey = stepPoseKeyFor(String(s.prayerKey || ""), String(s.blockKey || ""), String(s.poseKey || ""));
    const mediaId = mediaByPose.get(`${s.fiqh}:${poseKey}`) ?? null;
    if (s.poseKey === poseKey && s.mediaId === mediaId && Boolean(s.published) === Boolean(mediaId)) continue;
    run('UPDATE "Step" SET poseKey=?, mediaId=?, published=?, updatedAt=? WHERE id=?', [
      poseKey,
      mediaId,
      mediaId ? 1 : 0,
      Date.now(),
      s.id,
    ]);
    changed = true;
  }
  return changed;
}

export async function initDb(): Promise<void> {
  if (db) return;
  const SQL = await initSqlJs({ locateFile: (file: string) => `/${file}` });
  const saved = await idbGet<ArrayBuffer>("kv", "db-main");
  if (saved) {
    db = new SQL.Database(new Uint8Array(saved));
    const hadith = ensureHadithTable();
    const display = ensureMediaDisplayColumns();
    const prayerImages = ensurePrayerImages();
    if (hadith || display || prayerImages) await persist();
    return;
  }
  const response = await fetch("/offline/seed.db", { cache: "no-store" });
  if (!response.ok) throw new Error("offline database missing");
  db = new SQL.Database(new Uint8Array(await response.arrayBuffer()));
  ensureHadithTable();
  ensureMediaDisplayColumns();
  ensurePrayerImages();
  await persist();
}

export function all<T = any>(sql: string, params: any[] = []): T[] {
  const statement = db.prepare(sql);
  try {
    statement.bind(params);
    const rows: T[] = [];
    while (statement.step()) rows.push(statement.getAsObject() as T);
    return rows;
  } finally {
    statement.free();
  }
}

export function one<T = any>(sql: string, params: any[] = []): T | null {
  const rows = all<T>(sql, params);
  return rows.length ? rows[0] : null;
}

export function run(sql: string, params: any[] = []): void {
  db.run(sql, params);
}

export async function persist(): Promise<void> {
  if (!db) return;
  const data: Uint8Array = db.export();
  await idbSet(
    "kv",
    "db-main",
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
  );
}

let counter = 0;
export function newId(): string {
  counter = (counter + 1) % 1296;
  return (
    "c" +
    Date.now().toString(36) +
    counter.toString(36).padStart(2, "0") +
    Math.random().toString(36).slice(2, 10)
  );
}

const BOOL_COLS = new Set(["published", "approved"]);
const DATE_COLS = new Set(["createdAt", "updatedAt", "expiresAt", "usedAt"]);

function dbValue(column: string, value: any) {
  if (BOOL_COLS.has(column)) return value ? 1 : 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Uint8Array) return value;
  if (value && typeof value === "object") return JSON.stringify(value);
  return value;
}

export function normalizeRow(table: string, row: any): any {
  if (!row) return row;
  const columns = COLS[table] ?? [];
  const out: any = { ...row };
  for (const column of columns) {
    if (BOOL_COLS.has(column)) out[column] = Boolean(row[column]);
    if (DATE_COLS.has(column) && row[column] != null) {
      const value = row[column];
      if (typeof value === "number") out[column] = new Date(value).toISOString();
      else if (typeof value === "string" && /^\d{4}-\d{2}-\d{2} /.test(value)) {
        out[column] = new Date(value.replace(" ", "T") + "Z").toISOString();
      }
    }
  }
  return out;
}

export function insertRow(table: string, data: Record<string, any>): string {
  const columns = COLS[table];
  const row: Record<string, any> = {};
  for (const key of Object.keys(data)) {
    if (!columns.includes(key) || data[key] === undefined) continue;
    row[key] = data[key];
  }
  if (columns.includes("id") && !row.id) row.id = newId();
  if (columns.includes("createdAt") && row.createdAt === undefined) row.createdAt = Date.now();
  if (columns.includes("updatedAt") && row.updatedAt === undefined) row.updatedAt = Date.now();
  const keys = Object.keys(row);
  run(
    `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(",")}) VALUES (${keys
      .map(() => "?")
      .join(",")})`,
    keys.map((k) => dbValue(k, row[k])),
  );
  return row.id;
}

export function updateRow(table: string, id: string, data: Record<string, any>, idColumn = "id"): void {
  const columns = COLS[table];
  const sets: string[] = [];
  const params: any[] = [];
  for (const key of Object.keys(data)) {
    if (!columns.includes(key) || key === idColumn || key === "createdAt") continue;
    if (data[key] === undefined) continue;
    sets.push(`"${key}"=?`);
    params.push(dbValue(key, data[key]));
  }
  if (columns.includes("updatedAt")) {
    sets.push(`"updatedAt"=?`);
    params.push(Date.now());
  }
  if (!sets.length) return;
  run(`UPDATE "${table}" SET ${sets.join(",")} WHERE "${idColumn}"=?`, [...params, id]);
}

export function deleteRow(table: string, id: string): void {
  run(`DELETE FROM "${table}" WHERE id=?`, [id]);
}

// ---- Sessions -------------------------------------------------------------

const SESSION_KEY = "asghari_native_session_v1";

export type SessionUser = {
  id: string;
  email: string;
  role: string;
  name: string | null;
  status: string;
  permissions: PermissionKey[];
  sessionVersion: number;
};

function findUserById(id: string): any | null {
  return one<any>(
    'SELECT id, email, name, role, status, permissions, sessionVersion, passwordHash FROM "User" WHERE id=?',
    [id],
  );
}

export function readSession(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { userId?: string; version?: number; role?: string };
    if (!saved.userId) return null;
    const user = findUserById(saved.userId);
    if (!user) return null;
    if (user.status !== "ACTIVE") return null;
    if (user.sessionVersion !== saved.version) return null;
    if (user.role !== saved.role) return null;
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name ?? null,
      status: user.status,
      permissions: parsePermissions(user.permissions),
      sessionVersion: user.sessionVersion,
    };
  } catch {
    return null;
  }
}

export function writeSession(user: { id: string; role: string; sessionVersion: number }) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ userId: user.id, version: user.sessionVersion, role: user.role }),
  );
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export function requireUser(): SessionUser | null {
  return readSession();
}

export function requireAdmin(): SessionUser | null {
  const session = readSession();
  if (!session) return null;
  if (session.role !== "SUPER_ADMIN" && session.role !== "ADMIN") return null;
  return session;
}

export function requireSuperAdmin(): SessionUser | null {
  const session = readSession();
  if (!session || session.role !== "SUPER_ADMIN") return null;
  return session;
}

export function requirePermission(permission: PermissionKey): SessionUser | null {
  const session = readSession();
  if (!session) return null;
  if (session.role === "SUPER_ADMIN") return session;
  if (session.role !== "ADMIN") return null;
  if (!session.permissions.includes(permission)) return null;
  return session;
}

export function requireAnyPermission(permissions: PermissionKey[]): SessionUser | null {
  const session = readSession();
  if (!session) return null;
  if (session.role === "SUPER_ADMIN") return session;
  if (session.role !== "ADMIN") return null;
  if (!permissions.some((p) => session.permissions.includes(p))) return null;
  return session;
}

export function audit(
  actor: { id?: string | null; email?: string | null } | null,
  action: string,
  options: { targetId?: string | null; targetEmail?: string | null; detail?: string } = {},
) {
  try {
    insertRow("AuditLog", {
      actorId: actor?.id ?? null,
      actorEmail: actor?.email ?? "",
      action,
      targetId: options.targetId ?? null,
      targetEmail: options.targetEmail ?? "",
      detail: options.detail ?? "",
    });
  } catch {
    // The audit table must never break the action itself.
  }
}
