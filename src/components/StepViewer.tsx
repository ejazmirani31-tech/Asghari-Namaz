"use client";
import { useEffect, useRef, useState } from "react";
import { useLang, pick } from "@/contexts/LanguageContext";
import {
  ChevronLeft, ChevronRight, RotateCcw, Play, Pause, Square, Repeat, Bookmark,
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

  if (!steps.length) return <div className="p-6 text-center text-muted">No content</div>;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 animate-fade">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {heading && <h2 className="page-title text-xl">{heading}</h2>}
          <span className="eyebrow">{t("step")} {idx + 1}</span>
        </div>
        <span className="chip font-inter" dir="ltr">{idx + 1} / {steps.length}</span>
      </div>

      <div className="card overflow-hidden">
        {/* Media */}
        <div className="relative aspect-[16/10] w-full bg-photo">
          {step.media?.url ? (
            <img
              src={step.media.url}
              alt={step.media.altUr || title}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted">
              <Bookmark className="h-8 w-8 opacity-50" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1535] via-[#0F1535]/25 to-transparent" />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <span className="chip chip-gold backdrop-blur">
              {t("step")} <span className="font-inter" dir="ltr">{idx + 1}</span>
            </span>
            {step.tag && <span className="chip bg-surface/85 backdrop-blur">{step.tag}</span>}
          </div>
        </div>

        {/* Body */}
        <div className="-mt-6 rounded-t-[24px] border-t border-line/70 bg-card px-4 pb-5 pt-4 sm:px-5">
          <div className="progress mb-4">
            <span style={{ width: `${((idx + 1) / steps.length) * 100}%` }} />
          </div>

          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <h3 className="font-nastaliq text-xl leading-9 text-ink">{title}</h3>
            {step.repetitions && step.repetitions > 1 && (
              <span className="chip chip-gold font-inter">
                ×{step.repetitions} {t("repetitions")}
              </span>
            )}
          </div>

          {step.arabic && <p className="arabic arabic-box mb-3">{step.arabic}</p>}
          <p className="mb-1 leading-8 text-ink/95">{body}</p>

          {/* Primary dock */}
          <div className="mt-5 flex items-center gap-2">
            <button
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              aria-label={t("prev")}
              className="flex h-12 w-12 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold/50 disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <button
              onClick={() => (playing ? pauseAudio() : playAudio())}
              aria-label={playing ? t("pause") : t("play")}
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-base font-bold transition-transform active:scale-[0.98] ${
                playing
                  ? "border border-gold/50 bg-gold/15 text-gold"
                  : "btn-gold"
              }`}
            >
              {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              {playing ? t("pause") : t("play")}
            </button>

            <button
              onClick={() => setIdx((i) => Math.min(steps.length - 1, i + 1))}
              disabled={idx === steps.length - 1}
              aria-label={t("next")}
              className="flex h-12 w-12 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold/50 disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          {/* Secondary actions */}
          <div className="mt-2 grid grid-cols-3 gap-2">
            <button onClick={() => { stopAudio(); playAudio(); }} className="btn-outline px-2 text-xs">
              <Repeat className="h-4 w-4" /> {t("repeatAudio")}
            </button>
            <button onClick={stopAudio} className="btn-outline px-2 text-xs">
              <Square className="h-4 w-4" /> {t("stop")}
            </button>
            <button onClick={() => { setIdx(0); stopAudio(); }} className="btn-outline px-2 text-xs">
              <RotateCcw className="h-4 w-4" /> {t("startAgain")}
            </button>
          </div>
        </div>
      </div>

      {/* Step dots */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
        {steps.map((s, i) => (
          <button
            key={s.id}
            onClick={() => { setIdx(i); stopAudio(); }}
            aria-label={`${t("step")} ${i + 1}`}
            aria-current={i === idx ? "step" : undefined}
            className={`h-2.5 rounded-full transition-all ${
              i === idx ? "w-6 bg-gold" : "w-2.5 bg-line hover:bg-muted"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
