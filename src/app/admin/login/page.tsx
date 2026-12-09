"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useLang } from "@/contexts/LanguageContext";

export default function AdminLogin() {
  const router = useRouter();
  const { t } = useLang();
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
    else setError("Invalid credentials");
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={submit} className="glass-card p-6 w-full max-w-sm space-y-4">
        <h1 className="text-xl font-bold text-emerald-700 text-center">{t("admin")} {t("login")}</h1>
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("email")} className="w-full border border-emerald-200 rounded-lg px-3 py-2" />
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("password")} className="w-full border border-emerald-200 rounded-lg px-3 py-2" />
        {error && <div className="text-rose-600 text-sm">{error}</div>}
        <button disabled={loading} className="btn-primary w-full">{loading ? "..." : t("login")}</button>
      </form>
    </div>
  );
}
