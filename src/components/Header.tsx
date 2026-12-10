"use client";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";
import Logo from "@/components/Logo";

const LANGS = [
  { code: "ur", label: "اردو" },
  { code: "en", label: "EN" },
  { code: "sk", label: "سرائیکی" },
] as const;

export default function Header() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="glass sticky top-0 z-30">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2.5 min-w-0" aria-label={t("appTitle")}>
          <Logo size={38} />
          <div className="min-w-0 leading-none">
            <div className="font-nastaliq text-[1.15rem] leading-8 text-gold">اصغری نماز</div>
            <div className="eyebrow text-[0.55rem]">Asghari Namaz</div>
          </div>
        </Link>

        <div className="flex items-center gap-1.5">
          <div className="flex rounded-full border border-line/90 bg-bg/60 p-0.5" role="group" aria-label={t("language")}>
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => setLang(l.code)}
                aria-pressed={lang === l.code}
                className={`min-h-8 rounded-full px-2.5 py-1 text-[0.7rem] transition-colors ${
                  lang === l.code ? "bg-gold font-semibold text-[#1A1206]" : "text-muted hover:text-ink"
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <Link
            href="/admin/login"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line/90 text-muted transition-colors hover:border-gold/50 hover:text-gold"
            aria-label={t("admin")}
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
