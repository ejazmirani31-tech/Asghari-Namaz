"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLang, pick } from "@/contexts/LanguageContext";
import { ChevronLeft, ChevronRight, RotateCcw, Volume2, Pause, Square } from "lucide-react";

export type Step = {
  id: string;
  order: number;
  titleUr: string; titleEn: string; titleSk: string;
  bodyUr: string; bodyEn: string; bodySk: string;
  arabic?: string;
  imageUrl?: string;
  audioUrl?: string;
  repetitions?: number;
};

export default function StepViewer({ steps, heading }: { steps: Step[]; heading?: string }) {
  const { lang, t } = useLang();
  const [idx, setIdx] = useState(0);
  const idxRef = useRef(0);
  useEffect(() => { idxRef.current = idx; }, [idx]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const step = steps[idx];
  const title = step ? pick(step, "title", lang) : "";
  const body = step ? pick(step, "body", lang) : "";

  useEffect(() => {
    setIdx(0);
  }, [steps.length]);

  useEffect(() => {
    const onNext = () => setIdx((i) => Math.min(steps.length - 1, i + 1));
    const onPrev = () => setIdx((i) => Math.max(0, i - 1));
    const onRepeat = () => { stopAudio(); playAudio(); };
    const onPlay = () => playAudio();
    const onUrdu = () => { if (step) speak(pick(step, "body", "ur") as string); };
    window.addEventListener("voice:next", onNext);
    window.addEventListener("voice:prev", onPrev);
    window.addEventListener("voice:repeat", onRepeat);
    window.addEventListener("voice:play", onPlay);
    window.addEventListener("voice:urdu", onUrdu);
    return () => {
      window.removeEventListener("voice:next", onNext);
      window.removeEventListener("voice:prev", onPrev);
      window.removeEventListener("voice:repeat", onRepeat);
      window.removeEventListener("voice:play", onPlay);
      window.removeEventListener("voice:urdu", onUrdu);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length, idx]);

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : "ur-PK";
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
    setPlaying(true);
    u.onend = () => setPlaying(false);
  };

  const stopAudio = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying(false);
  };

  const playAudio = () => {
    if (step?.audioUrl) {
      if (!audioRef.current) audioRef.current = new Audio(step.audioUrl);
      else audioRef.current.src = step.audioUrl;
      audioRef.current.play();
      setPlaying(true);
      audioRef.current.onended = () => setPlaying(false);
    } else {
      speak(`${title}. ${body}${step?.arabic ? ". " + step.arabic : ""}`);
    }
  };

  const pauseAudio = () => {
    if (audioRef.current) audioRef.current.pause();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.pause();
    setPlaying(false);
  };

  if (!steps.length) return <div className="p-6 text-center text-slate-500">No content</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 animate-fade">
      {heading && <h2 className="text-xl font-bold text-emerald-700 mb-4">{heading}</h2>}
      <div className="glass-card p-4">
        <div className="text-sm text-slate-500 mb-2">
          {t("step")} {idx + 1} / {steps.length}
        </div>
        {step.imageUrl ? (
          <img src={step.imageUrl} alt={title} className="card-image mb-4" loading="lazy" />
        ) : (
          <div className="card-image mb-4 bg-gradient-to-br from-emerald-50 to-sky-50 flex items-center justify-center text-emerald-600">
            <span className="text-4xl">🕌</span>
          </div>
        )}
        <h3 className="text-lg font-bold text-emerald-700 mb-2">{title}</h3>
        {step.arabic && <p className="arabic mb-3">{step.arabic}</p>}
        <p className="text-slate-700 leading-7 mb-2">{body}</p>
        {step.repetitions && step.repetitions > 1 && (
          <div className="text-sm text-amber-600 font-semibold mb-3">
            {step.repetitions} {t("repetitions")}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-4">
          <button onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} className="btn-outline flex items-center gap-1 disabled:opacity-40">
            <ChevronRight className="w-4 h-4" /> {t("prev")}
          </button>
          <button onClick={() => setIdx((i) => Math.min(steps.length - 1, i + 1))} disabled={idx === steps.length - 1} className="btn-primary flex items-center gap-1 disabled:opacity-40">
            {t("next")} <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={playAudio} className="btn-outline flex items-center gap-1">
            <Volume2 className="w-4 h-4" /> {t("play")}
          </button>
          <button onClick={pauseAudio} className="btn-outline flex items-center gap-1">
            <Pause className="w-4 h-4" /> {t("pause")}
          </button>
          <button onClick={stopAudio} className="btn-outline flex items-center gap-1">
            <Square className="w-4 h-4" /> {t("stop")}
          </button>
          <button onClick={() => { setIdx(0); stopAudio(); }} className="btn-outline flex items-center gap-1">
            <RotateCcw className="w-4 h-4" /> {t("startAgain")}
          </button>
          <button onClick={() => { stopAudio(); playAudio(); }} className="btn-gold flex items-center gap-1">
            <RotateCcw className="w-4 h-4" /> {t("repeatAudio")}
          </button>
        </div>
      </div>
    </div>
  );
}
