"use client";
import Header from "@/components/Header";
import { useLang } from "@/contexts/LanguageContext";
import VoiceAssistant from "@/components/VoiceAssistant";

export default function VoicePage() {
  const { t: tr } = useLang();
  return (
    <div>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-emerald-700">{tr("voice")}</h2>
        <div className="glass-card p-6 text-center">
          <p className="text-slate-600 mb-4">
            {tr("voice")} — use the microphone button at bottom right.
          </p>
          <p className="text-sm text-slate-500">
            Commands: "Fajr ka mukammal tareeqa sikhao", "Wuzu ka tareeqa kholo", "Agla marhala", "Pichla marhala", "Dobara sunao", "Urdu tarjuma sunao", "Namaz shuru karo", "Home par jao".
          </p>
        </div>
      </main>
      <VoiceAssistant />
    </div>
  );
}
