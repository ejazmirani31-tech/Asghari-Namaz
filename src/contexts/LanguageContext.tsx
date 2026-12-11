"use client";
import React, { createContext, useContext, useEffect, useState } from "react";

export type Lang = "ur" | "en" | "sk";

type Dict = Record<string, { ur: string; en: string; sk: string }>;

const dict: Dict = {
  appTitle: { ur: "اصغری نماز", en: "Asghari Namaz", sk: "Asghari Namaz" },
  home: { ur: "ہوم", en: "Home", sk: "Home" },
  wudu: { ur: "وضو کا طریقہ", en: "Wudu Learning", sk: "Wuzu ka tareeqa" },
  salah: { ur: "نماز کا مکمل طریقہ", en: "Complete Salah", sk: "Namaz ka mukammal tareeqa" },
  duas: { ur: "روزانہ کی دعائیں", en: "Daily Duas", sk: "Rozana ki duaein" },
  azkar: { ur: "اذکار اور تسبیحات", en: "Azkar & Tasbeehat", sk: "Azkar aur tasbeehat" },
  voice: { ur: "وائس اسسٹنٹ", en: "Voice Assistant", sk: "Voice Assistant" },
  language: { ur: "زبان", en: "Language", sk: "Zaban" },
  isaleSawab: { ur: "ایصالِ ثواب", en: "Isal-e-Sawab", sk: "Isal-e-Sawab" },
  navHome: { ur: "ہوم", en: "Home", sk: "Home" },
  navWudu: { ur: "وضو", en: "Wudu", sk: "Wuzu" },
  navSalah: { ur: "نماز", en: "Salah", sk: "Namaz" },
  navDuas: { ur: "دعائیں", en: "Duas", sk: "Duain" },
  navAzkar: { ur: "اذکار", en: "Azkar", sk: "Azkar" },
  noTimes: { ur: "اوقات دستیاب نہیں", en: "Prayer times unavailable", sk: "Auqat dastyab nahi" },
  next: { ur: "اگلا", en: "Next", sk: "Agla" },
  prev: { ur: "پچھلا", en: "Previous", sk: "Pichla" },
  repeatAudio: { ur: "دوبارہ سنیں", en: "Repeat Audio", sk: "Dobara sunain" },
  startAgain: { ur: "شروع سے", en: "Start Again", sk: "Shuru se" },
  play: { ur: "چلائیں", en: "Play", sk: "Chalain" },
  pause: { ur: "روکیں", en: "Pause", sk: "Roken" },
  stop: { ur: "بند کریں", en: "Stop", sk: "Band karen" },
  step: { ur: "مرحلہ", en: "Step", sk: "Marhala" },
  repetitions: { ur: "بار", en: "times", sk: "bar" },
  admin: { ur: "ایڈمن", en: "Admin", sk: "Admin" },
  login: { ur: "لاگ ان", en: "Login", sk: "Login" },
  logout: { ur: "لاگ آؤٹ", en: "Logout", sk: "Logout" },
  email: { ur: "ای میل", en: "Email", sk: "Email" },
  password: { ur: "پاس ورڈ", en: "Password", sk: "Password" },
  save: { ur: "محفوظ کریں", en: "Save", sk: "Mehfooz karen" },
  cancel: { ur: "منسوخ", en: "Cancel", sk: "Mansookh" },
  add: { ur: "شامل کریں", en: "Add", sk: "Shamil karen" },
  edit: { ur: "ترمیم", en: "Edit", sk: "Tarmeem" },
  delete: { ur: "حذف", en: "Delete", sk: "Hazf" },
  publish: { ur: "شائع کریں", en: "Publish", sk: "Shai karen" },
  listening: { ur: "سن رہا ہے...", en: "Listening...", sk: "Sun raha hai..." },
  notSupported: { ur: "وائس سپورٹ دستیاب نہیں", en: "Voice not supported", sk: "Voice support nahi" },
  micPermission: { ur: "مائیکروفون کی اجازت درکار ہے", en: "Microphone permission needed", sk: "Microphone ki ijazat chahiye" },
  fajr: { ur: "فجر", en: "Fajr", sk: "Fajr" },
  zuhr: { ur: "ظہر", en: "Zuhr", sk: "Zuhr" },
  asr: { ur: "عصر", en: "Asr", sk: "Asr" },
  maghrib: { ur: "مغرب", en: "Maghrib", sk: "Maghrib" },
  isha: { ur: "عشاء", en: "Isha", sk: "Isha" },
  tasbeeh: { ur: "تسبیح", en: "Tasbeeh", sk: "Tasbeeh" },
  count: { ur: "گنتی", en: "Count", sk: "Ginti" },
  reset: { ur: "ری سیٹ", en: "Reset", sk: "Reset" },
  playAll: { ur: "پوری نماز سنیں", en: "Play full prayer", sk: "Poori namaz sunain" },
  playFromHere: { ur: "یہاں سے سنیں", en: "Play from here", sk: "Yahan se sunain" },
  repeatCurrent: { ur: "دہرائیں", en: "Repeat", sk: "Dohraen" },
  allSteps: { ur: "تمام مراحل", en: "All steps", sk: "Sab marhale" },
  audioVoice: { ur: "آواز", en: "Voice", sk: "Awaz" },
  voiceUr: { ur: "اردو", en: "Urdu", sk: "Urdu" },
  voiceSk: { ur: "سرائیکی", en: "Saraiki", sk: "Saraiki" },
  voiceAr: { ur: "عربی", en: "Arabic", sk: "Arabi" },
  voiceBoth: { ur: "دونوں", en: "Both", sk: "Donon" },
};

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ur");
  useEffect(() => {
    const saved = localStorage.getItem("lang") as Lang | null;
    if (saved === "ur" || saved === "en" || saved === "sk") setLangState(saved);
  }, []);
  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== "undefined") localStorage.setItem("lang", l);
  };
  const t = (key: string) => {
    const entry = dict[key];
    if (!entry) return key;
    return entry[lang] ?? entry.ur;
  };
  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("LanguageProvider missing");
  return ctx;
}

export function pick(item: any, field: string, lang: Lang) {
  const suffix = lang === "ur" ? "Ur" : lang === "en" ? "En" : "Sk";
  const val = item?.[field + suffix];
  if (val && String(val).trim() !== "") return String(val);
  return item?.[field + "Ur"] ?? "";
}
