"use client";

// Names of known male voices on Windows, Android, iOS and Google/Microsoft engines.
const MALE_NAMES = [
  "asad", "muhammad", "mohammad", "mohammed",
  "majed", "maged", "tarik", "tariq", "hamed", "hamid", "naayf", "shakir", "shakir",
  "guy", "david", "mark", "ryan", "alex", "daniel", "fred", "rishi", "arun", "prabhat",
  "male", "males", "m1", "m3",
];

// Female voice names, so we never pick one when a male voice is missing.
const FEMALE_NAMES = [
  "zira", "hoda", "salma", "ayca", "sana", "heera", "kalpana", "samira", "laila",
  "muna", "ayesha", "swara", "neerja", "jenny", "aria", "sonia", "michelle",
  "emily", "hazel", "samantha", "karen", "moira", "tessa", "fiona", "victoria",
  "susan", "linda", "catherine", "sabina", "female", "google uk english female",
];

function langPrefix(code: string) {
  return code.slice(0, 2).toLowerCase();
}

export function maleVoiceFor(code: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = langPrefix(code);
  const sameLang = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = sameLang.length ? sameLang : voices.filter((v) => prefix === "ur" && /hi|pa/i.test(v.lang));
  if (!pool.length) return null;

  const name = (v: SpeechSynthesisVoice) => v.name.toLowerCase();
  const male = pool.find((v) => MALE_NAMES.some((m) => name(v).includes(m)));
  if (male) return male;

  const notFemale = pool.find((v) => !FEMALE_NAMES.some((f) => name(v).includes(f)));
  return notFemale ?? null;
}

// Some browsers load voices late. Call this once on mount.
export function warmUpVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.getVoices();
  const onChange = () => synth.getVoices();
  synth.addEventListener("voiceschanged", onChange);
}

export function maleUtterance(text: string, code: string, rate = 0.9) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = code;
  u.rate = rate;
  // A lower pitch keeps a general voice from sounding like a woman.
  u.pitch = 0.85;
  const voice = maleVoiceFor(code);
  if (voice) u.voice = voice;
  return u;
}
