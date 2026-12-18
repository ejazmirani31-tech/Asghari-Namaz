// Prayer action pictures for the five daily prayers.
// Common positions (ruku, sajdah, jalsah, qaidah) keep one shared picture for
// every prayer. Actions that differ by prayer use their own picture:
// each prayer has its own niyyah picture, and witr qunut has its own picture.
export const PRAYER_KEYS = ["fajr", "zuhr", "asr", "maghrib", "isha"] as const;

export const PRAYER_POSE_IMAGES: Record<string, string> = {
  salah_fajr_niyyah: "/images/prayer/niyyah_fajr.jpg",
  salah_zuhr_niyyah: "/images/prayer/niyyah_zuhr.jpg",
  salah_asr_niyyah: "/images/prayer/niyyah_asr.jpg",
  salah_maghrib_niyyah: "/images/prayer/niyyah_maghrib.jpg",
  salah_isha_niyyah: "/images/prayer/niyyah_isha.jpg",
  salah_takbir: "/images/prayer/takbir.jpg",
  salah_qiyam: "/images/prayer/qiyam_action.jpg",
  salah_qauma: "/images/prayer/qauma.jpg",
  salah_dua: "/images/prayer/dua.jpg",
  salah_qunut: "/images/prayer/qunut.jpg",
  salah_salam_right: "/images/prayer/salam_right.jpg",
  salah_salam_left: "/images/prayer/salam_left.jpg",
};

// These four postures are the same in every prayer, so they keep the shared
// posture picture that is already in the app.
export const COMMON_POSE_IMAGES: Record<string, string> = {
  salah_ruku: "/images/prayer/ruku.jpg",
  salah_sajda: "/images/prayer/sajdah.jpg",
  salah_jalsa: "/images/prayer/jalsah.jpg",
  salah_qaida: "/images/prayer/tashahhud.jpg",
};

export function prayerNiyyahPoseKey(prayerKey: string) {
  return `salah_${prayerKey}_niyyah`;
}

export function stepPoseKeyFor(prayerKey: string, blockKey: string, fallback: string) {
  if (blockKey === "niyyah" || blockKey === "unit") return prayerNiyyahPoseKey(prayerKey);
  if (blockKey === "qunut" || blockKey === "qunutTashie") return "salah_qunut";
  return fallback;
}
