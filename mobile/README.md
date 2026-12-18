# Asghari Namaz — Android offline app

This folder contains the Android build of the Asghari Namaz web app. It reuses
the existing pages, components, styles and content from `../src` and
`../prisma/seed.db` without changing the web application.

- Version: 1.1.3 (versionCode 5)
- Application ID: `com.asghari.namaz`
- Application name: `Asghari Namaz`
- Minimum Android: 5.1 (API 22), target 34 (Android 14)
- Orientation: portrait
- Framework: Capacitor 6 + Vite (existing React pages bundled as local assets)
- Local database: SQLite (sql.js / SQLite WASM), saved to IndexedDB on the
  device after every change. It starts from the same `prisma/seed.db` snapshot
  as the web app: 5 prayers, 1,155 steps (1,039 salah, 105 jumuah, 11 wudu),
  33 units, 5 duas, 4 azkar, 4 tasbeeh, 2 khutbas, 6 hadiths, and 3 accounts.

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
  the server) and saved in IndexedDB with a metadata row in SQLite. Uploads
  are stored as local blob URLs for image and audio tags (`src/offline/files.ts`),
  so they display offline as well as on the web server.

Fixed in 1.1.1: an uploaded prayer picture was saved but the admin card showed
an empty image area, because `<img src="/api/files/...">` cannot reach the
local file store in the Android WebView. The image now loads from local
storage, and the same resolver covers uploaded audio.

Fixed in 1.1.2: deleting or replacing an admin picture now removes the old
file from the device's IndexedDB storage (and the server file store) when no
other record still uses it. The app storage no longer grows with old pictures.

## Hadith section (version 1.1.3)

The Home dashboard now shows a Hadith of Salah card between the prayer-times
dashboard and the feature cards. It shows one authentic hadith at a time and
rotates every 9 seconds with a smooth transition. Users can also swipe, use
the arrow buttons or tap the dots. Each card shows the Arabic text, the Urdu
translation, the Saraiki translation, the reference and the verified grade.
The section follows the app language (Urdu, English, Saraiki).

The 6 starter hadiths are verified Sahih al-Bukhari / Sahih Muslim narrations
(Bukhari 8, 527, 528, 574, 631; Muslim 16, 85, 233, 635, 667), stored in
`prisma/seed.db` (and added to an existing installed database once on update)
so the section works fully offline.

Only the Super Admin can open `/admin/hadith` to add, edit, approve and
publish hadiths. A hadith must be approved before it can be published, and only
approved + published hadiths are returned by the public `/api/hadith` list.
Ordinary users have read-only access; other admins get 401 from the hadith
management API.

All images, audio, fonts (Amiri, Noto Nastaliq Urdu, Inter), the SQLite
snapshot and the WebAssembly SQLite engine are packed inside the APK. No prayer
content is loaded from an external URL.

## Saraiki content (version 1.1.0)

The Saraiki fields in `prisma/seed.db` and in the seed/generator source files
now hold real Saraiki (Multani / Dera Ghazi Khan) text instead of English:

- 1,039 salah steps (54 unique Saraiki title/text fields), 11 wudu steps,
  5 duas, 4 azkar, 4 tasbeeh names and 5 prayer names/introductions.
- 108 unique English Saraiki fields (2,132 field values) were replaced.
- Arabic and Urdu text, and the 105 Jumuah steps and 2 khutbas, are unchanged.
- 0 Saraiki fields were left unchanged; all were translated as plain
  instructional text. A local scholar can still review the wording before
  publishing.

`prisma/upgrade-saraiki.ts` applies the translations to `prisma/seed.db`;
`src/lib/saraikiContent.ts` is the single source used by `prayerSequence.ts`,
`prisma/seed.ts` and `prisma/upgrade-salah.ts`.

## Offline prayer times

The Home screen calculates the five prayer times on the device with a local
sun-position calculation (University of Islamic Sciences, Karachi method:
Fajr 18°, Isha 18°, standard Asr, Maghrib at sunset). It first tries the
online aladhan API when internet and location (or the default Karachi
coordinates) are available. If the request fails, the calculated local times
stay on screen with the label **«آف لائن مقامی حساب · کراچی»** (or the user's
location if location was allowed). The app never shows invented times. If the
local calculation cannot be made (for example at very high latitude) and
internet is missing, the card says **«اوقات دستیاب نہیں»** and
**«انٹرنیٹ درکار ہے»**.

## Microphone and voice assistant

Android WebView does not provide a dependable Web Speech API. The app now has
a native Capacitor plugin `MobileVoice` (`MobileVoicePlugin.java`) that uses
Android `SpeechRecognizer` with the `RECORD_AUDIO` runtime permission. The
plugin is used by the voice assistant and by lesson voice commands when the
device has a speech recognition service. On the web build the existing browser
speech API is still used. If no speech service exists on the device, the
voice assistant shows **«وائس سپورٹ دستیاب نہیں»** and the lesson hides the
microphone button; no crash occurs. No microphone or location permission is
requested at startup.

## Install the APK

Copy `release/app-release.apk` (version 1.1.3) to the phone and open it.
Android will ask to allow installation from this source the first time. Accept
it, then open **Asghari Namaz** from the app list. The phone needs Android 5.1
or newer.

`release/app-debug.apk` is the debug build. `release/asghari-release.jks` is
the release signing key and `release/keystore-password.txt` holds its password.
Keep both private and back them up: Android only installs an update signed with
the same key.

Current release file:

- `release/app-release.apk` — 17,659,994 bytes
- SHA-256: `d095c0bfc606e28f14c8c72d63f0115d540c232cfd7a0d672e74c31bd17187e0`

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
node scripts/e2e-admin.mjs
```

## Testing report (2026-12-18, version 1.1.3)

Automated checks ran against the built web assets served from `dist/`, in
installed Google Chrome at a 390×844 phone viewport, with every request to a
non-local host blocked (airplane mode). Both suites pass:

- `scripts/e2e.mjs` — 79 passed, 0 failed: home, hadith section (6 local
  hadiths, Arabic/Urdu/Saraiki, reference and grade, position before feature
  cards, next button, swipe, automatic rotation within 10 seconds, Urdu /
  English / Saraiki language selection), login guard, Super Admin form login,
  admin panel open, 21 admin pages, 15 prayer/fiqh combinations (1,039 steps),
  Wudu, Jumuah, duas, azkar, lesson start/advance with Arabic and image,
  bundled fonts, 24 audio files, user registration, session after restart,
  SQLite edits after restart, user deactivation, RTL and overflow.
- `scripts/e2e-admin.mjs` — 68 passed, 0 failed: user create/edit/deactivate,
  admin promote/permission/revoke, Super Admin protection, limited-Admin
  blocks (API 401 and page notice), ordinary-user read-only hadith access,
  hadith add/edit/approve/publish/delete workflow (unapproved and unpublished
  hadiths stay hidden), image upload/serve/show/update/delete, old picture
  removal from local storage on replace and delete, audio upload/show, khutba
  image, prayers/units/steps/pose-image/wudu-images/prayer-blocks/
  translations/duas/azkar/tasbeeh/khutba lists and updates, settings,
  registration switch, audit log.

Type checks: root `npx tsc --noEmit` and mobile `npx tsc --noEmit -p .` pass.
`npm run build` and `npx cap sync android` pass.

Android emulator check (Android 14 / API 34, x86_64, airplane mode ON, Wi-Fi
and mobile data OFF, debug build through the WebView DevTools protocol):

- **45 passed, 0 failed**: home offline times (5 calculated times and the
  offline label), all content checks (Saraiki title/text on all 1,039 salah
  steps, 11 wudu steps, Jumuah steps, 2 khutbas, 5 duas, 4 azkar, 4 tasbeeh,
  5 prayers; Urdu and Arabic preserved; 40 bundled images loaded), signed-out
  login guard, Super Admin form login, admin stats, all 20 admin pages,
  Wudu page with images, lesson start, move to an Arabic step with title and
  image, pause, resume, replay and next, normal user registration with admin
  API blocked, Super Admin create user and promote limited Admin, limited
  Admin allowed user management and blocked from prayer content and settings,
  and Super Admin settings save.
- **Audio**: all 24 bundled MP3 files (the folder has 25 entries: 24 MP3 +
  `CREDITS.md`) loaded with a valid duration, played, advanced in time, paused,
  and replayed from the start. Four short files (`takbeer`, `salam`,
  `fatiha-03`, `ikhlas-02`) played to the `ended` event. Lesson controls
  (play, pause, resume, replay, next step) passed.
- **Persistence after force-stop and restart with airplane mode still ON**:
  4 passed, 0 failed (Super Admin session, created user, offline times, offline
  note).
- **Microphone**: `MobileVoice` plugin is registered; its `isAvailable` call
  returns false on this emulator (no speech recognition service is installed).
  The call fails safely with `unavailable` and the UI shows the clear
  fallback message; no crash and no startup permission prompt.
- **Uploaded picture (1.1.1)**: uploaded a test photo to the prayer pictures
  screen and assigned it to «نماز · نیت» (Hanafi). The admin card image loaded
  from a local blob URL with width 1600; all 11 prayer pose pictures showed.
- **Release APK 1.1.3 (hadith section)**: installed with `adb install -r` over
  the emulator's existing 1.1.1 app data (airplane mode ON). The existing
  database was upgraded in place with the Hadith table (6 rows), and the Home
  section rendered with Arabic, Urdu, Saraiki, reference and grade. Next
  button, swipe and automatic rotation all passed; page width had no
  horizontal overflow and the section stayed before the feature cards.
- **Release APK**: installed and launched on the emulator with no fatal log
  error. `apksigner verify` passes v1, v2 and v3. `aapt dump badging` shows
  `com.asghari.namaz`, versionCode 5, versionName 1.1.3, label
  `Asghari Namaz`, minSdk 22, targetSdk 34, portrait activity, permissions
  `INTERNET` and `RECORD_AUDIO`, and the `<queries>` entry for
  `android.speech.RecognitionService`. The APK contains
  `assets/public/offline/seed.db`, 24 prayer MP3 files and no `.env`, `.jks`
  or keystore file.

## Not tested on a physical phone

No physical Android device was connected to this computer. The emulator ran
with audio output disabled (`-no-audio`) and has no speech recognition
service. Therefore these items still need a check on a real phone:

- Audible sound from the speaker/headphones for all 24 MP3 files. Playback
  state, timing, pause, replay and completion were checked, but sound output
  was not heard.
- Real microphone speech recognition. The plugin and permission flow are built
  and fail safely on a device without a speech service, but actual Urdu voice
  commands were not tested on a device with a speech service.
- Touch feel and first-start time on a low-end phone.

## Offline limits (documented, not hidden)

- **Prayer times on the Home screen**: calculated locally when offline (see
  above). Because the app does not ask for location permission, the offline
  calculation uses the default city coordinates (Karachi) unless the browser
  grants location. The calculation uses the device time zone. When internet
  is available, the online API is used and the screen shows «آن لائن اوقات».
- **Admin changes in the APK are local to the device.** They are saved in the
  app's SQLite database on the same phone and do not sync to the website or to
  another phone. Online administration still happens on the server site.
- **Password reset by email** needs the online server. Admin "reset link"
  returns an offline error. The Super Admin can change the password in Settings
  inside the app.
- **Voice assistant / microphone** uses the native Android speech service when
  present. If the phone has no speech recognition service, the assistant shows
  its "not available" message and the lesson hides the microphone button.
- **Text-to-speech** for steps without a recording uses the device WebView
  voice. Where no voice is installed, the lesson waits a reading time and moves
  on. Ahle Tashie Qunut and Tasbihat have no recordings in the source data.
- **App updates** replace the web assets. User progress and local admin edits
  stay in IndexedDB unless the app data is cleared or the app is uninstalled.
- **Local admin accounts** are copied from the shipped `seed.db` with bcrypt
  hashes (no plaintext password is stored in the APK). Only the device owner
  can use them on that device.

## Android side

- `AndroidManifest.xml`: portrait orientation, `adjustResize` keyboard mode,
  `supportsRtl="true"`, permissions `INTERNET` and `RECORD_AUDIO` (requested at
  run time only when the user taps the microphone), and a `<queries>` entry
  for `android.speech.RecognitionService`.
- `MobileVoicePlugin.java` + `MainActivity.java`: native speech recognition
  bridge. `src/nativeVoice.ts` connects it to the shared voice UI.
- Back button (`src/main.tsx`): goes back inside the app; on the Home screen it
  sends the app to the background instead of closing it.
- Location (`src/main.tsx`): in the native app the browser location request is
  answered as denied before the page loads. This prevents an Android WebView
  crash in Capacitor when the Home page asks for GPS too early.
- Icons and splash screens are generated from the existing logo by
  `scripts/generate-android-assets.mjs`.
