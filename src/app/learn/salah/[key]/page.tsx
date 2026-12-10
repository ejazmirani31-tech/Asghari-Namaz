"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";

const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];

function Inner() {
  const params = useParams();
  const router = useRouter();
  const key = params?.key as string;
  const { lang } = useLang();
  const { fiqh } = useFiqh();
  const [prayer, setPrayer] = useState<any>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!key) return;
    setLoading(true);
    Promise.all([
      fetch(`/api/prayers/${key}`).then((r) => r.json()),
      fetch(`/api/steps?section=salah&prayerKey=${key}&fiqh=${fiqh}`).then((r) => r.json()),
      fetch(`/api/units?prayerKey=${key}&fiqh=${fiqh}`).then((r) => r.json()),
    ]).then(([p, s, u]) => {
      setPrayer(p);
      setSteps(Array.isArray(s) ? s : []);
      setUnits(Array.isArray(u) ? u : []);
      setLoading(false);
    });
  }, [key, fiqh]);

  if (loading || !prayer) {
    return (
      <div className="min-h-screen pb-20">
        <Header />
        <div className="p-6 text-center text-[#A8B0D0]">Loading...</div>
        <BottomNav />
      </div>
    );
  }

  const heading = (lang === "ur" ? prayer.nameUr : lang === "en" ? prayer.nameEn : prayer.nameSk) || prayer.nameUr;
  const kindLabel = (k: string) => (k === "sunnat" ? "سنت" : k === "fard" ? "فرض" : k === "nafl" ? "نفل" : k === "witr" ? "وتر" : k);

  return (
    <div className="min-h-screen pb-20">
      <Header />
      <div className="max-w-3xl mx-auto px-4 pt-4 space-y-4">
        {/* Header chips */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {PRAYERS.map((pk) => (
            <Link
              key={pk}
              href={`/learn/salah/${pk}`}
              className={`px-4 py-2 rounded-full border text-sm whitespace-nowrap ${pk === key ? "bg-[#E8C98F] text-[#0F1535] border-[#E8C98F]" : "border-[#2B3578] text-[#A8B0D0]"}`}
            >
              {pk === "fajr" ? "فجر" : pk === "zuhr" ? "ظہر" : pk === "asr" ? "عصر" : pk === "maghrib" ? "مغرب" : "عشاء"}
            </Link>
          ))}
        </div>

        <div className="card p-4">
          <h2 className="text-xl font-bold text-[#F4EFE6]">{heading}</h2>
          <p className="text-sm text-[#A8B0D0]">{prayer.rakats}</p>
          <p className="text-sm text-[#F4EFE6] mt-1">
            {lang === "en" ? prayer.introEn : lang === "sk" ? (prayer.introSk || prayer.introEn) : prayer.introUr}
          </p>
        </div>

        {/* Units */}
        <div className="card p-4 space-y-2">
          <h3 className="text-lg font-bold text-[#E8C98F]">رکعات کی ترتیب</h3>
          {units.length === 0 ? (
            <p className="text-[#A8B0D0]">جلد آ رہا ہے</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {units.map((u) => (
                <div key={u.id} className="px-3 py-2 rounded-xl border border-[#2B3578] bg-[#232C66] text-sm">
                  <span className="text-[#E8C98F]">{kindLabel(u.kind)}</span>
                  <span className="mx-1">·</span>
                  <span>{u.count}</span>
                </div>
              ))}
            </div>
          )}
          {units.some((u) => u.note) && (
            <div className="mt-2 space-y-1">
              {units.filter((u) => u.note).map((u) => (
                <p key={u.id} className="text-sm text-[#A8B0D0]">{u.note}</p>
              ))}
            </div>
          )}
        </div>

        {/* Steps */}
        {steps.length === 0 ? (
          <div className="card p-6 text-center text-[#E8C98F]">جلد آ رہا ہے</div>
        ) : (
          <>
            <h3 className="text-lg font-bold text-[#E8C98F] px-1">دو رکعت کا مکمل طریقہ</h3>
            <StepViewer key={`${fiqh}-${key}`} steps={steps} />
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

export default function PrayerDetail() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-[#A8B0D0]">Loading...</div>}>
      <Inner />
    </Suspense>
  );
}