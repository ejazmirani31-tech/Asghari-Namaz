"use client";
import { useLang } from "@/contexts/LanguageContext";

export default function Header() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-emerald-100">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-700 font-nastaliq">
          {t("appTitle")}
        </h1>
        <div className="flex items-center gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as any)}
            className="border border-emerald-200 rounded-lg px-2 py-1 text-sm bg-white"
            aria-label={t("language")}
          >
            <option value="ur">اردو</option>
            <option value="en">English</option>
            <option value="sk">Saraiki</option>
          </select>
          <a href="/admin/login" className="text-xs text-slate-400 hover:text-emerald-600">
            {t("admin")}
          </a>
        </div>
      </div>
    </header>
  );
}
