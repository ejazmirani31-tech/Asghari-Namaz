"use client";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";

export default function VoicePage() {
  const { t: tr } = useLang();
  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-[#E8C98F]">{tr("voice")}</h2>
        <div className="card p-6 text-center space-y-3">
          <p className="text-[#F4EFE6]">
            {tr("voice")} — use the microphone button at bottom right.
          </p>
          <p className="text-sm text-[#A8B0D0]">
            Commands: "Fajr ka mukammal tareeqa sikhao", "Wuzu ka tareeqa kholo", "Agla marhala", "Pichla marhala", "Dobara sunao", "Urdu tarjuma sunao", "Namaz shuru karo", "Home par jao".
          </p>
          <p className="text-xs text-[#E8C98F]">
            If microphone permission is denied, enable it in browser settings and reload.
          </p>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}