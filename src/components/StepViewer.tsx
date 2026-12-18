"use client";
import { useEffect, useRef, useState } from "react";
import { useLang, pick } from "@/contexts/LanguageContext";
import { maleUtterance, warmUpVoices } from "@/lib/tts";
import { recitationKey } from "@/lib/prayerSequence";
import { imageDisplayStyle } from "@/lib/mediaDisplay";
import {
  ChevronLeft, ChevronRight, RotateCcw, Play, Pause, Square, ListMusic, Bookmark, Repeat, List,
} from "lucide-react";

export type Step = {
  id: string;
  order: number;
  titleUr: string; titleEn: string; titleSk: string;
  textUr: string; textEn: string; textSk: string;
  arabic?: string;
  tag?: string | null;
  blockKey?: string;
  audioUrl?: string;
  audioUrlSk?: string;
  audioUrlAr?: string;
  media?: { url: string; altUr?: string | null } | null;
  repetitions?: number;
};

type Voice = "ur" | "sk" | "ar";
type PlayState = "idle" | "playing" | "paused";

const VOICES: { key: Voice; label: string }[] = [
  { key: "ur", label: "voiceUr" },
  { key: "sk", label: "voiceSk" },
  { key: "ar", label: "voiceAr" },
];

// One step can hold several files, for example the seven ayahs of Fatiha.
function audioSources(step: Step, voice: Voice): string[] {
  const raw =
    voice === "ar"
      ? step.audioUrlAr || ""
      : voice === "sk"
        ? step.audioUrlSk || step.audioUrl || ""
        : step.audioUrl || "";
  return raw.split(/[\s|,]+/).filter(Boolean);
}

function speechText(step: Step, voice: Voice) {
  if (voice === "ar") return step.arabic || step.textUr;
  if (voice === "sk") return `${step.titleSk || step.titleUr}. ${step.textSk || step.textUr}`;
  return `${step.titleUr}. ${step.textUr}`;
}

// Recorded audio lives on one step only, but the same recitation repeats in
// every rakat. Find that recording, so a male voice plays in all rakats.
export default function StepViewer({
  steps,
  heading,
  defaultVoice,
}: {
  steps: Step[];
  heading?: string;
  defaultVoice?: Voice;
}) {
  const { lang, t } = useLang();
  const [idx, setIdx] = useState(0);
  const [voice, setVoice] = useState<Voice>(defaultVoice ?? (lang === "sk" ? "sk" : "ur"));
  const [state, setState] = useState<PlayState>("idle");
  const [playAll, setPlayAll] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);
  const cancelRef = useRef<(() => void) | null>(null);
  const modeRef = useRef<"file" | "speech" | "none">("none");

  const step = steps[idx];
  const title = step ? pick(step, "title", lang) : "";
  const body = step ? pick(step, "text", lang) : "";

  useEffect(() => {
    warmUpVoices();
  }, []);

  // Leaving the page must stop the audio and the talker.
  useEffect(() => {
    return () => {
      tokenRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    if (!defaultVoice) setVoice(lang === "sk" ? "sk" : "ur");
  }, [lang, defaultVoice]);

  const recordedSources = (target: Step, v: Voice): string[] => {
    const own = audioSources(target, v);
    if (own.length) return own;
    const key = recitationKey(target.arabic || "");
    if (!key) return [];
    const twin = steps.find(
      (s) => s.id !== target.id && recitationKey(s.arabic || "") === key && audioSources(s, v).length,
    );
    return twin ? audioSources(twin, v) : [];
  };

  const stop = () => {
    tokenRef.current += 1;
    cancelRef.current?.();
    cancelRef.current = null;
    modeRef.current = "none";
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setState("idle");
    setPlayAll(false);
  };

  // Resolves true when the audio finished, false when stopped or failed.
  const playOne = (target: Step, v: Voice) =>
    new Promise<boolean>((resolve) => {
      const token = tokenRef.current;
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        cancelRef.current = null;
        resolve(ok && tokenRef.current === token);
      };
      cancelRef.current = () => finish(false);

      const list = recordedSources(target, v);
      // Arabic mode plays recorded recitations only. A step with no Arabic
      // (the intention and the unit headings) stays silent, so no phone voice
      // is heard during the prayer.
      if (!list.length && v === "ar") {
        finish(true);
        return;
      }
      if (list.length) {
        const audio = audioRef.current ?? (audioRef.current = new Audio());
        modeRef.current = "file";
        // Play the files of this step one after another.
        const playList = async () => {
          let allOk = true;
          for (const src of list) {
            if (tokenRef.current !== token) return;
            const ok = await new Promise<boolean>((res) => {
              const onEnd = () => { clean(); res(true); };
              const onErr = () => { clean(); res(false); };
              // A stop bumps the token; the pause then ends this wait.
              const onPause = () => { if (tokenRef.current !== token) { clean(); res(false); } };
              const clean = () => {
                audio.removeEventListener("ended", onEnd);
                audio.removeEventListener("error", onErr);
                audio.removeEventListener("pause", onPause);
              };
              audio.addEventListener("ended", onEnd);
              audio.addEventListener("error", onErr);
              audio.addEventListener("pause", onPause);
              audio.src = src;
              audio.currentTime = 0;
              audio
                .play()
                .then(() => setState("playing"))
                .catch(() => { clean(); res(false); });
            });
            if (!ok) {
              allOk = false;
              break;
            }
          }
          finish(allOk);
        };
        playList();
        return;
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        finish(false);
        return;
      }
      modeRef.current = "speech";
      window.speechSynthesis.cancel();
      const utterance = maleUtterance(speechText(target, v), v === "ar" ? "ar-SA" : "ur-PK", 0.85);
      utterance.onend = () => finish(true);
      utterance.onerror = () => finish(false);
      window.speechSynthesis.speak(utterance);
      setState("playing");

      // Some browsers have no installed voices. Do not wait forever on them.
      let misses = 0;
      const watch = window.setInterval(() => {
        if (done) {
          window.clearInterval(watch);
          return;
        }
        const speech = window.speechSynthesis;
        if (!speech.speaking && !speech.pending && !speech.paused) {
          misses += 1;
          if (misses >= 2) {
            window.clearInterval(watch);
            finish(false);
          }
        } else {
          misses = 0;
        }
      }, 800);
    });

  const runOne = async (i: number, v: Voice = voice) => {
    const target = steps[i];
    if (!target) return;
    stop();
    const token = tokenRef.current;
    await playOne(target, v);
    if (tokenRef.current === token) {
      modeRef.current = "none";
      setState("idle");
    }
  };

  const runAll = async (from: number, v: Voice = voice) => {
    stop();
    const token = tokenRef.current;
    setPlayAll(true);
    for (let i = from; i < steps.length; i++) {
      if (tokenRef.current !== token) return;
      setIdx(i);
      const finished = await playOne(steps[i], v);
      if (!finished || tokenRef.current !== token) break;
    }
    if (tokenRef.current === token) {
      modeRef.current = "none";
      setPlayAll(false);
      setState("idle");
    }
  };

  const togglePlay = () => {
    if (state === "playing") {
      if (modeRef.current === "file" && audioRef.current) audioRef.current.pause();
      if (modeRef.current === "speech" && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.pause();
      }
      setState("paused");
      return;
    }
    if (state === "paused") {
      if (modeRef.current === "file" && audioRef.current && audioRef.current.paused) {
        audioRef.current.play();
        setState("playing");
        return;
      }
      if (modeRef.current === "speech" && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.resume();
        setState("playing");
        return;
      }
      if (playAll) {
        runAll(idx);
        return;
      }
      runOne(idx);
      return;
    }
    if (playAll) runAll(idx);
    else runOne(idx);
  };

  const chooseVoice = (v: Voice) => {
    stop();
    setVoice(v);
  };

  const playArabic = () => {
    stop();
    setVoice("ar");
    runOne(idx, "ar");
  };

  // A running full prayer keeps going. A single step plays the new step once.
  const go = (delta: number, v: Voice = voice) => {
    const next = Math.min(steps.length - 1, Math.max(0, idx + delta));
    if (next === idx) return;
    const chain = playAll;
    const wasPlaying = state === "playing";
    stop();
    setIdx(next);
    if (chain) runAll(next, v);
    else if (wasPlaying) runOne(next, v);
  };

  const repeatStep = () => runOne(idx);

  useEffect(() => {
    const onNext = () => go(1);
    const onPrev = () => go(-1);
    const onRepeat = () => repeatStep();
    const onPlay = () => togglePlay();
    const onPlayAll = () => runAll(idx);
    const onStop = () => stop();
    const onUrdu = () => { stop(); setVoice("ur"); runOne(idx, "ur"); };
    const onArabic = () => { stop(); setVoice("ar"); runOne(idx, "ar"); };
    window.addEventListener("voice:next", onNext);
    window.addEventListener("voice:prev", onPrev);
    window.addEventListener("voice:repeat", onRepeat);
    window.addEventListener("voice:play", onPlay);
    window.addEventListener("voice:playall", onPlayAll);
    window.addEventListener("voice:stop", onStop);
    window.addEventListener("voice:urdu", onUrdu);
    window.addEventListener("voice:arabic", onArabic);
    return () => {
      window.removeEventListener("voice:next", onNext);
      window.removeEventListener("voice:prev", onPrev);
      window.removeEventListener("voice:repeat", onRepeat);
      window.removeEventListener("voice:play", onPlay);
      window.removeEventListener("voice:playall", onPlayAll);
      window.removeEventListener("voice:stop", onStop);
      window.removeEventListener("voice:urdu", onUrdu);
      window.removeEventListener("voice:arabic", onArabic);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps, idx, voice, state, playAll]);

  // Keep the highlighted step in view inside the list.
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const row = listRef.current?.querySelector<HTMLElement>(`[data-active="true"]`);
    row?.scrollIntoView({ block: "nearest" });
  }, [idx]);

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
              key={step.media.url}
              src={step.media.url}
              alt={step.media.altUr || title}
              className="h-full w-full"
              style={imageDisplayStyle(step.media)}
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

          {step.arabic && (
            <div className={`arabic-box mb-3 flex items-start gap-2 ${state === "playing" ? "ring-1 ring-gold/40" : ""}`}>
              <p className="arabic flex-1">{step.arabic}</p>
              <button
                type="button"
                onClick={playArabic}
                aria-label={t("voiceAr")}
                className="mt-1 flex h-9 w-9 flex-none items-center justify-center rounded-full border border-gold/45 text-gold transition-colors hover:bg-gold/10"
              >
                <Play className="h-4 w-4" />
              </button>
            </div>
          )}
          <p className="mb-1 leading-8 text-ink/95">{body}</p>

          {voice === "ar" && !recordedSources(step, "ar").length && (
            <p className="mb-2 text-xs leading-6 text-muted">
              اس مرحلے کے لیے ریکارڈ شدہ آڈیو نہیں ہے۔ اگلے مرحلے پر جائیں۔
            </p>
          )}

          {/* Voice choice */}
          <div className="mt-4 flex items-center gap-2">
            <span className="flex-none text-xs text-muted">{t("audioVoice")}</span>
            <div className="seg flex-1">
              {VOICES.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  className="seg-btn"
                  data-active={voice === v.key}
                  onClick={() => chooseVoice(v.key)}
                >
                  {t(v.label)}
                </button>
              ))}
            </div>
          </div>

          {/* Primary dock */}
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => go(-1)}
              disabled={idx === 0}
              aria-label={t("prev")}
              className="flex h-12 w-12 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold/50 disabled:opacity-35"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <button
              onClick={togglePlay}
              aria-label={state === "playing" ? t("pause") : t("play")}
              className={`flex h-12 flex-1 items-center justify-center gap-2 rounded-full text-base font-bold transition-transform active:scale-[0.98] ${
                state === "playing"
                  ? "border border-gold/50 bg-gold/15 text-gold"
                  : "btn-gold"
              }`}
            >
              {state === "playing" ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
              {state === "playing" ? t("pause") : t("play")}
            </button>

            <button
              onClick={() => go(1)}
              disabled={idx === steps.length - 1}
              aria-label={t("next")}
              className="flex h-12 w-12 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-gold/50 disabled:opacity-35"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </div>

          {/* Secondary actions */}
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <button
              onClick={() => { stop(); setIdx(0); runAll(0); }}
              className="btn-gold px-2 text-xs"
            >
              <ListMusic className="h-4 w-4" />
              {t("playAll")}
            </button>
            <button
              onClick={() => (playAll ? stop() : runAll(idx))}
              className={`px-2 text-xs ${playAll ? "btn-gold" : "btn-outline"}`}
            >
              {playAll ? <Square className="h-4 w-4" /> : <ListMusic className="h-4 w-4" />}
              {playAll ? t("stop") : t("playFromHere")}
            </button>
            <button onClick={repeatStep} className="btn-outline px-2 text-xs">
              <Repeat className="h-4 w-4" /> {t("repeatCurrent")}
            </button>
            <button onClick={() => { stop(); setIdx(0); }} className="btn-outline px-2 text-xs">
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
            onClick={() => { stop(); setIdx(i); }}
            aria-label={`${t("step")} ${i + 1}`}
            aria-current={i === idx ? "step" : undefined}
            className={`h-2.5 rounded-full transition-all ${
              i === idx ? "w-6 bg-gold" : "w-2.5 bg-line hover:bg-muted"
            }`}
          />
        ))}
      </div>

      {/* Full step list, current step highlighted */}
      <div className="card mt-4 overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line/70 px-4 py-2.5">
          <span className="flex items-center gap-2 text-sm text-gold">
            <List className="h-4 w-4" /> {t("allSteps")}
          </span>
          <span className="text-xs text-muted font-inter" dir="ltr">{idx + 1} / {steps.length}</span>
        </div>
        <div ref={listRef} className="max-h-72 overflow-y-auto">
          {steps.map((s, i) => (
            <button
              key={s.id}
              onClick={() => { stop(); setIdx(i); }}
              data-active={i === idx}
              className={`flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm transition-colors ${
                i === idx
                  ? "bg-gold/12 text-gold"
                  : "text-ink/85 hover:bg-surface/70"
              }`}
            >
              <span className="w-6 flex-none text-xs text-muted font-inter" dir="ltr">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{pick(s, "title", lang)}</span>
              {s.repetitions && s.repetitions > 1 && (
                <span className="flex-none text-[0.65rem] text-muted font-inter" dir="ltr">×{s.repetitions}</span>
              )}
              {i === idx && state === "playing" ? (
                <Pause className="h-3.5 w-3.5 flex-none" />
              ) : (
                <Play className="h-3.5 w-3.5 flex-none opacity-50" />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
