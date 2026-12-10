"use client";
import { useEffect, useRef, useState } from "react";
import { useLang, pick } from "@/contexts/LanguageContext";
import {
  ChevronLeft, ChevronRight, RotateCcw, Play, Pause, Square, Repeat,
} from "lucide-react";

export type Step = {
  id: string;
  order: number;
  titleUr: string; titleEn: string; titleSk: string;
  textUr: string; textEn: string; textSk: string;
  arabic?: string;
  tag?: string | null;
  audioUrl?: string;
  media?: { url: string; altUr?: string | null } | null;
  repetitions?: number;
};

export default function StepViewer({ steps, heading }: { steps: Step[]; heading?: string }) {
  const { lang, t } = useLang();
  const [idx, setIdx] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const step = steps[idx];
  const title = step ? pick(step, "title", lang) : "";
  const body = step ? pick(step, "text", lang) : "";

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

  useEffect(() => {
    const onNext = () => setIdx((i) => Math.min(steps.length - 1, i + 1));
    const onPrev = () => setIdx((i) => Math.max(0, i - 1));
    const onRepeat = () => { stopAudio(); playAudio(); };
    const onPlay = () => playAudio();
    const onUrdu = () => { if (step) speak(pick(step, "text", "ur") as string); };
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

  if (!steps.length) return <div className="p-6 text-center text-[#A8B0D0]">No content</div>;

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 animate-fade">
      {heading && <h2 className="text-xl font-bold text-[#E8C98F] mb-4 font-nastaliq">{heading}</h2>}
      <div className="card p-4">
        <div className="text-sm text-[#A8B0D0] mb-2 font-inter">
          {t("step")} {idx + 1} / {steps.length}
        </div>
        {step.media?.url && (
          <div className="w-full aspect-[16/10] rounded-[16px] overflow-hidden mb-4 bg-[#232C66]">
            <img src={step.media.url} alt={step.media.altUr || title} className="w-full h-full object-cover" loading="lazy" />
          </div>
        )}
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-lg font-bold text-[#F4EFE6]">{title}</h3>
          {step.tag && (
            <span className="text-xs px-2 py-1 rounded-full border border-[#E8C98F] text-[#E8C98F]">{step.tag}</span>
          )}
        </div>
        {step.arabic && <p className="arabic mb-3">{step.arabic}</p>}
        <p className="text-[#F4EFE6] leading-7 mb-2">{body}</p>
        {step.repetitions && step.repetitions > 1 && (
          <div className="text-sm text-[#E8C98F] font-semibold mb-3 font-inter">
            {step.repetitions} {t("repetitions")}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mt-4 items-center">
          <button onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} aria-label={t("prev")} className="btn-outline flex items-center gap-1 disabled:opacity-40 text-sm">
            <ChevronRight className="w-5 h-5" /> {t("prev")}
          </button>
          <button onClick={() => (playing ? pauseAudio() : playAudio())} aria-label={playing ? t("pause") : t("play")} className="w-14 h-14 rounded-full bg-[#E8C98F] text-[#0F1535] flex items-center justify-center">
            {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
          </button>
          <button onClick={() => setIdx((i) => Math.min(steps.length - 1, i + 1))} disabled={idx === steps.length - 1} aria-label={t("next")} className="btn-outline flex items-center gap-1 disabled:opacity-40 text-sm">
            {t("next")} <ChevronLeft className="w-5 h-5" />
          </button>
          <button onClick={stopAudio} aria-label={t("stop")} className="btn-outline flex items-center gap-1 text-sm">
            <Square className="w-5 h-5" /> {t("stop")}
          </button>
          <button onClick={() => { stopAudio(); playAudio(); }} aria-label={t("repeatAudio")} className="btn-gold flex items-center gap-1 text-sm">
            <Repeat className="w-5 h-5" /> {t("repeatAudio")}
          </button>
          <button onClick={() => { setIdx(0); stopAudio(); }} aria-label={t("startAgain")} className="btn-outline flex items-center gap-1 text-sm">
            <RotateCcw className="w-5 h-5" /> {t("startAgain")}
          </button>
        </div>
      </div>
    </div>
  );
}