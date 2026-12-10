"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import Logo from "@/components/Logo";
import { useLang } from "@/contexts/LanguageContext";
import { useFiqh } from "@/contexts/FiqhContext";
import { Droplets, BookOpen, Mic2 } from "lucide-react";

type PrayerTime = { name: string; time: string; date: Date };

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
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => { setNow(new Date()); }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchTimes = async (lat: number, lon: number) => {
      const date = new Date();
      const dd = String(date.getDate()).padStart(2, "0");
      const mm = String(date.getMonth() + 1).padStart(2, "0");
      const yyyy = date.getFullYear();
      const url = `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${lat}&longitude=${lon}&method=1`;
      try {
        const res = await fetch(url);
        const data = await res.json();
        setTimes(data?.data?.timings || {});
      } catch {
        setTimes({});
      }
    };
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchTimes(pos.coords.latitude, pos.coords.longitude),
        () => fetchTimes(24.8607, 67.0011),
        { timeout: 5000 }
      );
    } else {
      fetchTimes(24.8607, 67.0011);
    }
  }, []);

  if (!now) return <div className="min-h-screen flex items-center justify-center text-[#A8B0D0]">Loading...</div>;
  const prayerList = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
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
    // tomorrow fajr
    const t = new Date(parsed[0].date);
    t.setDate(t.getDate() + 1);
    next = { ...parsed[0], date: t };
    prev = parsed[parsed.length - 1];
  }

  const remainingMs = next && now ? next.date.getTime() - now.getTime() : 0;
  const totalMs = next && prev ? next.date.getTime() - prev.date.getTime() : 1;
  const progress = next && prev ? Math.min(1, Math.max(0, 1 - remainingMs / totalMs)) : 0;
  const remH = Math.floor(remainingMs / 3600000);
  const remM = Math.floor((remainingMs % 3600000) / 60000);

  const tiles = [
    { href: "/learn/wudu", icon: Droplets, label: "وضو" },
    { href: "/learn/salah", icon: BookOpen, label: "نمازیں" },
    { href: "/learn/jumuah", icon: Mic2, label: "جمعہ و خطبہ" },
  ];

  const fiqhs: { key: "hanafi" | "ahle_hadith" | "ahle_tashee"; label: string }[] = [
    { key: "hanafi", label: "حنفی" },
    { key: "ahle_hadith", label: "اہلِ حدیث" },
    { key: "ahle_tashee", label: "اہلِ تشیع" },
  ];

  return (
    <div className="min-h-screen pb-20">
      <Header />
      <main className="max-w-md mx-auto px-4 py-6 space-y-6">
        <div className="flex justify-center">
          <Logo size={64} />
        </div>
        <div className="text-center">
          <div className="font-nastaliq text-2xl text-[#E8C98F]">اصغری نماز</div>
          <div className="text-xs text-[#A8B0D0] font-inter tracking-widest">ASGHARI NAMAZ</div>
        </div>

        {/* Dial */}
        <div className="card p-6 flex flex-col items-center">
          <div className="relative w-44 h-44">
            <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
              <circle cx="60" cy="60" r="52" fill="none" stroke="#2B3578" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="52" fill="none" stroke="#E8C98F" strokeWidth="8"
                strokeDasharray={2 * Math.PI * 52}
                strokeDashoffset={2 * Math.PI * 52 * (1 - progress)}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-sm text-[#A8B0D0]">{next ? NAMES[next.name] || next.name : "—"}</div>
              <div className="text-2xl font-bold text-[#F4EFE6] font-inter">{next ? next.time : "--:--"}</div>
              <div className="text-xs text-[#A8B0D0] font-inter">
                {next ? `${remH}h ${remM}m` : ""}
              </div>
            </div>
          </div>
        </div>

        {/* Prayer times row */}
        <div className="grid grid-cols-5 gap-2">
          {prayerList.map((n) => (
            <div key={n} className="card p-2 text-center">
              <div className="text-xs text-[#A8B0D0]">{NAMES[n]}</div>
              <div className="text-sm font-semibold font-inter">{times[n] || "--:--"}</div>
            </div>
          ))}
        </div>

        {/* Tiles */}
        <div className="grid grid-cols-3 gap-3">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <Link key={t.href} href={t.href} className="card p-4 flex flex-col items-center gap-2">
                <Icon className="w-6 h-6 text-[#E8C98F]" />
                <span className="text-sm">{t.label}</span>
              </Link>
            );
          })}
        </div>

        {/* CTA */}
        <Link href="/learn/wudu" className="btn-gold w-full text-center block text-lg">
          نماز سیکھنا شروع کریں
        </Link>

        {/* Fiqh chips */}
        <div className="flex gap-2 justify-center flex-wrap">
          {fiqhs.map((f) => (
            <button
              key={f.key}
              onClick={() => setFiqh(f.key)}
              className={`px-4 py-2 rounded-full border text-sm ${fiqh === f.key ? "bg-[#E8C98F] text-[#0F1535] border-[#E8C98F]" : "border-[#2B3578] text-[#A8B0D0]"}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Isal-e-Sawab */}
        <section className="card p-5 text-center">
          <h2 className="text-base font-bold text-[#E8C98F] mb-2">{t("isaleSawab")}</h2>
          <p className="font-nastaliq text-base leading-8 text-[#F4EFE6]">
            حاجی غلام اصغر میرانی
            <br />
            راجہ دلشاد اصغر میرانی
            <br />
            محمد سجاد عزیز میرانی
          </p>
          <p className="mt-2 text-sm text-[#A8B0D0]">
            اللہ تعالیٰ سب کی مغفرت فرمائے اور درجات بلند فرمائے۔ آمین۔
          </p>
        </section>
      </main>
      <BottomNav />
    </div>
  );
}