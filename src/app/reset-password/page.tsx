"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound } from "lucide-react";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("دونوں پاس ورڈ ایک جیسے نہیں ہیں۔");
      return;
    }
    setBusy(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setDone(true);
      return;
    }
    setError(
      data.error === "weak password"
        ? "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔"
        : "یہ لنک ناقابلِ استعمال یا ختم ہو چکا ہے۔ نیا لنک بنائیں۔",
    );
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="card card-lit w-full max-w-sm space-y-4 p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="icon-tile h-12 w-12"><KeyRound size={22} strokeWidth={1.8} /></span>
          <h1 className="page-title text-2xl">نیا پاس ورڈ</h1>
        </div>

        {done ? (
          <>
            <p className="rounded-xl border border-gold/40 bg-gold/10 p-3 text-center text-sm leading-7 text-gold">
              پاس ورڈ بدل گیا۔ اب نئے پاس ورڈ سے لاگ ان کریں۔
            </p>
            <Link href="/login?mode=user" className="btn-gold w-full">لاگ ان کریں</Link>
          </>
        ) : !token ? (
          <>
            <p className="rounded-xl border border-[color:var(--danger)]/40 p-3 text-center text-sm text-[color:var(--danger)]">
              ری سیٹ لنک میں ٹوکن موجود نہیں۔ ایڈمن سے نیا لنک لیں۔
            </p>
            <Link href="/forgot-password" className="btn-outline w-full">نیا لنک بنائیں</Link>
          </>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="field">
              <span>نیا پاس ورڈ (کم از کم 8 حروف)</span>
              <input
                dir="ltr"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>پاس ورڈ دوبارہ لکھیں</span>
              <input
                dir="ltr"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </label>
            {error && <p className="text-center text-xs text-[color:var(--danger)]">{error}</p>}
            <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-50">
              <KeyRound size={17} strokeWidth={1.8} />
              {busy ? "محفوظ ہو رہا ہے…" : "پاس ورڈ محفوظ کریں"}
            </button>
          </form>
        )}

        <Link href="/login?mode=user" className="block text-center text-xs text-[color:var(--muted)] hover:text-gold">
          لاگ ان
        </Link>
      </div>
    </div>
  );
}

export default function ResetPage() {
  return (
    <Suspense fallback={<div className="skeleton h-80 w-full max-w-sm" />}>
      <ResetForm />
    </Suspense>
  );
}
