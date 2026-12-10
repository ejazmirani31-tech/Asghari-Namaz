"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";
import { BookOpen, ChevronLeft, MoonStar } from "lucide-react";

type Prayer = { id: string; key: string; nameUr: string; nameEn?: string; nameSk?: string; rakats: string | number };

export default function SalahIndex() {
  const { t } = useLang();
  const [prayers, setPrayers] = useState<Prayer[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/prayers")
      .then((r) => r.json())
      .then((d) => { setPrayers(Array.isArray(d) ? d : []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);
  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page animate-fade space-y-3">
        <div className="pt-1">
          <span className="eyebrow">Salah</span>
          <h1 className="page-title">{t("salah")}</h1>
          <p className="mt-1 text-sm text-muted">نماز منتخب کریں اور مرحلہ وار طریقہ سیکھیں۔</p>
        </div>

        {loading && [0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-20 w-full" />)}

        {!loading && prayers.length === 0 && (
          <div className="card card-lit p-8 text-center">
            <span className="icon-tile mx-auto mb-3"><BookOpen className="h-5 w-5" /></span>
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
          </div>
        )}

        {prayers.map((p, i) => (
          <Link key={p.id} href={`/learn/salah/${p.key}`} className="card card-hover flex items-center gap-3 p-4">
            <span className="icon-tile">
              <MoonStar className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-nastaliq text-lg leading-9 text-ink">{p.nameUr}</span>
                <span className="chip font-inter">#{i + 1}</span>
              </div>
              <div className="text-xs leading-6 text-muted">
                {typeof p.rakats === "string" ? p.rakats : `${p.rakats} رکعات`}
              </div>
            </div>
            <ChevronLeft className="h-5 w-5 flex-none text-gold" />
          </Link>
        ))}
      </main>
      <BottomNav />
    </div>
  );
}
