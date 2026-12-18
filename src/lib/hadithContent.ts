// Authentic hadiths about Namaz (Salah) shown on the home dashboard.
//
// Every hadith here is from a published, verified collection:
//   * Sahih al-Bukhari 8, 527, 528, 574, 631
//   * Sahih Muslim 16, 85, 233, 635, 667
// Each entry lists its exact reference and the verified authenticity grade.
// The Urdu, Saraiki and English lines are translations of the same Arabic text.
// Do not add a hadith or a reference that is not checked against a source.

export type HadithContent = {
  order: number;
  arabic: string;
  textUr: string;
  textSk: string;
  textEn: string;
  reference: string;
  grade: string;
};

export const HADITH_CONTENT: HadithContent[] = [
  {
    order: 1,
    arabic:
      "بُنِيَ الْإِسْلَامُ عَلَى خَمْسٍ: شَهَادَةِ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَأَنَّ مُحَمَّدًا رَسُولُ اللَّهِ، وَإِقَامِ الصَّلَاةِ، وَإِيتَاءِ الزَّكَاةِ، وَالْحَجِّ، وَصَوْمِ رَمَضَانَ",
    textUr:
      "اسلام کی بنیاد پانچ چیزوں پر رکھی گئی ہے: اس بات کی گواہی دینا کہ اللہ کے سوا کوئی معبود نہیں اور محمد ﷺ اللہ کے رسول ہیں، نماز قائم کرنا، زکوٰۃ ادا کرنا، حج کرنا اور رمضان کے روزے رکھنا۔",
    textSk:
      "اسلام دی بنیاد پنج چیزاں اُتے رکھی ڳئی اے: ایہہ گواہی ݙیوݨ جو اللہ کنوں سوا کوئی معبود کائنی تے محمد ﷺ اللہ دے رسول ہن، نماز قائم کرݨ، زکوٰۃ ادا کرݨ، حج کرݨ تے رمضان دے روزے رکھݨ۔",
    textEn:
      "Islam is built upon five: the testimony that there is no god but Allah and that Muhammad is the Messenger of Allah, establishing the prayer, giving the Zakat, performing Hajj, and fasting Ramadan.",
    reference: "صحيح البخاري: 8، صحيح مسلم: 16",
    grade: "صحيح — متفق عليه",
  },
  {
    order: 2,
    arabic:
      "عَنْ عَبْدِ اللَّهِ بْنِ مَسْعُودٍ رَضِيَ اللَّهُ عَنْهُ قَالَ: سَأَلْتُ النَّبِيَّ ﷺ: أَيُّ الْعَمَلِ أَحَبُّ إِلَى اللَّهِ؟ قَالَ: «الصَّلَاةُ عَلَى وَقْتِهَا». قَالَ: ثُمَّ أَيٌّ؟ قَالَ: «ثُمَّ بِرُّ الْوَالِدَيْنِ». قَالَ: ثُمَّ أَيٌّ؟ قَالَ: «الْجِهَادُ فِي سَبِيلِ اللَّهِ».",
    textUr:
      "عبداللہ بن مسعود رضی اللہ عنہ فرماتے ہیں: میں نے نبی ﷺ سے پوچھا: کون سا عمل اللہ کو سب سے زیادہ پسند ہے؟ آپ ﷺ نے فرمایا: «نماز اس کے وقت پر پڑھنا»۔ پوچھا: پھر کون سا؟ فرمایا: «پھر والدین کے ساتھ نیکی کرنا»۔ پوچھا: پھر کون سا؟ فرمایا: «اللہ کی راہ میں جہاد کرنا»۔",
    textSk:
      "عبداللہ بن مسعود رضی اللہ عنہ آہدن: میں نبی ﷺ کنوں پُچھیا: کیڑھا عمل اللہ کوں سبھوں ودھ پسند اے؟ آپ ﷺ فرمايا: «نماز اپݨے وقت تے پڑھݨ»۔ میں پُچھیا: ول کیڑھا؟ فرمايا: «ول ماں پیو نال نیکی کرݨ»۔ میں پُچھیا: ول کیڑھا؟ فرمايا: «اللہ دی راہ اچ جہاد کرݨ»۔",
    textEn:
      "Abdullah ibn Mas'ud said: I asked the Prophet ﷺ, 'Which deed is most beloved to Allah?' He said: 'The prayer at its proper time.' I said: 'Then which?' He said: 'Then kindness to parents.' I said: 'Then which?' He said: 'Jihad in the path of Allah.'",
    reference: "صحيح البخاري: 527، صحيح مسلم: 85",
    grade: "صحيح — متفق عليه",
  },
  {
    order: 3,
    arabic:
      "أَرَأَيْتُمْ لَوْ أَنَّ نَهْرًا بِبَابِ أَحَدِكُمْ يَغْتَسِلُ مِنْهُ كُلَّ يَوْمٍ خَمْسَ مَرَّاتٍ، هَلْ يَبْقَى مِنْ دَرَنِهِ شَيْءٌ؟ قَالُوا: لَا يَبْقَى مِنْ دَرَنِهِ شَيْءٌ. قَالَ: «فَذَلِكَ مَثَلُ الصَّلَوَاتِ الْخَمْسِ، يَمْحُو اللَّهُ بِهِنَّ الْخَطَايَا».",
    textUr:
      "ابوہریرہ رضی اللہ عنہ سے روایت ہے کہ رسول اللہ ﷺ نے فرمایا: «بتاؤ اگر تم میں سے کسی کے دروازے پر ایک نہر ہو اور وہ اس میں ہر روز پانچ مرتبہ غسل کرے، تو کیا اس کے جسم کی گندگی میں سے کچھ باقی رہے گا؟» صحابہ نے کہا: اس کی گندگی میں سے کچھ باقی نہیں رہے گا۔ آپ ﷺ نے فرمایا: «یہی مثال پانچوں نمازوں کی ہے، اللہ تعالیٰ ان کے ذریعے گناہوں کو مٹا دیتا ہے»۔",
    textSk:
      "ابوہریرہ رضی اللہ عنہ کنوں روایت اے جو رسول اللہ ﷺ فرمايا: «ݙسو، جے تہاݙے اچوں کہیں دے دروازے تے ہک ندی ہووے تے اوہ اوہدے اچ ہر ݙینہہ پنج وار نہاوے، تاں کیہ اوہدے بدن دی میل کنوں کجھ رہسی؟» صحابیاں آکھیا: اوہدی میل کنوں کجھ نہ رہسی۔ آپ ﷺ فرمايا: «ایہو مثال پنجیں نمازاں دا اے، اللہ تعالیٰ اوہناں دے ذریعے گناہ مٹا ݙیندے»۔",
    textEn:
      "Abu Huraira reported that the Messenger of Allah ﷺ said: 'Tell me, if there was a river at the door of one of you and he bathed in it five times every day, would any dirt remain on him?' They said: 'No dirt would remain on him.' He said: 'That is the example of the five prayers, by which Allah erases sins.'",
    reference: "صحيح البخاري: 528، صحيح مسلم: 667",
    grade: "صحيح — متفق عليه",
  },
  {
    order: 4,
    arabic: "مَنْ صَلَّى الْبَرْدَيْنِ دَخَلَ الْجَنَّةَ",
    textUr:
      "جو شخص فجر اور عصر کی دونوں ٹھنڈی نمازیں پڑھے گا وہ جنت میں داخل ہوگا۔",
    textSk:
      "جہڑا بندہ فجر تے عصر دیاں ݙو ٹھڈیاں نمازاں پڑھسی اوہ جنت اچ داخل تھیسی۔",
    textEn:
      "Whoever prays the two cool prayers (Fajr and Asr) will enter Paradise.",
    reference: "صحيح البخاري: 574، صحيح مسلم: 635",
    grade: "صحيح — متفق عليه",
  },
  {
    order: 5,
    arabic:
      "الصَّلَوَاتُ الْخَمْسُ وَالْجُمُعَةُ إِلَى الْجُمُعَةِ وَرَمَضَانُ إِلَى رَمَضَانَ مُكَفِّرَاتٌ مَا بَيْنَهُنَّ إِذَا اجْتَنَبَ الْكَبَائِرَ",
    textUr:
      "پانچوں نمازیں، جمعہ سے جمعہ تک اور رمضان سے رمضان تک ان کے درمیان ہونے والے گناہوں کا کفارہ ہیں، بشرطیکہ بڑے گناہوں سے بچا جائے۔",
    textSk:
      "پنجیں نمازاں، جمعہ توں جمعہ تئیں تے رمضان توں رمضان تئیں، اوہناں دے وچکار تھیوݨ آلے گناہاں دا کفارہ ہن، جے وݙے گناہاں کنوں بچیا ونڄے۔",
    textEn:
      "The five daily prayers, Friday prayer to the next Friday prayer, and Ramadan to the next Ramadan are expiation for what comes between them, as long as major sins are avoided.",
    reference: "صحيح مسلم: 233",
    grade: "صحيح — رواه مسلم",
  },
  {
    order: 6,
    arabic: "صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي",
    textUr: "نماز اسی طرح پڑھو جس طرح تم نے مجھے نماز پڑھتے دیکھا ہے۔",
    textSk: "نماز اوہیویں پڑھو جیویں تہاں میکوں نماز پڑھدے ݙٹھا اے۔",
    textEn: "Pray as you have seen me praying.",
    reference: "صحيح البخاري: 631",
    grade: "صحيح — رواه البخاري",
  },
];
