"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/contexts/LanguageContext";
import { Mic, MicOff, X } from "lucide-react";
import { maleUtterance, warmUpVoices } from "@/lib/tts";

type NativeVoiceApi = { start: (lang: string) => Promise<string>; stop: () => void };
function getNativeVoice(): NativeVoiceApi | null {
  return typeof window !== "undefined" ? ((window as any).__nativeVoice as NativeVoiceApi | null) ?? null : null;
}
function getBrowserSpeech(): any {
  if (typeof window === "undefined" || (window as any).__nativeSpeechOnly) return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

export default function VoiceAssistant() {
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const [transcript, setTranscript] = useState("");
  const [permError, setPermError] = useState("");
  const [open, setOpen] = useState(false);
  const recRef = useRef<any>(null);

  useEffect(() => {
    if (!getNativeVoice() && !getBrowserSpeech()) setSupported(false);
    warmUpVoices();
  }, []);

  const speak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(maleUtterance(text, lang === "en" ? "en-US" : "ur-PK", 0.95));
  };

  const handleCommand = (raw: string) => {
    const cmd = raw.toLowerCase().replace(/[.,!?]/g, " ").trim();
    setTranscript(raw);
    setOpen(true);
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
    if (/(arabi|arabic|عربی)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:arabic")); speak("Arabi awaz"); return; }
    if (/(sab sunao|sab sunain|sab play|play all|سب سنیں)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:playall")); speak("Sab marhala suna rahe hain"); return; }
    if (/(play|chalao|شروع)/.test(cmd) && /(audio|awaz)/.test(cmd)) { window.dispatchEvent(new CustomEvent("voice:play")); return; }

    if (/(urdu language|set urdu|urdu karo)/.test(cmd)) { setLang("ur"); speak("Urdu zaban"); return; }
    if (/(english language|set english)/.test(cmd)) { setLang("en"); speak("English language"); return; }
    if (/(saraiki language|set saraiki)/.test(cmd)) { setLang("sk"); speak("Saraiki zaban"); return; }

    speak("Samajh nahi aya. Dobara bolein.");
  };

  const start = () => {
    // Use the native Android plugin when it is present. In the Android WebView
    // the browser speech API is not dependable.
    const nv = getNativeVoice();
    if (nv) {
      setPermError("");
      setListening(true);
      nv.start(lang === "en" ? "en-US" : "ur-PK")
        .then((text) => {
          setListening(false);
          if (text) handleCommand(text);
        })
        .catch((err: any) => {
          setListening(false);
          const code = String(err?.code || err?.message || "");
          if (/denied|permission/i.test(code)) {
            setPermError("Microphone permission denied. Enable it in app settings.");
            speak("Microphone permission needed");
          } else if (!/cancelled/i.test(code)) {
            setPermError("Voice recognition failed. Try again.");
          }
        });
      return;
    }
    const SR = getBrowserSpeech();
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
    getNativeVoice()?.stop();
    setListening(false);
  };

  if (!supported) {
    return (
      <div className="fixed bottom-24 left-4 z-40 max-w-[200px] rounded-2xl border border-line/90 bg-surface/95 px-3 py-2 text-xs text-muted backdrop-blur">
        {t("notSupported")}
      </div>
    );
  }

  return (
    <div
      className="fixed left-4 z-40 flex flex-col items-start gap-2"
      style={{ bottom: "calc(5.1rem + env(safe-area-inset-bottom))" }}
    >
      {open && (transcript || permError) && (
        <div className="relative max-w-[240px] rounded-2xl border border-line/90 bg-surface/95 px-3 py-2 text-xs shadow-2xl backdrop-blur">
          <button
            onClick={() => { setOpen(false); setTranscript(""); setPermError(""); }}
            className="absolute -left-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-card text-muted"
            aria-label={t("cancel")}
          >
            <X className="h-3 w-3" />
          </button>
          {transcript && <p className="text-ink">{transcript}</p>}
          {permError && <p className="text-rose-300">{permError}</p>}
        </div>
      )}

      {listening && (
        <div className="rounded-full border border-gold/40 bg-card/95 px-3 py-1 text-[0.7rem] text-gold backdrop-blur">
          {t("listening")}
        </div>
      )}

      <button
        onClick={listening ? stop : start}
        className="relative flex h-12 w-12 items-center justify-center rounded-full text-[#1A1206] shadow-[0_18px_40px_-18px_rgba(232,201,143,0.9)] transition-transform active:scale-95"
        style={{
          background: listening
            ? "linear-gradient(135deg,#e11d48,#be123c)"
            : "linear-gradient(135deg,#F5E1BC,#E8C98F 55%,#D9B87A)",
        }}
        aria-label={t("voice")}
        aria-pressed={listening}
      >
        {listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/30" />}
        {listening ? <MicOff className="relative h-5 w-5" /> : <Mic className="relative h-5 w-5" />}
      </button>
    </div>
  );
}
