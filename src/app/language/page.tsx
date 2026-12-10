"use client";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";

export default function LanguagePage() {
  const { lang, setLang, t } = useLang();
  const opts: { code: "ur" | "en" | "sk"; label: string }[] = [
    { code: "ur", label: "اردو" },
    { code: "en", label: "English" },
    { code: "sk", label: "Saraiki" },
  ];
  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade">
        <h2 className="text-xl font-bold text-[#E8C98F] mb-4">{t("language")}</h2>
        <div className="space-y-3">
          {opts.map((o) => (
            <button
              key={o.code}
              onClick={() => setLang(o.code)}
              className={`card p-4 w-full text-left flex items-center justify-between ${lang === o.code ? "ring-2 ring-[#E8C98F]" : ""}`}
            >
              <span className="font-semibold">{o.label}</span>
              {lang === o.code && <span className="text-[#E8C98F]">✓</span>}
            </button>
          ))}
        </div>
      </main>
      <BottomNav />
    </div>
  );
}