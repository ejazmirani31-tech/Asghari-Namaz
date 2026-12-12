// Free recorded male recitations for the prayer steps.
//
// Quran: everyayah.com, Mishary Alafasy (128 kbps, per ayah).
// Adhkar: islamcan.com salat duas (male reciter).
// The files are copied into public/audio/prayer so the app never depends on
// another site at playback time. Admin uploads replace this audio per block.
//
// Bismillah is the first ayah of Surah Al-Fatiha (fatiha-01.mp3). It must not
// be played again as a separate tasmiyah step before the Fatiha. A separate
// tasmiyah step exists only before an added surah, where Ahl-e-Hadith and
// Ahl-e-Tashie recite it.

export const PRAYER_AUDIO: Record<string, string[]> = {
  takbeer: ["/audio/prayer/takbeer.mp3"],
  sana: ["/audio/prayer/sana.mp3"],
  taawwudh: ["/audio/prayer/taawwudh.mp3"],
  tasmiyah: ["/audio/prayer/tasmiyah.mp3"],
  fatiha: [
    "/audio/prayer/fatiha-01.mp3",
    "/audio/prayer/fatiha-02.mp3",
    "/audio/prayer/fatiha-03.mp3",
    "/audio/prayer/fatiha-04.mp3",
    "/audio/prayer/fatiha-05.mp3",
    "/audio/prayer/fatiha-06.mp3",
    "/audio/prayer/fatiha-07.mp3",
  ],
  surah: [
    "/audio/prayer/ikhlas-01.mp3",
    "/audio/prayer/ikhlas-02.mp3",
    "/audio/prayer/ikhlas-03.mp3",
    "/audio/prayer/ikhlas-04.mp3",
  ],
  tasbihat: [],
  ruku: ["/audio/prayer/takbeer.mp3", "/audio/prayer/ruku.mp3"],
  qawmah: ["/audio/prayer/qawmah.mp3"],
  sajdah1: ["/audio/prayer/takbeer.mp3", "/audio/prayer/sajdah.mp3"],
  jalsah: ["/audio/prayer/jalsah.mp3"],
  sajdah2: ["/audio/prayer/takbeer.mp3", "/audio/prayer/sajdah.mp3"],
  qaidahUla: ["/audio/prayer/tashahhud.mp3"],
  tashahhud: ["/audio/prayer/tashahhud.mp3"],
  durood: ["/audio/prayer/durood.mp3"],
  dua: ["/audio/prayer/dua.mp3"],
  qunut: ["/audio/prayer/qunut.mp3"],
  qunutTashie: [],
  salamRight: ["/audio/prayer/salam.mp3"],
  salamLeft: ["/audio/prayer/salam.mp3"],
};

export function blockAudio(blockKey: string): string[] {
  return PRAYER_AUDIO[blockKey] ?? [];
}

// Quran recitations are managed in their own admin section.
export const QURAN_BLOCKS = ["fatiha", "surah"] as const;

export const AUDIO_CREDITS = [
  "Quran recitation: Mishary Rashid Alafasy, everyayah.com",
  "Salah adhkar: islamcan.com",
];
