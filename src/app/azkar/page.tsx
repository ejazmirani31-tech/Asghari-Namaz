"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang, pick } from "@/contexts/LanguageContext";
import { Play, Square, RotateCcw, Sparkles, Plus } from "lucide-react";
import { maleUtterance, warmUpVoices } from "@/lib/tts";

export default function AzkarPage() {
  const { lang, t } = useLang();
  const [azkar, setAzkar] = useState<any[]>([]);
  const [tasbeeh, setTasbeeh] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [voice, setVoice] = useState<"ur" | "ar" | "both" | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    warmUpVoices();
    Promise.all([
      fetch("/api/azkar").then((r) => { if (!r.ok) throw new Error("azkar"); return r.json(); }),
      fetch("/api/tasbeeh").then((r) => { if (!r.ok) throw new Error("tasbeeh"); return r.json(); }),
    ])
      .then(([a, tb]) => { setAzkar(a); setTasbeeh(tb); })
      .catch(() => setError("Could not load azkar"))
      .finally(() => setLoading(false));
  }, []);

  // Leaving the page stops the audio.
  useEffect(() => {
    return () => {
      seq.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  // Tasbeeh plays its own saved male recording, or the device voice if none.
  const playTasbeeh = (tb: any) => {
    stopAudio();
    const my = seq.current;
    setPlayingId(tb.id);
    setVoice("ar");
    const finish = () => {
      if (seq.current !== my) return;
      setPlayingId(null);
      setVoice(null);
    };
    if (typeof window === "undefined") { finish(); return; }
    const src = tb.audioUrlAr || tb.audioUrl;
    if (src) {
      const audio = audioRef.current ?? (audioRef.current = new Audio());
      audio.onended = finish;
      audio.onerror = finish;
      audio.src = src;
      audio.currentTime = 0;
      audio.play().catch(finish);
      return;
    }
    if (!tb.arabic || !("speechSynthesis" in window)) { finish(); return; }
    const u = maleUtterance(tb.arabic, "ar-SA", 0.85);
    u.onend = finish;
    u.onerror = finish;
    window.speechSynthesis.speak(u);
  };

  const stopAudio = () => {
    seq.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlayingId(null);
    setVoice(null);
  };

  const playAzkar = (a: any, v: "ur" | "ar" | "both" = "ur") => {
    stopAudio();
    const my = seq.current;
    setVoice(v);
    setPlayingId(a.id);
    const finish = () => {
      if (seq.current !== my) return;
      setPlayingId(null);
      setVoice(null);
    };
    if (typeof window === "undefined") { finish(); return; }
    const urduText = `${pick(a, "title", lang)}. ${pick(a, "body", lang)}`;
    const arabicText = a.arabic || "";
    const file = (src: string, next?: () => void) => {
      const audio = audioRef.current ?? (audioRef.current = new Audio());
      audio.onended = () => { if (seq.current !== my) return; next ? next() : finish(); };
      audio.onerror = finish;
      audio.src = src;
      audio.currentTime = 0;
      audio.play().catch(finish);
    };
    const say = (text: string, code: string, rate: number, next?: () => void) => {
      if (!("speechSynthesis" in window) || !text.trim()) { next ? next() : finish(); return; }
      const u = maleUtterance(text, code, rate);
      u.onend = () => { if (seq.current !== my) return; next ? next() : finish(); };
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    };
    const speakUrdu = () => (a.audioUrl ? file(a.audioUrl) : say(urduText, lang === "en" ? "en-US" : "ur-PK", 0.9));
    const speakArabic = (next?: () => void) => (a.audioUrlAr ? file(a.audioUrlAr, next) : say(arabicText, "ar-SA", 0.85, next));

    if (v === "ar") speakArabic();
    else if (v === "both") speakArabic(speakUrdu);
    else speakUrdu();
  };

  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page animate-fade space-y-3">
        <div className="pt-1">
          <span className="eyebrow">Azkar</span>
          <h1 className="page-title">{t("azkar")}</h1>
        </div>

        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-36 w-full" />)}
        {error && <div className="card border-rose-400/40 p-4 text-center text-sm text-rose-300">{error}</div>}

        {azkar.map((a, i) => (
          <article key={a.id} className="card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-nastaliq text-lg leading-9 text-ink">{pick(a, "title", lang)}</h2>
              <span className="chip">{t("count")} <span className="font-inter">{a.count}</span></span>
            </div>
            {a.arabic && <p className="arabic arabic-box mb-2">{a.arabic}</p>}
            <p className="text-sm leading-8 text-ink/95">{pick(a, "body", lang)}</p>
            <div className="mt-3 seg mb-2">
              <button
                type="button"
                className="seg-btn"
                data-active={playingId === a.id && voice === "ur"}
                onClick={() => playAzkar(a, "ur")}
              >
                {t("voiceUr")}
              </button>
              <button
                type="button"
                className="seg-btn"
                data-active={playingId === a.id && voice === "ar"}
                onClick={() => playAzkar(a, "ar")}
                disabled={!a.arabic}
              >
                {t("voiceAr")}
              </button>
              <button
                type="button"
                className="seg-btn"
                data-active={playingId === a.id && voice === "both"}
                onClick={() => playAzkar(a, "both")}
                disabled={!a.arabic}
              >
                {t("voiceBoth")}
              </button>
            </div>
            <div className="mt-1 flex gap-2">
              <button onClick={() => playAzkar(a, voice ?? "ur")} className={`flex-1 text-sm ${playingId === a.id ? "btn-outline text-gold" : "btn-gold"}`}>
                <Play className="h-4 w-4" /> {t("play")}
              </button>
              <button onClick={() => { stopAudio(); playAzkar(a, voice ?? "ur"); }} aria-label={t("repeatAudio")} className="btn-outline px-3">
                <RotateCcw className="h-4 w-4" />
              </button>
              <button onClick={stopAudio} aria-label={t("stop")} className="btn-outline px-3">
                <Square className="h-4 w-4" />
              </button>
            </div>
            <span className="sr-only">{i + 1}</span>
          </article>
        ))}

        <div className="flex items-center gap-2 px-1 pt-3">
          <Sparkles className="h-4 w-4 text-gold" />
          <h2 className="text-base font-bold text-gold">{t("tasbeeh")}</h2>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-line" />
        </div>

        {tasbeeh.map((tb) => {
          const c = counts[tb.id] || 0;
          const pct = Math.min(100, tb.target ? (c / tb.target) * 100 : 0);
          return (
            <article key={tb.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-nastaliq text-lg leading-9 text-ink">{pick(tb, "name", lang)}</div>
                  {tb.arabic && <div className="arabic text-lg">{tb.arabic}</div>}
                  <div className="mt-1 font-inter text-xs text-muted">{c} / {tb.target}</div>
                </div>
                <div className="flex flex-none items-center gap-2">
                  <button
                    onClick={() => playTasbeeh(tb)}
                    aria-label={`${pick(tb, "name", lang)} - ${t("play")}`}
                    className={`flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
                      playingId === tb.id ? "border-gold bg-gold/15 text-gold" : "border-line bg-surface text-ink hover:border-gold/50"
                    }`}
                  >
                    {playingId === tb.id ? <Square className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                  </button>
                  <button
                    onClick={() => setCounts((p) => ({ ...p, [tb.id]: c + 1 }))}
                    aria-label={`${pick(tb, "name", lang)} +1`}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-gold text-[#1A1206] shadow-[0_12px_26px_-16px_rgba(232,201,143,0.9)] transition-transform active:scale-95"
                  >
                    <Plus className="h-6 w-6" />
                  </button>
                  <button onClick={() => setCounts((p) => ({ ...p, [tb.id]: 0 }))} className="btn-outline px-3 text-xs">
                    {t("reset")}
                  </button>
                </div>
              </div>
              <div className="progress mt-3">
                <span style={{ width: `${pct}%` }} />
              </div>
            </article>
          );
        })}
      </main>
      <BottomNav />
    </div>
  );
}
