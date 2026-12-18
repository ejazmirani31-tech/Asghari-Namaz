// Full step-by-step prayer sequence for every daily prayer and every fiqh.
// One block = one recitation or action, with its own text and pose photo.
//
// Bismillah rule (the old duplicate bug):
//   * Bismillah is ayah 1 of Surah Al-Fatiha, so the Fatiha recording starts
//     with it. It must never play again as a separate step before the Fatiha.
//   * A separate tasmiyah step exists only before an added surah, and only for
//     the fiqh that recites it there (Ahl-e-Hadith, Ahl-e-Tashie).
//   * Hanafi: one Bismillah per rakat, inside the Fatiha.
//   * Ahl-e-Hadith: Bismillah before the Fatiha and before the added surah.
//   * Ahl-e-Tashie: Bismillah before the Fatiha and before the added surah,
//     no Sana, no Ameen, qunut in the second rakat, tasbihat in fard 3rd/4th.

import { blockAudio } from "./prayerRecitations";
import { SARAIKI_BLOCKS, saraikiUnitTitle, saraikiUnitText } from "./saraikiContent";

export type PrayerKind = "sunnat" | "fard" | "nafl" | "witr";
export type FiqhKey = "hanafi" | "ahle_hadith" | "ahle_tashee";

export type RecitationBlock = {
  key: string;
  titleUr: string;
  titleEn: string;
  titleSk: string;
  textUr: string;
  textEn: string;
  textSk: string;
  arabic: string;
  poseKey: string;
  repetitions: number;
};

export const KIND_LABELS: Record<string, string> = {
  sunnat: "سنت",
  fard: "فرض",
  nafl: "نفل",
  witr: "وتر",
};

export const FIQH_KEYS: FiqhKey[] = ["hanafi", "ahle_hadith", "ahle_tashee"];

export const FIQH_LABELS: Record<FiqhKey, string> = {
  hanafi: "حنفی",
  ahle_hadith: "اہلِ حدیث",
  ahle_tashee: "اہلِ تشیع",
};

export type FiqhRules = {
  label: string;
  sana: boolean;
  taawwudh: boolean;
  tasmiyahBeforeSurah: boolean;
  ameen: boolean;
  qunut: "witr" | "second" | "none";
  tasbihatInFard: boolean;
};

// The recitation sequence of each method, in one place.
export const FIQH_RULES: Record<FiqhKey, FiqhRules> = {
  hanafi: {
    label: FIQH_LABELS.hanafi,
    sana: true,
    taawwudh: true,
    tasmiyahBeforeSurah: false,
    ameen: true,
    qunut: "witr",
    tasbihatInFard: false,
  },
  ahle_hadith: {
    label: FIQH_LABELS.ahle_hadith,
    sana: true,
    taawwudh: true,
    tasmiyahBeforeSurah: true,
    ameen: true,
    qunut: "none",
    tasbihatInFard: false,
  },
  ahle_tashee: {
    label: FIQH_LABELS.ahle_tashee,
    sana: false,
    taawwudh: true,
    tasmiyahBeforeSurah: true,
    ameen: false,
    qunut: "second",
    tasbihatInFard: true,
  },
};

// Al-Fatiha without Ameen. Ameen is added for the methods that say it, so the
// Shia text stays correct. Bismillah is the first ayah here, like in the
// recording (fatiha-01.mp3).
const FATIHA =
  "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ ۔ الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِينَ ۔ الرَّحْمٰنِ الرَّحِيمِ ۔ مَالِكِ يَوْمِ الدِّينِ ۔ إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ ۔ اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۔ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ";

const TASHAHHUD =
  "التَّحِيَّاتُ لِلّٰهِ، الصَّلَوَاتُ وَالطَّيِّبَاتُ، السَّلَامُ عَلَيْكَ أَيُّهَا النَّبِيُّ وَرَحْمَةُ اللّٰهِ وَبَرَكَاتُهُ، السَّلَامُ عَلَيْنَا وَعَلَى عِبَادِ اللّٰهِ الصَّالِحِينَ، أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا اللّٰهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ";

const DUROOD =
  "اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ۔ اللّٰهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ";

export const BLOCKS: Record<string, RecitationBlock> = {
  niyyah: {
    key: "niyyah",
    titleUr: "نیت",
    titleEn: "Intention",
    titleSk: SARAIKI_BLOCKS.niyyah.title,
    textUr: "قبلہ رخ کھڑے ہوں اور دل میں نماز کی نیت کریں۔",
    textEn: "Face the Qibla and make the intention in your heart.",
    textSk: SARAIKI_BLOCKS.niyyah.text,
    arabic: "",
    poseKey: "salah_niyyah",
    repetitions: 1,
  },
  takbeer: {
    key: "takbeer",
    titleUr: "تکبیرِ تحریمہ",
    titleEn: "Opening Takbeer",
    titleSk: SARAIKI_BLOCKS.takbeer.title,
    textUr: "ہاتھ کان کی لو تک اٹھا کر «اللہ اکبر» کہیں اور ہاتھ باندھ لیں۔",
    textEn: "Raise your hands to the ears, say Allahu Akbar and fold your hands.",
    textSk: SARAIKI_BLOCKS.takbeer.text,
    arabic: "اللّٰهُ أَكْبَر",
    poseKey: "salah_takbir",
    repetitions: 1,
  },
  sana: {
    key: "sana",
    titleUr: "ثنا",
    titleEn: "Sana",
    titleSk: SARAIKI_BLOCKS.sana.title,
    textUr: "ثنا پڑھیں۔ یہ صرف پہلی رکعت میں پڑھی جاتی ہے۔",
    textEn: "Recite Sana. It is recited in the first rakat only.",
    textSk: SARAIKI_BLOCKS.sana.text,
    arabic:
      "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلٰهَ غَيْرُكَ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  taawwudh: {
    key: "taawwudh",
    titleUr: "تعوذ",
    titleEn: "Ta'awwudh",
    titleSk: SARAIKI_BLOCKS.taawwudh.title,
    textUr:
      "تعوذ پڑھیں۔ اس کے بعد سورہ فاتحہ اپنی پہلی آیت «بسم اللہ» کے ساتھ شروع ہوتی ہے، اس لیے بسم اللہ الگ سے دوبارہ نہیں پڑھی جاتی۔",
    textEn:
      "Recite Ta'awwudh. Surah Al-Fatiha then starts with Bismillah as its first ayah, so Bismillah is not repeated separately.",
    textSk: SARAIKI_BLOCKS.taawwudh.text,
    arabic: "أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  tasmiyah: {
    key: "tasmiyah",
    titleUr: "تسمیہ (سورت سے پہلے)",
    titleEn: "Tasmiyah Before the Surah",
    titleSk: SARAIKI_BLOCKS.tasmiyah.title,
    textUr: "سورت شروع کرنے سے پہلے بسم اللہ الرحمن الرحیم پڑھیں۔",
    textEn: "Before the added surah, recite Bismillah.",
    textSk: SARAIKI_BLOCKS.tasmiyah.text,
    arabic: "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  fatiha: {
    key: "fatiha",
    titleUr: "سورہ فاتحہ",
    titleEn: "Surah Al-Fatiha",
    titleSk: SARAIKI_BLOCKS.fatiha.title,
    textUr: "سورہ فاتحہ مکمل پڑھیں۔",
    textEn: "Recite the complete Surah Al-Fatiha.",
    textSk: SARAIKI_BLOCKS.fatiha.text,
    arabic: FATIHA,
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  surah: {
    key: "surah",
    titleUr: "سورت ملانا",
    titleEn: "Additional Surah",
    titleSk: SARAIKI_BLOCKS.surah.title,
    textUr: "سورہ اخلاص مکمل پڑھیں۔ فرض کی تیسری اور چوتھی رکعت میں سورت نہیں ملائی جاتی۔",
    textEn:
      "Recite the complete Surah Al-Ikhlas. No surah is added in the third and fourth rakat of a fard prayer.",
    textSk: SARAIKI_BLOCKS.surah.text,
    arabic:
      "قُلْ هُوَ اللّٰهُ أَحَدٌ ۝ اللّٰهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  tasbihat: {
    key: "tasbihat",
    titleUr: "تسبیحات اربعہ",
    titleEn: "Tasbihat Arba'ah",
    titleSk: SARAIKI_BLOCKS.tasbihat.title,
    textUr:
      "فرض کی تیسری اور چوتھی رکعت میں سورہ فاتحہ کے بعد یہ تسبیحات پڑھیں۔",
    textEn:
      "In the third and fourth rakat of a fard prayer, recite these tasbihat after the Fatiha.",
    textSk: SARAIKI_BLOCKS.tasbihat.text,
    arabic:
      "سُبْحَانَ اللّٰهِ وَالْحَمْدُ لِلّٰهِ وَلَا إِلٰهَ إِلَّا اللّٰهُ وَاللّٰهُ أَكْبَرُ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  ruku: {
    key: "ruku",
    titleUr: "رکوع: تکبیر اور تسبیح",
    titleEn: "Ruku: Takbeer and Tasbeeh",
    titleSk: SARAIKI_BLOCKS.ruku.title,
    textUr: "«اللہ اکبر» کہہ کر رکوع میں جائیں اور تین بار تسبیح پڑھیں۔",
    textEn: "Say Allahu Akbar, bow in Ruku and recite the tasbeeh three times.",
    textSk: SARAIKI_BLOCKS.ruku.text,
    arabic: "اللّٰهُ أَكْبَر ۔ سُبْحَانَ رَبِّيَ الْعَظِيمِ",
    poseKey: "salah_ruku",
    repetitions: 3,
  },
  qawmah: {
    key: "qawmah",
    titleUr: "قومہ",
    titleEn: "Qawmah",
    titleSk: SARAIKI_BLOCKS.qawmah.title,
    textUr: "«سمع اللہ لمن حمده» کہتے ہوئے سیدھے کھڑے ہوں اور «ربنا لک الحمد» پڑھیں۔",
    textEn: "Stand straight saying Sami Allahu liman hamidah, then recite Rabbana lakal hamd.",
    textSk: SARAIKI_BLOCKS.qawmah.text,
    arabic: "سَمِعَ اللّٰهُ لِمَنْ حَمِدَهُ ۔ رَبَّنَا لَكَ الْحَمْدُ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ",
    poseKey: "salah_qauma",
    repetitions: 1,
  },
  sajdah1: {
    key: "sajdah1",
    titleUr: "پہلا سجدہ: تکبیر اور تسبیح",
    titleEn: "First Sajdah: Takbeer and Tasbeeh",
    titleSk: SARAIKI_BLOCKS.sajdah1.title,
    textUr: "«اللہ اکبر» کہہ کر پہلا سجدہ کریں اور تین بار تسبیح پڑھیں۔",
    textEn: "Say Allahu Akbar, prostrate and recite the tasbeeh three times.",
    textSk: SARAIKI_BLOCKS.sajdah1.text,
    arabic: "اللّٰهُ أَكْبَر ۔ سُبْحَانَ رَبِّيَ الْأَعْلَى",
    poseKey: "salah_sajda",
    repetitions: 3,
  },
  jalsah: {
    key: "jalsah",
    titleUr: "جلسہ: دو سجدوں کے درمیان دعا",
    titleEn: "Jalsah: Dua Between Two Sajdahs",
    titleSk: SARAIKI_BLOCKS.jalsah.title,
    textUr: "دو سجدوں کے درمیان بیٹھ کر یہ دعا پڑھیں۔",
    textEn: "Sit between the two sajdahs and recite this dua.",
    textSk: SARAIKI_BLOCKS.jalsah.text,
    arabic: "اللّٰهُمَّ اغْفِرْ لِي وَارْحَمْنِي وَاهْدِنِي وَعَافِنِي وَارْزُقْنِي",
    poseKey: "salah_jalsa",
    repetitions: 1,
  },
  sajdah2: {
    key: "sajdah2",
    titleUr: "دوسرا سجدہ: تکبیر اور تسبیح",
    titleEn: "Second Sajdah: Takbeer and Tasbeeh",
    titleSk: SARAIKI_BLOCKS.sajdah2.title,
    textUr: "دوبارہ «اللہ اکبر» کہہ کر دوسرا سجدہ کریں اور تین بار تسبیح پڑھیں۔",
    textEn: "Say Allahu Akbar again, do the second sajdah and recite the tasbeeh three times.",
    textSk: SARAIKI_BLOCKS.sajdah2.text,
    arabic: "اللّٰهُ أَكْبَر ۔ سُبْحَانَ رَبِّيَ الْأَعْلَى",
    poseKey: "salah_sajda",
    repetitions: 3,
  },
  qaidahUla: {
    key: "qaidahUla",
    titleUr: "قعدہ اولیٰ: تشہد",
    titleEn: "First Sitting: Tashahhud",
    titleSk: SARAIKI_BLOCKS.qaidahUla.title,
    textUr: "دوسری رکعت کے بعد بیٹھ کر تشہد پڑھیں، پھر تیسری رکعت کے لیے کھڑے ہوں۔",
    textEn: "After the second rakat sit and recite Tashahhud, then stand for the third rakat.",
    textSk: SARAIKI_BLOCKS.qaidahUla.text,
    arabic: TASHAHHUD,
    poseKey: "salah_qaida",
    repetitions: 1,
  },
  tashahhud: {
    key: "tashahhud",
    titleUr: "قعدہ اخیرہ: تشہد",
    titleEn: "Final Sitting: Tashahhud",
    titleSk: SARAIKI_BLOCKS.tashahhud.title,
    textUr: "آخری قعدہ میں تشہد مکمل پڑھیں۔",
    textEn: "In the final sitting recite the complete Tashahhud.",
    textSk: SARAIKI_BLOCKS.tashahhud.text,
    arabic: TASHAHHUD,
    poseKey: "salah_qaida",
    repetitions: 1,
  },
  durood: {
    key: "durood",
    titleUr: "درودِ ابراہیمی",
    titleEn: "Durood-e-Ibrahimi",
    titleSk: SARAIKI_BLOCKS.durood.title,
    textUr: "درودِ ابراہیمی پڑھیں۔",
    textEn: "Recite Durood-e-Ibrahimi.",
    textSk: SARAIKI_BLOCKS.durood.text,
    arabic: DUROOD,
    poseKey: "salah_qaida",
    repetitions: 1,
  },
  dua: {
    key: "dua",
    titleUr: "دعائے ماثورہ",
    titleEn: "Final Dua",
    titleSk: SARAIKI_BLOCKS.dua.title,
    textUr: "دعائے ماثورہ پڑھیں، پھر اپنی دعا کریں۔",
    textEn: "Recite the final dua, then make your own dua.",
    textSk: SARAIKI_BLOCKS.dua.text,
    arabic:
      "اللّٰهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ",
    poseKey: "salah_dua",
    repetitions: 1,
  },
  qunut: {
    key: "qunut",
    titleUr: "دعائے قنوت",
    titleEn: "Dua-e-Qunut",
    titleSk: SARAIKI_BLOCKS.qunut.title,
    textUr: "وتر کی تیسری رکعت میں سورت کے بعد دعائے قنوت پڑھیں، پھر رکوع کریں۔",
    textEn: "In the third rakat of Witr recite Dua-e-Qunut after the surah, then bow.",
    textSk: SARAIKI_BLOCKS.qunut.text,
    arabic:
      "اللّٰهُمَّ إِنَّا نَسْتَعِينُكَ وَنَسْتَغْفِرُكَ وَنُؤْمِنُ بِكَ وَنَتَوَكَّلُ عَلَيْكَ وَنُثْنِي عَلَيْكَ الْخَيْرَ وَنَشْكُرُكَ وَلَا نَكْفُرُكَ وَنَخْلَعُ وَنَتْرُكُ مَنْ يَفْجُرُكَ ۔ اللّٰهُمَّ إِيَّاكَ نَعْبُدُ وَلَكَ نُصَلِّي وَنَسْجُدُ وَلَكَ نَسْعَى وَنَحْفِدُ وَنَرْجُو رَحْمَتَكَ وَنَخْشَى عَذَابَكَ إِنَّ عَذَابَكَ بِالْكُفَّارِ مُلْحِقٌ",
    poseKey: "salah_qiyam",
    repetitions: 1,
  },
  qunutTashie: {
    key: "qunutTashie",
    titleUr: "دعائے قنوت",
    titleEn: "Qunut",
    titleSk: SARAIKI_BLOCKS.qunutTashie.title,
    textUr: "دوسری رکعت میں سورت کے بعد، رکوع سے پہلے کھڑے ہو کر ہاتھ اٹھا کر یہ دعا پڑھیں۔",
    textEn: "In the second rakat, after the surah and before Ruku, raise your hands and recite this dua.",
    textSk: SARAIKI_BLOCKS.qunutTashie.text,
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    poseKey: "salah_qauma",
    repetitions: 1,
  },
  salamRight: {
    key: "salamRight",
    titleUr: "سلام (دائیں)",
    titleEn: "Salam (Right)",
    titleSk: SARAIKI_BLOCKS.salamRight.title,
    textUr: "دائیں طرف «السلام علیکم ورحمة اللہ» کہیں۔",
    textEn: "Turn to the right and say Assalamu alaikum wa rahmatullah.",
    textSk: SARAIKI_BLOCKS.salamRight.text,
    arabic: "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ",
    poseKey: "salah_salam_right",
    repetitions: 1,
  },
  salamLeft: {
    key: "salamLeft",
    titleUr: "سلام (بائیں)",
    titleEn: "Salam (Left)",
    titleSk: SARAIKI_BLOCKS.salamLeft.title,
    textUr: "بائیں طرف «السلام علیکم ورحمة اللہ» کہیں۔ نماز مکمل ہو گئی۔",
    textEn: "Turn to the left and say Assalamu alaikum wa rahmatullah. The prayer is complete.",
    textSk: SARAIKI_BLOCKS.salamLeft.text,
    arabic: "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللّٰهِ",
    poseKey: "salah_salam_left",
    repetitions: 1,
  },
};

export const PRAYER_UNITS: Record<string, { kind: PrayerKind; count: number }[]> = {
  fajr: [
    { kind: "sunnat", count: 2 },
    { kind: "fard", count: 2 },
  ],
  zuhr: [
    { kind: "sunnat", count: 4 },
    { kind: "fard", count: 4 },
    { kind: "sunnat", count: 2 },
  ],
  asr: [{ kind: "fard", count: 4 }],
  maghrib: [
    { kind: "fard", count: 3 },
    { kind: "sunnat", count: 2 },
  ],
  isha: [
    { kind: "fard", count: 4 },
    { kind: "sunnat", count: 2 },
    { kind: "witr", count: 3 },
  ],
};

export type BuiltStep = {
  order: number;
  kind: PrayerKind;
  rakat: number;
  titleUr: string;
  titleEn: string;
  titleSk: string;
  textUr: string;
  textEn: string;
  textSk: string;
  arabic: string;
  tag: string;
  poseKey: string;
  blockKey: string;
  repetitions: number;
  audioUrls: string[];
};

// Builds the complete order of one prayer for one fiqh: every rakat, every
// recitation, the middle sitting, the final sitting, the dua and both salams.
export function buildPrayerSteps(prayerKey: string, fiqh: FiqhKey = "hanafi"): BuiltStep[] {
  const units = PRAYER_UNITS[prayerKey];
  if (!units) return [];
  const rules = FIQH_RULES[fiqh] ?? FIQH_RULES.hanafi;

  const out: BuiltStep[] = [];
  let order = 0;

  const poseKeyFor = (blockKey: string, fallback: string) => {
    if (blockKey === "niyyah" || blockKey === "unit") return `salah_${prayerKey}_niyyah`;
    if (blockKey === "qunut" || blockKey === "qunutTashie") return "salah_qunut";
    return fallback;
  };

  const add = (block: RecitationBlock, kind: PrayerKind, rakat: number, tag?: string) => {
    order += 1;
    const arabic =
      block.key === "fatiha" && rules.ameen ? `${block.arabic} ۔ آمِين` : block.arabic;
    out.push({
      order,
      kind,
      rakat,
      titleUr: block.titleUr,
      titleEn: block.titleEn,
      titleSk: block.titleSk,
      textUr: block.textUr,
      textEn: block.textEn,
      textSk: block.textSk,
      arabic,
      tag: tag ?? `${KIND_LABELS[kind] ?? kind} · رکعت ${rakat}`,
      poseKey: poseKeyFor(block.key, block.poseKey),
      blockKey: block.key,
      repetitions: block.repetitions,
      audioUrls: blockAudio(block.key),
    });
  };

  // Niyyah comes once, before the first rakat of the day's prayer.
  add(BLOCKS.niyyah, units[0].kind, 1, "شروع");

  for (const unit of units) {
    const { kind, count } = unit;
    const label = KIND_LABELS[kind] ?? kind;

    // Each sunnah, fard or witr unit is a separate prayer with its own takbeer.
    order += 1;
    out.push({
      order,
      kind,
      rakat: 0,
      titleUr: `${label} ${count} رکعات شروع`,
      titleEn: `${label} ${count} rakats start`,
      titleSk: saraikiUnitTitle(label, count),
      textUr: `اب ${label} کی ${count} رکعات ادا کریں۔`,
      textEn: `Now pray the ${count} ${kind} rakats.`,
      textSk: saraikiUnitText(label, count),
      arabic: "",
      tag: label,
      poseKey: poseKeyFor("unit", "salah_niyyah"),
      blockKey: "unit",
      repetitions: 1,
      audioUrls: [],
    });

    for (let rakat = 1; rakat <= count; rakat++) {
      if (rakat === 1) add(BLOCKS.takbeer, kind, rakat);
      if (rakat === 1 && rules.sana) add(BLOCKS.sana, kind, rakat);
      if (rakat === 1 && rules.taawwudh) add(BLOCKS.taawwudh, kind, rakat);

      // Bismillah is the first ayah of the Fatiha recording. It is never a
      // separate step before the Fatiha.
      add(BLOCKS.fatiha, kind, rakat);

      const addSurah = kind !== "fard" || rakat <= 2;
      if (addSurah) {
        if (rules.tasmiyahBeforeSurah) add(BLOCKS.tasmiyah, kind, rakat);
        add(BLOCKS.surah, kind, rakat);
      } else if (rules.tasbihatInFard) {
        add(BLOCKS.tasbihat, kind, rakat);
      }

      if (rules.qunut === "witr" && kind === "witr" && rakat === 3) add(BLOCKS.qunut, kind, rakat);
      if (rules.qunut === "second" && rakat === 2) add(BLOCKS.qunutTashie, kind, rakat);

      add(BLOCKS.ruku, kind, rakat);
      add(BLOCKS.qawmah, kind, rakat);
      add(BLOCKS.sajdah1, kind, rakat);
      add(BLOCKS.jalsah, kind, rakat);
      add(BLOCKS.sajdah2, kind, rakat);

      // Between the second and the third rakat there is a short sitting.
      if (rakat === 2 && count > 2) add(BLOCKS.qaidahUla, kind, rakat);

      if (rakat === count) {
        add(BLOCKS.tashahhud, kind, rakat);
        add(BLOCKS.durood, kind, rakat);
        add(BLOCKS.dua, kind, rakat);
        add(BLOCKS.salamRight, kind, rakat);
        add(BLOCKS.salamLeft, kind, rakat);
      }
    }
  }

  return out;
}

// Normalised Arabic text, used to match recorded audio across rakats.
export function recitationKey(arabic: string) {
  return arabic
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[^\u0621-\u064A]/g, "");
}
