import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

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
    await prisma.step.create({
      data: {
        section: "wudu",
        fiqh: "hanafi",
        order: s.order,
        titleUr: s.titleUr,
        titleEn: s.titleEn,
        titleSk: s.titleEn,
        textUr: s.textUr,
        textEn: s.textEn,
        textSk: s.textEn,
        arabic: (s as any).arabic || "",
        tag: s.tag || null,
        imageUrl: s.img,
        published: false,
        repetitions: (s as any).reps || 1,
      } as any,
    });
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

const salahSteps = [
  { order: 1, titleUr: "نیت", titleEn: "Intention", textUr: "نماز کی نیت کریں اور قبلہ رخ ہوں۔", textEn: "Make intention and face Qibla.", arabic: "", tag: null, img: "/images/prayer/qiyam.jpg" },
  { order: 2, titleUr: "تکبیرِ تحریمہ", titleEn: "Opening Takbeer", textUr: "اللہ أکبر کہتے ہوئے ہاتھ اٹھائیں اور باندھیں۔", textEn: "Raise hands saying Allahu Akbar.", arabic: takbeer, tag: "سنت", img: "/images/prayer/qiyam.jpg" },
  { order: 3, titleUr: "ثنا", titleEn: "Sana", textUr: "ثنا پڑھیں۔", textEn: "Recite Sana.", arabic: "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلٰهَ غَيْرُكَ", tag: "سنت", img: "/images/prayer/qiyam.jpg" },
  { order: 4, titleUr: "تعوذ و تسمیہ", titleEn: "Ta'awwudh & Tasmiyah", textUr: "تعوذ اور بسم اللہ پڑھیں۔", textEn: "Recite Ta'awwudh and Bismillah.", arabic: "أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۔ بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ", tag: "سنت", img: "/images/prayer/qiyam.jpg" },
  { order: 5, titleUr: "سورہ فاتحہ", titleEn: "Surah Fatiha", textUr: "سورہ فاتحہ پڑھیں۔", textEn: "Recite Surah Fatiha.", arabic: fatiha, tag: "فرض", img: "/images/prayer/qiyam.jpg" },
  { order: 6, titleUr: "سورت ملانا", titleEn: "Add a Surah", textUr: "ایک سورت ملائیں۔", textEn: "Recite a surah.", arabic: "قُلْ هُوَ اللّٰهُ أَحَدٌ", tag: "سنت", img: "/images/prayer/qiyam.jpg" },
  { order: 7, titleUr: "رکوع", titleEn: "Ruku", textUr: "رکوع میں تین بار تسبیح۔", textEn: "Bow in Ruku, recite tasbih three times.", arabic: ruku, tag: "فرض", img: "/images/prayer/ruku.jpg", reps: 3 },
  { order: 8, titleUr: "قومہ", titleEn: "Qawmah", textUr: "قیام میں واپس آکر تسبیح۔", textEn: "Stand up and recite.", arabic: qawmah, tag: "فرض", img: "/images/prayer/qiyam.jpg" },
  { order: 9, titleUr: "پہلا سجدہ", titleEn: "First Sajdah", textUr: "پہلا سجدہ تین بار تسبیح۔", textEn: "First prostration, tasbih three times.", arabic: sajdah, tag: "فرض", img: "/images/prayer/sajdah.jpg", reps: 3 },
  { order: 10, titleUr: "جلسہ", titleEn: "Jalsah", textUr: "جلسہ میں بیٹھیں۔", textEn: "Sit between prostrations.", arabic: "", tag: "فرض", img: "/images/prayer/jalsah.jpg" },
  { order: 11, titleUr: "دوسرا سجدہ", titleEn: "Second Sajdah", textUr: "دوسرا سجدہ تین بار تسبیح۔", textEn: "Second prostration.", arabic: sajdah, tag: "فرض", img: "/images/prayer/sajdah.jpg", reps: 3 },
  { order: 12, titleUr: "دوسری رکعت", titleEn: "Second Rakat", textUr: "دوسری رکعت اسی طرح پڑھیں۔", textEn: "Repeat for second rakat.", arabic: "", tag: null, img: "/images/prayer/qiyam.jpg" },
  { order: 13, titleUr: "قعدہ اور تشہد", titleEn: "Qaidah & Tashahhud", textUr: "تشہد پڑھیں۔", textEn: "Recite Tashahhud.", arabic: tashahhud, tag: "فرض", img: "/images/prayer/tashahhud.jpg" },
  { order: 14, titleUr: "درود شریف", titleEn: "Durood", textUr: "درود شریف پڑھیں۔", textEn: "Recite Durood.", arabic: durood, tag: "سنت", img: "/images/prayer/tashahhud.jpg" },
  { order: 15, titleUr: "دعا", titleEn: "Dua", textUr: "نماز کی دعا پڑھیں۔", textEn: "Recite dua.", arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّار", tag: "سنت", img: "/images/prayer/tashahhud.jpg" },
  { order: 16, titleUr: "سلام", titleEn: "Salam", textUr: "دائیں پھر بائیں سلام پھیریں۔", textEn: "Turn salam right then left.", arabic: salam, tag: "فرض", img: "/images/prayer/salam.jpg" },
  { order: 17, titleUr: "نوٹ", titleEn: "Note", textUr: "3 یا 4 رکعت والی نماز میں قعدہ وسطیٰ اور وتر کا خیال رکھیں۔", textEn: "For 3/4-rakat prayers and witr, observe middle sitting and witr.", tag: "نوٹ", img: "/images/prayer/qiyam.jpg" },
];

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

async function seedPrayersAndUnits() {
  for (const p of prayers) {
    await prisma.prayer.create({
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
    for (const s of salahSteps) {
      await prisma.step.create({
        data: {
          section: "salah",
          prayerKey: p.key,
          fiqh: "hanafi",
          order: s.order,
          titleUr: s.titleUr,
          titleEn: s.titleEn,
          titleSk: s.titleEn,
          textUr: s.textUr,
          textEn: s.textEn,
          textSk: s.textEn,
          arabic: s.arabic,
          tag: s.tag,
          imageUrl: s.img,
          published: false,
          repetitions: (s as any).reps || 1,
        } as any,
      });
    }
    const units = unitsByPrayer[p.key] || [];
    let o = 1;
    for (const u of units) {
      await prisma.unit.create({
        data: {
          prayerKey: p.key,
          fiqh: "hanafi",
          kind: u.kind,
          count: u.count,
          note: u.note || "",
          order: o++,
        },
      });
    }
  }
}

const jumuahSteps = [
  { order: 1, titleUr: "تیاری", titleEn: "Preparation", textUr: "جمعہ کے لیے غسل، صاف کپڑے اور خوشبو۔", textEn: "Ghusl, clean clothes, fragrance." },
  { order: 2, titleUr: "مسجد جانا", titleEn: "Going to mosque", textUr: "وقت پر مسجد روانہ ہوں۔", textEn: "Leave for mosque on time." },
  { order: 3, titleUr: "پہلی سنت", titleEn: "First Sunnah", textUr: "4 رکعت سنت پڑھیں۔", textEn: "Pray 4 sunnah rakats." },
  { order: 4, titleUr: "اذان", titleEn: "Azan", textUr: "اذان سنیں اور جواب دیں۔", textEn: "Listen and respond to azan." },
  { order: 5, titleUr: "خطبہ اول", titleEn: "Khutba 1", textUr: "خطبہ اول سنیں۔", textEn: "Listen to first khutba." },
  { order: 6, titleUr: "مختصر بیٹھنا", titleEn: "Short sitting", textUr: "امام کے بیٹھنے پر مختصر بیٹھیں۔", textEn: "Short sitting when imam sits." },
  { order: 7, titleUr: "خطبہ ثانی", titleEn: "Khutba 2", textUr: "خطبہ ثانی سنیں۔", textEn: "Listen to second khutba." },
  { order: 8, titleUr: "2 فرض", titleEn: "2 Fard", textUr: "2 رکعت فرض پڑھیں۔", textEn: "Pray 2 fard rakats." },
  { order: 9, titleUr: "بعد کی سنتیں", titleEn: "Sunnah after", textUr: "4 رکعت سنت پڑھیں۔", textEn: "Pray 4 sunnah rakats." },
  { order: 10, titleUr: "ذکر اور دعا", titleEn: "Dhikr & Dua", textUr: "ذکر اور دعا کریں۔", textEn: "Dhikr and dua." },
];

async function seedJumuah() {
  for (const s of jumuahSteps) {
    await prisma.step.create({
      data: {
        section: "jumuah",
        fiqh: "hanafi",
        order: s.order,
        titleUr: s.titleUr,
        titleEn: s.titleEn,
        titleSk: s.titleEn,
        textUr: s.textUr,
        textEn: s.textEn,
        textSk: s.textEn,
        arabic: "",
        published: false,
      } as any,
    });
  }
  const khCount = await prisma.khutba.count();
  if (khCount === 0) {
    await prisma.khutba.create({ data: { textUr: "", textEn: "", published: true } });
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
    await prisma.dua.create({ data: { ...d, titleSk: d.titleEn, bodySk: d.bodyEn, translit: "" } });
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
    await prisma.azkar.create({ data: { ...a, titleSk: a.titleEn, bodySk: a.bodyEn } });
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
  await seedAdmin();
  console.log("Seed complete");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());