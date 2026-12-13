"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Droplets,
  Sunrise,
  ScrollText,
  BookOpen,
  Heart,
  Sparkles,
  Hash,
  Images,
  Clock,
  LogOut,
  Lock,
  Mic,
  Music,
  Headphones,
  Languages,
  Users,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }> };
type NavGroup = { group: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    group: "مرکزی",
    items: [{ href: "/admin", label: "ڈیش بورڈ", icon: LayoutDashboard }],
  },
  {
    group: "مواد",
    items: [
      { href: "/admin/wudu", label: "وضو", icon: Droplets },
      { href: "/admin/salah", label: "نمازیں", icon: Sunrise },
      { href: "/admin/jumuah", label: "جمعہ و خطبہ", icon: ScrollText },
      { href: "/admin/khutba", label: "خطبے کا متن", icon: BookOpen },
      { href: "/admin/duas", label: "دعائیں", icon: Heart },
      { href: "/admin/azkar", label: "اذکار", icon: Sparkles },
      { href: "/admin/tasbeeh", label: "تسبیح", icon: Hash },
      { href: "/admin/translations", label: "اردو و سرائیکی ترجمہ", icon: Languages },
    ],
  },
  {
    group: "ذرائع",
    items: [
      { href: "/admin/salah-images", label: "نماز کی تصاویر", icon: Images },
      { href: "/admin/wudu-images", label: "وضو کی تصاویر", icon: Images },
      { href: "/admin/salah-audio", label: "نماز کی آواز", icon: Mic },
      { href: "/admin/quran-audio", label: "قرآن کی تلاوت", icon: Music },
      { href: "/admin/duas-tasbeeh-audio", label: "دعا و تسبیح آڈیو", icon: Headphones },
      { href: "/admin/media", label: "تمام تصاویر", icon: Images },
      { href: "/admin/prayers", label: "نمازوں کی معلومات", icon: Clock },
    ],
  },
  {
    group: "انتظام",
    items: [{ href: "/admin/users", label: "یوزر مینجمنٹ", icon: Users }],
  },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login?mode=admin";
  };

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="mb-3 hidden items-center gap-3 px-1 lg:flex">
          <span className="icon-tile" aria-hidden="true">
            <Lock size={18} strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <div className="page-title text-lg">اصغری نماز</div>
            <div className="eyebrow">admin panel</div>
          </div>
        </div>

        <nav className="admin-nav no-scrollbar" aria-label="ایڈمن مینو">
          {groups.map((g) => (
            <div key={g.group} className="contents lg:block">
              <div className="admin-group hidden lg:block">{g.group}</div>
              {g.items.map((it) => (
                <Link key={it.href} href={it.href} className="admin-link" data-active={isActive(it.href)}>
                  <it.icon size={18} strokeWidth={1.8} />
                  <span>{it.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <div className="mt-3 hidden lg:block">
          <div className="admin-locked">
            <Lock size={14} strokeWidth={1.8} />
            <span>صرف سپر ایڈمن · صرف مرد کی آواز اور تصویر</span>
          </div>
          <button type="button" onClick={logout} className="admin-link mt-2 w-full text-[color:var(--danger)]">
            <LogOut size={18} strokeWidth={1.8} />
            <span>لاگ آؤٹ</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">{children}</main>
    </div>
  );
}
