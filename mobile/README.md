# Asghari Namaz — Android offline app

This folder contains the Android build of the Asghari Namaz web app. It reuses
the existing pages, components, styles and content from `../src` and
`../prisma/seed.db` without changing the web application.

- Application ID: `com.asghari.namaz`
- Application name: `Asghari Namaz`
- Minimum Android: 5.1 (API 22), target 34 (Android 14)
- Orientation: portrait
- Framework: Capacitor 6 + Vite (existing React pages bundled as local assets)
- Local database: SQLite (sql.js / SQLite WASM), saved to IndexedDB on the
  device after every change. It starts from the same `prisma/seed.db` snapshot
  as the web app: 5 prayers, 1,155 steps (1,039 with a photo, which the API
  shows), 33 units, 5 duas, 4 azkar, 4 tasbeeh, 2 khutbas, and 3 accounts.

## How the offline mode works

The existing pages call `fetch("/api/...")`. In the Android build a small
offline layer (`src/offline/api.ts`) answers those same calls from the local
SQLite database instead of a server. That covers:

- Login, registration, logout, current user (bcrypt hashes, same role and
  permission rules, deactivated accounts blocked on the next request).
- Super Admin password change in Settings (no email needed).
- Prayer list, steps, units, Wudu, Jumuah, duas, azkar, tasbeeh, khutbas.
- The admin panel: dashboard counts, users (create, edit, activate/deactivate,
  delete), admins (list, promote, revoke), permissions, audit log, settings,
  prayers, units, steps, media, photo uploads, prayer-action images, Wudu
  images, prayer audio blocks, translations, duas, azkar, tasbeeh, khutbas.
- Uploaded images are resized to 1600×1000 WebP in the WebView (same rule as
  the server) and saved in IndexedDB with a metadata row in SQLite.

All images, audio (24 recitation files), fonts (Amiri, Noto Nastaliq Urdu,
Inter), the SQLite snapshot and the WebAssembly SQLite engine are packed inside
the APK. No prayer content is loaded from an external URL.

## Install the APK

Copy `release/app-release.apk` to the phone and open it. Android will ask to
allow installation from this source the first time. Accept it, then open
**Asghari Namaz** from the app list.

`release/app-debug.apk` is the debug build. `release/asghari-release.jks` is
the release signing key and `release/keystore-password.txt` holds its password.
Keep both private and back them up: Android only installs an update signed with
the same key.

## Build from source

Prerequisites: Node.js 20+, JDK 17, Android SDK with platform 34 and
build-tools 34.0.0, and (optional) Android Studio.

```bash
cd mobile
npm install
npm run build          # copies media + seed.db, builds the web assets to dist/
npx cap sync android   # copies dist/ into android/app/src/main/assets/public
cd android
./gradlew assembleDebug
# or: ./gradlew assembleRelease  (then zipalign + apksigner for a signed APK)
```

`android/local.properties` must point to the Android SDK (`sdk.dir=...`).

Android Studio: open the `mobile/android` folder as a project.

Release signing (use your own key and keep it safe):

```bash
keytool -genkeypair -v -keystore asghari-release.jks -alias asghari \
  -keyalg RSA -keysize 2048 -validity 10000
./gradlew assembleRelease
zipalign -v -p 4 app/build/outputs/apk/release/app-release-unsigned.apk aligned.apk
apksigner sign --ks asghari-release.jks --out app-release.apk aligned.apk
```

## Test the web layer

```bash
cd mobile
npm run preview          # http://127.0.0.1:4173
node scripts/e2e.mjs     # Chrome, phone viewport, external hosts blocked
```

## Testing report

Automated checks run on 2026-12-17 against the built web assets served from
`dist/`, in installed Google Chrome at a 390×844 phone viewport, with every
request to a non-local host blocked (airplane mode). Both suites pass:

- `scripts/e2e.mjs` — 69 passed, 0 failed: home, login guard, Super Admin
  form login, admin panel open, 20 admin pages, 15 prayer/fiqh combinations,
  Wudu, Jumuah, duas, azkar, lesson start/advance with Arabic and image,
  bundled fonts, 24 audio files, user registration, session after restart,
  SQLite edits after restart, user deactivation, RTL and overflow.
- `scripts/e2e-admin.mjs` — 49 passed, 0 failed: user create/edit/deactivate,
  admin promote/permission/revoke, Super Admin protection, limited-Admin
  blocks (API 401 and page notice), image upload/serve/update/delete, audio
  upload, khutba image, prayers/units/steps/pose-image/wudu-images/
  prayer-blocks/translations/duas/azkar/tasbeeh/khutba lists and updates,
  settings, registration switch, audit log.

Android build checks: `assembleDebug` and `assembleRelease` succeeded; the
release APK is zipaligned and passes `apksigner verify` (v1, v2, v3).
`aapt dump badging` shows `com.asghari.namaz`, label `Asghari Namaz`, minSdk
22, targetSdk 34, portrait activity, and only the `INTERNET` permission. The
APK contains `offline/seed.db`, `sql-wasm-browser.wasm`, 16 font files, 24
prayer MP3 files and the placed images; no `.env`, `.jks` or password file is
inside the APK.

Android emulator check (2026-12-17, Android 14 / API 34, x86_64, airplane mode
ON with Wi-Fi and mobile data off):

- Debug APK installed and started. The first build crashed on launch because
the Home page asked for GPS before Capacitor's Android permission launcher was
ready. The native shell now answers that request as denied (no location
permission is requested) and the Home page uses its default city coordinates.
- After the fix, 21 on-device checks passed in the real WebView: RTL home,
fonts, signed-out start, login guard, Super Admin form login, admin stats, all
20 admin pages, all 15 prayer/fiqh sets (1,039 steps with photos), Wudu images,
Jumuah steps and 2 khutbas, lesson photo display, MP3 fetch and decode (duration
read from the audio file), lesson start and advance, duas/azkar/tasbeeh counts,
and Super Admin user create/promote and settings save.
- A full force-stop and restart kept the Super Admin session and the saved
SQLite changes (2 checks passed).
- Limited Admin check on device: opened users (200), blocked from steps,
settings and audit (401), blocked from changing roles (403), Super Admin row
protected (403); owner session restored (4 checks passed).
- Android back button: back on an inner page returns to Home and stays in the
app; back on Home moves the app to the background and keeps its process alive.
- Real touch input on the Namazein tile opened `/learn/salah`.
- No crash or fatal WebView log lines after the fix.
- The signed release APK was also installed and started on the same emulator
with no crash.

Not tested on a physical phone: audible sound output (the emulator ran with
audio disabled, so playback was checked by file fetch, decode and duration
only), first-start time on a low-end phone, and touch feel. Check these on a
physical device before publishing.

## Offline limits (documented, not hidden)

- **Prayer times on the Home screen** use `api.aladhan.com` and need internet.
  The Android app does not ask for location permission; it uses the default
  city coordinates (Karachi). Without internet the card shows "اوقات دستیاب
  نہیں". Nothing else needs it.
- **Admin changes in the APK are local to the device.** They are saved in the
  app's SQLite database on the same phone and do not sync to the website or to
  another phone. Online administration still happens on the server site.
- **Password reset by email** needs the online server. Admin "reset link"
  returns an offline error. The Super Admin can change the password in Settings
  inside the app.
- **Voice assistant / microphone** uses the browser speech API. Android WebView
  does not provide speech recognition, so the microphone button shows its
  "not available" message. Lesson narration uses the bundled recordings.
- **Text-to-speech** for steps without a recording uses the device WebView
  voice. Where no voice is installed, the lesson waits a reading time and moves
  on. Ahle Tashie Qunut and Tasbihat have no recordings in the source data.
- **Saraiki text**: steps, duas and azkar store English ("Roman") text in the
  Saraiki fields in the existing database. It was kept as it is. The 2 khutbas
  have real Saraiki text.
- **App updates** replace the web assets. User progress and local admin edits
  stay in IndexedDB unless the app data is cleared or the app is uninstalled.
- **Local admin accounts** are copied from the shipped `seed.db` with bcrypt
  hashes (no plaintext password is stored in the APK). Only the device owner
  can use them on that device.

## Android side

- `AndroidManifest.xml`: portrait orientation, `adjustResize` keyboard mode,
  `supportsRtl="true"`, only the `INTERNET` permission (for the optional prayer
  times). No storage, location or microphone permissions.
- Back button (`src/main.tsx`): goes back inside the app; on the Home screen it
  sends the app to the background instead of closing it.
- Location (`src/main.tsx`): in the native app the browser location request is
  answered as denied before the page loads. This prevents an Android WebView
  crash in Capacitor when the Home page asks for GPS too early.
- Icons and splash screens are generated from the existing logo by
  `scripts/generate-android-assets.mjs`.
