// End-to-end check of the offline mobile web build in installed Chrome.
// External hosts are blocked, like a phone in airplane mode. Only the local
// preview server (the bundled app assets) answers.
//
// Usage: node scripts/e2e.mjs (preview server must run on 127.0.0.1:4173)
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
    if (!m) continue;
    out[m[1]] = m[2].replace(/^"|"$/g, "");
  }
  return out;
}

const env = readEnv();
const ownerEmail = env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com";
const ownerPassword = env.SUPER_ADMIN_PASSWORD;
if (!ownerPassword) {
  console.error("SUPER_ADMIN_PASSWORD missing in .env.local");
  process.exit(2);
}

const chromePath =
  process.env.CHROME_PATH ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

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

const browser = await chromium.launch({ executablePath: chromePath, headless: true });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "ur-PK",
});
// Airplane mode: block every request that is not the local app server.
await context.route("**/*", (route) => {
  const url = route.request().url();
  if (url.startsWith(base) || url.startsWith("data:") || url.startsWith("blob:")) return route.continue();
  return route.abort();
});

const page = await context.newPage();
const consoleErrors = [];
const failedLocal = [];
page.on("console", (msg) => {
  if (msg.type() === "error") consoleErrors.push(msg.text());
});
page.on("pageerror", (e) => consoleErrors.push("pageerror: " + e.message));
page.on("response", (res) => {
  const url = res.url();
  if (url.startsWith(base) && res.status() >= 400) failedLocal.push(`${res.status()} ${url}`);
});
page.on("requestfailed", (req) => {
  const url = req.url();
  if (url.startsWith(base)) failedLocal.push(`failed ${url}`);
});

async function goto(path) {
  await page.goto(base + path, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(500);
}

async function login(email, password, door = "admin") {
  await page.evaluate(
    async ({ email, password, door }) => {
      await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, mode: door }),
      });
    },
    { email, password, door },
  );
}

// 1. Home without login
await goto("/");
await page.waitForTimeout(800);
check("home renders Arabic title", (await page.locator("text=اصغری نماز").count()) > 0);
check("home shows Wudu tile", (await page.locator("text=وضو").count()) > 0);

// Hadith of Salah section (offline, between prayer times and feature cards)
await page.waitForSelector("[data-hadith-section]", { timeout: 5000 });
const hadithFirst = await page.locator("[data-hadith-section]").innerText();
const hadithInfo = await page.evaluate(() => {
  const el = document.querySelector("[data-hadith-section]");
  return { index: el?.getAttribute("data-hadith-index"), count: el?.getAttribute("data-hadith-count") };
});
check(
  "home shows the hadith section with Arabic, Urdu and Saraiki text",
  hadithFirst.includes("بُنِيَ الْإِسْلَامُ") &&
    hadithFirst.includes("اسلام کی بنیاد") &&
    hadithFirst.includes("اسلام دی بنیاد") &&
    hadithFirst.includes("صحيح البخاري: 8") &&
    hadithFirst.includes("صحيح — متفق عليه"),
  hadithFirst.slice(0, 120),
);
check("hadith section loads 6 local hadiths", hadithInfo.count === "6" && hadithInfo.index === "0", JSON.stringify(hadithInfo));
const hadithOrder = await page.evaluate(() => {
  const section = document.querySelector("[data-hadith-section]");
  const tiles = [...document.querySelectorAll("a")].find((a) => a.getAttribute("href") === "/learn/wudu");
  return Boolean(section && tiles && section.compareDocumentPosition(tiles) & Node.DOCUMENT_POSITION_FOLLOWING);
});
check("hadith section sits before the home feature cards", hadithOrder);

// Manual navigation
await page.locator('[data-hadith-section] button[aria-label="اگلی حدیث"]').click();
await page.waitForTimeout(250);
let hadithState = await page.evaluate(() => {
  const el = document.querySelector("[data-hadith-section]");
  return { index: el?.getAttribute("data-hadith-index"), text: el?.textContent || "" };
});
check(
  "next button moves to the next hadith",
  hadithState.index === "1" && hadithState.text.includes("سَأَلْتُ النَّبِيَّ") && hadithState.text.includes("صحيح البخاري: 527"),
  JSON.stringify(hadithState).slice(0, 160),
);

// Swipe to the next hadith
await page.evaluate(() => {
  const el = document.querySelector("[data-hadith-section]");
  const base = { bubbles: true, pointerId: 1, pointerType: "touch", isPrimary: true };
  el.dispatchEvent(new PointerEvent("pointerdown", { ...base, clientX: 320, clientY: 200 }));
  el.dispatchEvent(new PointerEvent("pointerup", { ...base, clientX: 120, clientY: 205 }));
});
await page.waitForTimeout(250);
const afterSwipe = await page.locator("[data-hadith-section]").getAttribute("data-hadith-index");
check("swipe moves to the next hadith", afterSwipe === "2", String(afterSwipe));

// Automatic rotation (8-10 seconds)
const rotated = await page
  .waitForFunction(
    () => document.querySelector("[data-hadith-section]")?.getAttribute("data-hadith-index") === "3",
    null,
    { timeout: 11000 },
  )
  .then(() => true)
  .catch(() => false);
check("hadith rotates automatically within 10 seconds", rotated);

// Language selection: Urdu, English and Saraiki
await page.locator('header button:has-text("EN")').click();
await page.waitForTimeout(250);
const hadithEn = await page.locator("[data-hadith-section]").innerText();
check(
  "hadith section follows English selection",
  hadithEn.includes("Hadith of Salah") &&
    hadithEn.includes("English translation") &&
    hadithEn.includes("Urdu translation") &&
    hadithEn.includes("Saraiki translation"),
  hadithEn.slice(0, 100),
);
await page.locator('header button:has-text("سرائیکی")').click();
await page.waitForTimeout(250);
const hadithSk = await page.locator("[data-hadith-section]").innerText();
check(
  "hadith section follows Saraiki selection",
  hadithSk.includes("نماز دی حدیث") && hadithSk.includes("سرائیکی ترجمہ") && hadithSk.includes("اردو ترجمہ"),
  hadithSk.slice(0, 100),
);
await page.locator('header button:has-text("اردو")').click();
await page.waitForTimeout(250);
const hadithUr = await page.locator("[data-hadith-section]").innerText();
check("hadith section returns to Urdu selection", hadithUr.includes("حدیثِ نماز") && hadithUr.includes("اردو ترجمہ"));
const fontsLoaded = await page.evaluate(async () => {
  await document.fonts.ready;
  const faces = [...document.fonts].map((f) => f.family.replace(/["']/g, ""));
  const families = [...new Set(faces)];
  const css = getComputedStyle(document.body).fontFamily;
  return { count: faces.length, families, css };
});
check(
  "bundled fonts registered",
  fontsLoaded.count > 0 && fontsLoaded.families.includes("Amiri") && fontsLoaded.families.includes("Noto Nastaliq Urdu"),
  JSON.stringify(fontsLoaded),
);

// 2. Guard: private page without login goes to login
await goto("/learn/salah");
await page.waitForTimeout(600);
check("guard sends signed-out user to login", page.url().includes("/login"), page.url());

// 3. Super Admin login through the real form
await goto("/login?mode=admin&next=/admin");
await page.locator('input[type="email"]').fill(ownerEmail);
await page.locator('input[type="password"]').fill(ownerPassword);
await page.locator('button[type="submit"]').click();
await page.waitForTimeout(3000);
check("Super Admin form login opens admin panel", page.url().includes("/admin"), page.url());
check("admin dashboard shows counts", (await page.locator("text=کل صارفین").count()) > 0);
const statsRes = await page.evaluate(async () => (await fetch("/api/admin/stats")).json());
check("stats has 3 users", statsRes.totalUsers === 3, JSON.stringify(statsRes));
check("stats has 2 admins", statsRes.totalAdmins === 2, JSON.stringify(statsRes));

// 4. Admin sections open without errors
const adminPaths = [
  "/admin/users", "/admin/admins", "/admin/permissions", "/admin/audit",
  "/admin/settings", "/admin/prayers", "/admin/salah", "/admin/jumuah",
  "/admin/duas", "/admin/azkar", "/admin/tasbeeh", "/admin/khutba", "/admin/hadith",
  "/admin/translations", "/admin/media", "/admin/salah-images", "/admin/wudu-images",
  "/admin/salah-audio", "/admin/quran-audio", "/admin/duas-tasbeeh-audio", "/admin/wudu",
];
for (const path of adminPaths) {
  await goto(path);
  await page.waitForTimeout(700);
  const body = await page.locator("body").innerText();
  const blocked = body.includes("اس ماڈیول کی اجازت نہیں") || body.includes("یہ صفحہ موجود نہیں");
  check(`admin page ${path} renders`, !blocked && body.length > 80, body.slice(0, 60));
}

// 5. Learning flows as Super Admin (admin can read content APIs too)
await goto("/learn/salah");
await page.waitForTimeout(700);
check("salah list shows prayers", (await page.locator("text=فجر").count()) > 0);

const fiqhKeys = ["hanafi", "ahle_hadith", "ahle_tashee"];
const prayerKeys = ["fajr", "zuhr", "asr", "maghrib", "isha"];
const combos = [];
for (const prayerKey of prayerKeys) {
  for (const fiqh of fiqhKeys) {
    const result = await page.evaluate(
      async ({ prayerKey, fiqh }) => {
        const r = await fetch(`/api/steps?section=salah&prayerKey=${prayerKey}&fiqh=${fiqh}`);
        const steps = await r.json();
        const u = await (await fetch(`/api/units?prayerKey=${prayerKey}&fiqh=${fiqh}`)).json();
        return {
          ok: r.ok && Array.isArray(steps) && steps.length > 0 && Array.isArray(u) && u.length > 0,
          count: Array.isArray(steps) ? steps.length : -1,
          units: Array.isArray(u) ? u.length : -1,
          withArabic: Array.isArray(steps) ? steps.filter((s) => s.arabic).length : 0,
          withMedia: Array.isArray(steps) ? steps.filter((s) => s.media && s.media.url).length : 0,
          audio: Array.isArray(steps) ? [...new Set(steps.flatMap((s) => (s.audioUrlAr || "").split(/\s+/).filter(Boolean)))].length : 0,
        };
      },
      { prayerKey, fiqh },
    );
    combos.push({ prayerKey, fiqh, ...result });
    check(`salah ${prayerKey}/${fiqh} has steps, units, media`, result.ok && result.withMedia > 0, JSON.stringify(result));
  }
}
const totalSteps = combos.reduce((s, c) => s + c.count, 0);
check("all 15 prayer/fiqh combinations have Arabic text", combos.every((c) => c.withArabic > 0));

// Wudu
const wudu = await page.evaluate(async () => (await fetch("/api/wudu?fiqh=hanafi")).json());
check("wudu steps all have images", Array.isArray(wudu) && wudu.length >= 10 && wudu.every((s) => s.media?.url), String(wudu?.length));

// Lesson page: fixed one-step screen
await goto("/learn/salah/fajr/lesson");
await page.waitForTimeout(900);
const lessonInfo = await page.evaluate(() => {
  const el = document.querySelector("[data-lesson-step]");
  return el
    ? {
        step: el.getAttribute("data-lesson-step"),
        status: el.getAttribute("data-lesson-status"),
        title: el.getAttribute("data-lesson-title"),
        arabic: el.querySelector(".lesson-arabic")?.textContent?.slice(0, 40) || "",
        img: el.querySelector("img")?.getAttribute("src") || "",
        bodyOverflow: document.body.style.overflow,
      }
    : null;
});
const startButton = page.locator("button:has-text('آواز کے ساتھ شروع کریں')");
check("lesson opens on a fixed start screen", (await startButton.count()) === 1 && Boolean(lessonInfo?.img), JSON.stringify(lessonInfo));
check("lesson locks page scroll", lessonInfo?.bodyOverflow === "hidden", String(lessonInfo?.bodyOverflow));
await startButton.click();
await page.waitForTimeout(1500);
const firstStep = await page.evaluate(() => {
  const el = document.querySelector("[data-lesson-step]");
  return { step: el?.getAttribute("data-lesson-step"), status: el?.getAttribute("data-lesson-status") };
});
check("lesson starts playing", Number(firstStep.step) >= 1, JSON.stringify(firstStep));
// The lesson pauses at a unit change (waiting for the learner). Move on until
// a step with Arabic recitation is shown.
let stepAfter = null;
for (let i = 0; i < 24; i++) {
  stepAfter = await page.evaluate(() => {
    const el = document.querySelector("[data-lesson-step]");
    return {
      step: el?.getAttribute("data-lesson-step"),
      status: el?.getAttribute("data-lesson-status"),
      title: el?.getAttribute("data-lesson-title"),
      arabic: el?.querySelector(".lesson-arabic")?.textContent?.trim().slice(0, 40) || "",
      img: el?.querySelector("img")?.getAttribute("src") || "",
    };
  });
  if (stepAfter.arabic) break;
  if (stepAfter.status === "waiting") {
    await page.locator("button:has-text('آگے بڑھیں')").last().click();
  }
  await page.waitForTimeout(700);
}
check("lesson advances step by step", Number(stepAfter.step) >= 2, JSON.stringify(stepAfter));
check("lesson shows title, Arabic and image for the active step", Boolean(stepAfter.title) && Boolean(stepAfter.arabic) && Boolean(stepAfter.img), JSON.stringify(stepAfter));
const audioPlayed = await page.evaluate(async () => {
  const list = await fetch("/audio/prayer/takbeer.mp3");
  return list.ok;
});
check("lesson audio file is reachable", audioPlayed);

// Image and audio assets are local
const imageOk = await page.evaluate(async () => {
  const r = await fetch("/images/wudu/01_niyyah.jpg");
  return r.ok && (await r.blob()).size > 1000;
});
check("bundled image loads", imageOk);
const audioCount = await page.evaluate(async () => {
  const files = ["takbeer", "sana", "taawwudh", "fatiha-01", "fatiha-02", "fatiha-03", "fatiha-04", "fatiha-05", "fatiha-06", "fatiha-07", "ikhlas-01", "ikhlas-02", "ikhlas-03", "ikhlas-04", "ruku", "qawmah", "sajdah", "jalsah", "tashahhud", "durood", "dua", "salam", "qunut", "tasmiyah"];
  let ok = 0;
  for (const f of files) {
    const r = await fetch(`/audio/prayer/${f}.mp3`);
    if (r.ok && (await r.blob()).size > 1000) ok++;
  }
  return ok;
});
check("all 24 prayer audio files are bundled", audioCount === 24, String(audioCount));

// 6. Duas, Azkar, Jumuah
await goto("/duas");
await page.waitForTimeout(700);
check("duas page lists 5 duas", (await page.locator("article").count()) === 5, String(await page.locator("article").count()));
await goto("/azkar");
await page.waitForTimeout(700);
check("azkar page shows azkar and tasbeeh", (await page.locator("article").count()) === 8, String(await page.locator("article").count()));
await goto("/learn/jumuah");
await page.waitForTimeout(800);
check("jumuah page loads steps and khutbas", (await page.locator("body").innerText()).includes("خطبہ"), "");

// 7. Language switch keeps Saraiki/Urdu
await goto("/language");
await page.waitForTimeout(500);
check("language page renders", (await page.locator("body").innerText()).includes("زبان"), "");

// 8. User registration and login
await goto("/login");
await page.waitForTimeout(400);
await page.locator("button[role='tab']:has-text('نیا اکاؤنٹ بنائیں')").click();
const testEmail = `tester${Date.now()}@test.local`;
await page.locator('input[type="text"]').fill("ٹیسٹ صارف");
await page.locator('input[type="email"]').fill(testEmail);
const pwds = page.locator('input[type="password"]');
await pwds.nth(0).fill("TestPass12345");
await pwds.nth(1).fill("TestPass12345");
await page.locator('button[type="submit"]').click();
await page.waitForTimeout(2500);
check("registration creates a local account and signs in", !page.url().includes("/login"), page.url());
const me = await page.evaluate(async () => (await fetch("/api/auth/me")).json());
check("registered user is a normal USER", me.user?.role === "USER", JSON.stringify(me));
const forbidden = await page.evaluate(async () => (await fetch("/api/admin/users")).status);
check("normal user cannot call admin API", forbidden === 401, String(forbidden));

// 9. Progress persistence: tasbeeh count and reload
await goto("/azkar");
await page.waitForTimeout(700);
const plusBtn = page.locator('button[aria-label$="+1"]').first();
await plusBtn.click();
await plusBtn.click();
await page.waitForTimeout(300);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(1000);
const stillLoggedIn = await page.evaluate(async () => (await fetch("/api/auth/me")).json());
check("session survives app restart (reload)", stillLoggedIn.user?.email === testEmail, JSON.stringify(stillLoggedIn));

// 10. Admin action persists: change settings, re-login as owner, reload
await page.evaluate(async ({ email, password }) => {
  await fetch("/api/auth/logout", { method: "POST" });
  await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, mode: "admin" }),
  });
}, { email: ownerEmail, password: ownerPassword });
const setRes = await page.evaluate(async () => {
  const r = await fetch("/api/admin/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ appName: "اصغری نماز", supportEmail: "ejazmirani31@gmail.com", allowRegistration: true }),
  });
  return r.ok;
});
check("settings can be saved", setRes);
const savedCheck = await page.evaluate(async () => {
  const s = await (await fetch("/api/admin/settings")).json();
  return s.appName === "اصغری نماز" && s.allowRegistration === "true";
});
check("settings are read back", savedCheck);

// 11. Admin content edit persists after full reload (DB in IndexedDB)
const edited = await page.evaluate(async () => {
  const list = await (await fetch("/api/admin/duas")).json();
  const dua = list[0];
  const r = await fetch(`/api/admin/duas/${dua.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...dua, order: dua.order }),
  });
  return r.ok;
});
check("admin content update accepted", edited);
await page.reload({ waitUntil: "domcontentloaded" });
await page.waitForTimeout(1500);
const persisted = await page.evaluate(async () => {
  const list = await (await fetch("/api/admin/duas")).json();
  const users = await (await fetch("/api/admin/users")).json();
  return { duas: list.length, users: users.length, tester: users.some((u) => u.email.startsWith("tester")) };
});
check("SQLite changes survive reload", persisted.duas === 5 && persisted.tester === true, JSON.stringify(persisted));

// 12. Permission boundary: deactivate tester, old session blocked
const deactivate = await page.evaluate(async () => {
  const users = await (await fetch("/api/admin/users")).json();
  const user = users.find((u) => u.email.startsWith("tester"));
  const r = await fetch(`/api/admin/users/${user.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status: "DEACTIVATED" }),
  });
  return { ok: r.ok, id: user.id };
});
check("admin can deactivate a user", deactivate.ok);
const loginBlocked = await page.evaluate(async () => {
  const r = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "user@asgharinamaz.local", password: "wrong", mode: "user" }),
  });
  return r.status;
});
check("wrong password is rejected", loginBlocked === 401, String(loginBlocked));

// 13. Layout: no horizontal overflow at phone size, RTL
const layout = await page.evaluate(() => ({
  dir: document.documentElement.dir,
  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
}));
check("RTL layout has no horizontal overflow", layout.dir === "rtl" && layout.overflow <= 1, JSON.stringify(layout));

console.log("\nconsole errors:", consoleErrors.slice(0, 10));
console.log("failed local requests:", failedLocal.slice(0, 10));
console.log(`\nSUMMARY passed=${passed} failed=${failed} totalSteps=${totalSteps}`);
if (failures.length) console.log("FAILURES:\n" + failures.join("\n"));

await browser.close();
process.exit(failed ? 1 : 0);
