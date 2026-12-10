"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (res.ok) router.push("/admin");
    else setError("ای میل یا پاس ورڈ غلط ہے");
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <form onSubmit={submit} className="card card-lit w-full max-w-sm space-y-4 p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="icon-tile h-12 w-12">
            <Lock size={22} strokeWidth={1.8} />
          </span>
          <h1 className="page-title text-2xl">اصغری نماز</h1>
          <p className="eyebrow">admin login</p>
        </div>

        <label className="field">
          <span>ای میل</span>
          <input dir="ltr" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>پاس ورڈ</span>
          <input dir="ltr" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>

        {error && <div className="admin-badge w-full justify-center" data-tone="danger">{error}</div>}

        <button type="submit" disabled={loading} className="btn-gold w-full disabled:opacity-50">
          <ShieldCheck size={18} strokeWidth={1.8} />
          {loading ? "لوڈ ہو رہا ہے…" : "لاگ ان"}
        </button>
        <p className="text-center text-[0.7rem] text-[color:var(--muted)]">صرف مرد کی آواز اور تصویر</p>
      </form>
    </div>
  );
}
