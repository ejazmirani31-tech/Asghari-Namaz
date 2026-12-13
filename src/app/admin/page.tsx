"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import {
  Droplets,
  Sunrise,
  ScrollText,
  BookOpen,
  Images,
  Mic,
  Music,
  Headphones,
  ChevronLeft,
  Languages,
  Users,
} from "lucide-react";

const tiles = [
  { href: "/admin/salah-images", label: "نماز کی تصاویر", icon: Images },
  { href: "/admin/wudu-images", label: "وضو کی تصاویر", icon: Images },
  { href: "/admin/salah-audio", label: "نماز کی آواز", icon: Mic },
  { href: "/admin/quran-audio", label: "قرآن کی تلاوت", icon: Music },
  { href: "/admin/duas-tasbeeh-audio", label: "دعا و تسبیح آڈیو", icon: Headphones },
  { href: "/admin/jumuah", label: "جمعہ و خطبہ", icon: ScrollText },
  { href: "/admin/translations", label: "اردو و سرائیکی ترجمہ", icon: Languages },
  { href: "/admin/users", label: "یوزر مینجمنٹ", icon: Users },
  { href: "/admin/wudu", label: "وضو کے مراحل", icon: Droplets },
  { href: "/admin/salah", label: "نماز کے مراحل", icon: Sunrise },
  { href: "/admin/khutba", label: "خطبے کا متن", icon: BookOpen },
  { href: "/admin/media", label: "تمام تصاویر", icon: Images },
];

export default function AdminHome() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({ steps: 0, prayers: 0, duas: 0, azkar: 0 });

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      if (!d.user || d.user.role !== "SUPER_ADMIN") router.push("/login?mode=admin");
      else setUser(d.user);
    });
  }, [router]);

  useEffect(() => {
    Promise.all([
      fetch("/api/admin/steps").then((r) => r.json()).catch(() => []),
      fetch("/api/admin/prayers").then((r) => r.json()).catch(() => []),
      fetch("/api/admin/duas").then((r) => r.json()).catch(() => []),
      fetch("/api/admin/azkar").then((r) => r.json()).catch(() => []),
    ]).then(([s, p, d, a]) => {
      setStats({
        steps: Array.isArray(s) ? s.length : 0,
        prayers: Array.isArray(p) ? p.length : 0,
        duas: Array.isArray(d) ? d.length : 0,
        azkar: Array.isArray(a) ? a.length : 0,
      });
    });
  }, []);

  if (!user)
    return (
      <div className="admin-shell">
        <div className="admin-main flex items-center justify-center">
          <span className="muted text-sm">لوڈ ہو رہا ہے…</span>
        </div>
      </div>
    );

  const cards = [
    { label: "مراحل", value: stats.steps },
    { label: "نمازیں", value: stats.prayers },
    { label: "دعائیں", value: stats.duas },
    { label: "اذکار", value: stats.azkar },
  ];

  return (
    <AdminShell>
      <h1 className="admin-title">ڈیش بورڈ</h1>
      <p className="admin-sub">خوش آمدید {user.email}</p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((s) => (
          <div key={s.label} className="card p-4">
            <div className="text-sm text-[color:var(--muted)]">{s.label}</div>
            <div className="font-inter text-3xl font-bold text-[color:var(--gold)]">
              {s.value}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="card card-hover flex items-center gap-3 p-4">
            <span className="icon-tile">
              <t.icon size={20} strokeWidth={1.8} />
            </span>
            <span className="font-semibold">{t.label}</span>
            <ChevronLeft size={18} strokeWidth={1.8} className="ms-auto text-[color:var(--muted)]" />
          </Link>
        ))}
      </div>
    </AdminShell>
  );
}
