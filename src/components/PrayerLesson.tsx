"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Step } from "@/components/StepViewer";
import { recitationKey } from "@/lib/prayerSequence";
import { imageDisplayStyle } from "@/lib/mediaDisplay";
import { maleUtterance, warmUpVoices } from "@/lib/tts";
import {
  CheckCircle2, ChevronLeft, ChevronRight, Mic, MicOff, Pause, Play, Repeat,
  RotateCcw, UserCheck, Volume2, VolumeX, X,
} from "lucide-react";

type Status = "idle" | "playing" | "paused" | "gap" | "waiting" | "finished";
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((e: any) => void) | null;
  onerror: ((e: any) => void) | null;
  onend: (() => void) | null;
};

// One fixed-screen lesson. The teacher voice moves the lesson forward; the
// picture, the Arabic text and the translation belong to the same step.
export default function PrayerLesson({
  steps,
  prayerName,
  fiqhLabel,
  backHref,
}: {
  steps: Step[];
  prayerName: string;
  fiqhLabel: string;
  backHref: string;
}) {
  const [index, setIndex] = useState(-1);
  const [status, setStatus] = useState<Status>("idle");
  const [word, setWord] = useState(-1);
  const [muted, setMuted] = useState(false);
  const [confirmEach, setConfirmEach] = useState(false);
  const [listening, setListening] = useState(false);
  const [hint, setHint] = useState("");
  const [micOk, setMicOk] = useState(true);

  const indexRef = useRef(-1);
  const statusRef = useRef<Status>("idle");
  const pausedRef = useRef(false);
  const mutedRef = useRef(false);
  const confirmRef = useRef(false);
  const tokenRef = useRef(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const gapRef = useRef<number | null>(null);
  const recRef = useRef<Recognition | null>(null);

  const step = index >= 0 ? steps[index] : null;
  const words = useMemo(() => (step?.arabic ? step.arabic.split(/\s+/).filter(Boolean) : []), [step?.id, step?.arabic]);
  const progress = index < 0 ? 0 : (index + 1) / Math.max(1, steps.length);

  const phase = (next: Status) => {
    statusRef.current = next;
    setStatus(next);
  };

  const goTo = (next: number) => {
    indexRef.current = next;
    setIndex(next);
  };

  const clearGap = () => {
    if (gapRef.current !== null) {
      window.clearTimeout(gapRef.current);
      gapRef.current = null;
    }
  };

  const stopMedia = () => {
    if (audioRef.current) {
      const a = audioRef.current;
      a.onended = null;
      a.ontimeupdate = null;
      a.onerror = null;
      a.pause();
      try { a.removeAttribute("src"); a.load(); } catch { /* noop */ }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Audio for an action is stored on its own row. The same recitation in a
  // later rakat reuses that recording, exactly like the step viewer.
  const sourcesFor = (target: Step) => {
    const own = (target.audioUrlAr || "").split(/[\s|,]+/).filter(Boolean);
    if (own.length) return own;
    const key = recitationKey(target.arabic || "");
    if (!key) return [];
    const twin = steps.find(
      (s) => s.id !== target.id && recitationKey(s.arabic || "") === key && (s.audioUrlAr || "").trim(),
    );
    return twin ? (twin.audioUrlAr || "").split(/[\s|,]+/).filter(Boolean) : [];
  };

  const instructionFor = (target: Step) => {
    if (target.blockKey === "unit") return target.textUr;
    if (target.blockKey === "niyyah") return `نماز کی نیت کریں۔ ${target.textUr}`;
    return `اب ${target.titleUr}۔ ${target.textUr}`;
  };

  const estimateMs = (text: string) => Math.min(20000, Math.max(2200, text.length * 75));

  const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

  const wordAt = (text: string, charIndex: number) => {
    const before = text.slice(0, Math.max(0, charIndex)).trim();
    return before ? before.split(/\s+/).length - 1 : 0;
  };

  // Male teacher voice. If the device has no Arabic/Urdu voice, the lesson
  // waits a reading time and then moves on, so it never gets stuck.
  const speak = (text: string, token: number, code: string, highlight = false) =>
    new Promise<void>((resolve) => {
      if (!text.trim()) return resolve();
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setTimeout(resolve, estimateMs(text));
        return;
      }
      const synth = window.speechSynthesis;
      const utterance = maleUtterance(text, code, 0.9);
      let done = false;
      let started = false;
      let noVoiceSince = 0;
      let watch = 0;

      const finish = () => {
        if (done) return;
        done = true;
        window.clearInterval(watch);
        resolve();
      };

      utterance.onstart = () => { started = true; };
      utterance.onend = finish;
      utterance.onerror = finish;
      if (highlight) {
        utterance.onboundary = (e) => {
          if (typeof e.charIndex === "number") setWord(wordAt(text, e.charIndex));
        };
      }

      synth.cancel();
      synth.speak(utterance);

      watch = window.setInterval(() => {
        if (done || token !== tokenRef.current) {
          window.clearInterval(watch);
          finish();
          return;
        }
        if (pausedRef.current) return;
        if (!started && !synth.speaking && !synth.pending) {
          if (!noVoiceSince) noVoiceSince = Date.now();
          if (Date.now() - noVoiceSince > estimateMs(text)) finish();
          return;
        }
        noVoiceSince = 0;
        if (!synth.speaking && !synth.pending) finish();
      }, 350);
    });

  const playFile = (src: string, token: number, startWord: number, count: number) =>
    new Promise<boolean>((resolve) => {
      const audio = audioRef.current ?? (audioRef.current = new Audio());
      let done = false;
      const finish = (ok: boolean) => {
        if (done) return;
        done = true;
        audio.onended = null;
        audio.ontimeupdate = null;
        audio.onerror = null;
        resolve(ok && token === tokenRef.current);
      };
      audio.onended = () => finish(true);
      audio.onerror = () => finish(false);
      audio.ontimeupdate = () => {
        if (!audio.duration || !Number.isFinite(audio.duration)) return;
        const fraction = Math.min(1, Math.max(0, audio.currentTime / audio.duration));
        setWord(startWord + Math.floor(fraction * Math.max(1, count)));
      };
      audio.src = src;
      audio.currentTime = 0;
      audio.playbackRate = 1;
      audio.play().then(() => phase("playing")).catch(() => finish(false));
    });

  const playRecording = async (list: string[], token: number, arabic: string) => {
    const total = arabic.split(/\s+/).filter(Boolean).length;
    for (let i = 0; i < list.length; i++) {
      if (token !== tokenRef.current) return false;
      const startWord = Math.floor((i * total) / list.length);
      const endWord = Math.floor(((i + 1) * total) / list.length);
      const ok = await playFile(list[i], token, startWord, Math.max(1, endWord - startWord));
      if (token !== tokenRef.current) return false;
      if (!ok) {
        // A blocked or missing file must not freeze the lesson.
        await wait(estimateMs(arabic));
        return token === tokenRef.current;
      }
    }
    return token === tokenRef.current;
  };

  const runStep = async (i: number) => {
    const target = steps[i];
    if (!target) return;
    const token = ++tokenRef.current;
    clearGap();
    stopMedia();
    pausedRef.current = false;
    goTo(i);
    setWord(-1);
    setHint("");
    phase("playing");

    if (!mutedRef.current) {
      await speak(instructionFor(target), token, "ur-PK");
      if (token !== tokenRef.current) return;
    }

    if (target.arabic && !mutedRef.current) {
      const list = sourcesFor(target);
      if (list.length) {
        await playRecording(list, token, target.arabic);
      } else {
        await speak(target.arabic, token, "ar-SA", true);
      }
    } else if (mutedRef.current) {
      await wait(2800);
    }
    if (token !== tokenRef.current) return;

    setWord(target.arabic ? target.arabic.split(/\s+/).filter(Boolean).length - 1 : -1);

    if (i >= steps.length - 1) {
      phase("finished");
      return;
    }
    if (confirmRef.current || target.blockKey === "unit") {
      phase("waiting");
      return;
    }
    phase("gap");
    gapRef.current = window.setTimeout(() => {
      if (tokenRef.current === token) void runStep(i + 1);
    }, 900);
  };
  const runRef = useRef(runStep);
  runRef.current = runStep;

  const start = () => {
    stopMedia();
    setHint("");
    void runRef.current(0);
  };

  const next = () => {
    if (indexRef.current < 0) return start();
    if (indexRef.current >= steps.length - 1) {
      phase("finished");
      return;
    }
    void runRef.current(indexRef.current + 1);
  };

  const prev = () => {
    if (indexRef.current <= 0) return;
    void runRef.current(indexRef.current - 1);
  };

  const repeat = () => {
    if (indexRef.current < 0) return start();
    void runRef.current(indexRef.current);
  };

  const restart = () => {
    stopMedia();
    void runRef.current(0);
  };

  const togglePause = () => {
    if (statusRef.current === "playing") {
      pausedRef.current = true;
      audioRef.current?.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.pause();
      phase("paused");
      return;
    }
    if (statusRef.current === "paused") {
      pausedRef.current = false;
      const audio = audioRef.current;
      if (audio && audio.getAttribute("src") && !audio.paused) {
        phase("playing");
        return;
      }
      if (audio && audio.currentTime > 0 && !audio.ended) {
        audio.play().catch(() => {});
        phase("playing");
        return;
      }
      if ("speechSynthesis" in window && window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        phase("playing");
        return;
      }
      void runRef.current(indexRef.current);
      return;
    }
    if (statusRef.current === "waiting") {
      next();
      return;
    }
    if (statusRef.current === "finished") {
      restart();
      return;
    }
    if (statusRef.current === "gap") {
      clearGap();
      void runRef.current(indexRef.current + 1);
      return;
    }
    if (indexRef.current >= 0) repeat();
    else start();
  };

  const toggleMute = () => {
    mutedRef.current = !mutedRef.current;
    setMuted(mutedRef.current);
    if (statusRef.current === "playing" || statusRef.current === "paused") {
      void runRef.current(indexRef.current);
    }
  };

  const toggleConfirm = () => {
    confirmRef.current = !confirmRef.current;
    setConfirmEach(confirmRef.current);
  };

  const handleVoice = (raw: string) => {
    const cmd = raw.toLowerCase().replace(/[.,!?۔]/g, " ").trim();
    setHint(raw);
    if (/(agla|next|اگلا|آگے)/.test(cmd)) { next(); return; }
    if (/(pichla|previous|پچھلا|پیچھے)/.test(cmd)) { prev(); return; }
    if (/(dobara|repeat|دوبارہ)/.test(cmd)) { repeat(); return; }
    if (/(pause|ruk|رکو|وقفہ)/.test(cmd)) { if (statusRef.current === "playing") togglePause(); return; }
    if (/(resume|chalao|chalo|جاری)/.test(cmd)) { if (statusRef.current === "paused") togglePause(); return; }
    if (/(shuru|start|شروع)/.test(cmd)) { start(); return; }
    if (/(band|stop|بند)/.test(cmd)) { if (statusRef.current === "playing" || statusRef.current === "paused") togglePause(); return; }
    setHint("کمانڈ سمجھ نہیں آئی۔ «اگلا»، «دوبارہ»، «رکو» کہیں۔");
  };

  const startMic = () => {
    const nativeVoice = typeof window !== "undefined" ? (window as any).__nativeVoice : null;
    if (listening) {
      try { recRef.current?.stop(); } catch { /* noop */ }
      try { nativeVoice?.stop?.(); } catch { /* noop */ }
      setListening(false);
      return;
    }
    if (nativeVoice) {
      setListening(true);
      setHint("بولیں: اگلا، دوبارہ، رکو…");
      nativeVoice
        .start("ur-PK")
        .then((text: string) => {
          setListening(false);
          if (text) handleVoice(text);
        })
        .catch((err: any) => {
          setListening(false);
          const code = String(err?.code || err?.message || "");
          if (/denied|permission/i.test(code)) setHint("مائیک کی اجازت دیں، پھر دوبارہ کوشش کریں۔");
          else if (!/cancelled/i.test(code)) setHint("آواز سمجھ نہیں آئی۔ دوبارہ کوشش کریں۔");
        });
      return;
    }
    const SR = (window as any).__nativeSpeechOnly
      ? null
      : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setMicOk(false); setHint("اس براؤزر میں مائیک کی سہولت نہیں ہے۔"); return; }
    try {
      const rec: Recognition = new SR();
      rec.lang = "ur-PK";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.continuous = false;
      rec.onresult = (e: any) => {
        const text = e?.results?.[0]?.[0]?.transcript || "";
        if (text) handleVoice(text);
      };
      rec.onerror = (e: any) => {
        if (e?.error === "not-allowed") setHint("مائیک کی اجازت دیں، پھر دوبارہ کوشش کریں۔");
        setListening(false);
      };
      rec.onend = () => setListening(false);
      rec.start();
      recRef.current = rec;
      setListening(true);
      setHint("بولیں: اگلا، دوبارہ، رکو…");
    } catch {
      setListening(false);
      setHint("مائیک شروع نہیں ہو سکا۔");
    }
  };

  // A lesson is one screen. The page behind it must not scroll.
  useEffect(() => {
    warmUpVoices();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      tokenRef.current += 1;
      clearGap();
      stopMedia();
      try { recRef.current?.stop(); } catch { /* noop */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); next(); }
      if (e.key === "ArrowRight") { e.preventDefault(); prev(); }
      if (e.key === " ") { e.preventDefault(); togglePause(); }
      if (e.key === "r" || e.key === "R") repeat();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps.length]);

  if (!steps.length) {
    return (
      <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-3 bg-bg px-6 text-center">
        <p className="text-lg text-gold">اس نماز کے مراحل دستیاب نہیں</p>
        <Link href={backHref} className="btn-outline">واپس جائیں</Link>
      </div>
    );
  }

  const statusText =
    // With the sound off nothing is spoken, so do not say that the teacher is
    // speaking. The lesson still moves on by itself.
    status === "playing" ? (muted ? "آواز بند · خود بخود چل رہا ہے" : "مدرس بول رہے ہیں…") :
    status === "paused" ? "روکا گیا" :
    status === "gap" ? "اگلا عمل…" :
    status === "waiting" ? "آپ کی باری" :
    status === "finished" ? "مکمل" : "شروع کریں";

  return (
    <div
      dir="rtl"
      data-lesson-step={index + 1}
      data-lesson-status={status}
      data-lesson-title={step?.titleUr || ""}
      data-lesson-text={step?.textUr || ""}
      data-lesson-image={step?.media?.url || ""}
      data-lesson-word={word}
      className="fixed inset-0 z-[70] flex h-dvh w-full flex-col overflow-hidden bg-bg text-ink"
    >
      {/* Top bar and progress */}
      <header className="relative z-30 flex h-14 flex-none items-center gap-1.5 border-b border-line/70 bg-surface/90 px-2 backdrop-blur sm:px-3">
        <Link
          href={backHref}
          aria-label="بند کریں"
          className="flex h-10 w-10 flex-none items-center justify-center rounded-full border border-line bg-bg/50 text-muted hover:text-ink"
        >
          <X className="h-5 w-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate font-nastaliq text-lg leading-8 text-gold">{prayerName}</span>
            <span className="chip chip-gold hidden sm:inline-flex">{fiqhLabel}</span>
          </div>
          <div className="flex items-center gap-2 text-[0.62rem] leading-4 text-muted">
            <span className="font-inter" dir="ltr">{Math.max(1, index + 1)} / {steps.length}</span>
            {step && <span className="truncate">{step.tag}</span>}
          </div>
        </div>
        <button
          type="button"
          onClick={toggleConfirm}
          aria-pressed={confirmEach}
          aria-label="ہر عمل کے بعد تصدیق"
          title="ہر عمل کے بعد رکیں"
          className={`flex h-10 w-10 flex-none items-center justify-center rounded-full border ${confirmEach ? "border-gold/60 bg-gold/15 text-gold" : "border-line bg-bg/40 text-muted"}`}
        >
          <UserCheck className="h-[18px] w-[18px]" />
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-pressed={muted}
          aria-label={muted ? "آواز کھولیں" : "آواز بند کریں"}
          className="flex h-10 w-10 flex-none items-center justify-center rounded-full border border-line bg-bg/40 text-muted"
        >
          {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
        </button>
        {micOk && (
          <button
            type="button"
            onClick={startMic}
            aria-pressed={listening}
            aria-label="مائیک"
            className={`relative flex h-10 w-10 flex-none items-center justify-center rounded-full border ${listening ? "border-rose-400/70 bg-rose-500/20 text-rose-200" : "border-line bg-bg/40 text-muted"}`}
          >
            {listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/25" />}
            {listening ? <MicOff className="relative h-[18px] w-[18px]" /> : <Mic className="relative h-[18px] w-[18px]" />}
          </button>
        )}
      </header>
      <div className="relative z-30 h-1 flex-none bg-bg/70">
        <span
          className="block h-full bg-gradient-to-l from-[#d9b87a] to-[#f5e1bc] transition-all duration-500"
          style={{ width: `${Math.max(2, progress * 100)}%` }}
        />
      </div>

      {/* One action: picture and words together */}
      <main className="relative z-10 flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative h-[34dvh] w-full flex-none overflow-hidden bg-photo lg:h-auto lg:min-h-0 lg:flex-1">
          {step?.media?.url ? (
            <img
              key={`${step.id}-${step.media.url}`}
              src={step.media.url}
              alt={step.media.altUr || step.titleUr}
              className="lesson-img h-full w-full"
              style={imageDisplayStyle(step.media)}
              draggable={false}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted">تصویر دستیاب نہیں</div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f1535]/70 via-transparent to-[#0f1535]/20" />
          <div className="absolute inset-x-3 bottom-2 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full border border-gold/40 bg-bg/70 px-2.5 py-1 text-[0.7rem] text-gold backdrop-blur">
              {step?.titleUr}
            </span>
            {step && (step.repetitions ?? 1) > 1 && (
              <span className="rounded-full border border-line bg-bg/70 px-2 py-1 text-[0.65rem] text-muted backdrop-blur">
                ×{step.repetitions}
              </span>
            )}
          </div>
        </div>

        <section className="relative flex min-h-0 flex-1 flex-col border-t border-line/70 bg-bg/60 lg:w-[46%] lg:flex-none lg:border-s lg:border-t-0">
          <div className="flex-none px-4 pt-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="eyebrow text-gold/80">نیا عمل</span>
              <span className={`text-[0.65rem] ${listening ? "text-rose-200" : "text-muted"}`}>
                {listening ? "سن رہے ہیں…" : statusText}
              </span>
            </div>
            <h1 className="font-nastaliq text-[1.35rem] leading-9 text-gold">{step?.titleUr}</h1>
            <p className="line-clamp-2 text-[0.76rem] leading-6 text-ink/85">{step?.textUr}</p>
          </div>

          <div className="min-h-0 flex-1 px-4 pt-2">
            {words.length > 0 ? (
              <div className="lesson-textbox h-full overflow-y-auto overscroll-contain rounded-2xl border border-gold/25 bg-[#232c66]/45 px-3 py-2.5">
                <p className="arabic lesson-arabic" aria-live="polite">
                  {words.map((w, i) => (
                    <span
                      key={`${step?.id}-${i}`}
                      className={i === word ? "lesson-word is-on" : i < word ? "lesson-word is-done" : "lesson-word"}
                    >
                      {w}{" "}
                    </span>
                  ))}
                </p>
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line/80 bg-surface/40 px-4 text-center">
                <span className="icon-tile"><Volume2 className="h-5 w-5" /></span>
                <p className="text-sm leading-7 text-muted">یہ عمل آواز اور تصویر سے سمجھایا جا رہا ہے۔</p>
              </div>
            )}
          </div>

          <div className="flex-none px-4 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2">
            {hint && (
              <p className={`mb-1 truncate text-center text-[0.65rem] ${listening ? "text-rose-200" : "text-muted"}`}>{hint}</p>
            )}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={prev}
                disabled={index <= 0}
                aria-label="پچھلا"
                className="flex h-11 w-10 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={togglePause}
                aria-label={status === "playing" ? "روکیں" : "چلائیں"}
                className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[0.95rem] font-bold ${
                  status === "playing" || status === "paused" ? "border border-gold/50 bg-gold/15 text-gold" : "btn-gold"
                }`}
              >
                {status === "playing" ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {status === "playing" ? "روکیں" : status === "paused" ? "جاری رکھیں" : status === "waiting" ? "آگے بڑھیں" : status === "gap" ? "اگلا" : status === "finished" ? "دوبارہ" : "چلائیں"}
              </button>
              <button
                type="button"
                onClick={next}
                disabled={index >= steps.length - 1}
                aria-label="اگلا"
                className="flex h-11 w-10 flex-none items-center justify-center rounded-full border border-line bg-surface text-ink disabled:opacity-30"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={repeat}
                aria-label="دوبارہ سنیں"
                className="flex h-11 w-10 flex-none items-center justify-center rounded-full border border-line bg-surface text-gold"
              >
                <Repeat className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Start screen: the first tap unlocks voice playback */}
      {index < 0 && (
        <div className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-4 overflow-hidden bg-bg/80 px-6 text-center backdrop-blur-md">
          {steps[0]?.media?.url && (
            <img src={steps[0].media.url} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-bg/70 via-bg/60 to-bg" />
          <div className="relative flex flex-col items-center gap-3">
            <span className="icon-tile h-14 w-14"><Play className="h-6 w-6" /></span>
            <p className="eyebrow">پوری نماز · ایک اسکرین</p>
            <h1 className="font-nastaliq text-3xl leading-[1.8] text-gold">{prayerName}</h1>
            <p className="text-sm leading-7 text-muted">
              {steps.length} مراحل · {fiqhLabel} · مرد مدرس کی آواز
            </p>
            <p className="max-w-xs text-xs leading-6 text-ink/70">
              تصویر، عربی کلمات اور اردو ترجمہ خود بخود ساتھ بدلیں گے۔ آپ صرف دیکھیں اور دہرائیں۔
            </p>
            <button type="button" onClick={start} className="btn-gold mt-2 min-w-56 text-base">
              <Play className="h-5 w-5" />
              آواز کے ساتھ شروع کریں
            </button>
            <Link href={backHref} className="text-xs text-muted underline-offset-4 hover:text-gold hover:underline">
              بعد میں سیکھیں
            </Link>
          </div>
        </div>
      )}

      {/* The learner confirms at a unit change, or after every action if asked */}
      {status === "waiting" && (
        <div className="absolute inset-x-0 bottom-0 z-40 border-t border-gold/30 bg-card/95 px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg">
          <p className="text-center text-xs leading-6 text-gold">
            {step?.blockKey === "unit" ? "اگلی رکعات کے لیے تیار ہیں؟" : "آپ نے یہ عمل دہرایا؟"}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={next} className="btn-gold flex-1">
              <ChevronLeft className="h-4 w-4" /> آگے بڑھیں
            </button>
            <button type="button" onClick={repeat} className="btn-outline flex-1">
              <Repeat className="h-4 w-4" /> دوبارہ سنیں
            </button>
          </div>
        </div>
      )}

      {status === "finished" && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-bg/90 px-6 text-center backdrop-blur-md">
          <CheckCircle2 className="h-14 w-14 text-gold" />
          <p className="eyebrow">سبق مکمل</p>
          <h2 className="font-nastaliq text-2xl leading-10 text-gold">{prayerName} مکمل ہو گئی</h2>
          <p className="max-w-xs text-xs leading-6 text-muted">
            تمام {steps.length} مراحل مکمل ہوئے۔ اب آپ اپنے طور پر پڑھ کر یاد کریں۔
          </p>
          <div className="mt-2 flex w-full max-w-xs gap-2">
            <button type="button" onClick={restart} className="btn-gold flex-1 text-sm">
              <RotateCcw className="h-4 w-4" /> دوبارہ شروع
            </button>
            <Link href={backHref} className="btn-outline flex-1 text-sm">بند کریں</Link>
          </div>
        </div>
      )}
    </div>
  );
}
