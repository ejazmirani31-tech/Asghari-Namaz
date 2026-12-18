"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Droplets, Sunrise, ScrollText, BookOpen, Heart, Sparkles, Hash,
  Images, Clock, LogOut, Lock, Mic, Music, Headphones, Languages, Users, UserCog,
  ShieldCheck, KeyRound, Settings, History,
} from "lucide-react";
import type { PermissionKey } from "@/lib/roles";
import { hasPermission, roleLabel } from "@/lib/roles";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  permission?: PermissionKey;
  superOnly?: boolean;
};
type NavGroup = { group: string; items: NavItem[] };
type Me = { id: string; email: string; name: string | null; role: string; permissions: PermissionKey[] };

const groups: NavGroup[] = [
  {
    group: "مرکزی",
    items: [{ href: "/admin", label: "ڈیش بورڈ", icon: LayoutDashboard }],
  },
  {
    group: "مواد",
    items: [
      { href: "/admin/wudu", label: "وضو", icon: Droplets, permission: "manageContent" },
      { href: "/admin/salah", label: "نمازیں", icon: Sunrise, permission: "manageContent" },
      { href: "/admin/jumuah", label: "جمعہ و خطبہ", icon: ScrollText, permission: "manageContent" },
      { href: "/admin/khutba", label: "خطبے کا متن", icon: BookOpen, permission: "manageContent" },
      { href: "/admin/hadith", label: "احادیثِ نماز", icon: Sparkles, superOnly: true },
      { href: "/admin/duas", label: "دعائیں", icon: Heart, permission: "manageContent" },
      { href: "/admin/azkar", label: "اذکار", icon: Sparkles, permission: "manageContent" },
      { href: "/admin/tasbeeh", label: "تسبیح", icon: Hash, permission: "manageContent" },
      { href: "/admin/translations", label: "اردو و سرائیکی ترجمہ", icon: Languages, permission: "manageTranslations" },
    ],
  },
  {
    group: "ذرائع",
    items: [
      { href: "/admin/salah-images", label: "نماز کی تصاویر", icon: Images, permission: "manageImages" },
      { href: "/admin/wudu-images", label: "وضو کی تصاویر", icon: Images, permission: "manageImages" },
      { href: "/admin/salah-audio", label: "نماز کی آواز", icon: Mic, permission: "manageAudio" },
      { href: "/admin/quran-audio", label: "قرآن کی تلاوت", icon: Music, permission: "manageAudio" },
      { href: "/admin/duas-tasbeeh-audio", label: "دعا و تسبیح آڈیو", icon: Headphones, permission: "manageAudio" },
      { href: "/admin/media", label: "تمام تصاویر", icon: Images, permission: "manageImages" },
      { href: "/admin/prayers", label: "نمازوں کی معلومات", icon: Clock, permission: "manageContent" },
    ],
  },
  {
    group: "انتظام",
    items: [
      { href: "/admin/users", label: "یوزر مینجمنٹ", icon: Users, permission: "manageUsers" },
      { href: "/admin/admins", label: "ایڈمن مینجمنٹ", icon: UserCog, permission: "manageAdmins" },
      { href: "/admin/permissions", label: "اجازتیں", icon: ShieldCheck, superOnly: true },
      { href: "/admin/audit", label: "آڈٹ لاگ", icon: History, superOnly: true },
      { href: "/admin/settings", label: "ترتیبات", icon: Settings, permission: "manageSettings" },
    ],
  },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    const toLogin = () => window.location.replace("/login?mode=admin");
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const user = d.user as Me | null;
        if (!user || user.role === "USER") {
          toLogin();
          return;
        }
        setMe(user);
      })
      // A failed check must not leave the panel half loaded.
      .catch(toLogin);
  }, []);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login?mode=admin";
  };

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);

  const canSee = (item: NavItem) => {
    if (!me) return item.href === "/admin";
    if (me.role === "SUPER_ADMIN") return true;
    if (item.superOnly) return false;
    if (!item.permission) return true;
    return hasPermission(me.role, me.permissions, item.permission);
  };

  // The API already refuses a module without its permission. The page must not
  // pretend the module is open: an Admin with only "manageUsers" who types
  // /admin/salah sees this notice instead of a broken content screen.
  const routeRule = groups
    .flatMap((g) => g.items)
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  const blocked = Boolean(me && me.role !== "SUPER_ADMIN" && routeRule && !canSee(routeRule));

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
          {groups.map((g) => {
            const items = g.items.filter(canSee);
            if (!items.length) return null;
            return (
              <div key={g.group} className="contents lg:block">
                <div className="admin-group hidden lg:block">{g.group}</div>
                {items.map((it) => (
                  <Link key={it.href} href={it.href} className="admin-link" data-active={isActive(it.href)}>
                    <it.icon size={18} strokeWidth={1.8} />
                    <span>{it.label}</span>
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="mt-3 hidden lg:block">
          <div className="admin-locked">
            <Lock size={14} strokeWidth={1.8} />
            <span>
              {me ? `${roleLabel(me.role)} · ${me.role === "SUPER_ADMIN" ? "تمام اجازتیں" : `${me.permissions.length} اجازتیں`}` : "لوڈ ہو رہا ہے…"}
            </span>
          </div>
          {me && (
            <p className="mt-2 truncate px-1 text-[0.65rem] text-[color:var(--muted)]" dir="ltr">
              {me.email}
            </p>
          )}
          <button type="button" onClick={logout} className="admin-link mt-2 w-full text-[color:var(--danger)]">
            <LogOut size={18} strokeWidth={1.8} />
            <span>لاگ آؤٹ</span>
          </button>
        </div>
      </aside>

      <main className="admin-main">
        {blocked ? (
          <div className="admin-light mx-1 rounded-3xl bg-[#f6f7fb] p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Lock size={20} strokeWidth={1.8} />
            </span>
            <h1 className="mt-3 text-lg font-bold text-slate-900">اس ماڈیول کی اجازت نہیں</h1>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-6 text-slate-500">
              آپ کے اکاؤنٹ کو یہ صفحہ دیکھنے کی اجازت نہیں ہے۔ سپر ایڈمن سے اجازت لیں۔
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white"
            >
              ڈیش بورڈ پر واپس جائیں
            </Link>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
