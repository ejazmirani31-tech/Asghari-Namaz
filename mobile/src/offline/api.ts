// Offline replacement for the Next.js API routes. The existing pages still call
// fetch("/api/..."); this module answers those calls from the local SQLite
// database, so the same frontend works without a server or internet.
import bcrypt from "bcryptjs";
import {
  all,
  audit,
  clearSession,
  deleteRow,
  insertRow,
  newId,
  normalizeRow,
  one,
  persist,
  readSession,
  requireAdmin,
  requireAnyPermission,
  requirePermission,
  requireSuperAdmin,
  requireUser,
  run,
  updateRow,
  writeSession,
  type SessionUser,
} from "./db";
import { idbDel, idbGet, idbSet } from "./idb";
import { forgetOfflineFile } from "./files";
import {
  PERMISSION_KEYS,
  parsePermissions,
  serializePermissions,
  type PermissionKey,
} from "@/lib/roles";
import {
  filterAzkarFields,
  filterDuaFields,
  filterKhutbaFields,
  filterTasbeehFields,
} from "@/lib/adminFilters";
import { pickKhutbaFields } from "@/lib/khutbaFields";
import { POSES } from "@/lib/mediaPoses";
import { FIQH_KEYS, type FiqhKey } from "@/lib/prayerSequence";
import { blockAudio } from "@/lib/prayerRecitations";
import { normalizeImageDisplay } from "@/lib/mediaDisplay";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function err(status: number, error: string) {
  return json({ error }, status);
}

// ---- Helpers --------------------------------------------------------------

function withMedia(step: any) {
  if (!step) return step;
  const media = step.mediaId
    ? one<any>('SELECT * FROM "Media" WHERE id=?', [step.mediaId])
    : null;
  const out = normalizeRow("Step", step);
  out.media = media ? normalizeRow("Media", media) : null;
  return out;
}

function stepsWhere(params: URLSearchParams, publicOnly: boolean) {
  const where: string[] = [];
  const values: any[] = [];
  const section = params.get("section");
  const prayerKey = params.get("prayerKey");
  const fiqh = params.get("fiqh");
  if (section) {
    where.push("section=?");
    values.push(section);
  }
  if (prayerKey) {
    where.push("prayerKey=?");
    values.push(prayerKey);
  }
  if (fiqh) {
    where.push("fiqh=?");
    values.push(fiqh);
  }
  if (publicOnly) {
    where.push("published=1");
    where.push("mediaId IS NOT NULL");
  }
  return { clause: where.length ? `WHERE ${where.join(" AND ")}` : "", values };
}

const SETTINGS_DEFAULTS: Record<string, string> = {
  appName: "اصغری نماز",
  supportEmail: "ejazmirani31@gmail.com",
  allowRegistration: "true",
};

function readSettings() {
  const out = { ...SETTINGS_DEFAULTS };
  const rows = all<any>('SELECT key, value FROM "Setting"');
  for (const row of rows) out[row.key] = row.value;
  return out;
}

function writeSetting(key: string, value: string) {
  const existing = one<any>('SELECT key FROM "Setting" WHERE key=?', [key]);
  if (existing) run('UPDATE "Setting" SET value=? WHERE key=?', [value, key]);
  else insertRow("Setting", { key, value });
}

function actorSession(): SessionUser | null {
  return readSession();
}

function filterEmpty(data: Record<string, unknown> | null) {
  if (!data) return false;
  const keys = Object.keys(data).filter((k) => data[k] !== undefined);
  return keys.length > 0;
}

function pickBody(body: any, allowed: string[]) {
  const out: Record<string, any> = {};
  if (!body || typeof body !== "object") return out;
  for (const key of allowed) if (body[key] !== undefined) out[key] = body[key];
  return out;
}

// ---- Files ----------------------------------------------------------------

const AUDIO_EXT = [".mp3", ".wav", ".m4a", ".ogg", ".oga", ".webm", ".aac", ".mp4"];
const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
const MAX_AUDIO_BYTES = 40 * 1024 * 1024;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MIME_BY_EXT: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".oga": "audio/ogg",
  ".webm": "audio/webm",
  ".aac": "audio/aac",
  ".mp4": "audio/mp4",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

function extensionOf(name: string) {
  const dot = name.lastIndexOf(".");
  return dot >= 0 ? name.slice(dot).toLowerCase() : "";
}

async function storeFile(data: ArrayBuffer, name: string, mime: string, kind: "image" | "audio") {
  const id = newId();
  await idbSet("files", id, { name, mime, size: data.byteLength, data });
  insertRow("StoredFile", {
    id,
    name,
    mime,
    kind,
    size: data.byteLength,
    data: new Uint8Array(0),
  });
  return { url: `/api/files/${id}`, name, id };
}

async function saveAudioFile(file: File) {
  const ext = extensionOf(file.name);
  if (!AUDIO_EXT.includes(ext)) return { error: "audio only (mp3 or wav)", status: 400 } as const;
  if (file.size > MAX_AUDIO_BYTES) return { error: "file is too large", status: 400 } as const;
  const base =
    file.name
      .slice(0, file.name.length - ext.length)
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 60) || "audio";
  const name = `${Date.now()}-${base}${ext}`;
  const data = await file.arrayBuffer();
  return storeFile(data, name, MIME_BY_EXT[ext] ?? "audio/mpeg", "audio");
}

// Pictures are resized in the browser the same way the server does it, so the
// stored image stays small and is always WebP (except GIF, kept as is). The
// whole picture and its aspect ratio are kept, because Fit is the default.
async function prepareImage(file: File): Promise<{ data: ArrayBuffer; mime: string; ext: string } | null> {
  const ext = extensionOf(file.name);
  if (!IMAGE_EXT.includes(ext)) return null;
  if (file.size > MAX_IMAGE_BYTES) return null;
  const original = async () => ({
    data: await file.arrayBuffer(),
    mime: file.type || MIME_BY_EXT[ext] || "image/jpeg",
    ext,
  });
  if (ext === ".gif") return original();
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / bitmap.width, 1600 / bitmap.height);
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original();
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.82));
    if (!blob) return original();
    return { data: await blob.arrayBuffer(), mime: "image/webp", ext: ".webp" };
  } catch {
    return original();
  }
}

function mediaDisplayFromForm(form: FormData | null, fallback?: any) {
  const base = normalizeImageDisplay(fallback);
  if (!form) return base;
  const hasAny =
    form.has("displayMode") || form.has("zoom") || form.has("offsetX") || form.has("offsetY");
  if (!hasAny) return base;
  return normalizeImageDisplay(
    {
      displayMode: form.has("displayMode") ? form.get("displayMode") : base.displayMode,
      zoom: form.has("zoom") ? form.get("zoom") : base.zoom,
      offsetX: form.has("offsetX") ? form.get("offsetX") : base.offsetX,
      offsetY: form.has("offsetY") ? form.get("offsetY") : base.offsetY,
    },
    base,
  );
}

async function saveImageFile(file: File, poseKey: string) {
  const prepared = await prepareImage(file);
  if (!prepared) return { error: "image only", status: 400 } as const;
  const safePose = poseKey.replace(/[^a-zA-Z0-9_-]/g, "_") || "photo";
  const name = `${Date.now()}-${safePose}${prepared.ext}`;
  return storeFile(prepared.data, name, prepared.mime, "image");
}

async function serveFile(id: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) return err(400, "bad id");
  const stored = await idbGet<{ name: string; mime: string; data: ArrayBuffer }>("files", id);
  if (!stored) return err(404, "not found");
  return new Response(stored.data, {
    status: 200,
    headers: {
      "content-type": stored.mime || "application/octet-stream",
      "content-length": String(stored.data.byteLength),
      "cache-control": "public, max-age=31536000, immutable",
    },
  });
}

const FILE_URL_PREFIX = "/api/files/";

function fileIdOfUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(FILE_URL_PREFIX)) return null;
  const id = url.slice(FILE_URL_PREFIX.length).split(/[?#]/)[0];
  return /^[a-zA-Z0-9_-]+$/.test(id) ? id : null;
}

// One uploaded file can be shared by several rows (for example a prayer
// picture used by all three methods), so check every content table before
// removing it.
function isFileReferenced(url: string) {
  const queries: [string, string[]][] = [
    ['"Media"', ['url']],
    ['"Step"', ['imageUrl', 'audioUrl', 'audioUrlSk', 'audioUrlAr']],
    ['"Khutba"', ['imageUrl', 'audioUrl', 'audioUrlUr', 'audioUrlSk']],
    ['"Dua"', ['audioUrl', 'audioUrlAr']],
    ['"Azkar"', ['audioUrl', 'audioUrlAr']],
    ['"Tasbeeh"', ['audioUrl', 'audioUrlAr']],
  ];
  for (const [table, columns] of queries) {
    const where = columns.map((column) => `instr("${column}", ?) > 0`).join(' OR ');
    const found = one<any>(`SELECT 1 AS n FROM ${table} WHERE ${where} LIMIT 1`, columns.map(() => url));
    if (found) return true;
  }
  return false;
}

async function removeStoredFile(url: string | null | undefined) {
  const id = fileIdOfUrl(url);
  if (!id) return;
  const canonical = `${FILE_URL_PREFIX}${id}`;
  if (isFileReferenced(canonical)) return;
  run('DELETE FROM "StoredFile" WHERE id=?', [id]);
  await idbDel("files", id);
  forgetOfflineFile(id);
}

// ---- Auth -----------------------------------------------------------------

async function login(body: any) {
  const { email, password, mode } = body || {};
  const door = mode === "user" ? "user" : "admin";
  if (!email || !password) return err(400, "missing");
  const normalized = String(email).trim().toLowerCase();
  const user = one<any>('SELECT * FROM "User" WHERE email=?', [normalized]);
  if (!user) return err(401, "invalid");
  let ok = false;
  try {
    ok = await bcrypt.compare(String(password), user.passwordHash);
  } catch {
    ok = false;
  }
  if (!ok) return err(401, "invalid");
  if (user.status !== "ACTIVE") return err(403, "deactivated");
  if (door === "admin" && user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
    return err(403, "not admin");
  }
  if (door === "user" && user.role !== "USER") return err(403, "not user");
  writeSession({ id: user.id, role: user.role, sessionVersion: user.sessionVersion });
  if (user.role !== "USER") {
    audit(user, "admin_login", { targetId: user.id, targetEmail: user.email });
    await persist();
  }
  return json({ ok: true, role: user.role, name: user.name ?? null, email: user.email });
}

async function register(body: any) {
  if (readSettings().allowRegistration !== "true") return err(403, "registration closed");
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");
  if (name.length < 2) return err(400, "bad name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(400, "bad email");
  if (password.length < 8) return err(400, "weak password");
  const exists = one<any>('SELECT id FROM "User" WHERE email=?', [email]);
  if (exists) return err(409, "email exists");
  const passwordHash = await bcrypt.hash(password, 12);
  const id = insertRow("User", {
    email,
    name,
    passwordHash,
    role: "USER",
    status: "ACTIVE",
    permissions: "{}",
    sessionVersion: 0,
  });
  writeSession({ id, role: "USER", sessionVersion: 0 });
  audit({ id, email }, "register", { targetId: id, targetEmail: email });
  await persist();
  return json({ ok: true, role: "USER", email, name });
}

async function changePassword(body: any) {
  const actor = requireSuperAdmin();
  if (!actor) return err(401, "unauthorized");
  const current = String(body?.currentPassword || "");
  const next = String(body?.newPassword || "");
  if (!current || !next) return err(400, "missing");
  if (next.length < 8) return err(400, "short");
  // bcrypt ignores bytes after 72.
  if (new TextEncoder().encode(next).length > 72) return err(400, "long");
  if (next === current) return err(400, "same");
  const user = one<any>('SELECT * FROM "User" WHERE id=?', [actor.id]);
  if (!user) return err(404, "not found");
  if (user.role !== "SUPER_ADMIN") return err(403, "forbidden");
  const ok = await bcrypt.compare(current, user.passwordHash);
  if (!ok) return err(401, "wrong current");
  const passwordHash = await bcrypt.hash(next, 12);
  run('UPDATE "User" SET passwordHash=?, sessionVersion=sessionVersion+1, updatedAt=? WHERE id=?', [
    passwordHash,
    Date.now(),
    user.id,
  ]);
  writeSetting("superAdminPasswordChangedAt", new Date().toISOString());
  audit(actor, "owner_password_changed", {
    targetId: user.id,
    targetEmail: user.email,
    detail: "Changed from the Settings page",
  });
  const updated = one<any>('SELECT sessionVersion FROM "User" WHERE id=?', [user.id]);
  writeSession({ id: user.id, role: user.role, sessionVersion: updated.sessionVersion });
  await persist();
  return json({ ok: true });
}

// ---- Learning (signed-in users) ------------------------------------------

function learningApi(method: string, pathname: string, params: URLSearchParams): Response | null {
  if (method !== "GET") return null;
  if (!requireUser()) return err(401, "unauthorized");

  if (pathname === "/api/prayers") {
    const rows = all<any>('SELECT * FROM "Prayer" ORDER BY "order" ASC');
    return json(rows.map((r) => normalizeRow("Prayer", r)));
  }
  const prayerMatch = pathname.match(/^\/api\/prayers\/([^/]+)$/);
  if (prayerMatch) {
    const row = one<any>('SELECT * FROM "Prayer" WHERE key=?', [decodeURIComponent(prayerMatch[1])]);
    if (!row) return err(404, "not found");
    return json(normalizeRow("Prayer", row));
  }
  if (pathname === "/api/steps") {
    const { clause, values } = stepsWhere(params, true);
    const rows = all<any>(`SELECT * FROM "Step" ${clause} ORDER BY "order" ASC`, values);
    return json(rows.map(withMedia));
  }
  if (pathname === "/api/wudu") {
    const fiqh = params.get("fiqh") || "hanafi";
    let rows = all<any>(
      'SELECT * FROM "Step" WHERE section=? AND fiqh=? AND published=1 AND mediaId IS NOT NULL ORDER BY "order" ASC',
      ["wudu", fiqh],
    );
    if (!rows.length && fiqh !== "hanafi") {
      rows = all<any>(
        'SELECT * FROM "Step" WHERE section=? AND fiqh=? AND published=1 AND mediaId IS NOT NULL ORDER BY "order" ASC',
        ["wudu", "hanafi"],
      );
    }
    return json(rows.map(withMedia));
  }
  if (pathname === "/api/units") {
    const where: string[] = [];
    const values: any[] = [];
    const prayerKey = params.get("prayerKey");
    const fiqh = params.get("fiqh") || "hanafi";
    where.push("fiqh=?");
    values.push(fiqh);
    if (prayerKey) {
      where.push("prayerKey=?");
      values.push(prayerKey);
    }
    const rows = all<any>(
      `SELECT * FROM "Unit" WHERE ${where.join(" AND ")} ORDER BY "order" ASC`,
      values,
    );
    return json(rows.map((r) => normalizeRow("Unit", r)));
  }
  if (pathname === "/api/duas") {
    return json(
      all<any>('SELECT * FROM "Dua" ORDER BY "order" ASC').map((r) => normalizeRow("Dua", r)),
    );
  }
  if (pathname === "/api/azkar") {
    return json(
      all<any>('SELECT * FROM "Azkar" ORDER BY "order" ASC').map((r) => normalizeRow("Azkar", r)),
    );
  }
  if (pathname === "/api/tasbeeh") {
    return json(
      all<any>('SELECT * FROM "Tasbeeh" ORDER BY "order" ASC').map((r) =>
        normalizeRow("Tasbeeh", r),
      ),
    );
  }
  if (pathname === "/api/khutba") {
    return json(
      all<any>('SELECT * FROM "Khutba" ORDER BY "order" ASC, createdAt ASC').map((r) =>
        normalizeRow("Khutba", r),
      ),
    );
  }
  return null;
}

// ---- Admin: users, admins, permissions, settings, audit -------------------

function publicUser(row: any) {
  const out = normalizeRow("User", row);
  delete out.passwordHash;
  return out;
}

function publicAdmin(row: any) {
  return {
    id: row.id,
    email: row.email,
    name: row.name ?? null,
    role: row.role,
    status: row.status,
    permissions: parsePermissions(row.permissions),
    createdAt: normalizeRow("User", row).createdAt,
  };
}

async function adminUsers(method: string, pathname: string, body: any) {
  const list = pathname === "/api/admin/users";
  if (list && method === "GET") {
    const actor = requirePermission("manageUsers");
    if (!actor) return err(401, "unauthorized");
    const rows = all<any>('SELECT * FROM "User" ORDER BY createdAt DESC');
    return json(rows.map(publicUser));
  }
  if (list && method === "POST") {
    const actor = requirePermission("manageUsers");
    if (!actor) return err(401, "unauthorized");
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim();
    const password = String(body?.password || "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(400, "bad email");
    if (password.length < 8) return err(400, "weak password");
    if (one<any>('SELECT id FROM "User" WHERE email=?', [email])) return err(409, "email exists");
    const id = insertRow("User", {
      email,
      name: name || null,
      passwordHash: await bcrypt.hash(password, 12),
      role: "USER",
      status: "ACTIVE",
      permissions: "{}",
      sessionVersion: 0,
    });
    const created = one<any>('SELECT * FROM "User" WHERE id=?', [id]);
    audit(actor, "user_created", { targetId: id, targetEmail: email });
    await persist();
    return json(publicUser(created));
  }
  const idMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (idMatch) {
    const id = decodeURIComponent(idMatch[1]);
    if (method === "PUT") {
      const actor = requirePermission("manageUsers");
      if (!actor) return err(401, "unauthorized");
      const target = one<any>('SELECT * FROM "User" WHERE id=?', [id]);
      if (!target) return err(404, "not found");
      if (target.role === "SUPER_ADMIN") return err(403, "super admin is protected");
      if (target.role === "ADMIN" && actor.role !== "SUPER_ADMIN") {
        return err(403, "admin account is protected");
      }
      const data: Record<string, any> = {};
      let bumpSession = false;
      const changed: string[] = [];
      if ("name" in body) {
        data.name = String(body.name || "").trim() || null;
        changed.push("name");
      }
      const password = String(body?.password || "");
      if (password) {
        if (password.length < 8) return err(400, "weak password");
        data.passwordHash = await bcrypt.hash(password, 12);
        bumpSession = true;
        changed.push("password");
      }
      if ("status" in body) {
        const status = String(body.status || "");
        if (status !== "ACTIVE" && status !== "DEACTIVATED") return err(400, "bad status");
        if (target.id === actor.id) return err(400, "cannot change your own status");
        data.status = status;
        bumpSession = true;
        changed.push(`status:${status}`);
      }
      if ("role" in body || "permissions" in body) {
        if (actor.role !== "SUPER_ADMIN") return err(403, "only super admin can change roles");
        if ("role" in body) {
          const role = String(body.role || "");
          if (role !== "USER" && role !== "ADMIN") return err(400, "bad role");
          data.role = role;
          bumpSession = true;
          changed.push(`role:${role}`);
          if (role === "USER") data.permissions = "{}";
        }
        if ("permissions" in body) {
          const nextRole = data.role ?? target.role;
          if (nextRole !== "ADMIN") return err(400, "not an admin");
          data.permissions = serializePermissions(body.permissions);
          changed.push("permissions");
        }
      }
      updateRow("User", id, data);
      if (bumpSession) {
        run('UPDATE "User" SET sessionVersion=sessionVersion+1 WHERE id=?', [id]);
      }
      const updated = one<any>('SELECT * FROM "User" WHERE id=?', [id]);
      if (target.role === "ADMIN" || updated.role === "ADMIN") {
        audit(actor, "admin_updated", {
          targetId: id,
          targetEmail: target.email,
          detail: changed.join(", "),
        });
      } else {
        audit(actor, "user_updated", {
          targetId: id,
          targetEmail: target.email,
          detail: changed.join(", "),
        });
      }
      await persist();
      return json(publicUser(updated));
    }
    if (method === "DELETE") {
      const actor = requirePermission("manageUsers");
      if (!actor) return err(401, "unauthorized");
      if (id === actor.id) return err(400, "cannot delete yourself");
      const target = one<any>('SELECT * FROM "User" WHERE id=?', [id]);
      if (!target) return err(404, "not found");
      if (target.role !== "USER") return err(400, "admin account is protected");
      deleteRow("User", id);
      audit(actor, "user_deleted", { targetId: id, targetEmail: target.email });
      await persist();
      return json({ ok: true });
    }
  }
  const resetMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/reset-link$/);
  if (resetMatch && method === "POST") {
    const actor = requirePermission("manageUsers");
    if (!actor) return err(401, "unauthorized");
    // A reset link is delivered by email, so it needs the online server.
    return err(503, "offline");
  }
  return null;
}

async function adminAccounts(method: string, pathname: string, body: any) {
  if (pathname === "/api/admin/admins") {
    const actor = requireAnyPermission(["manageAdmins"]);
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const rows = all<any>(
        `SELECT * FROM "User" WHERE role IN ('SUPER_ADMIN','ADMIN') ORDER BY role ASC, createdAt ASC`,
      );
      return json(rows.map(publicAdmin));
    }
    if (method === "POST") {
      const superActor = requireSuperAdmin();
      if (!superActor) return err(401, "unauthorized");
      const email = String(body?.email || "").trim().toLowerCase();
      const user = one<any>('SELECT * FROM "User" WHERE email=?', [email]);
      if (!user) return err(404, "not found");
      if (user.role === "SUPER_ADMIN") return err(400, "super admin is protected");
      if (user.role === "ADMIN") return err(409, "already admin");
      run('UPDATE "User" SET role=?, permissions=?, sessionVersion=sessionVersion+1 WHERE id=?', [
        "ADMIN",
        serializePermissions(body?.permissions),
        user.id,
      ]);
      const updated = one<any>('SELECT * FROM "User" WHERE id=?', [user.id]);
      audit(superActor, "admin_promoted", { targetId: user.id, targetEmail: user.email });
      await persist();
      return json(publicAdmin(updated));
    }
  }
  const adminMatch = pathname.match(/^\/api\/admin\/admins\/([^/]+)$/);
  if (adminMatch && method === "DELETE") {
    const actor = requireSuperAdmin();
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(adminMatch[1]);
    const target = one<any>('SELECT * FROM "User" WHERE id=?', [id]);
    if (!target) return err(404, "not found");
    if (target.role === "SUPER_ADMIN") return err(400, "super admin is protected");
    if (target.role !== "ADMIN") return err(400, "not admin");
    run('UPDATE "User" SET role=?, permissions=?, sessionVersion=sessionVersion+1 WHERE id=?', [
      "USER",
      "{}",
      id,
    ]);
    audit(actor, "admin_revoked", { targetId: id, targetEmail: target.email });
    await persist();
    return json({ ok: true });
  }
  if (pathname === "/api/admin/permissions") {
    const actor = requireSuperAdmin();
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const rows = all<any>('SELECT * FROM "User" WHERE role=? ORDER BY createdAt ASC', ["ADMIN"]);
      return json(
        rows.map((a) => ({
          id: a.id,
          email: a.email,
          name: a.name ?? null,
          status: a.status,
          permissions: parsePermissions(a.permissions),
        })),
      );
    }
    if (method === "POST") {
      const userId = String(body?.userId || "");
      const raw = Array.isArray(body?.permissions) ? body.permissions : [];
      const keys = raw.filter((k: unknown) => (PERMISSION_KEYS as readonly string[]).includes(String(k)));
      const target = one<any>('SELECT * FROM "User" WHERE id=?', [userId]);
      if (!target) return err(404, "not found");
      if (target.role !== "ADMIN") return err(400, "not an admin");
      updateRow("User", userId, { permissions: serializePermissions(keys) });
      audit(actor, "permissions_changed", {
        targetId: target.id,
        targetEmail: target.email,
        detail: keys.join(", ") || "none",
      });
      await persist();
      return json({ ok: true, permissions: parsePermissions(serializePermissions(keys)) });
    }
  }
  if (pathname === "/api/admin/audit" && method === "GET") {
    const actor = requireSuperAdmin();
    if (!actor) return err(401, "unauthorized");
    const rows = all<any>('SELECT * FROM "AuditLog" ORDER BY createdAt DESC LIMIT 250');
    return json(rows.map((r) => normalizeRow("AuditLog", r)));
  }
  if (pathname === "/api/admin/settings") {
    const actor = requirePermission("manageSettings");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") return json(readSettings());
    if (method === "PUT") {
      const appName = String(body?.appName ?? "").trim();
      const supportEmail = String(body?.supportEmail ?? "").trim().toLowerCase();
      const allowRegistration = body?.allowRegistration === true || body?.allowRegistration === "true";
      if (appName.length < 2 || appName.length > 80) return err(400, "bad app name");
      if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return err(400, "bad email");
      writeSetting("appName", appName);
      writeSetting("supportEmail", supportEmail);
      writeSetting("allowRegistration", allowRegistration ? "true" : "false");
      audit(actor, "settings_changed", {
        detail: `allowRegistration=${allowRegistration ? "true" : "false"}`,
      });
      await persist();
      return json({ ok: true, appName, supportEmail, allowRegistration: allowRegistration ? "true" : "false" });
    }
  }
  if (pathname === "/api/admin/stats" && method === "GET") {
    const actor = requireAdmin();
    if (!actor) return err(401, "unauthorized");
    const count = (sql: string) => one<any>(sql)?.n ?? 0;
    return json({
      totalUsers: count('SELECT COUNT(*) AS n FROM "User"'),
      activeUsers: count(`SELECT COUNT(*) AS n FROM "User" WHERE status='ACTIVE'`),
      deactivatedUsers: count(`SELECT COUNT(*) AS n FROM "User" WHERE status='DEACTIVATED'`),
      totalAdmins: count(`SELECT COUNT(*) AS n FROM "User" WHERE role IN ('SUPER_ADMIN','ADMIN')`),
    });
  }
  return null;
}

// ---- Admin: content -------------------------------------------------------

const PRAYER_FIELDS = [
  "key", "order", "nameUr", "nameEn", "nameSk", "rakats", "categoryUr",
  "categoryEn", "introUr", "introEn", "introSk",
];

async function adminContent(method: string, pathname: string, params: URLSearchParams, body: any) {
  // Prayers
  if (pathname === "/api/admin/prayers") {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      return json(all<any>('SELECT * FROM "Prayer" ORDER BY "order" ASC').map((r) => normalizeRow("Prayer", r)));
    }
    if (method === "POST") {
      try {
        const data = pickBody(body, PRAYER_FIELDS);
        if (!data.key || !data.nameUr) return err(400, "bad prayer");
        const id = insertRow("Prayer", data);
        await persist();
        return json(normalizeRow("Prayer", one<any>('SELECT * FROM "Prayer" WHERE id=?', [id])));
      } catch {
        return err(400, "bad prayer");
      }
    }
  }
  const prayerId = pathname.match(/^\/api\/admin\/prayers\/([^/]+)$/);
  if (prayerId) {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(prayerId[1]);
    if (method === "PUT") {
      updateRow("Prayer", id, pickBody(body, PRAYER_FIELDS));
      await persist();
      return json(normalizeRow("Prayer", one<any>('SELECT * FROM "Prayer" WHERE id=?', [id])));
    }
    if (method === "DELETE") {
      deleteRow("Prayer", id);
      await persist();
      return json({ ok: true });
    }
  }

  // Units
  if (pathname === "/api/admin/units") {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const where: string[] = [];
      const values: any[] = [];
      if (params.get("prayerKey")) {
        where.push("prayerKey=?");
        values.push(params.get("prayerKey"));
      }
      if (params.get("fiqh")) {
        where.push("fiqh=?");
        values.push(params.get("fiqh"));
      }
      const rows = all<any>(
        `SELECT * FROM "Unit" ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY "order" ASC`,
        values,
      );
      return json(rows.map((r) => normalizeRow("Unit", r)));
    }
    if (method === "POST") {
      try {
        const id = insertRow("Unit", body || {});
        await persist();
        return json(normalizeRow("Unit", one<any>('SELECT * FROM "Unit" WHERE id=?', [id])));
      } catch {
        return err(400, "bad unit");
      }
    }
  }
  const unitId = pathname.match(/^\/api\/admin\/units\/([^/]+)$/);
  if (unitId) {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(unitId[1]);
    if (method === "PUT") {
      updateRow("Unit", id, body || {});
      await persist();
      return json(normalizeRow("Unit", one<any>('SELECT * FROM "Unit" WHERE id=?', [id])));
    }
    if (method === "DELETE") {
      deleteRow("Unit", id);
      await persist();
      return json({ ok: true });
    }
  }

  // Steps
  if (pathname === "/api/admin/steps") {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const { clause, values } = stepsWhere(params, false);
      const rows = all<any>(`SELECT * FROM "Step" ${clause} ORDER BY "order" ASC`, values);
      return json(rows.map(withMedia));
    }
    if (method === "POST") {
      const data: Record<string, any> = { ...(body || {}) };
      if (actor.role !== "SUPER_ADMIN" && !actor.permissions.includes("manageAudio")) {
        delete data.audioUrl;
        delete data.audioUrlSk;
        delete data.audioUrlAr;
      }
      const published = Boolean(data.published);
      if (published && !data.mediaId) return err(400, "photo required");
      if (data.mediaId) {
        const media = one<any>('SELECT * FROM "Media" WHERE id=?', [String(data.mediaId)]);
        if (!media) return err(404, "photo not found");
        data.poseKey = media.poseKey ?? "";
      }
      try {
        const id = insertRow("Step", { ...data, published });
        await persist();
        return json(withMedia(one<any>('SELECT * FROM "Step" WHERE id=?', [id])));
      } catch {
        return err(400, "bad step");
      }
    }
  }
  const stepId = pathname.match(/^\/api\/admin\/steps\/([^/]+)$/);
  if (stepId) {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(stepId[1]);
    if (method === "GET") {
      const step = one<any>('SELECT * FROM "Step" WHERE id=?', [id]);
      if (!step) return err(404, "not found");
      return json(withMedia(step));
    }
    if (method === "PUT") {
      const data: Record<string, any> = { ...(body || {}) };
      if (actor.role !== "SUPER_ADMIN" && !actor.permissions.includes("manageAudio")) {
        delete data.audioUrl;
        delete data.audioUrlSk;
        delete data.audioUrlAr;
      }
      if (data.published) {
        const current = one<any>('SELECT mediaId FROM "Step" WHERE id=?', [id]);
        if (!current) return err(404, "not found");
        const mediaId = "mediaId" in data ? data.mediaId : current.mediaId;
        if (!mediaId) return err(400, "photo required");
      }
      if (data.mediaId) {
        const media = one<any>('SELECT * FROM "Media" WHERE id=?', [String(data.mediaId)]);
        if (!media) return err(404, "photo not found");
        data.poseKey = media.poseKey ?? "";
      }
      updateRow("Step", id, data);
      await persist();
      return json(withMedia(one<any>('SELECT * FROM "Step" WHERE id=?', [id])));
    }
    if (method === "DELETE") {
      deleteRow("Step", id);
      await persist();
      return json({ ok: true });
    }
  }

  // Media
  if (pathname === "/api/admin/media") {
    if (method === "GET") {
      const actor = requireAnyPermission(["manageImages", "manageContent"]);
      if (!actor) return err(401, "unauthorized");
      return json(all<any>('SELECT * FROM "Media" ORDER BY createdAt DESC').map((r) => normalizeRow("Media", r)));
    }
    if (method === "POST") {
      const actor = requirePermission("manageImages");
      if (!actor) return err(401, "unauthorized");
      return err(400, "no file");
    }
  }
  const mediaId = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
  if (mediaId) {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(mediaId[1]);
    if (method === "DELETE") {
      const current = one<any>('SELECT * FROM "Media" WHERE id=?', [id]);
      run('UPDATE "Step" SET mediaId=NULL, published=0 WHERE mediaId=?', [id]);
      deleteRow("Media", id);
      if (current?.url) await removeStoredFile(current.url);
      await persist();
      return json({ ok: true });
    }
  }

  // Duas, Azkar, Tasbeeh
  for (const [resource, table, filter, required] of [
    ["duas", "Dua", filterDuaFields, ["manageContent", "manageAudio"]],
    ["azkar", "Azkar", filterAzkarFields, ["manageContent", "manageAudio"]],
    ["tasbeeh", "Tasbeeh", filterTasbeehFields, ["manageContent", "manageAudio"]],
  ] as const) {
    if (pathname === `/api/admin/${resource}`) {
      if (method === "GET") {
        const actor = requireAnyPermission([...required]);
        if (!actor) return err(401, "unauthorized");
        const order = resource === "tasbeeh" ? '"order" ASC' : '"order" ASC';
        return json(
          all<any>(`SELECT * FROM "${table}" ORDER BY ${order}`).map((r) => normalizeRow(table, r)),
        );
      }
      if (method === "POST") {
        const actor = requireAnyPermission([...required]);
        if (!actor) return err(401, "unauthorized");
        const data = filter(actor, body || {}) as Record<string, unknown> | null;
        if (!filterEmpty(data)) return err(403, "forbidden fields");
        try {
          const id = insertRow(table, data as Record<string, any>);
          audit(actor, `${resource}_created`, {
            targetId: id,
            targetEmail: String((data as any).titleUr || (data as any).nameUr || ""),
          });
          await persist();
          return json(normalizeRow(table, one<any>(`SELECT * FROM "${table}" WHERE id=?`, [id])));
        } catch {
          return err(400, "bad request");
        }
      }
    }
    const itemMatch = pathname.match(new RegExp(`^\\/api\\/admin\\/${resource}\\/([^/]+)$`));
    if (itemMatch) {
      const id = decodeURIComponent(itemMatch[1]);
      const actor = requireAnyPermission([...required]);
      if (!actor) return err(401, "unauthorized");
      if (method === "PUT") {
        const data = filter(actor, body || {}) as Record<string, unknown> | null;
        if (!filterEmpty(data)) return err(403, "forbidden fields");
        updateRow(table, id, data as Record<string, any>);
        const row = one<any>(`SELECT * FROM "${table}" WHERE id=?`, [id]);
        if (!row) return err(404, "not found");
        audit(actor, `${resource}_updated`, {
          targetId: id,
          targetEmail: String(row.titleUr || row.nameUr || ""),
        });
        await persist();
        return json(normalizeRow(table, row));
      }
      if (method === "DELETE") {
        const contentActor = requirePermission("manageContent");
        if (!contentActor) return err(401, "unauthorized");
        const row = one<any>(`SELECT * FROM "${table}" WHERE id=?`, [id]);
        if (!row) return err(404, "not found");
        deleteRow(table, id);
        audit(contentActor, `${resource}_deleted`, {
          targetId: id,
          targetEmail: String(row.titleUr || row.nameUr || ""),
        });
        await persist();
        return json({ ok: true });
      }
    }
  }

  // Khutba
  if (pathname === "/api/admin/khutba") {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      return json(
        all<any>('SELECT * FROM "Khutba" ORDER BY "order" ASC, createdAt ASC').map((r) =>
          normalizeRow("Khutba", r),
        ),
      );
    }
    if (method === "POST") {
      const picked = pickKhutbaFields(body || {}) as Record<string, unknown>;
      const data = filterKhutbaFields(actor, picked);
      if (!data.slug) {
        const count = one<any>('SELECT COUNT(*) AS n FROM "Khutba"')?.n ?? 0;
        data.slug = count === 0 ? "first" : `khutba-${count + 1}`;
        data.order = count + 1;
        data.titleUr = data.titleUr || (count === 0 ? "خطبہ اول" : "خطبہ ثانی");
      }
      try {
        const id = insertRow("Khutba", data);
        const row = one<any>('SELECT * FROM "Khutba" WHERE id=?', [id]);
        audit(actor, "khutba_created", { targetId: id, detail: String(row.slug || "") });
        await persist();
        return json(normalizeRow("Khutba", row));
      } catch {
        return err(400, "bad khutba");
      }
    }
  }
  const khutbaId = pathname.match(/^\/api\/admin\/khutba\/([^/]+)$/);
  if (khutbaId) {
    const actor = requirePermission("manageContent");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(khutbaId[1]);
    if (method === "PUT") {
      const picked = pickKhutbaFields(body || {}) as Record<string, unknown>;
      const data = filterKhutbaFields(actor, picked);
      if (!Object.keys(data).length) return err(403, "nothing to update");
      const before = one<any>('SELECT imageUrl FROM "Khutba" WHERE id=?', [id]);
      updateRow("Khutba", id, data);
      const row = one<any>('SELECT * FROM "Khutba" WHERE id=?', [id]);
      if (!row) return err(404, "not found");
      if ("imageUrl" in data && before?.imageUrl && before.imageUrl !== row.imageUrl) {
        await removeStoredFile(before.imageUrl);
      }
      audit(actor, "khutba_updated", { targetId: id, detail: String(row.slug || "") });
      await persist();
      return json(normalizeRow("Khutba", row));
    }
    if (method === "DELETE") {
      const row = one<any>('SELECT imageUrl FROM "Khutba" WHERE id=?', [id]);
      deleteRow("Khutba", id);
      if (row?.imageUrl) await removeStoredFile(row.imageUrl);
      await persist();
      return json({ ok: true });
    }
  }

  // Hadiths (Super Admin only: add, edit, approve and publish)
  const hadithFields = ["order", "arabic", "textUr", "textEn", "textSk", "reference", "grade", "approved", "published"];
  const pickHadith = (raw: any) => {
    const out: Record<string, any> = {};
    if (!raw || typeof raw !== "object") return out;
    for (const key of hadithFields) if (raw[key] !== undefined) out[key] = raw[key];
    if ("order" in out) out.order = Number(out.order) || 0;
    if ("approved" in out) out.approved = Boolean(out.approved);
    if ("published" in out) out.published = Boolean(out.published);
    for (const key of ["arabic", "textUr", "textEn", "textSk", "reference", "grade"]) {
      if (key in out) out[key] = String(out[key] ?? "");
    }
    return out;
  };
  if (pathname === "/api/admin/hadith") {
    const actor = requireSuperAdmin();
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      return json(
        all<any>('SELECT * FROM "Hadith" ORDER BY "order" ASC, createdAt ASC').map((r) =>
          normalizeRow("Hadith", r),
        ),
      );
    }
    if (method === "POST") {
      const data = pickHadith(body);
      if (!String(data.arabic || "").trim() || !String(data.textUr || "").trim()) {
        return err(400, "arabic and urdu required");
      }
      if (data.published && !data.approved) return err(400, "approve before publish");
      const id = insertRow("Hadith", data);
      audit(actor, "hadith_created", { targetId: id, detail: String(data.reference || "") });
      await persist();
      return json(normalizeRow("Hadith", one<any>('SELECT * FROM "Hadith" WHERE id=?', [id])));
    }
  }
  const hadithId = pathname.match(/^\/api\/admin\/hadith\/([^/]+)$/);
  if (hadithId) {
    const actor = requireSuperAdmin();
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(hadithId[1]);
    const current = one<any>('SELECT * FROM "Hadith" WHERE id=?', [id]);
    if (!current) return err(404, "not found");
    if (method === "PUT") {
      const data = pickHadith(body);
      const nextApproved = "approved" in data ? Boolean(data.approved) : Boolean(current.approved);
      const nextPublished = "published" in data ? Boolean(data.published) : Boolean(current.published);
      if (nextPublished && !nextApproved) return err(400, "approve before publish");
      if ("arabic" in data && !String(data.arabic).trim()) return err(400, "arabic required");
      if ("textUr" in data && !String(data.textUr).trim()) return err(400, "urdu required");
      updateRow("Hadith", id, data);
      const row = one<any>('SELECT * FROM "Hadith" WHERE id=?', [id]);
      audit(actor, "hadith_updated", { targetId: id, detail: String(row?.reference || "") });
      await persist();
      return json(normalizeRow("Hadith", row));
    }
    if (method === "DELETE") {
      deleteRow("Hadith", id);
      audit(actor, "hadith_deleted", { targetId: id, detail: String(current.reference || "") });
      await persist();
      return json({ ok: true });
    }
  }

  // Translations
  if (pathname === "/api/admin/translations") {
    const actor = requirePermission("manageTranslations");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const sel = "id, fiqh, blockKey, titleUr, titleSk, textUr, textSk, \"order\"";
      const salah = all<any>(`SELECT ${sel} FROM "Step" WHERE section='salah' ORDER BY fiqh ASC, "order" ASC`);
      const wudu = all<any>(`SELECT ${sel} FROM "Step" WHERE section='wudu' ORDER BY "order" ASC`);
      const jumuah = all<any>(`SELECT ${sel} FROM "Step" WHERE section='jumuah' ORDER BY fiqh ASC, "order" ASC`);
      const duas = all<any>('SELECT id, titleUr, titleSk, bodyUr, bodySk FROM "Dua" ORDER BY "order" ASC');
      const azkar = all<any>('SELECT id, titleUr, titleSk, bodyUr, bodySk FROM "Azkar" ORDER BY "order" ASC');
      const khutbas = all<any>('SELECT id, titleUr, titleSk, textUr, textSk FROM "Khutba" ORDER BY "order" ASC');
      const blocks = new Map<string, any>();
      for (const step of salah) {
        if (!step.blockKey || step.blockKey === "unit") continue;
        const key = `${step.fiqh}:${step.blockKey}`;
        const row = blocks.get(key) ?? {
          id: key,
          fiqh: step.fiqh,
          blockKey: step.blockKey,
          titleUr: step.titleUr,
          titleSk: step.titleSk,
          textUr: step.textUr,
          textSk: step.textSk,
          count: 0,
        };
        row.count += 1;
        blocks.set(key, row);
      }
      const stepList = (rows: any[]) =>
        rows.map((s) => ({
          id: s.id,
          fiqh: s.fiqh,
          order: s.order,
          titleUr: s.titleUr,
          titleSk: s.titleSk,
          textUr: s.textUr,
          textSk: s.textSk,
        }));
      return json({
        blocks: [...blocks.values()],
        wudu: stepList(wudu),
        jumuah: stepList(jumuah),
        duas: duas.map((d) => ({ id: d.id, titleUr: d.titleUr, titleSk: d.titleSk, textUr: d.bodyUr, textSk: d.bodySk })),
        azkar: azkar.map((a) => ({ id: a.id, titleUr: a.titleUr, titleSk: a.titleSk, textUr: a.bodyUr, textSk: a.bodySk })),
        khutbas: khutbas.map((k) => ({ id: k.id, titleUr: k.titleUr, titleSk: k.titleSk, textUr: k.textUr, textSk: k.textSk })),
      });
    }
    if (method === "POST") {
      const fields: Record<string, string> = {};
      for (const key of ["titleUr", "titleSk", "textUr", "textSk"] as const) {
        if (body?.[key] !== undefined) fields[key] = String(body[key]);
      }
      if (!Object.keys(fields).length) return err(400, "nothing to update");
      const kind = String(body?.kind || "");
      if (kind === "block") {
        const fiqh = String(body?.fiqh || "");
        const blockKey = String(body?.blockKey || "");
        if (!(FIQH_KEYS as string[]).includes(fiqh) || !blockKey) return err(400, "bad block");
        const sets = Object.keys(fields).map((k) => `"${k}"=?`).join(",");
        run(`UPDATE "Step" SET ${sets}, updatedAt=? WHERE section='salah' AND fiqh=? AND blockKey=?`, [
          ...Object.values(fields),
          Date.now(),
          fiqh,
          blockKey,
        ]);
        await persist();
        return json({ ok: true });
      }
      const id = String(body?.id || "");
      if (!id) return err(400, "bad id");
      if (kind === "step") {
        updateRow("Step", id, fields);
      } else if (kind === "dua") {
        updateRow("Dua", id, {
          titleUr: fields.titleUr,
          titleSk: fields.titleSk,
          bodyUr: fields.textUr,
          bodySk: fields.textSk,
        });
      } else if (kind === "azkar") {
        updateRow("Azkar", id, {
          titleUr: fields.titleUr,
          titleSk: fields.titleSk,
          bodyUr: fields.textUr,
          bodySk: fields.textSk,
        });
      } else if (kind === "khutba") {
        updateRow("Khutba", id, fields);
      } else {
        return err(400, "bad kind");
      }
      await persist();
      return json({ ok: true });
    }
  }

  // Prayer audio blocks
  if (pathname === "/api/admin/prayer-blocks") {
    const actor = requirePermission("manageAudio");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const fiqh = params.get("fiqh") || "hanafi";
      if (!(FIQH_KEYS as string[]).includes(fiqh)) return err(400, "bad fiqh");
      const steps = all<any>(
        `SELECT * FROM "Step" WHERE section='salah' AND fiqh=? ORDER BY "order" ASC`,
        [fiqh],
      );
      const split = (value: string) => value.split(/[\s|,]+/).filter(Boolean);
      const groups = new Map<string, any>();
      for (const step of steps) {
        if (!step.blockKey || step.blockKey === "unit" || step.blockKey === "niyyah") continue;
        const group = groups.get(step.blockKey) ?? {
          blockKey: step.blockKey,
          titleUr: step.titleUr,
          titleEn: step.titleEn,
          arabic: step.arabic,
          poseKey: step.poseKey,
          steps: 0,
          files: [] as string[],
          defaultFiles: blockAudio(step.blockKey),
        };
        group.steps += 1;
        const files = split(step.audioUrlAr || "");
        if (files.length && group.files.length === 0) group.files = files;
        groups.set(step.blockKey, group);
      }
      return json({ fiqh, blocks: [...groups.values()] });
    }
    if (method === "POST") {
      const fiqh = String(body?.fiqh || "");
      const blockKey = String(body?.blockKey || "");
      const action = String(body?.action || "set");
      if (!(FIQH_KEYS as string[]).includes(fiqh) || !blockKey) return err(400, "bad request");
      const steps = all<any>('SELECT id, audioUrlAr FROM "Step" WHERE section=? AND fiqh=? AND blockKey=?', [
        "salah",
        fiqh,
        blockKey,
      ]);
      if (!steps.length) return err(404, "block not found");
      const given = String(body?.audioUrlAr || "").trim();
      if ((action === "set" || action === "append") && given && !/^(https?:\/\/|\/)/.test(given)) {
        return err(400, "bad audio url");
      }
      const split = (value: string) => value.split(/[\s|,]+/).filter(Boolean);
      for (const step of steps) {
        const current = split(step.audioUrlAr || "");
        let next = step.audioUrlAr || "";
        if (action === "set") next = given;
        else if (action === "append") next = [...current, ...split(given)].join(" ");
        else if (action === "remove") next = current.filter((f) => f !== given).join(" ");
        else if (action === "reset") next = blockAudio(blockKey).join(" ");
        else return err(400, "bad action");
        run('UPDATE "Step" SET audioUrlAr=?, updatedAt=? WHERE id=?', [next, Date.now(), step.id]);
      }
      audit(actor, "prayer_audio_changed", { detail: `${fiqh}:${blockKey}:${action}` });
      await persist();
      return json({ ok: true, steps: steps.length });
    }
  }

  // Wudu images
  if (pathname === "/api/admin/wudu-images") {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const steps = all<any>('SELECT * FROM "Step" WHERE section=? ORDER BY "order" ASC', ["wudu"]);
      return json({
        steps: steps.map((s) => {
          const media = s.mediaId
            ? one<any>(
                'SELECT id, url, altUr, displayMode, zoom, offsetX, offsetY FROM "Media" WHERE id=?',
                [s.mediaId],
              )
            : null;
          return {
            id: s.id,
            order: s.order,
            titleUr: s.titleUr,
            published: Boolean(s.published),
            poseKey: s.poseKey,
            media: media ? normalizeRow("Media", media) : null,
          };
        }),
      });
    }
    if (method === "POST") {
      const stepId = String(body?.stepId || "");
      const mediaId = body?.mediaId ? String(body.mediaId) : null;
      if (!stepId) return err(400, "bad step");
      if (mediaId) {
        const media = one<any>('SELECT id FROM "Media" WHERE id=?', [mediaId]);
        if (!media) return err(404, "photo not found");
      }
      run('UPDATE "Step" SET mediaId=?, published=?, updatedAt=? WHERE id=?', [
        mediaId,
        mediaId ? 1 : 0,
        Date.now(),
        stepId,
      ]);
      await persist();
      return json({ ok: true, id: stepId });
    }
  }

  // Prayer action images (pose based)
  if (pathname === "/api/admin/pose-image") {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    if (method === "GET") {
      const steps = all<any>(
        'SELECT fiqh, poseKey, mediaId FROM "Step" WHERE section=? AND poseKey IS NOT NULL AND poseKey <> \'\'',
        ["salah"],
      );
      const byPose = new Map<string, Record<string, any>>();
      const empty = () => Object.fromEntries(FIQH_KEYS.map((k) => [k, null]));
      for (const step of steps) {
        if (!step.poseKey) continue;
        const row = byPose.get(step.poseKey) ?? empty();
        if (step.mediaId) {
          const media = one<any>(
            'SELECT id, url, altUr, displayMode, zoom, offsetX, offsetY FROM "Media" WHERE id=?',
            [step.mediaId],
          );
          if (media) {
            const current = row[step.fiqh] ?? {
              mediaId: media.id,
              url: media.url,
              altUr: media.altUr,
              displayMode: media.displayMode,
              zoom: media.zoom,
              offsetX: media.offsetX,
              offsetY: media.offsetY,
              count: 0,
            };
            current.count += 1;
            row[step.fiqh] = current;
          }
        }
        byPose.set(step.poseKey, row);
      }
      const poses = POSES.filter((p) => p.key.startsWith("salah_")).map((pose) => ({
        poseKey: pose.key,
        label: pose.label,
        byFiqh: byPose.get(pose.key) ?? empty(),
      }));
      return json({ poses });
    }
    if (method === "POST") {
      const poseKey = String(body?.poseKey || "");
      const fiqh = String(body?.fiqh || "");
      const mediaId = body?.mediaId ? String(body.mediaId) : null;
      if (!poseKey) return err(400, "bad pose");
      if (fiqh !== "all" && !(FIQH_KEYS as string[]).includes(fiqh)) return err(400, "bad fiqh");
      if (mediaId) {
        const media = one<any>('SELECT id FROM "Media" WHERE id=?', [mediaId]);
        if (!media) return err(404, "photo not found");
      }
      const count = (fiqhValue: string) =>
        one<any>('SELECT COUNT(*) AS n FROM "Step" WHERE section=? AND poseKey=? AND fiqh=?', [
          "salah",
          poseKey,
          fiqhValue,
        ])?.n ?? 0;
      if (fiqh === "all") {
        if (!mediaId) {
          run('UPDATE "Step" SET mediaId=NULL, published=0, updatedAt=? WHERE section=? AND poseKey=?', [
            Date.now(),
            "salah",
            poseKey,
          ]);
          const updated = FIQH_KEYS.reduce((sum, key) => sum + count(key), 0);
          await persist();
          return json({ ok: true, updated });
        }
        const source = one<any>('SELECT * FROM "Media" WHERE id=?', [mediaId]);
        if (!source) return err(404, "photo not found");
        let updated = 0;
        for (const key of FIQH_KEYS as FiqhKey[]) {
          const existing = one<any>('SELECT * FROM "Media" WHERE poseKey=? AND fiqh=? AND url=?', [
            poseKey,
            key,
            source.url,
          ]);
          if (existing) {
            updateRow("Media", existing.id, {
              displayMode: source.displayMode,
              zoom: source.zoom,
              offsetX: source.offsetX,
              offsetY: source.offsetY,
            });
          }
          const ownId =
            existing?.id ??
            insertRow("Media", {
              url: source.url,
              kind: "photo",
              poseKey,
              fiqh: key,
              altUr: source.altUr,
              displayMode: source.displayMode,
              zoom: source.zoom,
              offsetX: source.offsetX,
              offsetY: source.offsetY,
            });
          run('UPDATE "Step" SET mediaId=?, published=1, updatedAt=? WHERE section=? AND poseKey=? AND fiqh=?', [
            ownId,
            Date.now(),
            "salah",
            poseKey,
            key,
          ]);
          updated += count(key);
        }
        await persist();
        return json({ ok: true, updated });
      }
      run('UPDATE "Step" SET mediaId=?, published=?, updatedAt=? WHERE section=? AND poseKey=? AND fiqh=?', [
        mediaId,
        mediaId ? 1 : 0,
        Date.now(),
        "salah",
        poseKey,
        fiqh,
      ]);
      await persist();
      return json({ ok: true, updated: count(fiqh) });
    }
  }

  return null;
}

// ---- Admin: uploads -------------------------------------------------------

async function adminUploads(method: string, pathname: string, form: FormData | null) {
  if (pathname === "/api/admin/upload" && method === "POST") {
    const actor = requirePermission("manageAudio");
    if (!actor) return err(401, "unauthorized");
    const file = form?.get("file");
    if (!(file instanceof File)) return err(400, "no file");
    const saved = await saveAudioFile(file);
    if ("error" in saved) return err(saved.status, saved.error);
    await persist();
    return json({ url: saved.url });
  }
  if (pathname === "/api/admin/khutba-image" && method === "POST") {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    const file = form?.get("file");
    if (!(file instanceof File)) return err(400, "no file");
    const slug = String(form?.get("slug") || "khutba").replace(/[^a-zA-Z0-9_-]/g, "_");
    const saved = await saveImageFile(file, `khutba_${slug}`);
    if ("error" in saved) return err(saved.status, saved.error);
    await persist();
    return json({ url: saved.url });
  }
  if (pathname === "/api/admin/media" && method === "POST") {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    const file = form?.get("file");
    if (!(file instanceof File)) return err(400, "no file");
    const poseKey = String(form?.get("poseKey") || "");
    const fiqh = String(form?.get("fiqh") || "hanafi");
    const altUr = String(form?.get("altUr") || "");
    const display = mediaDisplayFromForm(form);
    const saved = await saveImageFile(file, poseKey);
    if ("error" in saved) return err(saved.status, saved.error);
    const id = insertRow("Media", {
      url: saved.url,
      kind: "photo",
      poseKey: poseKey || null,
      fiqh,
      altUr,
      ...display,
    });
    await persist();
    return json(normalizeRow("Media", one<any>('SELECT * FROM "Media" WHERE id=?', [id])));
  }
  const mediaMatch = pathname.match(/^\/api\/admin\/media\/([^/]+)$/);
  if (mediaMatch && method === "PUT") {
    const actor = requirePermission("manageImages");
    if (!actor) return err(401, "unauthorized");
    const id = decodeURIComponent(mediaMatch[1]);
    const current = one<any>('SELECT * FROM "Media" WHERE id=?', [id]);
    if (!current) return err(404, "not found");
    const data: Record<string, any> = {};
    if (form?.has("altUr")) data.altUr = String(form.get("altUr") || "");
    if (form?.has("poseKey") && String(form.get("poseKey") || "")) data.poseKey = String(form.get("poseKey"));
    if (form?.has("fiqh") && String(form.get("fiqh") || "")) data.fiqh = String(form.get("fiqh"));
    if (form && (form.has("displayMode") || form.has("zoom") || form.has("offsetX") || form.has("offsetY"))) {
      Object.assign(data, mediaDisplayFromForm(form, current));
    }
    const file = form?.get("file");
    if (file instanceof File) {
      const saved = await saveImageFile(file, data.poseKey || current.poseKey || "photo");
      if ("error" in saved) return err(saved.status, saved.error);
      data.url = saved.url;
    }
    if (!Object.keys(data).length) return err(400, "nothing to update");
    updateRow("Media", id, data);
    if (data.url && data.url !== current.url) await removeStoredFile(current.url);
    await persist();
    return json(normalizeRow("Media", one<any>('SELECT * FROM "Media" WHERE id=?', [id])));
  }
  return null;
}

// ---- Entry ----------------------------------------------------------------

async function readBody(method: string, init?: RequestInit): Promise<{ json: any; form: FormData | null }> {
  if (method === "GET" || method === "HEAD") return { json: null, form: null };
  const raw: any = init?.body;
  if (!raw) return { json: null, form: null };
  if (typeof FormData !== "undefined" && raw instanceof FormData) return { json: null, form: raw };
  if (typeof raw === "string") {
    try {
      return { json: JSON.parse(raw), form: null };
    } catch {
      return { json: null, form: null };
    }
  }
  try {
    const text = await new Response(raw).text();
    return { json: JSON.parse(text), form: null };
  } catch {
    return { json: null, form: null };
  }
}

export async function handleApi(url: URL, init?: RequestInit): Promise<Response> {
  const method = (init?.method || "GET").toUpperCase();
  const pathname = url.pathname.replace(/\/+$/, "") || "/";
  const params = url.searchParams;

  if (pathname.startsWith("/api/files/")) {
    if (method !== "GET") return err(405, "method");
    return serveFile(decodeURIComponent(pathname.slice("/api/files/".length)));
  }

  try {
    // Public auth endpoints
    if (method === "POST" && pathname === "/api/auth/login") {
      return login((await readBody(method, init)).json);
    }
    if (method === "POST" && pathname === "/api/auth/register") {
      return register((await readBody(method, init)).json);
    }
    if (method === "POST" && pathname === "/api/auth/logout") {
      clearSession();
      return json({ ok: true });
    }
    if (method === "GET" && pathname === "/api/auth/me") {
      return json({ user: actorSession() });
    }
    if (method === "POST" && pathname === "/api/auth/password") {
      return changePassword((await readBody(method, init)).json);
    }
    if (method === "POST" && pathname === "/api/auth/forgot-password") {
      // Local accounts have no email address to send a link to.
      return json({
        ok: true,
        message: "یہ آف لائن ایپ ای میل نہیں بھیج سکتی۔ سپر ایڈمن ترتیبات سے پاس ورڈ بدل سکتا ہے۔",
        emailSent: false,
      });
    }
    if (method === "POST" && pathname === "/api/auth/reset-password") {
      return err(400, "offline");
    }

    // Public read-only hadith list for the home dashboard (approved and
    // published only). The full text lives in local SQLite, so it works offline.
    if (method === "GET" && pathname === "/api/hadith") {
      const rows = all<any>(
        'SELECT * FROM "Hadith" WHERE approved=1 AND published=1 ORDER BY "order" ASC, createdAt ASC',
      );
      return json(rows.map((r) => normalizeRow("Hadith", r)));
    }

    // Learning content
    const learning = learningApi(method, pathname, params);
    if (learning) return learning;

    // Admin panel
    if (pathname.startsWith("/api/admin/")) {
      const { json: body, form } = await readBody(method, init);

      const upload = await adminUploads(method, pathname, form);
      if (upload) return upload;

      // /api/admin/media POST needs the form, so it was handled above; a JSON
      // POST without a file keeps the same error the server gives.
      if (method === "POST" && pathname === "/api/admin/media") {
        const actor = requirePermission("manageImages");
        if (!actor) return err(401, "unauthorized");
        return err(400, "no file");
      }

      for (const handler of [
        () => adminUsers(method, pathname, body),
        () => adminAccounts(method, pathname, body),
        () => adminContent(method, pathname, params, body),
      ]) {
        const result = await handler();
        if (result) return result;
      }
      return err(404, "not found");
    }

    return err(404, "not found");
  } catch (error) {
    console.error("[offline api]", method, pathname, error);
    return err(500, "server");
  }
}

export function installFetchShim() {
  const original = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl =
      typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    try {
      const url = new URL(rawUrl, window.location.origin);
      if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
        return await handleApi(url, init);
      }
    } catch {
      // fall through to the real fetch
    }
    return original(input as any, init);
  };
}

// A helper for tests and diagnostics: exports the current database bytes.
export async function databaseBytes(): Promise<Uint8Array> {
  const raw = await idbGet<ArrayBuffer>("kv", "db-main");
  return raw ? new Uint8Array(raw) : new Uint8Array(0);
}

export { idbDel };
