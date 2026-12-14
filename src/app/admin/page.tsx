"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import type { PermissionKey } from "@/lib/roles";
import { hasPermission, roleLabel } from "@/lib/roles";
import {
  Users, UserCheck, UserX, ShieldCheck, UserCog, KeyRound, BookOpen,
  Images, Mic, Languages, Settings, ChevronLeft, LayoutGrid,
} from "lucide-react";

type Me = { email: string; name: string | null; role: string; permissions: PermissionKey[] };
type Stats = { totalUsers: number; activeUsers: number; deactivatedUsers: number; totalAdmins: number };

export default function AdminHome() {
  const [me, setMe] = useState<Me | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const toLogin = () => window.location.replace("/login?mode=admin");
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d.user || d.user.role === "USER") {
          toLogin();
          return;
        }
        setMe(d.user);
      })
      // A failed check must end the loading screen, not hang on it.
      .catch(toLogin);
  }, []);

  useEffect(() => {
    fetch("/api/admin/stats", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(setStats)
      .catch(() => setStats(null));
  }, []);

  if (!me) {
    return (
      <div className="admin-shell">
        <div className="admin-main flex items-center justify-center">
          <span className="muted text-sm">لوڈ ہو رہا ہے…</span>
        </div>
      </div>
    );
  }

  const allowed = (permission: PermissionKey) =>
    hasPermission(me.role, me.permissions, permission);
  const isSuper = me.role === "SUPER_ADMIN";

  const cards = [
    { label: "کل صارفین", value: stats?.totalUsers, icon: Users, tone: "bg-sky-50 text-sky-700 border-sky-100" },
    { label: "فعال صارفین", value: stats?.activeUsers, icon: UserCheck, tone: "bg-emerald-50 text-emerald-700 border-emerald-100" },
    { label: "غیر فعال صارفین", value: stats?.deactivatedUsers, icon: UserX, tone: "bg-rose-50 text-rose-700 border-rose-100" },
    { label: "کل ایڈمن", value: stats?.totalAdmins, icon: ShieldCheck, tone: "bg-amber-50 text-amber-700 border-amber-100" },
  ];

  const actions = [
    { href: "/admin/users", label: "یوزر مینجمنٹ", caption: "اکاؤنٹ، تلاش، فعال یا غیر فعال", icon: Users, show: allowed("manageUsers") },
    { href: "/admin/admins", label: "ایڈمن مینجمنٹ", caption: "ایڈمن بنائیں یا ہٹائیں", icon: UserCog, show: isSuper || allowed("manageAdmins") },
    { href: "/admin/permissions", label: "اجازتیں", caption: "ہر ایڈمن کی اجازت مقرر کریں", icon: KeyRound, show: isSuper },
    { href: "/admin/salah", label: "مواد کا انتظام", caption: "نماز، دعا، اذکار اور خطبے", icon: BookOpen, show: allowed("manageContent") },
    { href: "/admin/salah-images", label: "تصاویر", caption: "نماز اور وضو کی تصاویر", icon: Images, show: allowed("manageImages") },
    { href: "/admin/salah-audio", label: "آواز", caption: "نماز، قرآن، دعا کی آواز", icon: Mic, show: allowed("manageAudio") },
    { href: "/admin/translations", label: "ترجمہ", caption: "اردو اور سرائیکی متن", icon: Languages, show: allowed("manageTranslations") },
    { href: "/admin/settings", label: "ترتیبات", caption: "رجسٹریشن اور عام ترتیبات", icon: Settings, show: allowed("manageSettings") },
  ].filter((a) => a.show);

  return (
    <AdminShell>
      <div className="-mx-1 rounded-3xl bg-[#f6f7fb] p-4 text-slate-900 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Dashboard</p>
            <h1 className="mt-1 text-2xl font-bold leading-9 text-slate-900">ایڈمن ڈیش بورڈ</h1>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              خوش آمدید، {me.name || me.email} · {roleLabel(me.role)}
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
            {isSuper ? "مکمل رسائی" : `${me.permissions.length} اجازتیں`}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_10px_30px_-24px_rgba(15,23,42,0.4)]">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl border ${card.tone}`}>
                <card.icon size={18} strokeWidth={1.8} />
              </div>
              <p className="mt-3 text-2xl font-bold leading-8 text-slate-900">{card.value ?? "—"}</p>
              <p className="text-xs text-slate-500">{card.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center gap-2">
          <LayoutGrid size={17} strokeWidth={1.8} className="text-slate-400" />
          <h2 className="text-sm font-semibold text-slate-700">انتظام</h2>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_10px_30px_-26px_rgba(15,23,42,0.45)] transition hover:border-amber-300 hover:shadow-md"
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <action.icon size={19} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">{action.label}</span>
                <span className="mt-0.5 block text-[0.7rem] leading-5 text-slate-500">{action.caption}</span>
              </span>
              <ChevronLeft size={17} strokeWidth={1.8} className="text-slate-300 group-hover:text-amber-600" />
            </Link>
          ))}
          {actions.length === 0 && (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500 sm:col-span-2 xl:col-span-3">
              ابھی کوئی اجازت مقرر نہیں۔ سپر ایڈمن سے اجازت لیں۔
            </p>
          )}
        </div>

        <p className="mt-6 text-[0.65rem] leading-5 text-slate-400">
          ہر عمل بیک اینڈ پر اجازت سے چیک ہوتا ہے۔ صرف بٹن چھپانا حفاظت نہیں ہے۔
        </p>
      </div>
    </AdminShell>
  );
}
