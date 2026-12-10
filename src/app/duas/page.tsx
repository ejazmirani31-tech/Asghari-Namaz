"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang, pick } from "@/contexts/LanguageContext";
import { Play, Square, RotateCcw, Heart } from "lucide-react";

export default function DuasPage() {
  const { lang, t } = useLang();
  const [duas, setDuas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    fetch("/api/duas")
      .then((r) => { if (!r.ok) throw new Error("Failed"); return r.json(); })
      .then(setDuas)
      .catch(() => setError("Could not load duas"))
      .finally(() => setLoading(false));
  }, []);

  const stopAudio = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlayingId(null);
  };

  const playDua = (d: any) => {
    stopAudio();
    if (d.audioUrl) {
      if (!audioRef.current) audioRef.current = new Audio(d.audioUrl);
      else audioRef.current.src = d.audioUrl;
      audioRef.current.play();
      setPlayingId(d.id);
      audioRef.current.onended = () => setPlayingId(null);
    } else {
      const text = `${d.arabic || ""}. ${pick(d, "body", lang)}`;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "en" ? "en-US" : "ur-PK";
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
        setPlayingId(d.id);
        u.onend = () => setPlayingId(null);
      }
    }
  };

  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page animate-fade space-y-3">
        <div className="flex items-end justify-between gap-3 pt-1">
          <div>
            <span className="eyebrow">Duas</span>
            <h1 className="page-title">{t("duas")}</h1>
          </div>
          {!loading && duas.length > 0 && <span className="chip"><span className="font-inter">{duas.length}</span> دعائیں</span>}
        </div>

        {loading && [0, 1, 2].map((i) => <div key={i} className="skeleton h-40 w-full" />)}

        {error && (
          <div className="card border-rose-400/40 p-4 text-center text-sm text-rose-300">{error}</div>
        )}

        {!loading && !error && duas.length === 0 && (
          <div className="card card-lit p-8 text-center">
            <span className="icon-tile mx-auto mb-3"><Heart className="h-5 w-5" /></span>
            <p className="text-lg text-gold">جلد آ رہا ہے</p>
          </div>
        )}

        {duas.map((d, i) => (
          <article key={d.id} className="card p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="font-nastaliq text-lg leading-9 text-ink">{pick(d, "title", lang)}</h2>
              <span className="chip font-inter">{String(i + 1).padStart(2, "0")}</span>
            </div>
            {d.arabic && <p className="arabic arabic-box mb-2">{d.arabic}</p>}
            {d.translit && <p className="mb-2 font-inter text-xs leading-6 text-muted" dir="ltr">{d.translit}</p>}
            <p className="text-sm leading-8 text-ink/95">{pick(d, "body", lang)}</p>
            <div className="mt-3 flex gap-2">
              <button onClick={() => playDua(d)} className={`flex-1 text-sm ${playingId === d.id ? "btn-outline text-gold" : "btn-gold"}`}>
                <Play className="h-4 w-4" /> {t("play")}
              </button>
              <button onClick={() => { stopAudio(); playDua(d); }} aria-label={t("repeatAudio")} className="btn-outline px-3">
                <RotateCcw className="h-4 w-4" />
              </button>
              <button onClick={stopAudio} aria-label={t("stop")} className="btn-outline px-3">
                <Square className="h-4 w-4" />
              </button>
            </div>
          </article>
        ))}
      </main>
      <BottomNav />
    </div>
  );
}
