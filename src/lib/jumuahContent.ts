// The complete Friday prayer (Jumu'ah) method, in order, for every fiqh.
//
// A Friday prayer has two fard rakats in congregation, and the khutbah comes
// before the prayer. The sequence here is:
//   preparation -> mosque -> adhan -> first khutbah -> short sitting ->
//   second khutbah -> iqamah -> 2 fard rakats in congregation -> sunnah.
// The full khutbah text is stored in the Khutba table and shown below the
// steps. This file only holds the step-by-step method.
//
// The recitations (takbeer, Fatiha, ruku and so on) come from the same blocks
// as the daily prayers, so the same recorded male voice plays here too.

import {
  BLOCKS,
  FIQH_RULES,
  KIND_LABELS,
  type BuiltStep,
  type FiqhKey,
  type RecitationBlock,
} from "./prayerSequence";
import { blockAudio } from "./prayerRecitations";

export type JumuahStep = {
  order: number;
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

type ExtraStep = Omit<JumuahStep, "order" | "repetitions" | "audioUrls" | "blockKey"> & {
  blockKey?: string;
};

const SARAIKI_TITLES: Record<string, string> = {
  niyyah: "نیت",
  takbeer: "تکبیرِ تحریمہ",
  sana: "ثنا",
  taawwudh: "تعوذ",
  tasmiyah: "تسمیہ (سورت کنوں پہلے)",
  fatiha: "سورہ فاتحہ",
  surah: "سورت ملانا",
  ruku: "رکوع: تکبیر تے تسبیح",
  qawmah: "قومہ",
  sajdah1: "پہلا سجدہ: تکبیر تے تسبیح",
  jalsah: "جلسہ: ݙو سجدیاں دے درمیان دعا",
  sajdah2: "ݙوجھا سجدہ: تکبیر تے تسبیح",
  tashahhud: "قعدہ اخیرہ: تشہد",
  durood: "درودِ ابراہیمی",
  dua: "دعائے ماثورہ",
  salamRight: "سلام (سڄے)",
  salamLeft: "سلام (کھٻے)",
};

const SARAIKI_TEXTS: Record<string, string> = {
  niyyah: "قبلہ رخ کھڑے تھیوو تے دل اچ نماز دی نیت کرو۔",
  takbeer: "ہتھ کنیں دی لوڑھ تئیں چاء تے «اللہ اکبر» آکھو تے ہتھ ٻدھ گھنو۔",
  sana: "ثنا پڑھو۔ ایہ صرف پہلی رکعت اچ پڑھی ویندی ہے۔",
  taawwudh:
    "تعوذ پڑھو۔ ایندے بعد سورہ فاتحہ اپݨی پہلی آیت «بسم اللہ» نال شروع تھیندی ہے، ایں کیتے بسم اللہ ڳنڈھوں ولا نئیں پڑھی ویندی۔",
  tasmiyah: "سورت شروع کرݨ کنوں پہلے بسم اللہ الرحمن الرحیم پڑھو۔",
  fatiha: "سورہ فاتحہ پوری پڑھو۔",
  surah: "سورہ اخلاص پوری پڑھو۔ جمعہ دی فرض نماز دی ݙوہیں رکعتاں اچ سورت ملائی ویندی ہے۔",
  ruku: "«اللہ اکبر» آکھ تے رکوع اچ ونڄو تے ترے واری تسبیح پڑھو۔",
  qawmah: "«سمع اللہ لمن حمده» آہندے ہوئے سدھے کھڑے تھیوو تے «ربنا لک الحمد» پڑھو۔",
  sajdah1: "«اللہ اکبر» آکھ تے پہلا سجدہ کرو تے ترے واری تسبیح پڑھو۔",
  jalsah: "ݙو سجدیاں دے درمیان ٻہہ تے ایہ دعا پڑھو۔",
  sajdah2: "ولا «اللہ اکبر» آکھ تے ݙوجھا سجدہ کرو تے ترے واری تسبیح پڑھو۔",
  tashahhud: "اخیری قعدہ اچ تشہد پورا پڑھو۔",
  durood: "درودِ ابراہیمی پڑھو۔",
  dua: "دعائے ماثورہ پڑھو، ول اپݨی دعا کرو۔",
  salamRight: "سڄے پاسے «السلام علیکم ورحمة اللہ» آکھو۔",
  salamLeft: "کھٻے پاسے «السلام علیکم ورحمة اللہ» آکھو۔ نماز پوری تھئی۔",
};

// The Friday-only steps: before the khutbah, the two khutbas, the short
// sitting between them, and the sunnah after the fard prayer.
const JUMUAH_ONLY: ExtraStep[] = [
  {
    titleUr: "جمعہ کی تیاری",
    titleEn: "Preparation for Jumu'ah",
    titleSk: "جمعہ دی تیاری",
    textUr:
      "غسل کریں، ناخن اور مونچھیں درست کریں، صاف کپڑے پہنیں اور خوشبو لگائیں۔ جمعہ کے دن صاف ستھرا ہونا اور جلدی مسجد جانا سنت ہے۔",
    textEn:
      "Take a bath, trim your nails, wear clean clothes and use fragrance. On Friday it is sunnah to be clean and to go to the mosque early.",
    textSk:
      "غسل کرو، نَنھے تے مونچھاں سدھیاں کرو، صاف کپڑے پاؤ تے خوشبو لاؤ۔ جمعہ دے ݙینہہ صاف ستھرا ہووݨ تے جلدی مسجد ونڄݨ سنت ہے۔",
    arabic: "",
    tag: "جمعہ",
    poseKey: "jumuah_prep",
  },
  {
    titleUr: "مسجد کی طرف جانا",
    titleEn: "Going to the Mosque",
    titleSk: "مسجد ول ونڄݨ",
    textUr:
      "وقت پر مسجد روانہ ہوں۔ راستے میں اللہ کا ذکر کریں۔ مسجد میں داخل ہونے کے بعد آواز بلند نہ کریں اور صفوں میں خلا نہ چھوڑیں۔",
    textEn:
      "Leave for the mosque on time. Remember Allah on the way. After you enter, do not raise your voice and do not leave gaps in the rows.",
    textSk:
      "وقت تے مسجد ول روانہ تھیوو۔ رستے اچ اللہ دا ذکر کرو۔ مسجد اچ داخل تھیوݨ دے بعد اواز اُچی نہ کرو تے صفاں اچ خلا نہ چھوڑو۔",
    arabic: "",
    tag: "جمعہ",
    poseKey: "jumuah_mosque",
  },
  {
    titleUr: "مسجد میں داخل ہونے کی دعا",
    titleEn: "Dua on Entering the Mosque",
    titleSk: "مسجد اچ داخل تھیوݨ دی دعا",
    textUr: "دائیں پاؤں سے مسجد میں داخل ہوں اور یہ دعا پڑھیں۔",
    textEn: "Enter the mosque with your right foot and recite this dua.",
    textSk: "سڄے پیر نال مسجد اچ داخل تھیوو تے ایہ دعا پڑھو۔",
    arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    tag: "جمعہ",
    poseKey: "jumuah_mosque",
  },
  {
    titleUr: "تحیۃ المسجد: 2 رکعت",
    titleEn: "Two Rakats of Greeting the Mosque",
    titleSk: "تحیۃ المسجد: 2 رکعت",
    textUr:
      "مسجد میں بیٹھنے سے پہلے 2 رکعت تحیۃ المسجد پڑھیں۔ اس کے بعد جمعہ سے پہلے کی سنتیں ادا کریں۔",
    textEn:
      "Before you sit down, pray two rakats to greet the mosque. After that, pray the sunnah rakats that come before Jumu'ah.",
    textSk:
      "مسجد اچ ٻہوݨ کنوں پہلے 2 رکعت تحیۃ المسجد پڑھو۔ ایندے بعد جمعہ کنوں پہلے دیاں سنتاں پڑھو۔",
    arabic: "",
    tag: "سنت",
    poseKey: "salah_niyyah",
  },
  {
    titleUr: "جمعہ سے پہلے کی سنتیں",
    titleEn: "Sunnah Rakats Before Jumu'ah",
    titleSk: "جمعہ کنوں پہلے دیاں سنتاں",
    textUr:
      "امام کے آنے سے پہلے جمعہ سے پہلے کی سنتیں اپنے فقہ کے مطابق ادا کریں۔ پھر خاموش بیٹھ کر قرآن یا ذکر پڑھیں۔",
    textEn:
      "Before the imam arrives, pray the sunnah rakats that come before Jumu'ah according to your fiqh. Then sit quietly and recite the Quran or dhikr.",
    textSk:
      "امام دے آوݨ کنوں پہلے جمعہ کنوں پہلے دیاں سنتاں اپݨے فقہ دے مطابق پڑھو۔ ول چپ ٻہہ تے قرآن یا ذکر پڑھو۔",
    arabic: "",
    tag: "سنت",
    poseKey: "salah_niyyah",
  },
  {
    titleUr: "اذان اور اذان کا جواب",
    titleEn: "Adhan and Its Reply",
    titleSk: "اذان تے اذان دا جواب",
    textUr:
      "اذان سنیں اور آہستہ آہستہ اس کے الفاظ دہرائیں۔ اذان کے بعد درود پڑھیں اور یہ دعا کریں۔",
    textEn:
      "Listen to the adhan and repeat its words quietly. After the adhan, recite durood and make this dua.",
    textSk:
      "اذان سݨو تے ہولے ہولے ایندے لفظ دہراؤ۔ اذان دے بعد درود پڑھو تے ایہ دعا کرو۔",
    arabic:
      "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
    tag: "اذان",
    poseKey: "jumuah_minbar",
  },
  {
    titleUr: "خطبہ اول",
    titleEn: "First Khutbah",
    titleSk: "پہلا خطبہ",
    textUr:
      "امام منبر پر کھڑے ہو کر پہلا خطبہ دیتا ہے۔ خطبے کے دوران خاموش رہیں، بات نہ کریں، موبائل بند رکھیں اور غور سے سنیں۔ پورا متن نیچے «خطبہ اول» میں ہے۔",
    textEn:
      "The imam stands on the minbar and gives the first khutbah. Stay silent during it, do not talk, turn off your phone and listen carefully. The full text is in the First Khutbah section below.",
    textSk:
      "امام منبر تے کھڑے تھی تے پہلا خطبہ ݙیندے۔ خطبے دے دوران چپ راہوو، ڳالھ نہ کرو، موبائل بند رکھو تے غور نال سݨو۔ پورا متن تلے «پہلا خطبہ» اچ ہے۔",
    arabic: "",
    tag: "خطبہ",
    poseKey: "jumuah_khutba_listen",
  },
  {
    titleUr: "دونوں خطبوں کے درمیان بیٹھنا",
    titleEn: "Sitting Between the Two Khutbahs",
    titleSk: "ݙوہیں خطبیاں دے درمیان ٻہݨ",
    textUr:
      "پہلے خطبے کے بعد امام مختصر بیٹھتا ہے، پھر دوسرے خطبے کے لیے کھڑا ہوتا ہے۔ اس وقفے میں بھی خاموش رہیں اور دل میں اللہ کا ذکر کریں۔",
    textEn:
      "After the first khutbah the imam sits for a short while, then stands for the second khutbah. Stay silent in this pause and remember Allah in your heart.",
    textSk:
      "پہلے خطبے دے بعد امام تھوڑی دیر ٻہندے، ول ݙوجھے خطبے کیتے کھڑے تھیندے۔ ایں وقفے اچ وی چپ راہوو تے دل اچ اللہ دا ذکر کرو۔",
    arabic: "",
    tag: "خطبہ",
    poseKey: "jumuah_minbar",
  },
  {
    titleUr: "خطبہ ثانی",
    titleEn: "Second Khutbah",
    titleSk: "ݙوجھا خطبہ",
    textUr:
      "امام دوسرا خطبہ دیتا ہے۔ اسے بھی خاموشی سے سنیں۔ پورا متن نیچے «خطبہ ثانی» میں ہے۔",
    textEn:
      "The imam gives the second khutbah. Listen to it in silence too. The full text is in the Second Khutbah section below.",
    textSk:
      "امام ݙوجھا خطبہ ݙیندے۔ اینکوں وی چپ تھی تے سݨو۔ پورا متن تلے «ݙوجھا خطبہ» اچ ہے۔",
    arabic: "",
    tag: "خطبہ",
    poseKey: "jumuah_khutba_listen",
  },
  {
    titleUr: "اقامہ اور جماعت کی نیت",
    titleEn: "Iqamah and Intention for the Congregation",
    titleSk: "اقامہ تے جماعت دی نیت",
    textUr:
      "خطبے کے بعد اقامہ ہوتا ہے۔ صفیں سیدھی کریں۔ دل میں 2 رکعت جمعہ کی فرض نماز باجماعت ادا کرنے کی نیت کریں اور امام کی اطاعت کریں۔",
    textEn:
      "After the khutbah, the iqamah is called. Straighten the rows. In your heart, intend the two fard rakats of Jumu'ah with the congregation, and follow the imam.",
    textSk:
      "خطبے دے بعد اقامہ تھیندے۔ صفاں سدھیاں کرو۔ دل اچ 2 رکعت جمعہ دی فرض نماز باجماعت پڑھݨ دی نیت کرو تے امام دی اطاعت کرو۔",
    arabic: "",
    tag: "فرض",
    poseKey: "salah_niyyah",
  },
];

const AFTER_FARD: ExtraStep = {
  titleUr: "بعد کی سنت اور دعا",
  titleEn: "Sunnah and Dua After Jumu'ah",
  titleSk: "بعد دی سنت تے دعا",
  textUr:
    "2 رکعت فرض کے بعد بعد کی سنتیں اپنے فقہ کے مطابق ادا کریں۔ پھر بیٹھ کر دعا کریں اور اللہ سے مغفرت مانگیں۔",
  textEn:
    "After the two fard rakats, pray the sunnah rakats that come after Jumu'ah according to your fiqh. Then sit and make dua, and ask Allah for forgiveness.",
  textSk:
    "2 رکعت فرض دے بعد بعد دیاں سنتاں اپݨے فقہ دے مطابق پڑھو۔ ول ٻہہ تے دعا کرو تے اللہ کنوں بخشش منگو۔",
  arabic: "",
  tag: "سنت",
  poseKey: "salah_dua",
};

// Adds one of the shared prayer blocks, with a Saraiki title and text.
function fromBlock(block: RecitationBlock): ExtraStep {
  return {
    titleUr: block.titleUr,
    titleEn: block.titleEn,
    titleSk: SARAIKI_TITLES[block.key] ?? block.titleUr,
    textUr: block.textUr,
    textEn: block.textEn,
    textSk: SARAIKI_TEXTS[block.key] ?? block.textUr,
    arabic: block.arabic,
    tag: `${KIND_LABELS.fard} · رکعت`,
    poseKey: block.poseKey,
    blockKey: block.key,
  };
}

// Builds the whole Friday prayer for one fiqh method.
export function buildJumuahSteps(fiqh: FiqhKey = "hanafi"): JumuahStep[] {
  const rules = FIQH_RULES[fiqh] ?? FIQH_RULES.hanafi;
  const out: JumuahStep[] = [];

  const add = (s: ExtraStep, tag?: string, rakat?: number) => {
    const order = out.length + 1;
    const block = s.blockKey ? BLOCKS[s.blockKey] : undefined;
    const arabic =
      s.blockKey === "fatiha" && rules.ameen ? `${s.arabic} ۔ آمِين` : s.arabic;
    out.push({
      order,
      titleUr: s.titleUr,
      titleEn: s.titleEn,
      titleSk: s.titleSk,
      textUr: s.textUr,
      textEn: s.textEn,
      textSk: s.textSk,
      arabic,
      tag: tag ?? s.tag,
      poseKey: s.poseKey,
      blockKey: s.blockKey ?? "",
      repetitions: block?.repetitions ?? 1,
      audioUrls: s.blockKey ? blockAudio(s.blockKey) : [],
    });
  };

  // Before the prayer: preparation, the two khutbas, then the iqamah.
  for (const s of JUMUAH_ONLY) add(s);

  // Two fard rakats with the congregation.
  for (let rakat = 1; rakat <= 2; rakat++) {
    const label = `فرض · رکعت ${rakat}`;
    if (rakat === 1) {
      add(fromBlock(BLOCKS.takbeer), label);
      if (rules.sana) add(fromBlock(BLOCKS.sana), label);
    }
    if (rules.taawwudh) add(fromBlock(BLOCKS.taawwudh), label);
    add(fromBlock(BLOCKS.fatiha), label);
    // Both rakats of Jumu'ah have a surah after the Fatiha.
    if (rules.tasmiyahBeforeSurah) add(fromBlock(BLOCKS.tasmiyah), label);
    add(fromBlock(BLOCKS.surah), label);
    add(fromBlock(BLOCKS.ruku), label);
    add(fromBlock(BLOCKS.qawmah), label);
    add(fromBlock(BLOCKS.sajdah1), label);
    add(fromBlock(BLOCKS.jalsah), label);
    add(fromBlock(BLOCKS.sajdah2), label);

    if (rakat === 2) {
      add(fromBlock(BLOCKS.tashahhud), label);
      add(fromBlock(BLOCKS.durood), label);
      add(fromBlock(BLOCKS.dua), label);
      add(fromBlock(BLOCKS.salamRight), label);
      add(fromBlock(BLOCKS.salamLeft), label);
    }
  }

  add(AFTER_FARD);
  return out;
}

// Kept for callers that only need the shape of a normal prayer step.
export function toBuiltStep(step: JumuahStep, fiqh: FiqhKey): BuiltStep & { fiqh: FiqhKey } {
  return {
    order: step.order,
    kind: "fard",
    rakat: 1,
    titleUr: step.titleUr,
    titleEn: step.titleEn,
    titleSk: step.titleSk,
    textUr: step.textUr,
    textEn: step.textEn,
    textSk: step.textSk,
    arabic: step.arabic,
    tag: step.tag,
    poseKey: step.poseKey,
    blockKey: step.blockKey,
    repetitions: step.repetitions,
    audioUrls: step.audioUrls,
    fiqh,
  };
}
