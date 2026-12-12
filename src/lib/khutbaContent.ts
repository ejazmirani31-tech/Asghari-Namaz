// The text of the two Friday khutbas.
//
// Every Quranic verse and every hadith here is from a published source, and the
// source is listed in `sourceRef`:
//   * Khutbat al-Hajah: Jami' at-Tirmidhi 1105 (also Abu Dawud 2118).
//   * Quran 33:70-71, 62:9, 16:90, 33:56, 62:10, 2:201.
//   * "The best day is Friday": Sahih Muslim 854.
//   * "Whoever makes wudu and listens": Sahih Muslim 857.
//   * Durood-e-Ibrahimi: Sahih al-Bukhari 3370.
// The translations are translations of that same text. No new verse or hadith
// is added, and no reference is guessed.

export type KhutbaContent = {
  slug: string;
  order: number;
  titleUr: string;
  titleEn: string;
  titleSk: string;
  arabic: string;
  textUr: string;
  textEn: string;
  textSk: string;
  sourceRef: string;
};

export const FIRST_KHUTBA: KhutbaContent = {
  slug: "first",
  order: 1,
  titleUr: "خطبہ اول",
  titleEn: "First Khutbah",
  titleSk: "پہلا خطبہ",
  arabic: [
    "إِنَّ الْحَمْدَ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِينُهُ وَنَسْتَغْفِرُهُ، وَنَعُوذُ بِاللَّهِ مِنْ شُرُورِ أَنْفُسِنَا وَمِنْ سَيِّئَاتِ أَعْمَالِنَا، مَنْ يَهْدِهِ اللَّهُ فَلَا مُضِلَّ لَهُ، وَمَنْ يُضْلِلْ فَلَا هَادِيَ لَهُ، وَأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ.",
    "يَا أَيُّهَا الَّذِينَ آمَنُوا اتَّقُوا اللَّهَ وَقُولُوا قَوْلًا سَدِيدًا، يُصْلِحْ لَكُمْ أَعْمَالَكُمْ وَيَغْفِرْ لَكُمْ ذُنُوبَكُمْ، وَمَنْ يُطِعِ اللَّهَ وَرَسُولَهُ فَقَدْ فَازَ فَوْزًا عَظِيمًا.",
    "يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِنْ يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَى ذِكْرِ اللَّهِ وَذَرُوا الْبَيْعَ، ذَلِكُمْ خَيْرٌ لَكُمْ إِنْ كُنْتُمْ تَعْلَمُونَ.",
    "قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: «خَيْرُ يَوْمٍ طَلَعَتْ عَلَيْهِ الشَّمْسُ يَوْمُ الْجُمُعَةِ، فِيهِ خُلِقَ آدَمُ، وَفِيهِ أُدْخِلَ الْجَنَّةَ، وَفِيهِ أُخْرِجَ مِنْهَا».",
    "إِنَّ اللَّهَ يَأْمُرُ بِالْعَدْلِ وَالْإِحْسَانِ وَإِيتَاءِ ذِي الْقُرْبَى وَيَنْهَى عَنِ الْفَحْشَاءِ وَالْمُنْكَرِ وَالْبَغْيِ يَعِظُكُمْ لَعَلَّكُمْ تَذَكَّرُونَ.",
    "أَقُولُ قَوْلِي هَذَا وَأَسْتَغْفِرُ اللَّهَ لِي وَلَكُمْ.",
  ].join("\n\n"),
  textUr: [
    "بے شک تمام تعریفیں اللہ کے لیے ہیں۔ ہم اسی کی حمد کرتے ہیں، اسی سے مدد مانگتے ہیں اور اسی سے بخشش مانگتے ہیں۔ ہم اپنے نفسوں کی برائیوں اور اپنے اعمال کی برائیوں سے اللہ کی پناہ مانگتے ہیں۔ اللہ جسے ہدایت دے، اسے کوئی گمراہ کرنے والا نہیں، اور جسے وہ گمراہ کر دے، اسے کوئی ہدایت دینے والا نہیں۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور میں گواہی دیتا ہوں کہ محمد ﷺ اس کے بندے اور اس کے رسول ہیں۔",
    "اے ایمان والو! اللہ سے ڈرو اور سیدھی بات کہو۔ وہ تمہارے اعمال درست کر دے گا اور تمہارے گناہ بخش دے گا۔ جو اللہ اور اس کے رسول کی اطاعت کرے، وہ بڑی کامیابی حاصل کر لے گا۔",
    "اے ایمان والو! جب جمعہ کے دن نماز کے لیے اذان دی جائے تو اللہ کی یاد کی طرف دوڑو اور خرید و فروخت چھوڑ دو۔ یہ تمہارے لیے بہتر ہے، اگر تم سمجھو۔",
    "رسول اللہ ﷺ نے فرمایا: سورج جس دن طلوع ہوتا ہے، سب سے بہتر دن جمعہ کا ہے۔ اسی دن آدم پیدا ہوئے، اسی دن جنت میں داخل کیے گئے اور اسی دن اس سے نکالے گئے۔",
    "بے شک اللہ انصاف، بھلائی اور رشتہ داروں کو دینے کا حکم دیتا ہے اور بے حیائی، برائی اور ظلم سے منع کرتا ہے۔ وہ تمہیں نصیحت کرتا ہے، تاکہ تم یاد رکھو۔",
    "میں یہ بات کہتا ہوں اور اللہ سے اپنے اور تمہارے لیے بخشش مانگتا ہوں۔",
  ].join("\n\n"),
  textEn: [
    "All praise belongs to Allah. We praise Him, ask Him for help and ask Him for forgiveness. We seek refuge in Allah from the evil of our own souls and from the evil of our deeds. Whoever Allah guides, no one can lead astray, and whoever He leaves astray, no one can guide. I bear witness that there is no god but Allah, alone, without partner, and I bear witness that Muhammad is His servant and Messenger.",
    "O you who believe, fear Allah and speak a straight word. He will make your deeds good and forgive your sins. Whoever obeys Allah and His Messenger has gained a great success.",
    "O you who believe, when the call to prayer is made on Friday, hasten to the remembrance of Allah and leave trade. That is better for you, if you only knew.",
    "The Messenger of Allah, peace be upon him, said: The best day on which the sun rises is Friday. On it Adam was created, on it he was admitted to Paradise and on it he was taken out of it.",
    "Allah commands justice, good conduct and giving to relatives. He forbids indecency, wrongdoing and oppression. He advises you so that you may remember.",
    "I say this, and I ask Allah to forgive me and you.",
  ].join("\n\n"),
  textSk: [
    "بے شک ساری تعریف اللہ سئیں کیتے ہے۔ اس دی حمد کریندوں، اس کنوں مدد منگدوں تے بخشش منگدوں۔ اساں اپݨے نفساں دی برائی تے اپݨے اعمال دی برائی کنوں اللہ دی پناہ منگدوں۔ اللہ جیکوں ہدایت ݙیوے، اوں کوں کوئی گمراہ کرݨ آلا کائنی، تے جیکوں گمراہ کر ݙیوے، اوں کوں کوئی ہدایت ݙیوݨ آلا کائنی۔ میں گواہی ݙیندوں جو اللہ کنوں سوا کوئی معبود کائنی، او ہکلا ہے، اوندھا کوئی شریک کائنی، تے میں گواہی ݙیندوں جو محمد ﷺ اوندھا ٻانہہ تے اوندھا رسول ہن۔",
    "اے ایمان آوݨ والو! اللہ کنوں ڈرو تے سدھی ڳالھ کرو۔ اوہ تہاݙے عمل سدھے کر ݙیسے تے تہاݙے گناہ بخش ݙیسے۔ جیڑھا اللہ تے اوندے رسول دی اطاعت کرے، اوہ وݙی کامیابی حاصل کریندے۔",
    "اے ایمان آوݨ والو! جݙاں جمعہ دے ݙینہہ نماز کیتے اذان ݙتی ونڄے تاں اللہ دی یاد ول بھڄو تے خرید و فروخت چھوڑ ݙیوو۔ ایہ تہاݙے کیتے چنگا ہے، جے تہاں سمجھو۔",
    "رسول اللہ ﷺ نے فرمایا: سجھ جیڑھے ݙینہہ چڑھدے، سبھوں چنگا ݙینہہ جمعہ دا ہے۔ ایں ݙینہہ آدم پیدا تھئے، ایں ݙینہہ جنت اچ داخل کیتے ڳئے تے ایں ݙینہہ اوندوں کڈھئے ڳئے۔",
    "بے شک اللہ انصاف، بھلائی تے رشتہ داراں کوں ݙیوݨ دا حکم ݙیندے تے بے حیائی، برائی تے ظلم کنوں منع کریندے۔ اوہ تہاکوں نصیحت کریندے، تاں جو تہاں یاد رکھو۔",
    "میں ایہ ڳالھ آہداں تے اللہ کنوں اپݨے تے تہاݙے کیتے بخشش منگداں۔",
  ].join("\n\n"),
  sourceRef:
    "خطبۂ حاجت: جامع ترمذی ۱۱۰۵ • قرآن: الاحزاب ۳۳:۷۰-۷۱، الجمعة ۶۲:۹، النحل ۱۶:۹۰ • حدیث: صحیح مسلم ۸۵۴",
};

export const SECOND_KHUTBA: KhutbaContent = {
  slug: "second",
  order: 2,
  titleUr: "خطبہ ثانی",
  titleEn: "Second Khutbah",
  titleSk: "ݙوجھا خطبہ",
  arabic: [
    "الْحَمْدُ لِلَّهِ نَحْمَدُهُ وَنَسْتَعِينُهُ وَنَسْتَغْفِرُهُ، وَأَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ.",
    "إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ، يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا.",
    "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ۔ اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ، كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ، إِنَّكَ حَمِيدٌ مَجِيدٌ.",
    "قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: «مَنْ تَوَضَّأَ فَأَحْسَنَ الْوُضُوءَ ثُمَّ أَتَى الْجُمُعَةَ فَاسْتَمَعَ وَأَنْصَتَ، غُفِرَ لَهُ مَا بَيْنَهُ وَبَيْنَ الْجُمُعَةِ وَزِيَادَةُ ثَلَاثَةِ أَيَّامٍ».",
    "فَإِذَا قُضِيَتِ الصَّلَاةُ فَانْتَشِرُوا فِي الْأَرْضِ وَابْتَغُوا مِنْ فَضْلِ اللَّهِ وَاذْكُرُوا اللَّهَ كَثِيرًا لَعَلَّكُمْ تُفْلِحُونَ.",
    "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ.",
    "أَقُولُ قَوْلِي هَذَا وَأَسْتَغْفِرُ اللَّهَ لِي وَلَكُمْ.",
  ].join("\n\n"),
  textUr: [
    "تمام تعریفیں اللہ کے لیے ہیں۔ ہم اسی کی حمد کرتے ہیں، اسی سے مدد مانگتے ہیں اور اسی سے بخشش مانگتے ہیں۔ میں گواہی دیتا ہوں کہ اللہ کے سوا کوئی معبود نہیں، وہ اکیلا ہے، اس کا کوئی شریک نہیں، اور میں گواہی دیتا ہوں کہ محمد ﷺ اس کے بندے اور اس کے رسول ہیں۔",
    "بے شک اللہ اور اس کے فرشتے نبی ﷺ پر درود بھیجتے ہیں۔ اے ایمان والو! تم بھی ان پر درود بھیجو اور خوب سلام کہو۔",
    "اے اللہ! محمد ﷺ اور محمد ﷺ کی آل پر رحمت نازل فرما، جیسے تو نے ابراہیم اور ابراہیم کی آل پر رحمت نازل فرمائی۔ بے شک تو تعریف والا اور بزرگی والا ہے۔ اے اللہ! محمد ﷺ اور محمد ﷺ کی آل پر برکت نازل فرما، جیسے تو نے ابراہیم اور ابراہیم کی آل پر برکت نازل فرمائی۔ بے شک تو تعریف والا اور بزرگی والا ہے۔",
    "رسول اللہ ﷺ نے فرمایا: جو شخص اچھی طرح وضو کرے، پھر جمعہ کے لیے آئے، غور سے سنے اور خاموش رہے، اس کے وہ گناہ بخش دیے جاتے ہیں جو اس جمعہ اور پچھلے جمعہ کے درمیان ہوئے، اور مزید تین دن کے بھی۔",
    "پھر جب نماز ہو جائے تو زمین میں پھیل جاؤ، اللہ کا فضل تلاش کرو اور اللہ کو کثرت سے یاد کرو، تاکہ تم کامیاب ہو جاؤ۔",
    "اے ہمارے رب! ہمیں دنیا میں بھی بھلائی دے، آخرت میں بھی بھلائی دے اور ہمیں آگ کے عذاب سے بچا۔",
    "میں یہ بات کہتا ہوں اور اللہ سے اپنے اور تمہارے لیے بخشش مانگتا ہوں۔",
  ].join("\n\n"),
  textEn: [
    "All praise belongs to Allah. We praise Him, ask Him for help and ask Him for forgiveness. I bear witness that there is no god but Allah, alone, without partner, and I bear witness that Muhammad is His servant and Messenger.",
    "Allah and His angels send blessings on the Prophet. O you who believe, send blessings on him and greet him with a full greeting.",
    "O Allah, send mercy on Muhammad and on the family of Muhammad, as You sent mercy on Ibrahim and on the family of Ibrahim. You are Praiseworthy, Most Glorious. O Allah, send blessings on Muhammad and on the family of Muhammad, as You sent blessings on Ibrahim and on the family of Ibrahim. You are Praiseworthy, Most Glorious.",
    "The Messenger of Allah, peace be upon him, said: Whoever makes wudu well, then comes to Friday, listens carefully and stays silent, his sins between that Friday and the next are forgiven, and three more days with them.",
    "When the prayer is finished, spread out in the land, seek the bounty of Allah and remember Allah often, so that you may succeed.",
    "Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
    "I say this, and I ask Allah to forgive me and you.",
  ].join("\n\n"),
  textSk: [
    "ساری تعریف اللہ سئیں کیتے ہے۔ اس دی حمد کریندوں، اس کنوں مدد منگدوں تے بخشش منگدوں۔ میں گواہی ݙیندوں جو اللہ کنوں سوا کوئی معبود کائنی، او ہکلا ہے، اوندھا کوئی شریک کائنی، تے میں گواہی ݙیندوں جو محمد ﷺ اوندھا ٻانہہ تے اوندھا رسول ہن۔",
    "بے شک اللہ تے اوندے فرشتے نبی ﷺ تے درود بھیندے ہن۔ اے ایمان آوݨ والو! تہاں وی اوندے تے درود بھیجو تے چنگی طرح سلام آکھو۔",
    "اے اللہ! محمد ﷺ تے محمد ﷺ دی آل تے رحمت لاہ، جیویں توں ابراہیم تے ابراہیم دی آل تے رحمت لاہی ہئی۔ بے شک توں تعریف والا تے وݙائی والا ہیں۔ اے اللہ! محمد ﷺ تے محمد ﷺ دی آل تے برکت لاہ، جیویں توں ابراہیم تے ابراہیم دی آل تے برکت لاہی ہئی۔ بے شک توں تعریف والا تے وݙائی والا ہیں۔",
    "رسول اللہ ﷺ نے فرمایا: جیڑھا بندہ چنگی طرح وضو کرے، ول جمعہ کیتے آوے، غور نال سݨے تے چپ راہوے، اوندے اوہ گناہ بخش ݙتے ویندے ہن جیڑھے ایں جمعہ تے پچھلے جمعہ دے درمیان تھئے، تے مزید ترے ݙینہہ دے وی۔",
    "ول جݙاں نماز تھی ونڄے تاں زمین اچ پھیل ونڄو، اللہ دا فضل ڳولو تے اللہ کوں ٻہوں یاد کرو، تاں جو تہاں کامیاب تھیوو۔",
    "اے ساݙے رب! اساکوں دنیا اچ وی بھلائی ݙے، آخرت اچ وی بھلائی ݙے تے اساکوں بھاہ دے عذاب کنوں بچا۔",
    "میں ایہ ڳالھ آہداں تے اللہ کنوں اپݨے تے تہاݙے کیتے بخشش منگداں۔",
  ].join("\n\n"),
  sourceRef:
    "قرآن: الاحزاب ۳۳:۵۶، الجمعة ۶۲:۱۰، البقرة ۲:۲۰۱ • حدیث: صحیح مسلم ۸۵۷، صحیح البخاری ۳۳۷۰",
};

export const KHUTBA_CONTENT: KhutbaContent[] = [FIRST_KHUTBA, SECOND_KHUTBA];

export function khutbaTitle(k: { titleUr: string; titleEn?: string; titleSk?: string }, lang: string) {
  if (lang === "en") return k.titleEn || k.titleUr;
  if (lang === "sk") return k.titleSk || k.titleUr;
  return k.titleUr;
}
