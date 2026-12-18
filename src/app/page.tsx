"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import HadithSection from "@/components/HadithSection";
import BottomNav from "@/components/BottomNav";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { Clock, Droplets, BookOpen, Mic2, Sparkles, ChevronLeft } from "lucide-react";
import { calculatePrayerTimes } from "@/lib/prayerTimes";

type PrayerTime = { name: string; time: string; date: Date };
const PRAYER_LIST = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];

const NAMES: Record<string, string> = {
  Fajr: "فجر",
  Dhuhr: "ظہر",
  Asr: "عصر",
  Maghrib: "مغرب",
  Isha: "عشاء",
};

function parseTime(t: string, base: Date) {
  const [h, m] = t.split(":").map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

export default function Home() {
  const { t, lang } = useLang();
  const { fiqh, setFiqh } = useFiqh();
  const [times, setTimes] = useState<Record<string, string>>({});
  const [source, setSource] = useState<"loading" | "online" | "offline" | "none">("loading");
  const [place, setPlace] = useState<"device" | "karachi">("karachi");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchTimes = async (lat: number, lon: number, where: "device" | "karachi") => {
      // Always calculate locally first, so offline users see real calculated
      // times (with an offline label) instead of blank or made-up values.
      const local = calculatePrayerTimes(lat, lon, new Date());
      if (local) {
        setTimes(local);
        setSource("offline");
        setPlace(where);
      }
      const date = new Date();
      const dd = String(date.getDate()).padStart(2, "0");
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const yyyy = date.getFullYear();
      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=1`;
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 7000);
      try {
        const res = await fetch(url, { signal: controller.signal });
        window.clearTimeout(timer);
        if (!res.ok) throw new Error("prayer times request failed");
        const data = await res.json();
        const apiTimes = data?.data?.timings;
        if (!apiTimes || !PRAYER_LIST.every((n) => typeof apiTimes[n] === "string")) {
          throw new Error("prayer times missing");
        }
        setTimes(apiTimes);
        setSource("online");
        setPlace(where);
      } catch {
        window.clearTimeout(timer);
        // Keep the local calculation when it exists. If it does not (for
        // example very high latitude), tell the user that internet is required.
        if (!local) {
          setTimes({});
          setSource("none");
        }
      }
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchTimes(pos.coords.latitude, pos.coords.longitude, "device"),
        () => fetchTimes(24.8607, 67.0011, "karachi"),
        { timeout: 5000 }
      );
    } else {
      fetchTimes(24.8607, 67.0011, "karachi");
    }
  }, []);

  if (!now) {
    return (
      <div className="min-h-screen pb-24">
        <Header />
        <div className="page space-y-4">
          <div className="skeleton h-52 w-full" />
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-16" />)}
          </div>
          <div className="skeleton h-28 w-full" />
        </div>
      </div>
    );
  }

  const prayerList = PRAYER_LIST;
  const base = now;
  const parsed: PrayerTime[] = prayerList
    .filter((n) => times[n])
    .map((n) => ({ name: n, time: times[n], date: parseTime(times[n], base) }));

  let next = now ? parsed.find((p) => p.date > now) : undefined;
  let prev: PrayerTime | undefined;
  if (next) {
    const i = parsed.indexOf(next);
    prev = i > 0 ? parsed[i - 1] : parsed[parsed.length - 1];
  } else if (parsed.length) {
    next = parsed[0];
    const t2 = new Date(parsed[0].date);
    t2.setDate(t2.getDate() + 1);
    next = { ...parsed[0], date: t2 };
    prev = parsed[parsed.length - 1];
  }

  const remainingMs = next && now ? next.date.getTime() - now.getTime() : 0;
  const totalMs = next && prev ? next.date.getTime() - prev.date.getTime() : 1;
  const progress = next && prev ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;
  const remH = Math.floor(remainingMs / 3600000);
  const remM = Math.floor((remainingMs % 3600000) / 60000);
  const pct = Math.round(progress * 100);

  const tiles = [
    { href: "/learn/wudu", icon: Droplets, label: "وضو", caption: "طہارت کا طریقہ" },
    { href: "/learn/salah", icon: BookOpen, label: "نمازیں", caption: "پانچ نمازیں" },
    { href: "/learn/jumuah", icon: Mic2, label: "جمعہ", caption: "خطبہ و طریقہ" },
  ];

  const fiqhs: { key: "hanafi" | "ahle_hadith" | "ahle_tashee"; label: string }[] = [
    { key: "hanafi", label: "حنفی" },
    { key: "ahle_hadith", label: "اہلِ حدیث" },
    { key: "ahle_tashee", label: "اہلِ تشیع" },
  ];

  return (
    <div className="min-h-screen pb-24">
      <Header />
      <main className="page space-y-4">
        {/* Next prayer hero */}
        <section className="card card-lit overflow-hidden p-5">
          <div className="flex items-center justify-between">
            <span className="chip chip-gold">
              <Clock className="h-3.5 w-3.5" /> اگلی نماز
            </span>
            <span className="eyebrow">{new Date(now).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</span>
          </div>

          {next ? (
            <>
              <div className="mt-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="font-nastaliq text-[2rem] leading-[1.7] text-gold">
                    {NAMES[next.name] || next.name}
                  </div>
                  <div className="font-inter text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
                    {next.time}
                  </div>
                  <div className="mt-1 text-sm text-muted">{remH} گھنٹے {remM} منٹ باقی</div>
                </div>

                <div className="relative h-[7.5rem] w-[7.5rem] flex-none">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                    <defs>
                      <linearGradient id="hero-ring" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#F5E1BC" />
                        <stop offset="100%" stopColor="#D9B87A" />
                      </linearGradient>
                    </defs>
                    <circle cx="60" cy="60" r="52" fill="none" stroke="rgba(43,53,120,0.9)" strokeWidth="7" />
                    <circle
                      cx="60" cy="60" r="52" fill="none" stroke="url(#hero-ring)" strokeWidth="7"
                      strokeDasharray={2 * Math.PI * 52}
                      strokeDashoffset={2 * Math.PI * 52 * (1 - progress)}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-inter text-2xl font-semibold text-gold">{pct}%</span>
                    <span className="text-[0.65rem] text-muted">وقت گزرا</span>
                  </div>
                </div>
              </div>

              <div className="progress mt-5">
                <span style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between font-inter text-[0.68rem] text-muted">
                <span>{prev ? `${prev.name} ${prev.time}` : ""}</span>
                <span>{next.name} {next.time}</span>
              </div>
            </>
          ) : (
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line/80 bg-bg/40 px-4 py-4">
              <span className="icon-tile"><Clock className="h-5 w-5" /></span>
              <div>
                <p className="text-sm text-ink">{t("noTimes")}</p>
                <p className="eyebrow mt-1">{lang === "en" ? "Internet required" : "انٹرنیٹ درکار ہے"}</p>
              </div>
            </div>
          )}
        </section>

        {/* Prayer strip */}
        <div id="times" className="grid grid-cols-5 gap-2">
          {prayerList.map((n) => {
            const active = next?.name === n;
            return (
              <div
                key={n}
                className={`rounded-2xl border px-1 py-2.5 text-center transition-colors ${
                  active
                    ? "border-gold/60 bg-gold/10"
                    : "border-line/80 bg-surface/70"
                }`}
              >
                <div className={`text-[0.7rem] leading-6 ${active ? "text-gold" : "text-muted"}`}>{NAMES[n]}</div>
                <div className="font-inter text-[0.78rem] font-medium leading-5 text-ink">{times[n] || "—"}</div>
              </div>
            );
          })}
        </div>

        {source !== "loading" && source !== "none" && (
          <p id="times-note" className="text-center text-[0.68rem] leading-5 text-muted">
            {source === "online"
              ? (lang === "en" ? "Online times · " : "آن لائن اوقات · ") +
                (place === "device"
                  ? lang === "en" ? "your location" : "تہاݙی لوکیشن"
                  : lang === "en" ? "Karachi" : "کراچی")
              : (lang === "en" ? "Offline local calculation · " : "آف لائن مقامی حساب · ") +
                (place === "device"
                  ? lang === "en" ? "your location" : "تہاݙی لوکیشن"
                  : lang === "en" ? "Karachi" : "کراچی")}
          </p>
        )}

        {/* Hadith of Salah: between prayer times and the feature cards */}
        <HadithSection />

        {/* Quick tiles */}
        <div className="grid grid-cols-3 gap-2.5">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <Link key={tile.href} href={tile.href} className="card card-hover flex flex-col items-center gap-2 px-2 py-4 text-center">
                <span className="icon-tile"><Icon className="h-5 w-5" /></span>
                <span className="text-sm font-semibold leading-6 text-ink">{tile.label}</span>
                <span className="text-[0.62rem] leading-4 text-muted">{tile.caption}</span>
              </Link>
            );
          })}
        </div>

        {/* Jumu'ah: its own section on the dashboard */}
        <Link href="/learn/jumuah" className="card card-lit card-hover flex items-center gap-3 p-4">
          <span className="icon-tile"><Mic2 className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="font-nastaliq text-lg leading-9 text-gold">جمعہ و خطبہ</span>
              <span className="chip chip-gold">2 رکعت فرض</span>
            </span>
            <span className="mt-1 block text-xs leading-6 text-muted">
              خطبہ اول • دونوں خطبوں کے درمیان بیٹھنا • خطبہ ثانی • عربی، اردو اور سرائیکی
            </span>
          </span>
          <ChevronLeft className="h-5 w-5 flex-none text-gold" />
        </Link>

        {/* CTA */}
        <Link href="/learn/wudu" className="btn-gold w-full text-base">
          <Sparkles className="h-5 w-5" />
          نماز سیکھنا شروع کریں
          <ChevronLeft className="h-5 w-5" />
        </Link>

        {/* Fiqh */}
        <section className="card p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm text-ink">فقہ</span>
            <span className="chip chip-gold">{fiqhs.find((f) => f.key === fiqh)?.label}</span>
          </div>
          <div className="seg" role="group" aria-label="فقہ">
            {fiqhs.map((f) => (
              <button
                key={f.key}
                onClick={() => setFiqh(f.key)}
                data-active={fiqh === f.key}
                className="seg-btn"
              >
                {f.label}
              </button>
            ))}
          </div>
        </section>

        {/* Isal-e-Sawab */}
        <section className="card overflow-hidden p-5 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-gold/50" />
            <h2 className="text-base font-bold text-gold">{t("isaleSawab")}</h2>
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-gold/50" />
          </div>
          <p className="font-nastaliq text-base leading-9 text-ink">
            حاجی غلام اصغر میرانی
            <br /> راجہ دلشاد اصغر میرانی
            <br /> محمد سجاد عزیز میرانی
          </p>
          <hr className="divider-gold my-3" />
          <p className="text-sm leading-7 text-muted">
            اللہ تعالیٰ سب کی مغفرت فرمائے اور درجات بلند فرمائے۔ آمین۔
          </p>
        </section>
      </main>
      <BottomNav />
    </div>
  );
}
