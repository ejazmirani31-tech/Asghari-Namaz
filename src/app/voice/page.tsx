"use client";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";
import { Mic, ShieldAlert, Volume2 } from "lucide-react";

const COMMANDS = [
  { cmd: "Fajr ka mukammal tareeqa sikhao", ur: "فجر کا طریقہ سکھاؤ" },
  { cmd: "Wuzu ka tareeqa kholo", ur: "وضو کا طریقہ کھولو" },
  { cmd: "Agla marhala / Pichla marhala", ur: "اگلا / پچھلا مرحلہ" },
  { cmd: "Dobara sunao", ur: "دوبارہ سناؤ" },
  { cmd: "Urdu tarjuma sunao", ur: "اردو ترجمہ سناؤ" },
  { cmd: "Home par jao", ur: "ہوم پر جاؤ" },
];

export default function VoicePage() {
  const { t: tr } = useLang();
  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page animate-fade space-y-3">
        <div className="pt-1">
          <span className="eyebrow">Voice</span>
          <h1 className="page-title">{tr("voice")}</h1>
        </div>

        <section className="card card-lit p-6 text-center">
          <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gold text-[#1A1206] shadow-[0_18px_40px_-18px_rgba(232,201,143,0.9)]">
            <Mic className="h-7 w-7" />
          </span>
          <p className="text-sm leading-8 text-ink">
            مائیکروفون کے بٹن پر دبائیں اور اردو، سرائیکی یا انگریزی میں حکم دیں۔
          </p>
          <p className="mt-1 text-xs leading-6 text-muted">
            Use the microphone button at the bottom left of the screen.
          </p>
        </section>

        <section className="card p-4">
          <div className="mb-3 flex items-center gap-2">
            <Volume2 className="h-4 w-4 text-gold" />
            <h2 className="text-base font-bold text-gold">آواز کے احکام</h2>
          </div>
          <ul className="space-y-2">
            {COMMANDS.map((c) => (
              <li key={c.cmd} className="rounded-2xl border border-line/80 bg-photo/30 px-3 py-2">
                <p className="text-sm leading-7 text-ink">{c.ur}</p>
                <p className="font-inter text-[0.68rem] leading-5 text-muted" dir="ltr">{c.cmd}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="card flex items-start gap-3 border-gold/25 p-4">
          <ShieldAlert className="mt-1 h-4 w-4 flex-none text-gold" />
          <p className="text-xs leading-7 text-muted">
            اگر مائیکروفون کی اجازت نہ ملے تو براؤزر کی سیٹنگز میں اجازت دیں اور صفحہ دوبارہ لوڈ کریں۔
          </p>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
