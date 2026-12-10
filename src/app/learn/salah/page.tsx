"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";

export default function SalahIndex() {
  const { t } = useLang();
  const [prayers, setPrayers] = useState<any[]>([]);
  useEffect(() => { fetch("/api/prayers").then((r) => r.json()).then(setPrayers); }, []);
  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-3">
        <h2 className="text-xl font-bold text-[#E8C98F]">{t("salah")}</h2>
        {prayers.map((p) => (
          <Link key={p.key} href={`/learn/salah/${p.key}`} className="card p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-[#F4EFE6]">{p.nameUr}</div>
              <div className="text-sm text-[#A8B0D0]">{p.rakats}</div>
            </div>
            <span className="text-[#E8C98F]">←</span>
          </Link>
        ))}
      </main>
      <BottomNav />
    </div>
  );
}