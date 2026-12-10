"use client";
import { useEffect, useRef, useState } from "react";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import { useLang, pick } from "@/contexts/LanguageContext";
import { Play, Square, RotateCcw } from "lucide-react";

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
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-3xl mx-auto px-4 py-6 animate-fade space-y-4">
        <h2 className="text-xl font-bold text-[#E8C98F]">{t("duas")}</h2>
        {loading && <div className="text-center text-[#A8B0D0]">Loading...</div>}
        {error && <div className="text-center text-rose-400">{error}</div>}
        {duas.map((d) => (
          <div key={d.id} className="card p-4">
            <h3 className="font-bold text-[#F4EFE6] mb-2">{pick(d, "title", lang)}</h3>
            {d.arabic && <p className="arabic mb-2">{d.arabic}</p>}
            {d.translit && <p className="text-sm text-[#A8B0D0] mb-2">{d.translit}</p>}
            <p className="text-[#F4EFE6]">{pick(d, "body", lang)}</p>
            <div className="flex gap-2 mt-3">
              <button onClick={() => playDua(d)} className="btn-outline flex items-center gap-1 text-sm">
                <Play className="w-4 h-4" /> {t("play")}
              </button>
              <button onClick={() => { stopAudio(); playDua(d); }} className="btn-gold flex items-center gap-1 text-sm">
                <RotateCcw className="w-4 h-4" /> {t("repeatAudio")}
              </button>
              <button onClick={stopAudio} className="btn-outline flex items-center gap-1 text-sm">
                <Square className="w-4 h-4" /> {t("stop")}
              </button>
            </div>
          </div>
        ))}
      </main>
      <BottomNav />
    </div>
  );
}