"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";

export default function WuduPage() {
  const { t } = useLang();
  const { fiqh } = useFiqh();
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    setLoading(true);
    fetch(`/api/wudu?fiqh=${fiqh}`)
      .then((r) => r.json())
      .then((d) => { setSteps(Array.isArray(d) ? d : []); setLoading(false); });
  }, [fiqh]);
  return (
    <div className="min-h-screen pb-20">
      <Header />
      {loading ? (
        <div className="p-6 text-center text-[#A8B0D0]">Loading...</div>
      ) : steps.length === 0 ? (
        <div className="max-w-3xl mx-auto px-4 py-12 text-center card mt-6">
          <p className="text-xl text-[#E8C98F]">جلد آ رہا ہے</p>
        </div>
      ) : (
        <StepViewer key={fiqh} steps={steps} heading={t("wudu")} />
      )}
      <BottomNav />
    </div>
  );
}