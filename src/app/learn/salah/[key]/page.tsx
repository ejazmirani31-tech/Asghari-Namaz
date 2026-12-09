"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Header from "@/components/Header";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";

function Inner() {
  const params = useParams();
  const key = params?.key as string;
  const { lang } = useLang();
  const [prayer, setPrayer] = useState<any>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  useEffect(() => {
    if (!key) return;
    fetch(`/api/prayers/${key}`).then((r) => r.json()).then((d) => {
      setPrayer(d);
      setSteps(d.steps || []);
    });
  }, [key]);
  if (!prayer) return <div><Header /><div className="p-6 text-center">Loading...</div></div>;
  const heading = (lang === "ur" ? prayer.nameUr : lang === "en" ? prayer.nameEn : prayer.nameSk) || prayer.nameUr;
  return (
    <div>
      <Header />
      <div className="max-w-3xl mx-auto px-4 pt-4">
        <div className="glass-card p-4 mb-2">
          <h2 className="text-xl font-bold text-emerald-700">{heading}</h2>
          <p className="text-sm text-slate-500">{prayer.rakats}</p>
          <p className="text-sm text-slate-600 mt-1">{lang === "en" || lang === "sk" ? (lang === "sk" ? (prayer.introSk || prayer.introEn) : prayer.introEn) : prayer.introUr}</p>
        </div>
      </div>
      <StepViewer steps={steps} />
    </div>
  );
}

export default function PrayerDetail() {
  return (
    <Suspense fallback={<div className="p-6 text-center">Loading...</div>}>
      <Inner />
    </Suspense>
  );
}
