// Admin-panel checks of the offline build: uploads, content edits, role
// protection and permission boundaries. Runs in Chrome with external hosts
// blocked. Each run uses a fresh browser profile, so its local database starts
// from the bundled seed.db and no other data is touched.
import { chromium } from "playwright-core";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const base = process.env.APP_URL || "http://127.0.0.1:4173";

function readEnv() {
  const out = {};
  const file = join(root, ".env.local");
  if (!existsSync(file)) return out;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].replace(/^"|"$/g, "");
  }
  return out;
}

const env = readEnv();
const ownerEmail = env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com";
const ownerPassword = env.SUPER_ADMIN_PASSWORD;

let passed = 0;
let failed = 0;
const failures = [];
function check(name, cond, extra = "") {
  if (cond) {
    passed++;
    console.log("PASS", name);
  } else {
    failed++;
    failures.push(name + (extra ? ` :: ${extra}` : ""));
    console.log("FAIL", name, extra);
  }
}

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  locale: "ur-PK",
});
await context.route("**/*", (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
  return route.abort();
});
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));

await page.goto(base + "/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1200);

async function api(path, init) {
  return page.evaluate(
    async ({ path, init }) => {
      const r = await fetch(path, init);
      const text = await r.text();
      let data = null;
      try {
        data = JSON.parse(text);
      } catch {
        data = text.slice(0, 80);
      }
      return { status: r.status, ok: r.ok, data };
    },
    { path, init },
  );
}

// Sign in as Super Admin through the local API (bcrypt verify in WebView).
const loginRes = await api("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: ownerEmail, password: ownerPassword, mode: "admin" }),
});
check("Super Admin login works offline", loginRes.ok && loginRes.data.role === "SUPER_ADMIN", JSON.stringify(loginRes));
const me = await api("/api/auth/me");
check("/api/auth/me returns permissions array", me.data.user?.role === "SUPER_ADMIN" && Array.isArray(me.data.user?.permissions));

// ---- Users ----------------------------------------------------------------
const stamp = Date.now();
const testEmail = `admincheck${stamp}@test.local`;
const created = await api("/api/admin/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Admin Check", email: testEmail, password: "UserPass12345" }),
});
check("admin creates a user", created.ok && created.data.role === "USER" && created.data.email === testEmail, JSON.stringify(created));
const dup = await api("/api/admin/users", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Dup", email: testEmail, password: "UserPass12345" }),
});
check("duplicate email is refused", dup.status === 409, String(dup.status));
const userId = created.data.id;

// Promote to a limited Admin (manageUsers only)
let promoted = await api("/api/admin/admins", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: testEmail, permissions: ["manageUsers"] }),
});
check("Super Admin promotes a user to Admin", promoted.ok && promoted.data.role === "ADMIN" && promoted.data.permissions.includes("manageUsers"), JSON.stringify(promoted));

// Login as the limited Admin in a second page (separate session in same DB)
const adminPage = await context.newPage();
await adminPage.goto(base + "/", { waitUntil: "domcontentloaded" });
await adminPage.waitForTimeout(800);
const adminLogin = await adminPage.evaluate(
  async ({ email, password }) => {
    const r = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, mode: "admin" }),
    });
    return { status: r.status, body: await r.json() };
  },
  { email: testEmail, password: "UserPass12345" },
);
check("limited Admin can sign in to the admin door", adminLogin.status === 200 && adminLogin.body.role === "ADMIN", JSON.stringify(adminLogin));
// Note: the session is stored in localStorage, shared per origin, so the
// Super Admin session in the first page is replaced by the Admin session.
const adminUsers = await api("/api/admin/users");
check("limited Admin can open User Management", adminUsers.ok, String(adminUsers.status));
const adminSteps = await api("/api/admin/steps?section=salah&prayerKey=fajr&fiqh=hanafi");
check("limited Admin is blocked from prayer content API", adminSteps.status === 401, String(adminSteps.status));
const adminSettings = await api("/api/admin/settings");
check("limited Admin is blocked from settings API", adminSettings.status === 401, String(adminSettings.status));
const adminAudit = await api("/api/admin/audit");
check("limited Admin is blocked from audit API", adminAudit.status === 401, String(adminAudit.status));
const adminHadith = await api("/api/admin/hadith");
check("limited Admin is blocked from hadith management API", adminHadith.status === 401, String(adminHadith.status));
await page.goto(base + "/admin/steps-not-real", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
await page.goto(base + "/admin/salah", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(1500);
const blockText = await page.locator("body").innerText();
check("limited Admin sees permission notice on blocked page", blockText.includes("اس ماڈیول کی اجازت نہیں"), blockText.slice(0, 80));
const uiStepCall = await page.evaluate(async () => {
  const r = await fetch("/api/admin/steps?section=salah&fiqh=hanafi");
  return r.status;
});
check("page-level guard matches API guard", uiStepCall === 401, String(uiStepCall));

// Admin cannot change roles or edit another admin
const roleEdit = await api(`/api/admin/users/${userId}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ role: "USER" }),
});
check("Admin cannot change roles", roleEdit.status === 401 || roleEdit.status === 403, String(roleEdit.status));

// Back to Super Admin
await api("/api/auth/logout", { method: "POST" });
await api("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: ownerEmail, password: ownerPassword, mode: "admin" }),
});
await adminPage.close();

// Ordinary user has read-only access to hadiths
const readerEmail = `reader${stamp}@test.local`;
const readerReg = await api("/api/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Reader", email: readerEmail, password: "UserPass12345" }),
});
check("ordinary user registers for read-only check", readerReg.ok && readerReg.data.role === "USER", JSON.stringify(readerReg));
const readerPublic = await api("/api/hadith");
check("ordinary user can read hadiths", readerPublic.ok && Array.isArray(readerPublic.data) && readerPublic.data.length === 6, String(readerPublic.data?.length));
const readerAdminList = await api("/api/admin/hadith");
const readerAdminPost = await api("/api/admin/hadith", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ order: 99, arabic: "x", textUr: "y" }),
});
check(
  "ordinary user cannot add or manage hadiths",
  readerAdminList.status === 401 && readerAdminPost.status === 401,
  `${readerAdminList.status}/${readerAdminPost.status}`,
);
await api("/api/auth/logout", { method: "POST" });
await api("/api/auth/login", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: ownerEmail, password: ownerPassword, mode: "admin" }),
});

// Super Admin protections
const selfStatus = await api(`/api/admin/users/${me.data.user.id}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ status: "DEACTIVATED" }),
});
check("Super Admin row is protected", selfStatus.status === 403 || selfStatus.status === 400, String(selfStatus.status));

// Grant content permission, verify, then demote
const grant = await api("/api/admin/permissions", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ userId, permissions: ["manageContent", "manageImages", "manageAudio", "manageTranslations"] }),
});
check("Super Admin assigns permissions", grant.ok && grant.data.permissions.includes("manageContent"), JSON.stringify(grant));
const permList = await api("/api/admin/permissions");
check("permissions list shows the Admin", permList.ok && permList.data.some((a) => a.id === userId && a.permissions.includes("manageAudio")));

// ---- Media / uploads ------------------------------------------------------
const mediaCreate = await page.evaluate(async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0F1535";
  ctx.fillRect(0, 0, 320, 200);
  ctx.fillStyle = "#E8C98F";
  ctx.fillRect(80, 40, 160, 120);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  const form = new FormData();
  form.append("file", new File([blob], "test-photo.png", { type: "image/png" }));
  form.append("poseKey", "salah_qiyam");
  form.append("fiqh", "hanafi");
  form.append("altUr", "ٹیسٹ تصویر");
  const r = await fetch("/api/admin/media", { method: "POST", body: form });
  return { status: r.status, body: await r.json() };
});
check("admin image upload creates a media row", mediaCreate.status === 200 && mediaCreate.body.url?.startsWith("/api/files/"), JSON.stringify(mediaCreate));
const newMedia = mediaCreate.body;
const served = await page.evaluate(async (url) => {
  const r = await fetch(url);
  const blob = await r.blob();
  return { ok: r.ok, type: r.headers.get("content-type"), size: blob.size };
}, newMedia.url);
check("uploaded image is served from local storage", served.ok && served.size > 100 && String(served.type).startsWith("image/"), JSON.stringify(served));
const shownImage = await page.evaluate(async (url) => {
  const img = document.createElement("img");
  img.setAttribute("src", url);
  document.body.appendChild(img);
  const deadline = Date.now() + 2000;
  while (!String(img.src).startsWith("blob:") && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 50));
  }
  try {
    await img.decode();
  } catch {}
  const out = { width: img.naturalWidth, src: String(img.src) };
  img.remove();
  return out;
}, newMedia.url);
check("uploaded image is shown by an img tag", shownImage.width > 0 && shownImage.src.startsWith("blob:"), JSON.stringify(shownImage));
const mediaEdit = await page.evaluate(async (id) => {
  const form = new FormData();
      form.append("altUr", "updated-alt");
  const r = await fetch(`/api/admin/media/${id}`, { method: "PUT", body: form });
  return { status: r.status, body: await r.json() };
}, newMedia.id);
check("media alt text can be updated", mediaEdit.status === 200 && mediaEdit.body.altUr === "updated-alt", JSON.stringify(mediaEdit));
let currentMediaUrl = newMedia.url;
const mediaReplace = await page.evaluate(async ({ id, oldUrl }) => {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#E8C98F";
  ctx.fillRect(0, 0, 320, 200);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  const form = new FormData();
  form.append("file", new File([blob], "replacement.png", { type: "image/png" }));
  form.append("poseKey", "salah_qiyam");
  form.append("fiqh", "hanafi");
  const r = await fetch(`/api/admin/media/${id}`, { method: "PUT", body: form });
  const body = await r.json();
  const oldStatus = (await fetch(oldUrl)).status;
  const newStatus = body.url ? (await fetch(body.url)).status : 0;
  const oldId = oldUrl.split("/").pop();
  const oldInStore = await new Promise((resolve) => {
    const req = indexedDB.open("asghari-namaz-offline");
    req.onsuccess = () => {
      const get = req.result.transaction("files", "readonly").objectStore("files").get(oldId);
      get.onsuccess = () => resolve(Boolean(get.result));
      get.onerror = () => resolve(true);
    };
    req.onerror = () => resolve(true);
  });
  return { status: r.status, url: body.url, oldStatus, newStatus, oldInStore };
}, { id: newMedia.id, oldUrl: newMedia.url });
check(
  "replaced picture removes the old file from local storage",
  mediaReplace.status === 200 && mediaReplace.url && mediaReplace.url !== newMedia.url && mediaReplace.oldStatus === 404 && mediaReplace.newStatus === 200 && mediaReplace.oldInStore === false,
  JSON.stringify(mediaReplace),
);
if (mediaReplace.url) currentMediaUrl = mediaReplace.url;

const audioUpload = await page.evaluate(async () => {
  const bytes = new Uint8Array(2000);
  bytes[0] = 0x52; bytes[1] = 0x49; bytes[2] = 0x46; bytes[3] = 0x46;
  const form = new FormData();
  form.append("file", new File([bytes], "test-tone.wav", { type: "audio/wav" }));
  const r = await fetch("/api/admin/upload", { method: "POST", body: form });
  const body = await r.json();
  let served = 0;
  if (body.url) served = (await (await fetch(body.url)).blob()).size;
  return { status: r.status, body, served };
});
check("admin audio upload works and is stored locally", audioUpload.status === 200 && audioUpload.served === 2000, JSON.stringify(audioUpload));
const shownAudio = await page.evaluate(async (url) => {
  const audio = new Audio();
  audio.src = url;
  await new Promise((r) => setTimeout(r, 300));
  return String(audio.src);
}, audioUpload.body.url);
check("uploaded audio is shown by an audio element", shownAudio.startsWith("blob:"), shownAudio);

const khutbaImg = await page.evaluate(async () => {
  const canvas = document.createElement("canvas");
  canvas.width = 200;
  canvas.height = 120;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#1A2250";
  ctx.fillRect(0, 0, 200, 120);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/png"));
  const form = new FormData();
  form.append("file", new File([blob], "khutba.png", { type: "image/png" }));
  form.append("slug", "first");
  const r = await fetch("/api/admin/khutba-image", { method: "POST", body: form });
  const body = await r.json();
  return { status: r.status, body };
});
check("khutba image upload works", khutbaImg.status === 200 && khutbaImg.body.url?.startsWith("/api/files/"), JSON.stringify(khutbaImg));

// ---- Content endpoints ----------------------------------------------------
const prayers = await api("/api/admin/prayers");
check("admin prayers list has 5 prayers", prayers.ok && prayers.data.length === 5, String(prayers.data?.length));
const prayerUpdate = await api(`/api/admin/prayers/${prayers.data[0].id}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...prayers.data[0], introUr: prayers.data[0].introUr }),
});
check("admin prayer update accepted", prayerUpdate.ok, String(prayerUpdate.status));

const units = await api("/api/admin/units?prayerKey=fajr&fiqh=hanafi");
check("admin units list works", units.ok && units.data.length > 0, String(units.data?.length));

const steps = await api("/api/admin/steps?section=salah&prayerKey=fajr&fiqh=hanafi");
check("admin steps list includes media", steps.ok && steps.data.length > 0 && steps.data[0].media?.url, String(steps.data?.length));
const firstStep = steps.data[0];
const stepUpdate = await api(`/api/admin/steps/${firstStep.id}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...firstStep, titleUr: firstStep.titleUr }),
});
check("admin step update returns media", stepUpdate.ok && stepUpdate.data.media?.id === firstStep.media.id, JSON.stringify(stepUpdate).slice(0, 160));
const unpublish = await api(`/api/admin/steps/${firstStep.id}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ mediaId: null, published: true }),
});
check("published step without photo is refused", unpublish.status === 400, String(unpublish.status));

const poses = await api("/api/admin/pose-image");
check("pose-image returns 16 prayer poses", poses.ok && poses.data.poses?.length === 16, String(poses.data?.poses?.length));
const poseSet = await api("/api/admin/pose-image", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ poseKey: "salah_qiyam", fiqh: "hanafi", mediaId: firstStep.media.id }),
});
check("pose-image assigns a photo to a prayer action", poseSet.ok && poseSet.data.updated > 0, JSON.stringify(poseSet));

const wuduImgs = await api("/api/admin/wudu-images");
check("wudu-images lists steps with media", wuduImgs.ok && wuduImgs.data.steps.length >= 10 && wuduImgs.data.steps.every((s) => s.media?.url), JSON.stringify({ n: wuduImgs.data.steps?.length }));

const blocks = await api("/api/admin/prayer-blocks?fiqh=hanafi");
check("prayer-blocks lists recitation blocks", blocks.ok && blocks.data.blocks.length > 5 && blocks.data.blocks.some((b) => b.blockKey === "fatiha" && b.files.length > 0), String(blocks.data.blocks?.length));
const blockSet = await api("/api/admin/prayer-blocks", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ fiqh: "hanafi", blockKey: "takbeer", action: "set", audioUrlAr: "/audio/prayer/takbeer.mp3" }),
});
check("prayer audio block update accepted", blockSet.ok && blockSet.data.steps > 0, JSON.stringify(blockSet));

const translations = await api("/api/admin/translations");
check("translations editor data loads", translations.ok && translations.data.blocks.length > 0 && translations.data.duas.length === 5 && translations.data.khutbas.length === 2, JSON.stringify({ blocks: translations.data.blocks?.length }));
const transSave = await api("/api/admin/translations", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ kind: "dua", id: translations.data.duas[0].id, titleUr: translations.data.duas[0].titleUr, titleSk: translations.data.duas[0].titleSk }),
});
check("translation save accepted", transSave.ok, JSON.stringify(transSave));

const khutba = await api("/api/admin/khutba");
check("khutba admin list has 2 khutbas", khutba.ok && khutba.data.length === 2, String(khutba.data?.length));

// Hadith workflow: add, edit, approve, publish (Super Admin only)
const hadithAdminList = await api("/api/admin/hadith");
check("admin hadith list has 6 hadiths", hadithAdminList.ok && hadithAdminList.data.length === 6, String(hadithAdminList.data?.length));
const publicHadith = await api("/api/hadith");
check(
  "public hadith list shows only approved published hadiths",
  publicHadith.ok && publicHadith.data.length === 6 && publicHadith.data.every((h) => h.approved && h.published),
  String(publicHadith.data?.length),
);
const hadithSource = hadithAdminList.data[0];
const hadithCreate = await api("/api/admin/hadith", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    order: 7,
    arabic: hadithSource.arabic,
    textUr: "ٹیسٹ اردو ترجمہ",
    textSk: "ٹیسٹ سرائیکی ترجمہ",
    textEn: "test english translation",
    reference: "ٹیسٹ حوالہ",
    grade: "ٹیسٹ درجہ",
    approved: false,
    published: false,
  }),
});
check("Super Admin adds a draft hadith", hadithCreate.ok && hadithCreate.data.id && hadithCreate.data.approved === false && hadithCreate.data.published === false, JSON.stringify(hadithCreate));
const draftHadithId = hadithCreate.data.id;
const draftPublic = await api("/api/hadith");
check("unapproved draft hadith is not public", draftPublic.data.length === 6 && !draftPublic.data.some((h) => h.id === draftHadithId), String(draftPublic.data?.length));
const earlyPublish = await api(`/api/admin/hadith/${draftHadithId}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ published: true }),
});
check("hadith cannot be published before approval", earlyPublish.status === 400, String(earlyPublish.status));
const hadithApprove = await api(`/api/admin/hadith/${draftHadithId}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ approved: true }),
});
check("Super Admin approves a hadith", hadithApprove.ok && hadithApprove.data.approved === true && hadithApprove.data.published === false, JSON.stringify(hadithApprove));
const approvedPublic = await api("/api/hadith");
check("approved but unpublished hadith stays hidden", approvedPublic.data.length === 6, String(approvedPublic.data?.length));
const hadithPublish = await api(`/api/admin/hadith/${draftHadithId}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ published: true }),
});
check("Super Admin publishes an approved hadith", hadithPublish.ok && hadithPublish.data.published === true, JSON.stringify(hadithPublish));
const publishedPublic = await api("/api/hadith");
check("published hadith appears in the public list", publishedPublic.data.length === 7 && publishedPublic.data.some((h) => h.id === draftHadithId), String(publishedPublic.data?.length));
const hadithEdit = await api(`/api/admin/hadith/${draftHadithId}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ textSk: "ترمیم شدہ سرائیکی ترجمہ" }),
});
check("Super Admin edits a hadith", hadithEdit.ok && hadithEdit.data.textSk === "ترمیم شدہ سرائیکی ترجمہ", JSON.stringify(hadithEdit).slice(0, 140));
const hadithDelete = await api(`/api/admin/hadith/${draftHadithId}`, { method: "DELETE" });
check("Super Admin deletes a hadith", hadithDelete.ok, JSON.stringify(hadithDelete));
const finalPublic = await api("/api/hadith");
check("deleted hadith leaves the public list", finalPublic.data.length === 6 && !finalPublic.data.some((h) => h.id === draftHadithId), String(finalPublic.data?.length));

const duasAdmin = await api("/api/admin/duas");
check("duas admin list has 5 duas", duasAdmin.ok && duasAdmin.data.length === 5, String(duasAdmin.data?.length));
const duaUpdate = await api(`/api/admin/duas/${duasAdmin.data[0].id}`, {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ...duasAdmin.data[0], order: duasAdmin.data[0].order }),
});
check("dua update accepted", duaUpdate.ok && duaUpdate.data.id === duasAdmin.data[0].id);
const azkarAdmin = await api("/api/admin/azkar");
check("azkar admin list has 4 azkar", azkarAdmin.ok && azkarAdmin.data.length === 4, String(azkarAdmin.data?.length));
const tasbeehAdmin = await api("/api/admin/tasbeeh");
check("tasbeeh admin list has 4 items", tasbeehAdmin.ok && tasbeehAdmin.data.length === 4, String(tasbeehAdmin.data?.length));

const mediaList = await api("/api/admin/media");
check("media list includes the uploaded photo", mediaList.ok && mediaList.data.some((m) => m.id === newMedia.id), String(mediaList.data?.length));
const mediaDelete = await api(`/api/admin/media/${newMedia.id}`, { method: "DELETE" });
check("media delete works", mediaDelete.ok);
const mediaGone = await page.evaluate(async (url) => {
  const status = (await fetch(url)).status;
  const id = url.split("/").pop();
  const inStore = await new Promise((resolve) => {
    const req = indexedDB.open("asghari-namaz-offline");
    req.onsuccess = () => {
      const get = req.result.transaction("files", "readonly").objectStore("files").get(id);
      get.onsuccess = () => resolve(Boolean(get.result));
      get.onerror = () => resolve(true);
    };
    req.onerror = () => resolve(true);
  });
  return { status, inStore };
}, currentMediaUrl);
check(
  "deleted picture removes its file from local storage",
  mediaGone.status === 404 && mediaGone.inStore === false,
  JSON.stringify(mediaGone),
);

// ---- Settings and registration switch ------------------------------------
const closed = await api("/api/admin/settings", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ appName: "اصغری نماز", supportEmail: "ejazmirani31@gmail.com", allowRegistration: false }),
});
check("settings can close registration", closed.ok && closed.data.allowRegistration === "false", JSON.stringify(closed));
const regBlocked = await api("/api/auth/register", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Closed", email: `closed${stamp}@test.local`, password: "TestPass12345" }),
});
check("registration is refused when closed", regBlocked.status === 403, String(regBlocked.status));
await api("/api/admin/settings", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ appName: "اصغری نماز", supportEmail: "ejazmirani31@gmail.com", allowRegistration: true }),
});

// ---- Demote and delete test account --------------------------------------
const demote = await api(`/api/admin/admins/${userId}`, { method: "DELETE" });
check("Super Admin can revoke admin access", demote.ok, JSON.stringify(demote));
const afterDemote = await api("/api/admin/users");
const demoted = afterDemote.data.find((u) => u.id === userId);
check("revoked Admin is a normal USER again", demoted?.role === "USER" && demoted?.permissions === "{}", JSON.stringify(demoted));
const removeUser = await api(`/api/admin/users/${userId}`, { method: "DELETE" });
check("Super Admin can delete a normal user", removeUser.ok, JSON.stringify(removeUser));

const auditLog = await api("/api/admin/audit");
check("audit log records admin actions", auditLog.ok && Array.isArray(auditLog.data) && auditLog.data.some((l) => l.action === "admin_promoted") && auditLog.data.some((l) => l.action === "admin_revoked") && auditLog.data.some((l) => l.action === "user_deleted"), String(auditLog.data?.length));

// Settings page password card (Super Admin)
await page.goto(base + "/admin/settings", { waitUntil: "domcontentloaded" });
await page.waitForSelector("text=اپنا پاس ورڈ بدلیں", { timeout: 15000 }).catch(() => {});
await page.waitForTimeout(500);
const settingsText = await page.locator("body").innerText();
check(
  "settings page shows app settings and password card",
  settingsText.includes("ایپ کی ترتیبات") && settingsText.includes("اپنا پاس ورڈ بدلیں") && settingsText.includes(ownerEmail),
  settingsText.slice(-200),
);

console.log("page errors:", pageErrors.slice(0, 5));
console.log(`\nSUMMARY passed=${passed} failed=${failed}`);
if (failures.length) console.log("FAILURES:\n" + failures.join("\n"));
await browser.close();
process.exit(failed ? 1 : 0);
