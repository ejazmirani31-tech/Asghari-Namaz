"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { BookOpen, Play } from "lucide-react";

const PRAYERS = ["fajr", "zuhr", "asr", "maghrib", "isha"];

function Inner() {
  const params = useParams();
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
      <div className="min-h-screen pb-24">
        <Header />
        <div className="page space-y-3">
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-28 w-full" />
          <div className="skeleton h-56 w-full" />
        </div>
        <BottomNav />
      </div>
    );
  }

  const heading = (lang === "ur" ? prayer.nameUr : lang === "en" ? prayer.nameEn : prayer.nameSk) || prayer.nameUr;
  const kindLabel = (k: string) => (k === "sunnat" ? "سنت" : k === "fard" ? "فرض" : k === "nafl" ? "نفل" : k === "witr" ? "وتر" : k);

  return (
    <div className="min-h-screen pb-24">
      <Header />
      <div className="page space-y-4 pt-4">
        {/* Prayer tabs */}
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {PRAYERS.map((pk) => (
            <Link
              key={pk}
              href={`/learn/salah/${pk}`}
              aria-current={pk === key ? "page" : undefined}
              className={`min-h-10 whitespace-nowrap rounded-full border px-4 text-sm transition-colors ${
                pk === key
                  ? "border-gold bg-gold font-semibold text-[#1A1206]"
                  : "border-line bg-surface/70 text-muted hover:border-gold/40 hover:text-ink"
              }`}
            >
              {pk === "fajr" ? "فجر" : pk === "zuhr" ? "ظہر" : pk === "asr" ? "عصر" : pk === "maghrib" ? "مغرب" : "عشاء"}
            </Link>
          ))}
        </div>

        {/* Hero */}
        <section className="card card-lit p-5">
          <div className="flex items-center gap-3">
            <span className="icon-tile"><BookOpen className="h-5 w-5" /></span>
            <div>
              <span className="eyebrow">Salah</span>
              <h1 className="font-nastaliq text-2xl leading-10 text-gold">{heading}</h1>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="chip font-inter">{typeof prayer.rakats === "string" ? prayer.rakats : `${prayer.rakats} رکعات`}</span>
          </div>
          <p className="mt-3 text-sm leading-8 text-ink/95">
            {lang === "en" ? prayer.introEn : lang === "sk" ? (prayer.introSk || prayer.introEn) : prayer.introUr}
          </p>
          <Link href={`/learn/salah/${key}/lesson`} className="btn-gold mt-4 w-full">
            <Play className="h-5 w-5" />
            فول اسکرین سبق شروع کریں
          </Link>
        </section>

        {/* Units */}
        <section className="card p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-bold text-gold">رکعات کی ترتیب</h2>
            <span className="eyebrow">Structure</span>
          </div>
          {units.length === 0 ? (
            <p className="text-sm text-muted">جلد آ رہا ہے</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {units.map((u) => (
                <div key={u.id} className="flex items-center gap-1.5 rounded-xl border border-line/90 bg-photo/50 px-3 py-1.5 text-sm">
                  <span className="text-gold">{kindLabel(u.kind)}</span>
                  <span className="text-muted">·</span>
                  <span className="font-inter text-ink">{u.count}</span>
                </div>
              ))}
            </div>
          )}
          {units.some((u) => u.note) && (
            <div className="mt-3 space-y-1 border-t border-line/70 pt-3">
              {units.filter((u) => u.note).map((u) => (
                <p key={u.id} className="text-xs leading-6 text-muted">{u.note}</p>
              ))}
            </div>
          )}
        </section>

        {/* Steps */}
        {steps.length === 0 ? (
          <div className="card card-lit p-8 text-center">
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2 px-1">
              <h2 className="text-base font-bold text-gold">مکمل نماز، رکعت بہ رکعت</h2>
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-line" />
            </div>
            <StepViewer key={`${fiqh}-${key}`} steps={steps} defaultVoice="ar" />
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}

export default function PrayerDetail() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-muted">Loading...</div>}>
      <Inner />
    </Suspense>
  );
}
