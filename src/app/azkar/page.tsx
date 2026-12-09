"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useLang, pick } from "@/contexts/LanguageContext";

export default function AzkarPage() {
  const { lang, t } = useLang();
  const [azkar, setAzkar] = useState<any[]>([]);
  const [tasbeeh, setTasbeeh] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  useEffect(() => {
    fetch("/api/azkar").then((r) => r.json()).then(setAzkar);
    fetch("/api/tasbeeh").then((r) => r.json()).then(setTasbeeh);
  }, []);
  return (
    <div>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-emerald-700">{t("azkar")}</h2>
        {azkar.map((a) => (
          <div key={a.id} className="glass-card p-4">
            <h3 className="font-bold text-emerald-700 mb-2">{pick(a, "title", lang)}</h3>
            {a.arabic && <p className="arabic mb-2">{a.arabic}</p>}
            <p className="text-slate-700">{pick(a, "body", lang)}</p>
            <div className="text-sm text-amber-600 mt-1">{t("count")}: {a.count}</div>
          </div>
        ))}
        <h2 className="text-xl font-bold text-emerald-700 mt-6">{t("tasbeeh")}</h2>
        {tasbeeh.map((tb) => {
          const c = counts[tb.id] || 0;
          return (
            <div key={tb.id} className="glass-card p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-emerald-700">{pick(tb, "name", lang)}</div>
                <div className="arabic text-base">{tb.arabic}</div>
                <div className="text-sm text-slate-500">{c} / {tb.target}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setCounts((p) => ({ ...p, [tb.id]: c + 1 }))} className="btn-primary">+</button>
                <button onClick={() => setCounts((p) => ({ ...p, [tb.id]: 0 }))} className="btn-outline">{t("reset")}</button>
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
