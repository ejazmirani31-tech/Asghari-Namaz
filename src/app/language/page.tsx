"use client";
import Header from "@/components/Header";
import { useLang } from "@/contexts/LanguageContext";

export default function LanguagePage() {
  const { lang, setLang, t } = useLang();
  const opts: { code: "ur" | "en" | "sk"; label: string }[] = [
    { code: "ur", label: "اردو" },
    { code: "en", label: "English" },
    { code: "sk", label: "Saraiki" },
  ];
  return (
    <div>
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-6 animate-fade">
        <h2 className="text-xl font-bold text-emerald-700 mb-4">{t("language")}</h2>
        <div className="grid gap-3">
          {opts.map((o) => (
            <button
              key={o.code}
              onClick={() => setLang(o.code)}
              className={`glass-card p-4 text-left flex items-center justify-between ${lang === o.code ? "ring-2 ring-emerald-500" : ""}`}
            >
              <span className="font-semibold">{o.label}</span>
              {lang === o.code && <span className="text-emerald-600">✓</span>}
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
