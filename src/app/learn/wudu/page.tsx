"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { Droplets } from "lucide-react";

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
    <div className="min-h-screen pb-24">
      <Header />
      {loading ? (
        <div className="page space-y-3">
          <div className="skeleton h-8 w-40" />
          <div className="skeleton h-56 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      ) : steps.length === 0 ? (
        <div className="page">
          <div className="card card-lit mt-6 p-8 text-center">
            <span className="icon-tile mx-auto mb-3"><Droplets className="h-5 w-5" /></span>
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
            <p className="mt-1 text-sm text-muted">{t("wudu")}</p>
          </div>
        </div>
      ) : (
        <StepViewer key={fiqh} steps={steps} heading={t("wudu")} />
      )}
      <BottomNav />
    </div>
  );
}
