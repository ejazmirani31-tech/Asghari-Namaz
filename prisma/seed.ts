import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const wuduSteps = [
  { order: 1, titleUr: "نیت", titleEn: "Intention", bodyUr: "دل میں وضو کی نیت کریں۔", bodyEn: "Make intention in heart.", arabic: "", repetitions: 1 },
  { order: 2, titleUr: "بسم اللہ", titleEn: "Bismillah", bodyUr: "بسم اللہ پڑھیں اور ہاتھ دھونا شروع کریں۔", bodyEn: "Say Bismillah and begin.", arabic: "بِسْمِ اللّٰهِ", repetitions: 1 },
  { order: 3, titleUr: "ہاتھ دھونا", titleEn: "Wash hands", bodyUr: "دونوں ہاتھ کلائیوں تک تین بار دھوئیں۔", bodyEn: "Wash both hands up to wrists three times.", arabic: "", repetitions: 3 },
  { order: 4, titleUr: "کلی کرنا", titleEn: "Rinse mouth", bodyUr: "تین بار کلی کریں۔", bodyEn: "Rinse mouth three times.", arabic: "", repetitions: 3 },
  { order: 5, titleUr: "ناک صاف کرنا", titleEn: "Clean nose", bodyUr: "تین بار ناک میں پانی ڈال کر صاف کریں۔", bodyEn: "Clean nose three times.", arabic: "", repetitions: 3 },
  { order: 6, titleUr: "چہرہ دھونا", titleEn: "Wash face", bodyUr: "چہرہ (کانوں کے درمیان سے ٹھوڑی تک) تین بار دھوئیں۔", bodyEn: "Wash face three times.", arabic: "", repetitions: 3 },
  { order: 7, titleUr: "ہاتھ دھونا (بازوؤں تک)", titleEn: "Wash arms", bodyUr: "پہلے دائیں پھر بائیں بازو کہنیوں تک تین بار دھوئیں۔", bodyEn: "Wash arms to elbows three times, right then left.", arabic: "", repetitions: 3 },
  { order: 8, titleUr: "سر کا مسح", titleEn: "Wipe head", bodyUr: "سر کا مسح ایک بار کریں۔", bodyEn: "Wipe head once.", arabic: "", repetitions: 1 },
  { order: 9, titleUr: "کانوں کا مسح", titleEn: "Wipe ears", bodyUr: "کانوں کا مسح ایک بار کریں۔", bodyEn: "Wipe ears once.", arabic: "", repetitions: 1 },
  { order: 10, titleUr: "پاؤں دھونا", titleEn: "Wash feet", bodyUr: "پہلے دائیں پھر بائیں پاؤں ٹخنوں تک تین بار دھوئیں۔", bodyEn: "Wash feet to ankles three times, right then left.", arabic: "", repetitions: 3 },
  { order: 11, titleUr: "وضو کے بعد دعا", titleEn: "Dua after Wudu", bodyUr: "وضو کے بعد یہ دعا پڑھیں۔", bodyEn: "Recite dua after wudu.", arabic: "أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ", repetitions: 1 },
];

const wuduImages: Record<number, string> = {
  1: "/images/wudu/01_niyyah.jpg",
  2: "/images/wudu/02_hands.jpg",
  3: "/images/wudu/02_hands.jpg",
  4: "/images/wudu/03_mouth.jpg",
  5: "/images/wudu/07_nose.jpg",
  6: "/images/wudu/04_face.jpg",
  7: "/images/wudu/05_arms.jpg",
  8: "/images/wudu/06_head.jpg",
  9: "/images/wudu/08_ears.jpg",
  10: "/images/wudu/09_feet.jpg",
  11: "/images/wudu/10_dua.jpg",
};

const wuduSk: Record<number, { t: string; b: string }> = {
  1: { t: "Niyat", b: "Dil vich wuzu di niyat karo." },
  2: { t: "Bismillah", b: "Bismillah parho aur hath dhona shuru karo." },
  3: { t: "Hath dhona", b: "Dono hath kalaian tak teen var dho." },
  4: { t: "Kali karna", b: "Teen var kali karo." },
  5: { t: "Nak saaf karna", b: "Teen var nak vich pani pa aur saaf karo." },
  6: { t: "Chehra dhona", b: "Chehra (kanan de darmiyan ton thori tak) teen var dho." },
  7: { t: "Hath dhona (bazuan tak)", b: "Pehle saje phir khabe bazoo kohnian tak teen var dho." },
  8: { t: "Sir ka masah", b: "Sir da masah ek var karo." },
  9: { t: "Kanan ka masah", b: "Kanan da masah ek var karo." },
  10: { t: "Paon dhona", b: "Pehle saje phir khabe pair takhnon tak teen var dho." },
  11: { t: "Wuzu de baad dua", b: "Wuzu de baad eh dua parho." },
};

async function seedWudu() {
  await prisma.wuduStep.deleteMany();
  for (const s of wuduSteps) {
    const wsk = wuduSk[s.order] || { t: s.titleUr, b: s.bodyUr };
    await prisma.wuduStep.create({ data: { ...s, titleSk: wsk.t, bodySk: wsk.b, imageUrl: wuduImages[s.order] || "" } });
  }
}

const takbeer = "اللہُ أَكْبَر";
const fatiha = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ ۔ الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ۔ الرَّحْمٰنِ الرَّحِيمِ ۔ مَالِكِ يَوْمِ الدِّينِ ۔ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۔ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۔ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ۔ آمِين";
const ruku = "سُبْحَانَ رَبِّيَ الْعَظِيم";
const qawmah = "رَبَّنَا وَلَكَ الْحَمْد";
const sajdah = "سُبْحَانَ رَبِّيَ الْأَعْلَى";
const tashahhud = "التَّحِيَّاتُ لِلّٰهِ، الصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللّٰهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ";
const durood = "اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ۔ اللّٰهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ";
const salam = "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ";

function prayerTitleSk(en: string) {
  if (en === "Intention") return "Niyat";
  if (en === "Opening Takbeer") return "Takbeer-e-tahreema";
  if (en === "Tashahhud") return "Tashahhud (Qaida wusta)";
  if (en === "Tashahhud, Durood, Dua") return "Tashahhud, Durood, Dua";
  if (en === "Durood") return "Durood shareef";
  if (en === "Dua") return "Dua";
  if (en === "Salam") return "Salam";
  if (en === "Post-prayer Azkar") return "Namaz de baad azkar";
  return en
    .replace("First Sajdah", "Pehla Sajdah")
    .replace("Second Sajdah", "Dosra Sajdah");
}

function makePrayerSteps(rakats: number) {
  const steps: any[] = [];
  let o = 1;
  const push = (titleUr: string, titleEn: string, bodyUr: string, bodyEn: string, arabic: string, reps = 1) => {
    steps.push({ order: o++, titleUr, titleEn, bodyUr, bodyEn, arabic, repetitions: reps });
  };
  push("نیت", "Intention", "نماز کی نیت کریں اور قبلہ رخ ہوں۔", "Make intention and face Qibla.", "", 1);
  push("تکبیرِ تحریمہ", "Opening Takbeer", "اللہ أکبر کہتے ہوئے ہاتھ اٹھائیں اور باندھیں۔", "Raise hands saying Allahu Akbar.", takbeer, 1);
  for (let r = 1; r <= rakats; r++) {
    const surahNote = r <= 2 ? "سورہ فاتحہ اور ایک سورت۔" : "صرف سورہ فاتحہ۔";
    push(`رکعت ${r} - قیام`, `Rakat ${r} - Qiyam`, `قیام میں ${surahNote}`, `In Qiyam ${r <= 2 ? "Surah Fatiha plus a surah." : "Surah Fatiha only."}`, fatiha, 1);
    push(`رکعت ${r} - رکوع`, `Rakat ${r} - Ruku`, "رکوع میں تین بار تسبیح۔", "Bow in Ruku, recite tasbih three times.", ruku, 3);
    push(`رکعت ${r} - قومہ`, `Rakat ${r} - Qawmah`, "قیام میں واپس آکر تسبیح۔", "Stand up and recite.", qawmah, 1);
    push(`رکعت ${r} - سجدہ (پہلا)`, `Rakat ${r} - First Sajdah`, "پہلا سجدہ تین بار تسبیح۔", "First prostration, tasbih three times.", sajdah, 3);
    push(`رکعت ${r} - جلسہ`, `Rakat ${r} - Jalsah`, "جلسہ میں بیٹھیں۔", "Sit between prostrations.", "", 1);
    push(`رکعت ${r} - سجدہ (دوسرا)`, `Rakat ${r} - Second Sajdah`, "دوسرا سجدہ تین بار تسبیح۔", "Second prostration.", sajdah, 3);
    if (r === 2 || r === rakats) {
      push(r === rakats && r !== 2 ? "تشہد، درود اور دعا" : "تشہد (قعدہ وسطیٰ)", r === rakats && r !== 2 ? "Tashahhud, Durood, Dua" : "Tashahhud", "تشہد پڑھیں۔", "Recite Tashahhud.", tashahhud, 1);
      if (r === rakats) {
        push("درود شریف", "Durood", "درود شریف پڑھیں۔", "Recite Durood.", durood, 1);
        push("دعا", "Dua", "نماز کی دعا پڑھیں۔", "Recite dua.", "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّار", 1);
        push("سلام", "Salam", "دائیں پھر بائیں سلام پھیریں۔", "Turn salam right then left.", salam, 1);
      }
    }
  }
  push("نماز کے بعد اذکار", "Post-prayer Azkar", "أَسْتَغْفِرُ اللّٰه (3 بار)، اللّٰهُمَّ أَنْتَ السَّلَام...", "Recite istighfar and tasbih.", "أَسْتَغْفِرُ اللّٰه، أَسْتَغْفِرُ اللّٰه، أَسْتَغْفِرُ اللّٰه", 3);
  return steps.map((s) => ({ ...s, titleSk: prayerTitleSk(s.titleEn), bodySk: s.bodyEn }));
}

const prayers = [
  { key: "fajr", order: 1, nameUr: "فجر", nameEn: "Fajr", nameSk: "Fajr", rakats: "2 سنت + 2 فرض", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "فجر کی نماز 2 رکعت سنت مؤکدہ اور 2 رکعت فرض پر مشتمل ہے۔", introEn: "Fajr consists of 2 sunnah and 2 fard rakats." },
  { key: "zuhr", order: 2, nameUr: "ظہر", nameEn: "Zuhr", nameSk: "Zuhr", rakats: "4 سنت + 4 فرض + 2 سنت", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "ظہر کی نماز 4 سنت، 4 فرض اور 2 سنت پر مشتمل ہے۔", introEn: "Zuhr consists of 4+4+2 rakats." },
  { key: "asr", order: 3, nameUr: "عصر", nameEn: "Asr", nameSk: "Asr", rakats: "4 فرض", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "عصر کی نماز 4 رکعت فرض ہے۔", introEn: "Asr consists of 4 fard rakats." },
  { key: "maghrib", order: 4, nameUr: "مغرب", nameEn: "Maghrib", nameSk: "Maghrib", rakats: "3 فرض + 2 سنت", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "مغرب کی نماز 3 رکعت فرض اور 2 رکعت سنت پر مشتمل ہے۔", introEn: "Maghrib consists of 3 fard + 2 sunnah." },
  { key: "isha", order: 5, nameUr: "عشاء", nameEn: "Isha", nameSk: "Isha", rakats: "4 فرض + 2 سنت + 3 وتر", categoryUr: "فرض نماز", categoryEn: "Fard prayer", introUr: "عشاء کی نماز 4 فرض، 2 سنت اور 3 وتر پر مشتمل ہے۔", introEn: "Isha consists of 4+2+3 rakats." },
];

async function seedPrayers() {
  await prisma.prayerStep.deleteMany();
  await prisma.prayer.deleteMany();
  for (const p of prayers) {
    const fardRakats = p.key === "fajr" ? 2 : p.key === "maghrib" ? 3 : 4;
    const prayer = await prisma.prayer.create({
      data: {
        key: p.key,
        order: p.order,
        nameUr: p.nameUr,
        nameEn: p.nameEn,
        nameSk: p.nameSk,
        rakats: p.rakats,
        categoryUr: p.categoryUr,
        categoryEn: p.categoryEn,
        introUr: p.introUr,
        introEn: p.introEn,
        introSk: p.introEn,
      },
    });
    const steps = makePrayerSteps(fardRakats);
    for (const s of steps) {
      let img = "";
      const t = s.titleUr;
      if (t.includes("قیام")) img = "/images/prayer/qiyam.jpg";
      else if (t.includes("رکوع")) img = "/images/prayer/ruku.jpg";
      else if (t.includes("سجدہ")) img = "/images/prayer/sajdah.jpg";
      else if (t.includes("جلسہ")) img = "/images/prayer/jalsah.jpg";
      else if (t.includes("تشہد") || t.includes("درود") || t.includes("دعا")) img = "/images/prayer/tashahhud.jpg";
      else if (t.includes("سلام")) img = "/images/prayer/salam.jpg";
      else if (t.includes("نیت") || t.includes("تکبیر")) img = "/images/prayer/qiyam.jpg";
      else if (t.includes("اذکار") || t.includes("نماز کے بعد")) img = "/images/prayer/qiyam.jpg";
      await prisma.prayerStep.create({ data: { ...s, prayerId: prayer.id, imageUrl: img } });
    }
  }
}

const duas = [
  { order: 1, titleUr: "نماز کے بعد دعا", titleEn: "After Salah", category: "daily", arabic: "اللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَام", bodyUr: "اللہ تو ہی سلامتی ہے اور تجھ سے سلامتی ہے۔", bodyEn: "O Allah, You are peace and from You is peace." },
  { order: 2, titleUr: "صبح کی دعا", titleEn: "Morning Dua", category: "morning", arabic: "اللّٰهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا", bodyUr: "اے اللہ! تیری ہی مدد سے ہم نے صبح کی۔", bodyEn: "O Allah, by You we enter morning." },
  { order: 3, titleUr: "شام کی دعا", titleEn: "Evening Dua", category: "evening", arabic: "اللّٰهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا", bodyUr: "اے اللہ! تیری ہی مدد سے ہم نے شام کی۔", bodyEn: "O Allah, by You we enter evening." },
  { order: 4, titleUr: "کھانے کی دعا", titleEn: "Before Eating", category: "daily", arabic: "بِسْمِ اللّٰهِ وَعَلَى بَرَكَةِ اللّٰه", bodyUr: "اللہ کے نام سے اور اللہ کی برکت پر۔", bodyEn: "In name of Allah and with His blessing." },
  { order: 5, titleUr: "کھانے کے بعد", titleEn: "After Eating", category: "daily", arabic: "الْحَمْدُ لِلّٰهِ الَّذِي أَطْعَمَنَا وَسَقَانَا", bodyUr: "تمام تعریفیں اللہ کے لیے جس نے ہمیں کھلایا پلایا۔", bodyEn: "Praise be to Allah who fed us." },
];

function duaTitleSk(en: string) {
  const m: Record<string, string> = {
    "After Salah": "Salah de baad dua",
    "Morning Dua": "Subah di dua",
    "Evening Dua": "Sham di dua",
    "Before Eating": "Khaan se pehle",
    "After Eating": "Khaan de baad",
  };
  return m[en] || en;
}

async function seedDuas() {
  await prisma.dua.deleteMany();
  for (const d of duas) {
    await prisma.dua.create({ data: { ...d, titleSk: duaTitleSk(d.titleEn), bodySk: d.bodyEn, titleEn: d.titleEn, bodyEn: d.bodyEn, translit: "" } });
  }
}

const azkar = [
  { order: 1, titleUr: "صبح کے اذکار", titleEn: "Morning Azkar", category: "morning", arabic: "أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ", bodyUr: "ہم نے صبح کی اور بادشاہی اللہ کی ہے۔", bodyEn: "We have reached morning and dominion belongs to Allah.", count: 1 },
  { order: 2, titleUr: "شام کے اذکار", titleEn: "Evening Azkar", category: "evening", arabic: "أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ", bodyUr: "ہم نے شام کی اور بادشاہی اللہ کی ہے۔", bodyEn: "We have reached evening.", count: 1 },
  { order: 3, titleUr: "تسبیح فاطمہ", titleEn: "Tasbih Fatima", category: "daily", arabic: "سُبْحَانَ اللّٰه 33، الْحَمْدُ لِلّٰه 33، اللّٰهُ أَكْبَر 34", bodyUr: "33 بار سبحان اللہ، 33 بار الحمد للہ، 34 بار اللہ أکبر۔", bodyEn: "33 SubhanAllah, 33 Alhamdulillah, 34 AllahuAkbar.", count: 100 },
  { order: 4, titleUr: "استغفار", titleEn: "Istighfar", category: "daily", arabic: "أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ", bodyUr: "میں اللہ سے بخشش مانگتا ہوں اور اس کی طرف رجوع کرتا ہوں۔", bodyEn: "I seek forgiveness from Allah.", count: 100 },
];

function azkarTitleSk(en: string) {
  const m: Record<string, string> = {
    "Morning Azkar": "Subah de azkar",
    "Evening Azkar": "Sham de azkar",
    "Tasbih Fatima": "Tasbih Fatima",
    "Istighfar": "Istighfar",
  };
  return m[en] || en;
}

async function seedAzkar() {
  await prisma.azkar.deleteMany();
  for (const a of azkar) {
    await prisma.azkar.create({ data: { ...a, titleSk: azkarTitleSk(a.titleEn), bodySk: a.bodyEn, titleEn: a.titleEn, bodyEn: a.bodyEn } });
  }
}

const tasbeeh = [
  { order: 1, nameUr: "سبحان اللہ", nameEn: "SubhanAllah", arabic: "سُبْحَانَ اللّٰه", target: 33 },
  { order: 2, nameUr: "الحمد للہ", nameEn: "Alhamdulillah", arabic: "الْحَمْدُ لِلّٰه", target: 33 },
  { order: 3, nameUr: "اللہ أکبر", nameEn: "Allahu Akbar", arabic: "اللّٰهُ أَكْبَر", target: 34 },
  { order: 4, nameUr: "لا إله إلا اللہ", nameEn: "La ilaha illallah", arabic: "لَا إِلٰهَ إِلَّا اللّٰه", target: 100 },
];

async function seedTasbeeh() {
  await prisma.tasbeeh.deleteMany();
  for (const t of tasbeeh) {
    await prisma.tasbeeh.create({ data: { ...t, nameSk: t.nameEn } });
  }
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL || "admin@asgharinamaz.local";
  const password = process.env.ADMIN_PASSWORD || "ChangeMeStrong!2026";
  const existing = await prisma.user.findUnique({ where: { email } });
  if (!existing) {
    const hash = await bcrypt.hash(password, 12);
    await prisma.user.create({ data: { email, passwordHash: hash, name: "Super Admin", role: "SUPER_ADMIN" } });
    console.log("Admin created:", email);
  } else {
    console.log("Admin exists");
  }
}

async function main() {
  await seedWudu();
  await seedPrayers();
  await seedDuas();
  await seedAzkar();
  await seedTasbeeh();
  await seedAdmin();
  console.log("Seed complete");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
