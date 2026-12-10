"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { Play, Square } from "lucide-react";

export default function JumuahPage() {
  const { lang, t } = useLang();
  const { fiqh } = useFiqh();
  const [steps, setSteps] = useState<Step[]>([]);
  const [khutba, setKhutba] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/steps?section=jumuah&fiqh=${fiqh}`).then((r) => r.json()),
      fetch("/api/khutba").then((r) => r.json()),
    ]).then(([s, k]) => {
      setSteps(Array.isArray(s) ? s : []);
      setKhutba(k);
      setLoading(false);
    });
  }, [fiqh]);

  const playKhutba = () => {
    if (!khutba?.audioUrl) return;
    if (!audioRef.current) audioRef.current = new Audio(khutba.audioUrl);
    else audioRef.current.src = khutba.audioUrl;
    audioRef.current.play();
    setPlaying(true);
    audioRef.current.onended = () => setPlaying(false);
  };
  const stopKhutba = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    setPlaying(false);
  };

  return (
    <div className="min-h-screen pb-20">
      <Header />
      {loading ? (
        <div className="p-6 text-center text-[#A8B0D0]">Loading...</div>
      ) : (
        <>
          {steps.length === 0 ? (
            <div className="max-w-3xl mx-auto px-4 py-12 text-center card mt-6">
              <p className="text-xl text-[#E8C98F]">جلد آ رہا ہے</p>
            </div>
          ) : (
            <StepViewer key={fiqh} steps={steps} heading="جمعہ و خطبہ" />
          )}

          {/* Khutba block */}
          <div className="max-w-3xl mx-auto px-4 py-6">
            <div className="card p-4 space-y-3">
              <h3 className="text-lg font-bold text-[#E8C98F]">خطبے کا متن</h3>
              {khutba ? (
                <>
                  {khutba.arabic && <p className="arabic">{khutba.arabic}</p>}
                  <p className="text-[#F4EFE6]">
                    {lang === "en" ? (khutba.textEn || khutba.textUr) : lang === "sk" ? (khutba.textSk || khutba.textUr) : khutba.textUr}
                  </p>
                  {khutba.audioUrl && (
                    <div className="flex gap-2">
                      <button onClick={playKhutba} className="btn-outline flex items-center gap-1 text-sm">
                        <Play className="w-4 h-4" /> {t("play")}
                      </button>
                      <button onClick={stopKhutba} className="btn-outline flex items-center gap-1 text-sm">
                        <Square className="w-4 h-4" /> {t("stop")}
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-[#A8B0D0]">جلد آ رہا ہے</p>
              )}
            </div>
          </div>
        </>
      )}
      <BottomNav />
    </div>
  );
}