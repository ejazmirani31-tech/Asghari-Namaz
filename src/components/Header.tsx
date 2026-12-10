"use client";
import { useLang } from "@/contexts/LanguageContext";
import Logo from "@/components/Logo";

export default function Header() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="sticky top-0 z-30 bg-[#141B45]/90 backdrop-blur-md border-b border-[#2B3578]">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Logo size={36} />
          <div className="leading-tight">
            <div className="font-nastaliq text-lg text-[#E8C98F]">اصغری نماز</div>
            <div className="text-[10px] text-[#A8B0D0] font-inter tracking-widest">ASGHARI NAMAZ</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as any)}
            className="bg-[#1A2250] border border-[#2B3578] rounded-full px-3 py-2 text-sm text-[#F4EFE6]"
            aria-label={t("language")}
          >
            <option value="ur">اردو</option>
            <option value="en">English</option>
            <option value="sk">Saraiki</option>
          </select>
          <a href="/admin/login" className="text-xs text-[#A8B0D0] hover:text-[#E8C98F]">Admin</a>
        </div>
      </div>
    </header>
  );
}