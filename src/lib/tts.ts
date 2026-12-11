"use client";

// Names of known male voices on Windows, Android, iOS and Google/Microsoft engines.
const MALE_NAMES = [
  "asad", "muhammad", "mohammad", "mohammed",
  "majed", "maged", "tarik", "tariq", "hamed", "hamid", "naayf", "shakir",
  "guy", "david", "mark", "ryan", "alex", "daniel", "fred", "rishi", "arun", "prabhat",
  "asaf", "basit", "obaid", "hamza", "zayn", "usama",
  "male", "males", "m1", "m3",
];

// Female voice names, so we never pick one when a male voice is missing.
const FEMALE_NAMES = [
  "zira", "hoda", "salma", "ayca", "sana", "heera", "kalpana", "samira", "laila",
  "muna", "ayesha", "swara", "neerja", "jenny", "aria", "sonia", "michelle",
  "emily", "hazel", "samantha", "karen", "moira", "tessa", "fiona", "victoria",
  "susan", "linda", "catherine", "sabina", "uzma", "saima", "raveena", "nadia",
  "saba", "hina", "female", "google uk english female",
];

function langPrefix(code: string) {
  return code.slice(0, 2).toLowerCase();
}

function nameOf(v: SpeechSynthesisVoice) {
  return v.name.toLowerCase();
}

function isMaleVoice(v: SpeechSynthesisVoice) {
  return MALE_NAMES.some((m) => nameOf(v).includes(m));
}

function isFemaleVoice(v: SpeechSynthesisVoice) {
  return FEMALE_NAMES.some((f) => nameOf(v).includes(f));
}

export function maleVoiceFor(code: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = langPrefix(code);
  const sameLang = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
  const pool = sameLang.length ? sameLang : voices.filter((v) => prefix === "ur" && /hi|pa/i.test(v.lang));
  if (!pool.length) return null;

  // 1. A voice with a male name in the asked language.
  const male = pool.find(isMaleVoice);
  if (male) return male;

  // 2. A male voice from another language that still reads Arabic script.
  const anyMale = voices.find((v) => isMaleVoice(v) && !isFemaleVoice(v));
  if (anyMale) return anyMale;

  // 3. A voice with no female name. It gets a deep pitch below.
  return pool.find((v) => !isFemaleVoice(v)) ?? null;
}

// Some browsers load voices late. Call this once on mount.
export function warmUpVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.getVoices();
  const onChange = () => synth.getVoices();
  synth.addEventListener("voiceschanged", onChange);
}

export function maleUtterance(text: string, code: string, rate = 0.85) {
  const u = new SpeechSynthesisUtterance(text);
  u.lang = code;
  u.rate = rate;
  const voice = maleVoiceFor(code);
  // A known male name needs only a small drop. A general voice needs a deep
  // pitch, so a female engine voice never sounds like a woman.
  u.pitch = voice && isMaleVoice(voice) ? 0.8 : 0.55;
  if (voice) u.voice = voice;
  return u;
}
