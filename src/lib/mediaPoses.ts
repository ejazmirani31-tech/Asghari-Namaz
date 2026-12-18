export const POSES: { key: string; label: string }[] = [
  { key: "wudu_niyyah", label: "وضو · نیت" },
  { key: "wudu_bismillah", label: "وضو · بسم اللہ" },
  { key: "wudu_hands", label: "وضو · ہاتھ دھونا" },
  { key: "wudu_mouth", label: "وضو · کلی کرنا" },
  { key: "wudu_nose", label: "وضو · ناک صاف کرنا" },
  { key: "wudu_face", label: "وضو · چہرہ دھونا" },
  { key: "wudu_arms", label: "وضو · بازو دھونا" },
  { key: "wudu_head", label: "وضو · سر کا مسح" },
  { key: "wudu_ears", label: "وضو · کانوں کا مسح" },
  { key: "wudu_feet", label: "وضو · پاؤں دھونا" },
  { key: "wudu_dua", label: "وضو · بعد کی دعا" },
  { key: "salah_fajr_niyyah", label: "فجر · نیت" },
  { key: "salah_zuhr_niyyah", label: "ظہر · نیت" },
  { key: "salah_asr_niyyah", label: "عصر · نیت" },
  { key: "salah_maghrib_niyyah", label: "مغرب · نیت" },
  { key: "salah_isha_niyyah", label: "عشاء · نیت" },
  { key: "salah_takbir", label: "نماز · تکبیر تحریمہ" },
  { key: "salah_qiyam", label: "نماز · قیام" },
  { key: "salah_ruku", label: "نماز · رکوع" },
  { key: "salah_qauma", label: "نماز · قومہ" },
  { key: "salah_sajda", label: "نماز · سجدہ" },
  { key: "salah_jalsa", label: "نماز · جلسہ" },
  { key: "salah_qaida", label: "نماز · قعدہ" },
  { key: "salah_dua", label: "نماز · دعا" },
  { key: "salah_qunut", label: "نماز · دعائے قنوت" },
  { key: "salah_salam_right", label: "نماز · سلام (دائیں)" },
  { key: "salah_salam_left", label: "نماز · سلام (بائیں)" },
  { key: "jumuah_prep", label: "جمعہ · تیاری" },
  { key: "jumuah_mosque", label: "جمعہ · مسجد کی طرف" },
  { key: "jumuah_khutba_listen", label: "جمعہ · خطبہ سننا" },
  { key: "jumuah_minbar", label: "جمعہ · منبر" },
];

export const FIQH_OPTIONS = [
  { value: "hanafi", label: "حنفی" },
  { value: "ahle_hadith", label: "اہلِ حدیث" },
  { value: "ahle_tashee", label: "اہلِ تشیع" },
];

export function fiqhLabel(value: string) {
  return FIQH_OPTIONS.find((f) => f.value === value)?.label ?? value;
}

export function poseLabel(key?: string | null) {
  if (!key) return "بغیر نام";
  return POSES.find((p) => p.key === key)?.label ?? key;
}
