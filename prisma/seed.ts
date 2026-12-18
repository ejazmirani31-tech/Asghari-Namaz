import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { buildPrayerSteps, FIQH_KEYS } from "../src/lib/prayerSequence";
import { buildJumuahSteps } from "../src/lib/jumuahContent";
import { KHUTBA_CONTENT } from "../src/lib/khutbaContent";
import { HADITH_CONTENT } from "../src/lib/hadithContent";
import { SARAIKI_WUDU, SARAIKI_PRAYERS, SARAIKI_DUAS, SARAIKI_AZKAR, SARAIKI_TASBEEH } from "../src/lib/saraikiContent";

const prisma = new PrismaClient();

const wuduSteps = [
  { order: 1, titleUr: "نیت", titleEn: "Intention", textUr: "دل میں وضو کی نیت کریں۔", textEn: "Make intention in heart.", tag: null, img: "/images/wudu/01_niyyah.jpg" },
  { order: 2, titleUr: "بسم اللہ", titleEn: "Bismillah", textUr: "بسم اللہ پڑھیں اور ہاتھ دھونا شروع کریں۔", textEn: "Say Bismillah and begin.", arabic: "بِسْمِ اللّٰهِ", img: "/images/wudu/02_hands.jpg" },
  { order: 3, titleUr: "ہاتھ دھونا", titleEn: "Wash hands", textUr: "دونوں ہاتھ کلائیوں تک تین بار دھوئیں۔", textEn: "Wash both hands up to wrists three times.", img: "/images/wudu/02_hands.jpg", reps: 3 },
  { order: 4, titleUr: "کلی کرنا", titleEn: "Rinse mouth", textUr: "تین بار کلی کریں۔", textEn: "Rinse mouth three times.", img: "/images/wudu/03_mouth.jpg", reps: 3 },
  { order: 5, titleUr: "ناک صاف کرنا", titleEn: "Clean nose", textUr: "تین بار ناک میں پانی ڈال کر صاف کریں۔", textEn: "Clean nose three times.", img: "/images/wudu/07_nose.jpg", reps: 3 },
  { order: 6, titleUr: "چہرہ دھونا (فرض)", titleEn: "Wash face", textUr: "چہرہ (کانوں کے درمیان سے ٹھوڑی تک) تین بار دھوئیں۔", textEn: "Wash face three times.", tag: "فرض", img: "/images/wudu/04_face.jpg", reps: 3 },
  { order: 7, titleUr: "بازو دھونا (فرض)", titleEn: "Wash arms", textUr: "پہلے دائیں پھر بائیں بازو کہنیوں تک تین بار دھوئیں۔", textEn: "Wash arms to elbows three times, right then left.", tag: "فرض", img: "/images/wudu/05_arms.jpg", reps: 3 },
  { order: 8, titleUr: "سر کا مسح (فرض)", titleEn: "Wipe head", textUr: "سر کا مسح ایک بار کریں۔", textEn: "Wipe head once.", tag: "فرض", img: "/images/wudu/06_head.jpg", reps: 1 },
  { order: 9, titleUr: "کانوں کا مسح", titleEn: "Wipe ears", textUr: "کانوں کا مسح ایک بار کریں۔", textEn: "Wipe ears once.", img: "/images/wudu/08_ears.jpg", reps: 1 },
  { order: 10, titleUr: "پاؤں دھونا (فرض)", titleEn: "Wash feet", textUr: "پہلے دائیں پھر بائیں پاؤں ٹخنوں تک تین بار دھوئیں۔", textEn: "Wash feet to ankles three times, right then left.", tag: "فرض", img: "/images/wudu/09_feet.jpg", reps: 3 },
  { order: 11, titleUr: "وضو کے بعد کی دعا", titleEn: "Dua after Wudu", textUr: "وضو کے بعد یہ دعا پڑھیں۔", textEn: "Recite dua after wudu.", arabic: "أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ", img: "/images/wudu/10_dua.jpg" },
];

async function seedWudu() {
  for (const s of wuduSteps) {
    // Each Wudu step gets its own picture row, so a replacement touches one
    // step only.
    const poseKey = `wudu_step_${s.order}`;
    const sk = SARAIKI_WUDU[s.order - 1];
    const media = await prisma.media.create({
      data: { url: s.img, kind: "photo", poseKey, fiqh: "hanafi", altUr: s.titleUr },
    });
    await prisma.step.create({
      data: {
        section: "wudu",
        fiqh: "hanafi",
        order: s.order,
        titleUr: s.titleUr,
        titleEn: s.titleEn,
        titleSk: sk?.title ?? s.titleUr,
        textUr: s.textUr,
        textEn: s.textEn,
        textSk: sk?.text ?? s.textUr,
        arabic: (s as any).arabic || "",
        tag: s.tag || null,
        imageUrl: s.img,
        poseKey,
        mediaId: media.id,
        published: true,
        repetitions: (s as any).reps || 1,
      } as any,
    });
  }
}

const prayers = [
  { key: "fajr", order: 1, nameUr: "فجر", nameEn: "Fajr", nameSk: "Fajr", rakats: "2 سنت + 2 فرض", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "فجر کی نماز 2 رکعت سنت مؤکدہ اور 2 رکعت فرض پر مشتمل ہے۔", introEn: "Fajr consists of 2 sunnah and 2 fard rakats." },
  { key: "zuhr", order: 2, nameUr: "ظہر", nameEn: "Zuhr", nameSk: "Zuhr", rakats: "4 سنت + 4 فرض + 2 سنت", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "ظہر کی نماز 4 سنت، 4 فرض اور 2 سنت پر مشتمل ہے۔", introEn: "Zuhr consists of 4+4+2 rakats." },
  { key: "asr", order: 3, nameUr: "عصر", nameEn: "Asr", nameSk: "Asr", rakats: "4 فرض", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "عصر کی نماز 4 رکعت فرض ہے۔", introEn: "Asr consists of 4 fard rakats." },
  { key: "maghrib", order: 4, nameUr: "مغرب", nameEn: "Maghrib", nameSk: "Maghrib", rakats: "3 فرض + 2 سنت", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "مغرب کی نماز 3 رکعت فرض اور 2 رکعت سنت پر مشتمل ہے۔", introEn: "Maghrib consists of 3 fard + 2 sunnah." },
  { key: "isha", order: 5, nameUr: "عشاء", nameEn: "Isha", nameSk: "Isha", rakats: "4 فرض + 2 سنت + 3 وتر", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "عشاء کی نماز 4 فرض، 2 سنت اور 3 وتر پر مشتمل ہے۔", introEn: "Isha consists of 4+2+3 rakats." },
];

const unitsByPrayer: Record<string, { kind: string; count: number; note?: string }[]> = {
  fajr: [{ kind: "sunnat", count: 2 }, { kind: "fard", count: 2 }],
  zuhr: [{ kind: "sunnat", count: 4 }, { kind: "fard", count: 4 }, { kind: "sunnat", count: 2 }],
  asr: [{ kind: "fard", count: 4 }],
  maghrib: [{ kind: "fard", count: 3 }, { kind: "sunnat", count: 2 }],
  isha: [{ kind: "fard", count: 4 }, { kind: "sunnat", count: 2 }, { kind: "witr", count: 3 }],
};

// Starter photos that ship with the app. They are only the first data rows;
// every photo can be replaced in the admin panel.
const STARTER_POSE_IMAGES: Record<string, string> = {
  salah_niyyah: "/images/prayer/qiyam.jpg",
  salah_takbir: "/images/prayer/qiyam.jpg",
  salah_qiyam: "/images/prayer/qiyam.jpg",
  salah_ruku: "/images/prayer/ruku.jpg",
  salah_qauma: "/images/prayer/qiyam.jpg",
  salah_sajda: "/images/prayer/sajdah.jpg",
  salah_jalsa: "/images/prayer/jalsah.jpg",
  salah_qaida: "/images/prayer/tashahhud.jpg",
  salah_dua: "/images/prayer/tashahhud.jpg",
  salah_salam_right: "/images/prayer/salam.jpg",
  salah_salam_left: "/images/prayer/salam.jpg",
  jumuah_prep: "/images/prayer/qiyam.jpg",
  jumuah_mosque: "/images/prayer/qiyam.jpg",
  jumuah_khutba_listen: "/images/prayer/tashahhud.jpg",
  jumuah_minbar: "/images/prayer/qiyam.jpg",
};

async function seedPrayersAndUnits() {
  for (const p of prayers) {
    await prisma.prayer.create({
      data: {
        key: p.key,
        order: p.order,
        nameUr: p.nameUr,
        nameEn: p.nameEn,
        nameSk: SARAIKI_PRAYERS[p.key]?.name ?? p.nameUr,
        rakats: p.rakats,
        categoryUr: p.categoryUr,
        categoryEn: p.categoryEn,
        introUr: p.introUr,
        introEn: p.introEn,
        introSk: SARAIKI_PRAYERS[p.key]?.intro ?? p.introUr,
      },
    });
  }

  for (const [poseKey, url] of Object.entries(STARTER_POSE_IMAGES)) {
    await prisma.media.create({ data: { url, kind: "photo", poseKey, fiqh: "hanafi", altUr: "" } });
  }
  const media = await prisma.media.findMany({ where: { fiqh: "hanafi" } });
  const mediaByPose = new Map(media.map((m) => [m.poseKey ?? "", m.id]));

  const units = unitsByPrayer;
  for (const fiqh of FIQH_KEYS) {
    for (const p of prayers) {
      for (const s of buildPrayerSteps(p.key, fiqh)) {
        const mediaId = mediaByPose.get(s.poseKey) ?? null;
        await prisma.step.create({
          data: {
            section: "salah",
            prayerKey: p.key,
            fiqh,
            order: s.order,
            titleUr: s.titleUr,
            titleEn: s.titleEn,
            titleSk: s.titleSk,
            textUr: s.textUr,
            textEn: s.textEn,
            textSk: s.textSk,
            arabic: s.arabic,
            tag: s.tag,
            poseKey: s.poseKey,
            blockKey: s.blockKey,
            audioUrlAr: s.audioUrls.join(" "),
            mediaId,
            published: Boolean(mediaId),
            repetitions: s.repetitions,
          },
        });
      }
      let o = 1;
      for (const u of units[p.key] || []) {
        await prisma.unit.create({
          data: {
            prayerKey: p.key,
            fiqh,
            kind: u.kind,
            count: u.count,
            note: u.note || "",
            order: o++,
          },
        });
      }
    }
  }
}

async function seedJumuah() {
  const media = await prisma.media.findMany({
    where: { poseKey: { not: null } },
    select: { id: true, url: true, poseKey: true, fiqh: true },
  });
  const pick = (poseKey: string, fiqh: string) =>
    media.find((m) => m.poseKey === poseKey && m.fiqh === fiqh) ??
    media.find((m) => m.poseKey === poseKey) ??
    null;

  for (const fiqh of FIQH_KEYS) {
    for (const s of buildJumuahSteps(fiqh)) {
      const image = pick(s.poseKey, fiqh);
      await prisma.step.create({
        data: {
          section: "jumuah",
          fiqh,
          order: s.order,
          titleUr: s.titleUr,
          titleEn: s.titleEn,
          titleSk: s.titleSk,
          textUr: s.textUr,
          textEn: s.textEn,
          textSk: s.textSk,
          arabic: s.arabic,
          tag: s.tag,
          poseKey: s.poseKey,
          blockKey: s.blockKey,
          repetitions: s.repetitions,
          audioUrlAr: s.audioUrls.join(" "),
          mediaId: image?.id ?? null,
          imageUrl: image?.url ?? "",
          published: Boolean(image),
        },
      });
    }
  }

  for (const k of KHUTBA_CONTENT) {
    await prisma.khutba.create({
      data: {
        slug: k.slug,
        order: k.order,
        titleUr: k.titleUr,
        titleEn: k.titleEn,
        titleSk: k.titleSk,
        arabic: k.arabic,
        textUr: k.textUr,
        textEn: k.textEn,
        textSk: k.textSk,
        sourceRef: k.sourceRef,
        published: true,
      },
    });
  }
}

const duas = [
  { order: 1, titleUr: "نماز کے بعد دعا", titleEn: "After Salah", category: "daily", arabic: "اللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَام", bodyUr: "اللہ تو ہی سلامتی ہے اور تجھ سے سلامتی ہے۔", bodyEn: "O Allah, You are peace and from You is peace." },
  { order: 2, titleUr: "صبح کی دعا", titleEn: "Morning Dua", category: "morning", arabic: "اللّٰهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا", bodyUr: "اے اللہ! تیری ہی مدد سے ہم نے صبح کی۔", bodyEn: "O Allah, by You we enter morning." },
  { order: 3, titleUr: "شام کی دعا", titleEn: "Evening Dua", category: "evening", arabic: "اللّٰهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا", bodyUr: "اے اللہ! تیری ہی مدد سے ہم نے شام کی۔", bodyEn: "O Allah, by You we enter evening." },
  { order: 4, titleUr: "کھانے کی دعا", titleEn: "Before Eating", category: "daily", arabic: "بِسْمِ اللّٰهِ وَعَلَى بَرَكَةِ اللّٰه", bodyUr: "اللہ کے نام سے اور اللہ کی برکت پر۔", bodyEn: "In name of Allah and with His blessing." },
  { order: 5, titleUr: "کھانے کے بعد", titleEn: "After Eating", category: "daily", arabic: "الْحَمْدُ لِلّٰهِ الَّذِي أَطْعَمَنَا وَسَقَانَا", bodyUr: "تمام تعریفیں اللہ کے لیے جس نے ہمیں کھلایا پلایا۔", bodyEn: "Praise be to Allah who fed us." },
];

async function seedDuas() {
  for (const d of duas) {
    const sk = SARAIKI_DUAS[d.titleEn];
    await prisma.dua.create({
      data: { ...d, titleSk: sk?.title ?? d.titleUr, bodySk: sk?.body ?? d.bodyUr, translit: "" },
    });
  }
}

const azkar = [
  { order: 1, titleUr: "صبح کے اذکار", titleEn: "Morning Azkar", category: "morning", arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ", bodyUr: "ہم نے صبح کی اور بادشاہی اللہ کی ہے۔", bodyEn: "We have reached morning and dominion belongs to Allah.", count: 1 },
  { order: 2, titleUr: "شام کے اذکار", titleEn: "Evening Azkar", category: "evening", arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ", bodyUr: "ہم نے شام کی اور بادشاہی اللہ کی ہے۔", bodyEn: "We have reached evening.", count: 1 },
  { order: 3, titleUr: "تسبیح فاطمہ", titleEn: "Tasbih Fatima", category: "daily", arabic: "سُبْحَانَ اللّٰه 33، الْحَمْدُ لِلّٰه 33، اللّٰهُ أَكْبَر 34", bodyUr: "33 بار سبحان اللہ، 33 بار الحمد للہ، 34 بار اللہ أکبر۔", bodyEn: "33 SubhanAllah, 33 Alhamdulillah, 34 AllahuAkbar.", count: 100 },
  { order: 4, titleUr: "استغفار", titleEn: "Istighfar", category: "daily", arabic: "أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ", bodyUr: "میں اللہ سے بخشش مانگتا ہوں اور اس کی طرف رجوع کرتا ہوں۔", bodyEn: "I seek forgiveness from Allah.", count: 100 },
];

async function seedAzkar() {
  for (const a of azkar) {
    const sk = SARAIKI_AZKAR[a.titleEn];
    await prisma.azkar.create({
      data: { ...a, titleSk: sk?.title ?? a.titleUr, bodySk: sk?.body ?? a.bodyUr },
    });
  }
}

const tasbeeh = [
  { order: 1, nameUr: "سبحان اللہ", nameEn: "SubhanAllah", arabic: "سُبْحَانَ اللّٰه", target: 33 },
  { order: 2, nameUr: "الحمد للہ", nameEn: "Alhamdulillah", arabic: "الْحَمْدُ لِلّٰه", target: 33 },
  { order: 3, nameUr: "اللہ أکبر", nameEn: "Allahu Akbar", arabic: "اللّٰهُ أَكْبَر", target: 34 },
  { order: 4, nameUr: "لا إله إلا اللہ", nameEn: "La ilaha illallah", arabic: "لَا إِلٰهَ إِلَّا اللّٰه", target: 100 },
];

async function seedTasbeeh() {
  for (const t of tasbeeh) {
    await prisma.tasbeeh.create({ data: { ...t, nameSk: SARAIKI_TASBEEH[t.nameEn] ?? t.nameUr } });
  }
}

async function seedHadiths() {
  for (const h of HADITH_CONTENT) {
    await prisma.hadith.create({
      data: {
        order: h.order,
        arabic: h.arabic,
        textUr: h.textUr,
        textEn: h.textEn,
        textSk: h.textSk,
        reference: h.reference,
        grade: h.grade,
        approved: true,
        published: true,
      },
    });
  }
}

async function seedAdmin() {
  const email = (process.env.SUPER_ADMIN_EMAIL || "ejazmirani31@gmail.com").toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Set SUPER_ADMIN_PASSWORD or ADMIN_PASSWORD before seeding the Super Admin.");
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const hash = await bcrypt.hash(password, 12);
    await prisma.user.create({
      data: { email, passwordHash: hash, name: "Super Admin", role: "SUPER_ADMIN", status: "ACTIVE", permissions: "{}" },
    });
    console.log("Super Admin created:", email);
  } else {
    await prisma.user.update({
      where: { id: existing.id },
      data: { role: "SUPER_ADMIN", status: "ACTIVE" },
    });
    console.log("Super Admin exists:", email);
  }
}

async function seedLearner() {
  const email = (process.env.LEARNER_EMAIL || "user@asgharinamaz.local").toLowerCase();
  const password = process.env.LEARNER_PASSWORD || "UserNamaz!2026";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log("Learner exists");
    return;
  }
  await prisma.user.create({
    data: { email, name: "Learner", role: "USER", status: "ACTIVE", permissions: "{}", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log("Learner created:", email);
}

async function main() {
  const stepCount = await prisma.step.count();
  if (stepCount === 0) {
    await seedWudu();
    await seedPrayersAndUnits();
    await seedJumuah();
    console.log("Steps seeded");
  } else {
    console.log("Steps exist, skipping content seed");
  }
  const duaCount = await prisma.dua.count();
  if (duaCount === 0) await seedDuas();
  const azkarCount = await prisma.azkar.count();
  if (azkarCount === 0) await seedAzkar();
  const tasbeehCount = await prisma.tasbeeh.count();
  if (tasbeehCount === 0) await seedTasbeeh();
  const khCount = await prisma.khutba.count();
  if (khCount === 0) await prisma.khutba.create({ data: { textUr: "", textEn: "", published: true } });
  const hadithCount = await prisma.hadith.count();
  if (hadithCount === 0) await seedHadiths();
  await seedAdmin();
  await seedLearner();
  console.log("Seed complete");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());