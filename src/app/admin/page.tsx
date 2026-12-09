"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminHome() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => {
      if (!d.user || d.user.role !== "SUPER_ADMIN") router.push("/admin/login");
      else setUser(d.user);
    });
  }, [router]);

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  };

  if (!user) return <div className="p-6 text-center">Loading...</div>;

  const sections = [
    { href: "/admin/wudu", label: "Wudu Steps" },
    { href: "/admin/prayers", label: "Prayers" },
    { href: "/admin/duas", label: "Duas" },
    { href: "/admin/azkar", label: "Azkar" },
    { href: "/admin/tasbeeh", label: "Tasbeeh" },
  ];

  return (
    <div className="min-h-screen">
      <header className="bg-white border-b border-emerald-100 px-4 py-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-emerald-700">Super Admin Panel</h1>
        <button onClick={logout} className="btn-outline text-sm">Logout</button>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6 grid gap-3">
        {sections.map((s) => (
          <Link key={s.href} href={s.href} className="glass-card p-4 font-semibold text-emerald-700 hover:scale-[1.01] transition">
            {s.label}
          </Link>
        ))}
      </main>
    </div>
  );
}
