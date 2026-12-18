"use client";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronLeft, ChevronRight, ShieldCheck, Sparkles } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

export type Hadith = {
  id: string;
  order: number;
  arabic: string;
  textUr: string;
  textEn: string;
  textSk: string;
  reference: string;
  grade: string;
  approved: boolean;
  published: boolean;
};

const ROTATE_MS = 9000;

const TEXT = {
  ur: {
    title: "حدیثِ نماز",
    urdu: "اردو ترجمہ",
    saraiki: "سرائیکی ترجمہ",
    english: "English translation",
    reference: "حوالہ",
    grade: "درجہ",
    prev: "پچھلی حدیث",
    next: "اگلی حدیث",
    open: "حدیث",
  },
  en: {
    title: "Hadith of Salah",
    urdu: "Urdu translation",
    saraiki: "Saraiki translation",
    english: "English translation",
    reference: "Reference",
    grade: "Grade",
    prev: "Previous hadith",
    next: "Next hadith",
    open: "Hadith",
  },
  sk: {
    title: "نماز دی حدیث",
    urdu: "اردو ترجمہ",
    saraiki: "سرائیکی ترجمہ",
    english: "English translation",
    reference: "حوالہ",
    grade: "درجہ",
    prev: "پچھلی حدیث",
    next: "اگلی حدیث",
    open: "حدیث",
  },
} as const;

// Shows one authentic hadith at a time. It rotates every 9 seconds, and the
// reader can also swipe or use the arrow buttons and dots. The text is loaded
// from the local database, so it works offline. Only Super Admin approved and
// published hadiths are returned by /api/hadith.
export default function HadithSection() {
  const { lang } = useLang();
  const [items, setItems] = useState<Hadith[]>([]);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/hadith")
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (!alive || !Array.isArray(data)) return;
        const list = (data as Hadith[]).filter((h) => h && h.approved && h.published);
        setItems(list);
        setIndex(0);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (paused || items.length < 2) return;
    const timer = window.setTimeout(() => {
      setIndex((i) => (i + 1) % items.length);
    }, ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [index, items.length, paused]);

  const go = (delta: number) => {
    if (items.length < 2) return;
    setIndex((i) => (i + delta + items.length) % items.length);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY };
    setPaused(true);
  };
  const finishDrag = (e: React.PointerEvent<HTMLElement>) => {
    const start = drag.current;
    drag.current = null;
    setPaused(false);
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      go(dx > 0 ? -1 : 1);
    }
  };
  const cancelDrag = () => {
    drag.current = null;
    setPaused(false);
  };

  if (!items.length) return null;
  const active = items[Math.min(index, items.length - 1)];
  const t = TEXT[lang];

  const blocks: { key: string; label: string; text: string; ltr?: boolean }[] = [];
  if (lang === "en") {
    blocks.push({ key: "en", label: t.english, text: active.textEn || active.textUr, ltr: true });
  }
  if (lang === "sk") {
    blocks.push({ key: "sk", label: t.saraiki, text: active.textSk || active.textUr });
    blocks.push({ key: "ur", label: t.urdu, text: active.textUr });
  } else {
    blocks.push({ key: "ur", label: t.urdu, text: active.textUr });
    blocks.push({ key: "sk", label: t.saraiki, text: active.textSk || active.textUr });
  }

  return (
    <section
      data-hadith-section
      data-hadith-index={index}
      data-hadith-count={items.length}
      data-hadith-id={active.id}
      className="card card-lit relative touch-pan-y select-none overflow-hidden p-5"
      onPointerDown={onPointerDown}
      onPointerUp={finishDrag}
      onPointerCancel={cancelDrag}
      onPointerLeave={cancelDrag}
      aria-roledescription="carousel"
      aria-label={t.title}
    >
      <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/70 to-transparent" />

      <div className="flex items-center justify-between gap-2">
        <span className="chip chip-gold">
          <Sparkles className="h-3.5 w-3.5" />
          {t.title}
        </span>
        <span className="font-inter text-[0.68rem] text-muted" dir="ltr">
          {index + 1} / {items.length}
        </span>
      </div>

      <div key={active.id} className="hadith-slide mt-4">
        <div className="arabic-box">
          <p className="arabic text-[1.25rem] leading-[2]" dir="rtl" lang="ar">
            {active.arabic}
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {blocks.map((block) => (
            <div key={block.key} data-hadith-block={block.key}>
              <p className="mb-1 text-[0.65rem] leading-5 text-gold/90">{block.label}</p>
              <p
                dir={block.ltr ? "ltr" : undefined}
                className="text-sm leading-8 text-ink/95"
                style={block.ltr ? { textAlign: "left" } : undefined}
              >
                {block.text}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 space-y-2 border-t border-line/70 pt-3">
          {active.reference && (
            <p className="flex items-start gap-2 text-[0.72rem] leading-6 text-muted">
              <BookOpen className="mt-1 h-3.5 w-3.5 flex-none text-gold" />
              <span>
                <span className="text-gold/90">{t.reference}: </span>
                {active.reference}
              </span>
            </p>
          )}
          {active.grade && (
            <p className="flex flex-wrap items-center gap-2 text-[0.72rem] leading-6 text-muted">
              <ShieldCheck className="h-3.5 w-3.5 flex-none text-gold" />
              <span className="text-gold/90">{t.grade}:</span>
              <span className="chip chip-gold">{active.grade}</span>
            </p>
          )}
        </div>
      </div>

      {items.length > 1 && (
        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t.prev}
            className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-line/90 bg-bg/50 text-gold transition-colors hover:border-gold/60"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1.5">
            {items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`${t.open} ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all ${
                  i === index ? "w-5 bg-gold" : "w-1.5 bg-line hover:bg-muted"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => go(1)}
            aria-label={t.next}
            className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-line/90 bg-bg/50 text-gold transition-colors hover:border-gold/60"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}
