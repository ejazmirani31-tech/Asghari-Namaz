"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, BookOpen, Clock } from "lucide-react";

const items = [
  { href: "/", label: "ہوم", icon: Home },
  { href: "/learn/wudu", label: "سیکھیں", icon: BookOpen },
  { href: "/", label: "اوقات", icon: Clock, hash: "#times" },
];

export default function BottomNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-[#141B45] border-t border-[#2B3578]">
      <div className="max-w-md mx-auto flex justify-around py-2">
        {items.map((it) => {
          const Icon = it.icon;
          const active = pathname === it.href;
          return (
            <Link key={it.label} href={it.href} className={`flex flex-col items-center gap-1 min-w-[44px] min-h-[44px] justify-center ${active ? "text-[#E8C98F]" : "text-[#A8B0D0]"}`}>
              <Icon className="w-5 h-5" />
              <span className="text-xs">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}