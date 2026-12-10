"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/admin", label: "ڈیش بورڈ" },
  { href: "/admin/wudu", label: "وضو" },
  { href: "/admin/salah", label: "نمازیں" },
  { href: "/admin/jumuah", label: "جمعہ و خطبہ" },
  { href: "/admin/media", label: "تصاویر" },
  { href: "/admin/prayers", label: "نمازیں (Metadata)" },
  { href: "/admin/duas", label: "Duas" },
  { href: "/admin/azkar", label: "Azkar" },
  { href: "/admin/tasbeeh", label: "Tasbeeh" },
  { href: "/admin/khutba", label: "خطبہ" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/admin/login";
  };
  return (
    <div className="min-h-screen flex">
      <aside className="w-56 bg-[#141B45] border-r border-[#2B3578] p-4 space-y-1">
        <div className="font-nastaliq text-xl text-[#E8C98F] mb-4">ایڈمن</div>
        {items.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={`block px-3 py-2 rounded-lg text-sm ${pathname === it.href ? "bg-[#E8C98F] text-[#0F1535]" : "text-[#A8B0D0] hover:text-[#F4EFE6]"}`}
          >
            {it.label}
          </Link>
        ))}
        <button onClick={logout} className="mt-4 w-full text-left px-3 py-2 rounded-lg text-sm text-rose-400">Logout</button>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}