"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Droplets, BookOpen, Heart, Sparkles } from "lucide-react";
import { useLang } from "@/contexts/LanguageContext";

const items = [
  { href: "/", key: "navHome", icon: Home },
  { href: "/learn/wudu", key: "navWudu", icon: Droplets },
  { href: "/learn/salah", key: "navSalah", icon: BookOpen },
  { href: "/duas", key: "navDuas", icon: Heart },
  { href: "/azkar", key: "navAzkar", icon: Sparkles },
];

export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useLang();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line/80 bg-surface/95 backdrop-blur-xl">
      <div
        className="mx-auto flex max-w-md items-stretch justify-around px-2 pt-2"
        style={{ paddingBottom: "calc(0.9rem + env(safe-area-inset-bottom))" }}
      >
        {items.map((it) => {
          const Icon = it.icon;
          const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[50px] min-w-[56px] flex-1 flex-col items-center justify-center gap-0 rounded-2xl py-1 text-[0.68rem] leading-5 transition-colors ${
                active ? "text-gold" : "text-muted hover:text-ink"
              }`}
            >
              <span
                className={`absolute -top-[7px] h-[3px] w-8 rounded-full transition-opacity ${
                  active ? "bg-gold opacity-100" : "opacity-0"
                }`}
              />
              <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 1.8} />
              <span className="whitespace-nowrap leading-5">{t(it.key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
