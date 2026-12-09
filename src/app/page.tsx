"use client";
import Link from "next/link";
import Header from "@/components/Header";
import { useLang } from "@/contexts/LanguageContext";
import {
  Droplets, BookOpen, HandHeart, Sparkles, Mic, Languages,
} from "lucide-react";

export default function Home() {
  const { t } = useLang();
  const cards = [
    { href: "/learn/wudu", icon: Droplets, key: "wudu", color: "from-emerald-500 to-teal-400" },
    { href: "/learn/salah", icon: BookOpen, key: "salah", color: "from-sky-500 to-blue-400" },
    { href: "/duas", icon: HandHeart, key: "duas", color: "from-amber-500 to-yellow-400" },
    { href: "/azkar", icon: Sparkles, key: "azkar", color: "from-violet-500 to-purple-400" },
    { href: "/voice", icon: Mic, key: "voice", color: "from-rose-500 to-pink-400" },
    { href: "/language", icon: Languages, key: "language", color: "from-cyan-500 to-teal-400" },
  ];
  return (
    <div>
      <Header />
      <main className="max-w-5xl mx-auto px-4 py-6 animate-fade">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <Link key={c.href} href={c.href} className="glass-card p-5 flex flex-col items-center text-center gap-3 hover:scale-[1.02] transition">
                <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${c.color} flex items-center justify-center shadow-md`}>
                  <Icon className="w-7 h-7 text-white" />
                </div>
                <span className="font-semibold text-slate-700">{t(c.key)}</span>
              </Link>
            );
          })}
        </div>

        <section className="glass-card mt-6 p-6 text-center">
          <h2 className="text-lg font-bold text-emerald-700 mb-3">{t("isaleSawab")}</h2>
          <p className="font-nastaliq text-base leading-8 text-slate-700">
            حاجی غلام اصغر میرانی
            <br />
            راجہ دلشاد اصغر میرانی
            <br />
            محمد سجاد عزیز میرانی
          </p>
          <p className="mt-3 text-sm text-slate-500">
            اللہ تعالیٰ سب کی مغفرت فرمائے اور درجات بلند فرمائے۔ آمین۔
          </p>
        </section>
      </main>
    </div>
  );
}
