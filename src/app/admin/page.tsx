"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminShell from "@/components/AdminShell";
import Link from "next/link";

export default function AdminHome() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({ steps: 0, prayers: 0, duas: 0, azkar: 0 });

  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      if (!d.user || d.user.role !== "SUPER_ADMIN") router.push("/admin/login");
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
      setStats({ steps: Array.isArray(s) ? s.length : 0, prayers: Array.isArray(p) ? p.length : 0, duas: Array.isArray(d) ? d.length : 0, azkar: Array.isArray(a) ? a.length : 0 });
    });
  }, []);

  if (!user) return <div className="p-6 text-center text-[#A8B0D0]">Loading...</div>;

  return (
    <AdminShell>
      <h1 className="text-2xl font-bold text-[#E8C98F] mb-4">ڈیش بورڈ</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Steps", value: stats.steps },
          { label: "Prayers", value: stats.prayers },
          { label: "Duas", value: stats.duas },
          { label: "Azkar", value: stats.azkar },
        ].map((s) => (
          <div key={s.label} className="card p-4">
            <div className="text-sm text-[#A8B0D0]">{s.label}</div>
            <div className="text-2xl font-bold text-[#F4EFE6]">{s.value}</div>
          </div>
        ))}
      </div>
      <div className="flex gap-3 flex-wrap">
        <Link href="/admin/wudu" className="btn-gold">وضو مراحل</Link>
        <Link href="/admin/salah" className="btn-gold">نماز مراحل</Link>
        <Link href="/admin/jumuah" className="btn-gold">جمعہ</Link>
        <Link href="/admin/khutba" className="btn-outline">خطبہ</Link>
      </div>
    </AdminShell>
  );
}