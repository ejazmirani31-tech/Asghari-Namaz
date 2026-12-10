"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import StepViewer from "@/components/StepViewer";
import type { Step } from "@/components/StepViewer";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { Play, Square, Mic2 } from "lucide-react";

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
          <span className="chip chip-gold"><Mic2 className="h-3.5 w-3.5" /> Jumuah</span>
        </div>

        {steps.length === 0 ? (
          <div className="card card-lit p-8 text-center">
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
          </div>
        ) : (
          <StepViewer key={fiqh} steps={steps} />
        )}

        {/* Khutba */}
        <section className="card card-lit mt-5 overflow-hidden p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-nastaliq text-lg leading-9 text-gold">خطبے کا متن</h2>
            <span className="chip">Khutba</span>
          </div>

          {khutba ? (
            <>
              {khutba.arabic && <p className="arabic arabic-box mb-3">{khutba.arabic}</p>}
              <p className="text-sm leading-8 text-ink/95">
                {lang === "en" ? (khutba.textEn || khutba.textUr) : lang === "sk" ? (khutba.textSk || khutba.textUr) : khutba.textUr}
              </p>
              {khutba.audioUrl && (
                <div className="mt-4 flex gap-2">
                  <button onClick={playKhutba} className={playing ? "btn-outline flex-1 text-sm" : "btn-gold flex-1 text-sm"}>
                    <Play className="h-4 w-4" /> {t("play")}
                  </button>
                  <button onClick={stopKhutba} className="btn-outline flex-1 text-sm">
                    <Square className="h-4 w-4" /> {t("stop")}
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-muted">جلد آ رہا ہے</p>
          )}
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
