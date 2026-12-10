"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang, pick } from "@/contexts/LanguageContext";
import { Play, Square, RotateCcw } from "lucide-react";

export default function AzkarPage() {
  const { lang, t } = useLang();
  const [azkar, setAzkar] = useState<any[]>([]);
  const [tasbeeh, setTasbeeh] = useState<any[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/azkar").then((r) => { if (!r.ok) throw new Error("azkar"); return r.json(); }),
      fetch("/api/tasbeeh").then((r) => { if (!r.ok) throw new Error("tasbeeh"); return r.json(); }),
    ])
      .then(([a, tb]) => { setAzkar(a); setTasbeeh(tb); })
      .catch(() => setError("Could not load azkar"))
      .finally(() => setLoading(false));
  }, []);

  const stopAudio = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlayingId(null);
  };

  const playAzkar = (a: any) => {
    stopAudio();
    if (a.audioUrl) {
      if (!audioRef.current) audioRef.current = new Audio(a.audioUrl);
      else audioRef.current.src = a.audioUrl;
      audioRef.current.play();
      setPlayingId(a.id);
      audioRef.current.onended = () => setPlayingId(null);
    } else {
      const text = `${a.arabic || ""}. ${pick(a, "body", lang)}`;
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang === "en" ? "en-US" : "ur-PK";
        u.rate = 0.9;
        window.speechSynthesis.speak(u);
        setPlayingId(a.id);
        u.onend = () => setPlayingId(null);
      }
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-[#E8C98F]">{t("azkar")}</h2>
        {loading && <div className="text-center text-[#A8B0D0]">Loading...</div>}
        {error && <div className="text-center text-rose-400">{error}</div>}
        {azkar.map((a) => (
          <div key={a.id} className="card p-4">
            <h3 className="font-bold text-[#F4EFE6] mb-2">{pick(a, "title", lang)}</h3>
            {a.arabic && <p className="arabic mb-2">{a.arabic}</p>}
            <p className="text-[#F4EFE6]">{pick(a, "body", lang)}</p>
            <div className="text-sm text-[#E8C98F] mt-1">{t("count")}: {a.count}</div>
            <div className="flex gap-2 mt-3">
              <button onClick={() => playAzkar(a)} className="btn-outline flex items-center gap-1 text-sm">
                <Play className="w-4 h-4" /> {t("play")}
              </button>
              <button onClick={() => { stopAudio(); playAzkar(a); }} className="btn-gold flex items-center gap-1 text-sm">
                <RotateCcw className="w-4 h-4" /> {t("repeatAudio")}
              </button>
              <button onClick={stopAudio} className="btn-outline flex items-center gap-1 text-sm">
                <Square className="w-4 h-4" /> {t("stop")}
              </button>
            </div>
          </div>
        ))}
        <h2 className="text-xl font-bold text-[#E8C98F] mt-6">{t("tasbeeh")}</h2>
        {tasbeeh.map((tb) => {
          const c = counts[tb.id] || 0;
          return (
            <div key={tb.id} className="card p-4 flex items-center justify-between">
              <div>
                <div className="font-bold text-[#F4EFE6]">{pick(tb, "name", lang)}</div>
                <div className="arabic text-base">{tb.arabic}</div>
                <div className="text-sm text-[#A8B0D0]">{c} / {tb.target}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => setCounts((p) => ({ ...p, [tb.id]: c + 1 }))} className="btn-primary">+</button>
                <button onClick={() => setCounts((p) => ({ ...p, [tb.id]: 0 }))} className="btn-outline">{t("reset")}</button>
              </div>
            </div>
          );
        })}
      </main>
      <BottomNav />
    </div>
  );
}