"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BookOpen, Lock, ShieldCheck } from "lucide-react";

type Door = "admin" | "user";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const initial: Door = params.get("mode") === "user" ? "user" : "admin";
  const [door, setDoor] = useState<Door>(initial);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const choose = (next: Door) => {
    setDoor(next);
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, mode: door }),
    });
    setLoading(false);
    if (res.ok) {
      const next = params.get("next");
      if (door === "admin") router.push(next && next.startsWith("/admin") ? next : "/admin");
      else router.push("/");
      return;
    }
    setError(
      door === "admin"
        ? "ایڈمن ای میل یا پاس ورڈ غلط ہے۔ صرف سپر ایڈمن داخل ہو سکتا ہے۔"
        : "یوزر ای میل یا پاس ورڈ غلط ہے۔",
    );
  };

  return (
    <form onSubmit={submit} className="card card-lit w-full max-w-sm space-y-4 p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="icon-tile h-12 w-12">
          {door === "admin" ? <Lock size={22} strokeWidth={1.8} /> : <BookOpen size={22} strokeWidth={1.8} />}
        </span>
        <h1 className="page-title text-2xl">اصغری نماز</h1>
        <p className="eyebrow">welcome · login</p>
      </div>

      {/* Two separate doors, not a hidden button. */}
      <div className="seg" role="group" aria-label="لاگ ان کی قسم">
        <button type="button" className="seg-btn" data-active={door === "admin"} onClick={() => choose("admin")}>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} strokeWidth={2} />
            ایڈمن لاگ ان
          </span>
        </button>
        <button type="button" className="seg-btn" data-active={door === "user"} onClick={() => choose("user")}>
          <span className="inline-flex items-center gap-1.5">
            <BookOpen size={14} strokeWidth={2} />
            یوزر لاگ ان
          </span>
        </button>
      </div>

      <p className="text-center text-xs leading-6 text-[color:var(--muted)]">
        {door === "admin"
          ? "صرف مجاز سپر ایڈمن۔ تصاویر، آواز اور صارفین یہاں سے سنبھالیں۔"
          : "عام سیکھنے والے صارف۔ نماز، وضو، دعائیں اور اذکار۔"}
      </p>

      <label className="field">
        <span>ای میل</span>
        <input
          dir="ltr"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </label>
      <label className="field">
        <span>پاس ورڈ</span>
        <input
          dir="ltr"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>

      {error && (
        <div className="admin-badge w-full justify-center whitespace-normal text-center" data-tone="danger">
          {error}
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-gold w-full disabled:opacity-50">
        {door === "admin" ? <ShieldCheck size={18} strokeWidth={1.8} /> : <BookOpen size={18} strokeWidth={1.8} />}
        {loading ? "لوڈ ہو رہا ہے…" : "لاگ ان"}
      </button>

      <p className="text-center text-[0.7rem] text-[color:var(--muted)]">صرف مرد کی آواز اور تصویر</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
      <Suspense fallback={<div className="skeleton h-96 w-full max-w-sm" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
