"use client";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";
import { Check } from "lucide-react";

export default function LanguagePage() {
  const { lang, setLang, t } = useLang();
  const opts: { code: "ur" | "en" | "sk"; label: string; note: string }[] = [
    { code: "ur", label: "اردو", note: "Urdu" },
    { code: "en", label: "English", note: "English" },
    { code: "sk", label: "سرائیکی", note: "Saraiki" },
  ];
  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page animate-fade space-y-3">
        <div className="pt-1">
          <span className="eyebrow">Language</span>
          <h1 className="page-title">{t("language")}</h1>
        </div>
        {opts.map((o) => {
          const active = lang === o.code;
          return (
            <button
              key={o.code}
              onClick={() => setLang(o.code)}
              aria-pressed={active}
              className={`card card-hover flex w-full items-center justify-between gap-3 p-4 text-start ${
                active ? "border-gold/60" : ""
              }`}
            >
              <div>
                <div className="font-nastaliq text-lg leading-9 text-ink">{o.label}</div>
                <div className="eyebrow">{o.note}</div>
              </div>
              <span
                className={`flex h-9 w-9 flex-none items-center justify-center rounded-full border ${
                  active ? "border-gold bg-gold text-[#1A1206]" : "border-line text-transparent"
                }`}
              >
                <Check className="h-4 w-4" />
              </span>
            </button>
          );
        })}
        <p className="px-1 text-xs leading-6 text-muted">
          زبان کا انتخاب محفوظ رہتا ہے اور اگلی بار خودکار طور پر لاگو ہوگا۔
        </p>
      </main>
      <BottomNav />
    </div>
  );
}
