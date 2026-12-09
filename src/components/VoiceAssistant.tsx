"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/contexts/LanguageContext";
import { Mic, MicOff } from "lucide-react";

export default function VoiceAssistant() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [transcript, setTranscript] = useState("");
  const [permError, setPermError] = useState("");
  const recRef = useRef<any>(null);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) setSupported(false);
  }, []);

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === "en" ? "en-US" : "ur-PK";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  };

  const handleCommand = (raw: string) => {
    const cmd = raw.toLowerCase().replace(/[.,!?]/g, " ").trim();
    setTranscript(raw);
    const nav = (path: string, msg: string) => { router.push(path); speak(msg); };

    if (/(home|ہوم|ghar|home par)/.test(cmd)) { nav("/", "Home par jaa rahe hain"); return; }
    if (/(wudu|wuzu|وضو)/.test(cmd)) { nav("/learn/wudu", "Wudu ka tareeqa khol rahe hain"); return; }
    if (/(fajr|fajar|فجر)/.test(cmd)) { nav("/learn/salah/fajr", "Fajr ka mukammal tareeqa"); return; }
    if (/(zuhr|zohr|ظہر)/.test(cmd)) { nav("/learn/salah/zuhr", "Zuhr ka mukammal tareeqa"); return; }
    if (/(asr|عصر)/.test(cmd)) { nav("/learn/salah/asr", "Asr ka mukammal tareeqa"); return; }
    if (/(maghrib|maghreb|مغرب)/.test(cmd)) { nav("/learn/salah/maghrib", "Maghrib ka mukammal tareeqa"); return; }
    if (/(isha|عشاء)/.test(cmd)) { nav("/learn/salah/isha", "Isha ka mukammal tareeqa"); return; }
    if (/(dua|duaein|دعائیں)/.test(cmd) && !/salah/.test(cmd)) { nav("/duas", "Daily duas"); return; }
    if (/(azkar|tasbeeh|اذکار|تسبیح)/.test(cmd)) { nav("/azkar", "Azkar aur tasbeehat"); return; }
    if (/(salah|namaz|نماز)/.test(cmd) && /(shuru|start|sikhao|seekhao|mukammal)/.test(cmd)) { nav("/learn/salah", "Salah learning"); return; }

    if (/(agla|next|forward|اگلا)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:next")); speak("Agla marhala"); return; }
    if (/(pichla|previous|back|پچھلا)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:prev")); speak("Pichla marhala"); return; }
    if (/(dobara|repeat|دوبارہ)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:repeat")); speak("Dobara suna rahe hain"); return; }
    if (/(urdu tarjuma|urdu translation|urdu sunao)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:urdu")); speak("Urdu tarjuma"); return; }
    if (/(play|chalao|شروع)/.test(cmd) && /(audio|awaz)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:play")); return; }

    if (/(urdu language|set urdu|urdu karo)/.test(cmd)) { setLang("ur"); speak("Urdu zaban"); return; }
    if (/(english language|set english)/.test(cmd)) { setLang("en"); speak("English language"); return; }
    if (/(saraiki language|set saraiki)/.test(cmd)) { setLang("sk"); speak("Saraiki zaban"); return; }

    speak("Samajh nahi aya. Dobara bolein.");
  };

  const start = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setSupported(false); return; }
    try {
      const rec = new SR();
      rec.lang = lang === "en" ? "en-US" : "ur-PK";
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        handleCommand(text);
      };
      rec.onerror = (e: any) => {
        if (e.error === "not-allowed") {
          setPermError("Microphone permission denied. Enable it in browser settings and reload.");
          speak("Microphone permission needed");
        } else {
          setPermError("");
        }
        setListening(false);
      };
      rec.onend = () => setListening(false);
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const stop = () => {
    try { recRef.current?.stop(); } catch {}
    setListening(false);
  };

  if (!supported) {
    return (
      <div className="fixed bottom-4 right-4 z-40 glass-card p-3 text-xs text-slate-500 max-w-[200px]">
        {t("notSupported")}
      </div>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2">
      {transcript && (
        <div className="glass-card px-3 py-2 text-xs max-w-[240px]">{transcript}</div>
      )}
      {permError && (
        <div className="glass-card px-3 py-2 text-xs max-w-[240px] text-rose-600">{permError}</div>
      )}
      <button
        onClick={listening ? stop : start}
        className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg text-white ${listening ? "bg-rose-500 animate-pulse" : "bg-gradient-to-br from-emerald-600 to-sky-500"}`}
        aria-label={t("voice")}
      >
        {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
      </button>
      {listening && <div className="text-xs text-emerald-600">{t("listening")}</div>}
    </div>
  );
}
