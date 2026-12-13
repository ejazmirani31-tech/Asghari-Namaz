"use client";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import PrayerLesson from "@/components/PrayerLesson";
import type { Step } from "@/components/StepViewer";
import { FIQH_LABELS, type FiqhKey } from "@/lib/prayerSequence";
import { useFiqh } from "@/contexts/FiqhContext";
import { useLang } from "@/contexts/LanguageContext";

function Lesson() {
  const params = useParams();
  const key = params?.key as string;
  const { fiqh } = useFiqh();
  const { lang } = useLang();
  const [name, setName] = useState("");
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!key) return;
    setLoading(true);
    setError("");
    Promise.all([
      fetch(`/api/prayers/${key}`).then((r) => (r.ok ? r.json() : null)),
      fetch(`/api/steps?section=salah&prayerKey=${key}&fiqh=${fiqh}`).then((r) => (r.ok ? r.json() : [])),
    ])
      .then(([prayer, data]) => {
        if (!prayer) {
          setError("یہ نماز موجود نہیں");
          return;
        }
        setName(lang === "en" ? prayer.nameEn || prayer.nameUr : lang === "sk" ? prayer.nameSk || prayer.nameUr : prayer.nameUr);
        setSteps(Array.isArray(data) ? data : []);
      })
      .catch(() => setError("سبق لوڈ نہیں ہو سکا"))
      .finally(() => setLoading(false));
  }, [key, fiqh, lang]);

  if (loading) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-bg text-center">
        <div className="skeleton h-52 w-[86%] max-w-md" />
        <div className="skeleton h-16 w-[74%] max-w-sm" />
      </div>
    );
  }

  if (error || !steps.length) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
        <p className="text-lg text-gold">{error || "اس نماز کے مراحل دستیاب نہیں"}</p>
        <a href={`/learn/salah/${key}`} className="btn-outline">واپس جائیں</a>
      </div>
    );
  }

  return (
    <PrayerLesson
      key={`${key}-${fiqh}-${lang}`}
      steps={steps}
      prayerName={name || "نماز"}
      fiqhLabel={FIQH_LABELS[fiqh as FiqhKey] || fiqh}
      backHref={`/learn/salah/${key}`}
    />
  );
}

export default function LessonPage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 z-[70] bg-bg" />}>
      <Lesson />
    </Suspense>
  );
}
