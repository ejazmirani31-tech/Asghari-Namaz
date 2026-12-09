"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import { useLang, pick } from "@/contexts/LanguageContext";

export default function DuasPage() {
  const { lang, t } = useLang();
  const [duas, setDuas] = useState<any[]>([]);
  useEffect(() => { fetch("/api/duas").then((r) => r.json()).then(setDuas); }, []);
  return (
    <div>
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-emerald-700">{t("duas")}</h2>
        {duas.map((d) => (
          <div key={d.id} className="glass-card p-4">
            <h3 className="font-bold text-emerald-700 mb-2">{pick(d, "title", lang)}</h3>
            {d.arabic && <p className="arabic mb-2">{d.arabic}</p>}
            {d.translit && <p className="text-sm text-slate-500 mb-2">{d.translit}</p>}
            <p className="text-slate-700">{pick(d, "body", lang)}</p>
          </div>
        ))}
      </main>
    </div>
  );
}
