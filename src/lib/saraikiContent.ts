// Saraiki (Multani / Dera Ghazi Khan) translations for prayer steps, wudu,
// duas, azkar, tasbeeh and prayer intros. Arabic and Urdu stay unchanged.
// Shared blocks reuse the wording already used by the Jumuah content.

export const SARAIKI_BLOCKS: Record<string, { title: string; text: string }> = {
  niyyah: {
    title: "نیت",
    text: "قبلہ رخ کھڑے تھیوو تے دل اچ نماز دی نیت کرو۔",
  },
  takbeer: {
    title: "تکبیرِ تحریمہ",
    text: "ہتھ کنیں دی لوڑھ تئیں چاء تے «اللہ اکبر» آکھو تے ہتھ ٻدھ گھنو۔",
  },
  sana: {
    title: "ثنا",
    text: "ثنا پڑھو۔ ایہ صرف پہلی رکعت اچ پڑھی ویندی ہے۔",
  },
  taawwudh: {
    title: "تعوذ",
    text: "تعوذ پڑھو۔ ایندے بعد سورہ فاتحہ اپݨی پہلی آیت «بسم اللہ» نال شروع تھیندی ہے، ایں کیتے بسم اللہ ڳنڈھوں ولا نئیں پڑھی ویندی۔",
  },
  tasmiyah: {
    title: "تسمیہ (سورت کنوں پہلے)",
    text: "سورت شروع کرݨ کنوں پہلے بسم اللہ الرحمن الرحیم پڑھو۔",
  },
  fatiha: {
    title: "سورہ فاتحہ",
    text: "سورہ فاتحہ پوری پڑھو۔",
  },
  surah: {
    title: "سورت ملانا",
    text: "سورہ اخلاص پوری پڑھو۔ فرض دی تریجھی تے چوتھی رکعت اچ سورت نی ملائی ویندی۔",
  },
  tasbihat: {
    title: "تسبیحات اربعہ",
    text: "فرض دی تریجھی تے چوتھی رکعت اچ سورہ فاتحہ دے بعد ایہ تسبیحات پڑھو۔",
  },
  ruku: {
    title: "رکوع: تکبیر تے تسبیح",
    text: "«اللہ اکبر» آکھ تے رکوع اچ ونڄو تے ترے واری تسبیح پڑھو۔",
  },
  qawmah: {
    title: "قومہ",
    text: "«سمع اللہ لمن حمده» آہندے ہوئے سدھے کھڑے تھیوو تے «ربنا لک الحمد» پڑھو۔",
  },
  sajdah1: {
    title: "پہلا سجدہ: تکبیر تے تسبیح",
    text: "«اللہ اکبر» آکھ تے پہلا سجدہ کرو تے ترے واری تسبیح پڑھو۔",
  },
  jalsah: {
    title: "جلسہ: ݙو سجدیاں دے درمیان دعا",
    text: "ݙو سجدیاں دے درمیان ٻہہ تے ایہ دعا پڑھو۔",
  },
  sajdah2: {
    title: "ݙوجھا سجدہ: تکبیر تے تسبیح",
    text: "ولا «اللہ اکبر» آکھ تے ݙوجھا سجدہ کرو تے ترے واری تسبیح پڑھو۔",
  },
  qaidahUla: {
    title: "قعدہ اولیٰ: تشہد",
    text: "ݙوجھی رکعت دے بعد ٻہہ تے تشہد پڑھو، ول تریجھی رکعت کیتے کھڑے تھیوو۔",
  },
  tashahhud: {
    title: "قعدہ اخیرہ: تشہد",
    text: "اخیری قعدہ اچ تشہد پورا پڑھو۔",
  },
  durood: {
    title: "درودِ ابراہیمی",
    text: "درودِ ابراہیمی پڑھو۔",
  },
  dua: {
    title: "دعائے ماثورہ",
    text: "دعائے ماثورہ پڑھو، ول اپݨی دعا کرو۔",
  },
  qunut: {
    title: "دعائے قنوت",
    text: "وتر دی تریجھی رکعت اچ سورت دے بعد دعائے قنوت پڑھو، ول رکوع کرو۔",
  },
  qunutTashie: {
    title: "دعائے قنوت",
    text: "ݙوجھی رکعت اچ سورت دے بعد، رکوع کنوں پہلے کھڑے تھی تے ہتھ چاء تے ایہ دعا پڑھو۔",
  },
  salamRight: {
    title: "سلام (سڄے)",
    text: "سڄے پاسے «السلام علیکم ورحمة اللہ» آکھو۔",
  },
  salamLeft: {
    title: "سلام (کھٻے)",
    text: "کھٻے پاسے «السلام علیکم ورحمة اللہ» آکھو۔ نماز پوری تھئی۔",
  },
};

// Unit divider rows: label is the Urdu kind label (سنت، فرض، نفل، وتر).
export function saraikiUnitTitle(label: string, count: number) {
  return `${label} ${count} رکعت شروع`;
}
export function saraikiUnitText(label: string, count: number) {
  return `ہݨ ${label} دیاں ${count} رکعتاں ادا کرو۔`;
}

export const SARAIKI_WUDU: { title: string; text: string }[] = [
  { title: "نیت", text: "دل اچ وضو دی نیت کرو۔" },
  { title: "بسم اللہ", text: "بسم اللہ پڑھو تے ہتھ دھووݨ شروع کرو۔" },
  { title: "ہتھ دھووݨ", text: "ݙوہیں ہتھ کلائیاں تئیں ترے واری دھوو۔" },
  { title: "کلی کرݨ", text: "ترے واری کلی کرو۔" },
  { title: "ناک صاف کرݨ", text: "ترے واری ناک اچ پاݨی پا تے صاف کرو۔" },
  { title: "چہرہ دھووݨ (فرض)", text: "چہرہ (کنیں دے درمیان کنوں ٹھوڑی تئیں) ترے واری دھوو۔" },
  { title: "بازو دھووݨ (فرض)", text: "پہلے سڄا ول کھٻا بازو کہنیاں تئیں ترے واری دھوو۔" },
  { title: "سر دا مسح (فرض)", text: "سر دا مسح اک واری کرو۔" },
  { title: "کنیں دا مسح", text: "کنیں دا مسح اک واری کرو۔" },
  { title: "پیر دھووݨ (فرض)", text: "پہلے سڄے ول کھٻے پیر ٹخنیاں تئیں ترے واری دھوو۔" },
  { title: "وضو دے بعد دی دعا", text: "وضو دے بعد ایہ دعا پڑھو۔" },
];

export const SARAIKI_PRAYERS: Record<string, { name: string; intro: string }> = {
  fajr: {
    name: "فجر",
    intro: "فجر دی نماز 2 رکعت سنت مؤکدہ تے 2 رکعت فرض تے مشتمل ہے۔",
  },
  zuhr: {
    name: "ظہر",
    intro: "ظہر دی نماز 4 سنت، 4 فرض تے 2 سنت تے مشتمل ہے۔",
  },
  asr: {
    name: "عصر",
    intro: "عصر دی نماز 4 رکعت فرض ہے۔",
  },
  maghrib: {
    name: "مغرب",
    intro: "مغرب دی نماز 3 رکعت فرض تے 2 رکعت سنت تے مشتمل ہے۔",
  },
  isha: {
    name: "عشاء",
    intro: "عشاء دی نماز 4 فرض، 2 سنت تے 3 وتر تے مشتمل ہے۔",
  },
};

// Keyed by the English title stored in seed.ts.
export const SARAIKI_DUAS: Record<string, { title: string; body: string }> = {
  "After Salah": {
    title: "نماز دے بعد دعا",
    body: "اللہ! توں ہی سلامتی ہیں تے تیݙے کنوں ہی سلامتی ہے۔",
  },
  "Morning Dua": {
    title: "صبح دی دعا",
    body: "اے اللہ! تیݙی ہی مدد نال اساں صبح کیتی۔",
  },
  "Evening Dua": {
    title: "شام دی دعا",
    body: "اے اللہ! تیݙی ہی مدد نال اساں شام کیتی۔",
  },
  "Before Eating": {
    title: "کھاوݨ کنوں پہلے",
    body: "اللہ دے ناں نال تے اللہ دی برکت تے۔",
  },
  "After Eating": {
    title: "کھاوݨ دے بعد",
    body: "ساری تعریفاں اللہ کیتے جیڑھے اساں کوں کھلایا تے پلایا۔",
  },
};

export const SARAIKI_AZKAR: Record<string, { title: string; body: string }> = {
  "Morning Azkar": {
    title: "صبح دے اذکار",
    body: "اساں صبح کیتی تے بادشاہی اللہ دی ہے۔",
  },
  "Evening Azkar": {
    title: "شام دے اذکار",
    body: "اساں شام کیتی تے بادشاہی اللہ دی ہے۔",
  },
  "Tasbih Fatima": {
    title: "تسبیحِ فاطمہ",
    body: "33 واری سبحان اللہ، 33 واری الحمد للہ، 34 واری اللہ أکبر۔",
  },
  Istighfar: {
    title: "استغفار",
    body: "میں اللہ کنوں بخشش منگدا ہاں تے اوندی طرف رجوع کریندا ہاں۔",
  },
};

// Keyed by the English tasbeeh name stored in seed.ts.
export const SARAIKI_TASBEEH: Record<string, string> = {
  SubhanAllah: "سبحان اللہ",
  Alhamdulillah: "الحمد للہ",
  "Allahu Akbar": "اللہ أکبر",
  "La ilaha illallah": "لا إله إلا اللہ",
};
