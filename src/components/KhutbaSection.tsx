"use client";
import { useEffect, useRef, useState } from "react";
import { useLang, type Lang } from "@/contexts/LanguageContext";
import { maleUtterance, warmUpVoices } from "@/lib/tts";
import { BookOpen, ImageIcon, Play, Square } from "lucide-react";

export type Khutba = {
  id: string;
  slug: string;
  order: number;
  titleUr: string;
  titleEn: string;
  titleSk: string;
  arabic: string;
  textUr: string;
  textEn: string;
  textSk: string;
  sourceRef: string;
  audioUrl: string;
  audioUrlUr: string;
  audioUrlSk: string;
  imageUrl: string;
  published: boolean;
};

type AudioKind = "ar" | "ur" | "sk";

const AUDIO_LABELS: Record<AudioKind, string> = {
  ar: "عربی آواز",
  ur: "اردو آواز",
  sk: "سرائیکی آواز",
};

function titleOf(k: Khutba, lang: Lang) {
  if (lang === "en") return k.titleEn || k.titleUr;
  if (lang === "sk") return k.titleSk || k.titleUr;
  return k.titleUr;
}

function translationOf(k: Khutba, lang: "ur" | "sk" | "en") {
  if (lang === "en") return k.textEn || k.textUr;
  if (lang === "sk") return k.textSk || k.textUr;
  return k.textUr;
}

function audioOf(k: Khutba, kind: AudioKind) {
  if (kind === "ar") return k.audioUrl;
  if (kind === "sk") return k.audioUrlSk;
  return k.audioUrlUr;
}

function speechOf(k: Khutba, kind: AudioKind) {
  if (kind === "ar") return k.arabic;
  if (kind === "sk") return k.textSk || k.textUr;
  return k.textUr;
}

// Shows the Arabic text, the Urdu and Saraiki translations, and one recorded
// male voice for each language. When an admin has uploaded no file for a
// language, the browser reads the text with a male voice, so every khutbah
// still has audio.
export default function KhutbaSection({ khutbas }: { khutbas: Khutba[] }) {
  const { lang } = useLang();
  const [tr, setTr] = useState<"ur" | "sk" | "en">(lang);
  const [playing, setPlaying] = useState("");
  const [unsupported, setUnsupported] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tokenRef = useRef(0);

  useEffect(() => warmUpVoices(), []);

  useEffect(() => {
    setTr(lang);
  }, [lang]);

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

  const stop = () => {
    tokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setPlaying("");
  };

  const play = (k: Khutba, kind: AudioKind) => {
    const key = `${k.id}:${kind}`;
    setUnsupported("");
    if (playing === key) {
      stop();
      return;
    }
    stop();
    const token = tokenRef.current;
    setPlaying(key);

    const src = audioOf(k, kind);
    if (src) {
      const audio = audioRef.current ?? (audioRef.current = new Audio());
      audio.src = src;
      audio.currentTime = 0;
      audio.onended = () => setPlaying((p) => (p === key ? "" : p));
      audio.onerror = () => {
        setPlaying((p) => (p === key ? "" : p));
        setUnsupported("آڈیو فائل نہیں کھل سکی۔ ایڈمن سے نئی فائل اپلوڈ کریں۔");
      };
      audio.play().catch(() => {
        setPlaying((p) => (p === key ? "" : p));
        setUnsupported("آڈیو نہیں چل سکی۔ دوبارہ کوشش کریں۔");
      });
      return;
    }

    // No recorded file: use a male browser voice on the same text.
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setPlaying("");
      setUnsupported("اس آلے پر آواز دستیاب نہیں۔");
      return;
    }
    const text = speechOf(k, kind);
    if (!text.trim()) {
      setPlaying("");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = maleUtterance(text, kind === "ar" ? "ar-SA" : "ur-PK", 0.85);
    utterance.onend = () => {
      if (tokenRef.current === token) setPlaying("");
    };
    utterance.onerror = () => {
      if (tokenRef.current === token) setPlaying("");
    };
    window.speechSynthesis.speak(utterance);
  };

  if (!khutbas.length) return null;

  return (
    <div className="space-y-4">
      {khutbas.map((k, index) => {
        const heading = titleOf(k, lang);
        return (
          <div key={k.id} className="space-y-3">
            <section className="card card-lit overflow-hidden">
              {k.imageUrl && (
                <div className="relative aspect-[16/9] w-full bg-photo">
                  <img src={k.imageUrl} alt={heading} loading="lazy" className="h-full w-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0F1535] via-transparent to-transparent" />
                  <span className="absolute start-3 top-3 chip chip-gold backdrop-blur">
                    <ImageIcon className="h-3.5 w-3.5" /> خطبہ
                  </span>
                </div>
              )}

              <div className="p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <h2 className="font-nastaliq text-xl leading-9 text-gold">{heading}</h2>
                  <span className="chip font-inter" dir="ltr">
                    {index + 1} / {khutbas.length}
                  </span>
                </div>

                {k.arabic && (
                  <div className="arabic-box mb-3 space-y-3">
                    {k.arabic.split("\n\n").map((para, i) => (
                      <p key={i} className="arabic">
                        {para}
                      </p>
                    ))}
                  </div>
                )}

                {/* Voice: Arabic, Urdu and Saraiki */}
                <div className="mb-3 grid grid-cols-3 gap-2">
                  {(Object.keys(AUDIO_LABELS) as AudioKind[]).map((kind) => {
                    const key = `${k.id}:${kind}`;
                    const active = playing === key;
                    return (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => play(k, kind)}
                        className={`text-xs ${active ? "btn-gold px-2" : "btn-outline px-2"}`}
                      >
                        {active ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                        {AUDIO_LABELS[kind]}
                      </button>
                    );
                  })}
                </div>

                {unsupported && <p className="mb-2 text-xs text-[color:var(--danger)]">{unsupported}</p>}

                {/* Translation */}
                <div className="seg mb-3">
                  {(["ur", "sk", "en"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="seg-btn"
                      data-active={tr === code}
                      onClick={() => setTr(code)}
                    >
                      {code === "ur" ? "اردو" : code === "sk" ? "سرائیکی" : "English"}
                    </button>
                  ))}
                </div>
                <div className="space-y-3 text-sm leading-8 text-ink/95">
                  {translationOf(k, tr)
                    .split("\n\n")
                    .map((para, i) => (
                      <p key={i} dir={tr === "en" ? "ltr" : undefined}>
                        {para}
                      </p>
                    ))}
                </div>

                {k.sourceRef && (
                  <p className="mt-3 flex items-start gap-2 border-t border-line/70 pt-3 text-[0.7rem] leading-6 text-muted">
                    <BookOpen className="mt-1 h-3.5 w-3.5 flex-none text-gold" />
                    <span>{k.sourceRef}</span>
                  </p>
                )}
              </div>
            </section>

            {/* The imam sits here between the two khutbas. */}
            {index === 0 && khutbas.length > 1 && (
              <div className="card flex items-center gap-3 p-4">
                <span className="icon-tile">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-ink">دونوں خطبوں کے درمیان بیٹھنا</p>
                  <p className="text-xs leading-6 text-muted">
                    امام پہلے خطبے کے بعد مختصر بیٹھتا ہے، پھر دوسرے خطبے کے لیے کھڑا ہوتا ہے۔ اس وقفے میں خاموش رہیں۔
                  </p>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
