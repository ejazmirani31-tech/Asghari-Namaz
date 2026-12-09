"use client";
import { useEffect, useState } from "react";
import Header from "@/components/Header";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";

export default function WuduPage() {
  const { t } = useLang();
  const [steps, setSteps] = useState<Step[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetch("/api/wudu").then((r) => r.json()).then((d) => { setSteps(d); setLoading(false); });
  }, []);
  return (
    <div>
      <Header />
      {loading ? <div className="p-6 text-center">Loading...</div> : <StepViewer steps={steps} heading={t("wudu")} />}
    </div>
  );
}
