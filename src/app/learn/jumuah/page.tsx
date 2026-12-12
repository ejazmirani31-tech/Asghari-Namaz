"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import KhutbaSection, { type Khutba } from "@/components/KhutbaSection";
import { useFiqh } from "@/contexts/FiqhContext";
import { BookOpen, Mic2, Users } from "lucide-react";

export default function JumuahPage() {
  const { fiqh } = useFiqh();
  const [steps, setSteps] = useState<Step[]>([]);
  const [khutbas, setKhutbas] = useState<Khutba[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/steps?section=jumuah&fiqh=${fiqh}`).then((r) => r.json()),
      fetch("/api/khutba").then((r) => r.json()),
    ]).then(([s, k]) => {
      setSteps(Array.isArray(s) ? s : []);
      setKhutbas(Array.isArray(k) ? k : []);
      setLoading(false);
    });
  }, [fiqh]);

  if (loading) {
    return (
      <div className="min-h-screen pb-24">
        <Header />
        <div className="page space-y-3">
          <div className="skeleton h-8 w-48" />
          <div className="skeleton h-56 w-full" />
          <div className="skeleton h-32 w-full" />
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <Header />
      <div className="page pt-4">
        <div className="mb-3 flex items-center gap-2 px-1">
          <h1 className="page-title text-xl">جمعہ و خطبہ</h1>
          <span className="chip chip-gold">
            <Mic2 className="h-3.5 w-3.5" /> Jumu&apos;ah
          </span>
        </div>

        <section className="card card-lit mb-4 space-y-2 p-4">
          <div className="flex flex-wrap gap-2">
            <span className="chip chip-gold">
              <Users className="h-3.5 w-3.5" /> باجماعت
            </span>
            <span className="chip">2 رکعت فرض</span>
            <span className="chip">خطبہ اول</span>
            <span className="chip">خطبہ ثانی</span>
          </div>
          <p className="text-sm leading-8 text-ink/95">
            جمعہ کی نماز دو رکعت فرض باجماعت ہے۔ خطبہ نماز سے پہلے ہوتا ہے۔ جمعہ کی سنتیں، اذان، دونوں خطبے،
            مختصر بیٹھک اور پھر دو رکعت فرض مکمل ترتیب سے نیچے دیے گئے ہیں۔
          </p>
        </section>

        {steps.length === 0 ? (
          <div className="card card-lit p-8 text-center">
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
          </div>
        ) : (
          <StepViewer key={fiqh} steps={steps} />
        )}

        <div className="mt-8">
          <div className="mb-3 flex items-center gap-2 px-1">
            <span className="icon-tile">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="page-title text-xl">خطبے کا متن</h2>
              <p className="text-xs text-muted">عربی متن، اردو اور سرائیکی ترجمہ، اور مرد کی آواز</p>
            </div>
          </div>

          {khutbas.length === 0 ? (
            <div className="card p-8 text-center text-sm text-muted">جلد آ رہا ہے</div>
          ) : (
            <KhutbaSection khutbas={khutbas} />
          )}
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
