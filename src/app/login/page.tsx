"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Lock, ShieldCheck, UserPlus } from "lucide-react";

type Door = "admin" | "user";
type Tab = "login" | "register";

function safeNext(raw: string | null, fallback: string) {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

function LoginForm() {
  const params = useSearchParams();
  // New visitors land on the learning door, where Create New Account is
  // visible. Admin links add ?mode=admin to open the admin door directly.
  const initial: Door = params.get("mode") === "admin" ? "admin" : "user";
  const [door, setDoor] = useState<Door>(initial);
  const [tab, setTab] = useState<Tab>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const choose = (next: Door) => {
    setDoor(next);
    setTab("login");
    setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (tab === "register" && password !== confirm) {
      setError("دونوں پاس ورڈ ایک جیسے نہیں ہیں۔");
      return;
    }
    setLoading(true);

    const registering = door === "user" && tab === "register";
    let res: Response;
    let data: Record<string, unknown> = {};
    try {
      res = await fetch(registering ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          registering ? { name, email, password } : { email, password, mode: door },
        ),
      });
      data = await res.json().catch(() => ({}));
    } catch {
      // A dropped connection must never leave the button on "loading" forever.
      setLoading(false);
      setError("سرور سے رابطہ نہیں ہو سکا۔ انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔");
      return;
    }
    setLoading(false);

    if (res.ok) {
      const fallback = door === "admin" ? "/admin" : "/";
      const next = safeNext(params.get("next"), fallback);
      const target = door === "admin" && !next.startsWith("/admin") ? "/admin" : next;
      // A full page load makes the server read the new cookie. The client
      // router can keep the old signed-out result for /admin.
      window.location.replace(target);
      return;
    }

    const code = String(data.error || "");
    if (code === "email exists") setError("یہ ای میل پہلے سے رجسٹرڈ ہے۔ لاگ ان کریں۔");
    else if (code === "weak password") setError("پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔");
    else if (code === "bad email" || code === "bad name") setError("نام اور ای میل درست کریں۔");
    else if (code === "registration closed") setError("نئے اکاؤنٹس فی الحال بند ہیں۔ ایڈمن سے رابطہ کریں۔");
    else if (code === "deactivated") setError("یہ اکاؤنٹ غیر فعال ہے۔ ایڈمن سے دوبارہ فعال کرنے کو کہیں۔");
    else if (code === "not admin") setError("یہ اکاؤنٹ ایڈمن پینل کے لیے مجاز نہیں۔");
    else if (code === "not user") setError("یہ ایڈمن اکاؤنٹ ہے۔ ایڈمن لاگ ان استعمال کریں۔");
    else if (code === "server") setError("سرور میں مسئلہ ہے۔ تھوڑی دیر بعد دوبارہ کوشش کریں۔");
    else if (code === "missing") setError("ای میل اور پاس ورڈ دونوں لکھیں۔");
    else if (door === "admin") setError("ایڈمن ای میل یا پاس ورڈ غلط ہے۔");
    else setError("ای میل یا پاس ورڈ غلط ہے۔");
  };

  return (
    <form onSubmit={submit} className="card card-lit w-full max-w-sm space-y-4 p-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="icon-tile h-12 w-12">
          {door === "admin" ? <Lock size={22} strokeWidth={1.8} /> : <BookOpen size={22} strokeWidth={1.8} />}
        </span>
        <h1 className="page-title text-2xl">اصغری نماز</h1>
        <p className="eyebrow">welcome · account</p>
      </div>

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

      {door === "user" && (
        <div className="flex rounded-full border border-line/80 bg-bg/50 p-0.5" role="tablist" aria-label="یوزر اکاؤنٹ">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "login"}
            onClick={() => { setTab("login"); setError(""); }}
            className={`flex-1 rounded-full px-3 py-2 text-sm ${tab === "login" ? "bg-gold font-semibold text-[#1A1206]" : "text-muted"}`}
          >
            لاگ ان
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "register"}
            onClick={() => { setTab("register"); setError(""); }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-3 py-2 text-sm ${tab === "register" ? "bg-gold font-semibold text-[#1A1206]" : "text-muted"}`}
          >
            <UserPlus size={14} strokeWidth={2} />
            نیا اکاؤنٹ بنائیں
          </button>
        </div>
      )}

      <p className="text-center text-xs leading-6 text-[color:var(--muted)]">
        {door === "admin"
          ? "سپر ایڈمن اور مجاز ایڈمن۔ ہر ایڈمن صرف دی گئی اجازت کے مطابق کام کرے گا۔"
          : tab === "register"
            ? "نام، ای میل اور پاس ورڈ سے نیا اکاؤنٹ بنائیں۔ اکاؤنٹ فوراً فعال ہو جائے گا۔"
            : "عام سیکھنے والے صارف۔ نماز، وضو، دعائیں اور اذکار۔"}
      </p>

      {tab === "register" && door === "user" && (
        <label className="field">
          <span>نام</span>
          <input
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            required
          />
        </label>
      )}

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
          autoComplete={tab === "register" ? "new-password" : "current-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={tab === "register" ? 8 : undefined}
          required
        />
      </label>

      {tab === "register" && door === "user" && (
        <label className="field">
          <span>پاس ورڈ دوبارہ لکھیں</span>
          <input
            dir="ltr"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            minLength={8}
            required
          />
        </label>
      )}

      {error && (
        <div className="admin-badge w-full justify-center whitespace-normal text-center" data-tone="danger">
          {error}
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-gold w-full disabled:opacity-50">
        {door === "admin" ? <ShieldCheck size={18} strokeWidth={1.8} /> : tab === "register" ? <UserPlus size={18} strokeWidth={1.8} /> : <BookOpen size={18} strokeWidth={1.8} />}
        {loading ? "لوڈ ہو رہا ہے…" : tab === "register" && door === "user" ? "اکاؤنٹ بنائیں" : "لاگ ان"}
      </button>

      <div className="flex items-center justify-between gap-2 text-[0.7rem]">
        <Link href={`/forgot-password?mode=${door}`} className="text-[color:var(--muted)] hover:text-gold">
          پاس ورڈ بھول گئے؟
        </Link>
        <Link href="/" className="text-[color:var(--muted)] hover:text-gold">
          ہوم
        </Link>
      </div>

      <p className="text-center text-[0.65rem] leading-5 text-[color:var(--muted)]">
        پاس ورڈ محفوظ ہیش کے ساتھ اسٹور ہوتا ہے۔ آپ کا اکاؤنٹ اور سیکھنے کا ریکارڈ محفوظ رہتا ہے۔
      </p>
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
