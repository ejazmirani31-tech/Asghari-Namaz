"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import { useLang, pick } from "@/contexts/LanguageContext";

export default function SalahIndex() {
  const { t } = useLang();
  const [prayers, setPrayers] = useState<any[]>([]);
  useEffect(() => { fetch("/api/prayers").then((r) => r.json()).then(setPrayers); }, []);
  return (
    <div>
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-6 animate-fade">
        <h2 className="text-xl font-bold text-emerald-700 mb-4">{t("salah")}</h2>
        <div className="grid gap-3">
          {prayers.map((p) => (
            <Link key={p.key} href={`/learn/salah/${p.key}`} className="glass-card p-4 flex items-center justify-between hover:scale-[1.01] transition">
              <div>
                <div className="font-bold text-emerald-700">{pick(p, "name", "ur" as any) || p.nameUr}</div>
                <div className="text-sm text-slate-500">{p.rakats}</div>
              </div>
              <span className="text-emerald-600">→</span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
