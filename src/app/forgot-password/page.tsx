"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";

function ForgotForm() {
  const params = useSearchParams();
  const mode = params.get("mode") === "admin" ? "admin" : "user";
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [devUrl, setDevUrl] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    setDevUrl("");
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMessage(
      data.emailSent
        ? "ری سیٹ لنک آپ کے ای میل پر بھیج دیا گیا ہے۔ 30 منٹ میں استعمال کریں۔"
        : "اگر یہ ای میل رجسٹرڈ ہے تو لنک تیار ہے۔ ای میل بھیجنے کی سہولت نہ ہونے پر ایڈمن یوزر مینجمنٹ سے ایک لنک بنا سکتا ہے۔",
    );
    if (data.devUrl) setDevUrl(String(data.devUrl));
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-8">
      <form onSubmit={submit} className="card card-lit w-full max-w-sm space-y-4 p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="icon-tile h-12 w-12"><Mail size={22} strokeWidth={1.8} /></span>
          <h1 className="page-title text-2xl">پاس ورڈ بھول گئے؟</h1>
          <p className="text-xs leading-6 text-[color:var(--muted)]">
            اپنا رجسٹرڈ ای میل لکھیں۔ ہم ایک وقتی ری سیٹ لنک بنائیں گے۔
          </p>
        </div>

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

        {message && (
          <div className="rounded-xl border border-line bg-surface/70 p-3 text-xs leading-6 text-ink">
            {message}
          </div>
        )}
        {devUrl && (
          <a href={devUrl} className="block break-all rounded-xl border border-gold/40 bg-gold/10 p-3 text-xs text-gold">
            ڈویلپمنٹ ری سیٹ لنک کھولیں
          </a>
        )}

        <button type="submit" disabled={busy} className="btn-gold w-full disabled:opacity-50">
          <Mail size={17} strokeWidth={1.8} />
          {busy ? "بھیجا جا رہا ہے…" : "ری سیٹ لنک بنائیں"}
        </button>

        <Link href={`/login?mode=${mode}`} className="flex items-center justify-center gap-1.5 text-xs text-[color:var(--muted)] hover:text-gold">
          <ArrowRight size={14} strokeWidth={1.8} />
          لاگ ان پر واپس جائیں
        </Link>
      </form>
    </div>
  );
}

export default function ForgotPage() {
  return (
    <Suspense fallback={<div className="skeleton h-80 w-full max-w-sm" />}>
      <ForgotForm />
    </Suspense>
  );
}
