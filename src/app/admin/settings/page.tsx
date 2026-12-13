"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { KeyRound, Save, Settings } from "lucide-react";

type Values = { appName: string; supportEmail: string; allowRegistration: string };
type PasswordForm = { current: string; next: string; confirm: string };

const emptyPassword: PasswordForm = { current: "", next: "", confirm: "" };

export default function AdminSettings() {
  const [values, setValues] = useState<Values>({ appName: "", supportEmail: "", allowRegistration: "true" });
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const [isSuper, setIsSuper] = useState(false);
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState<PasswordForm>(emptyPassword);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwBad, setPwBad] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then(async (r) => {
        if (!r.ok) {
          setLocked(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setValues({ appName: d.appName, supportEmail: d.supportEmail, allowRegistration: d.allowRegistration });
      })
      .catch(() => setLocked(true));

    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        setIsSuper(d.user?.role === "SUPER_ADMIN");
        setEmail(d.user?.email ?? "");
      })
      .catch(() => setIsSuper(false));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, allowRegistration: values.allowRegistration === "true" }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    setMsg(res.ok ? "ترتیبات محفوظ ہو گئیں۔" : data.error === "bad email" ? "ای میل درست کریں۔" : "ترتیبات محفوظ نہیں ہوئیں۔");
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    setPwBad(false);
    if (pw.next.length < 8) {
      setPwBad(true);
      setPwMsg("نیا پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwBad(true);
      setPwMsg("دونوں نئے پاس ورڈ ایک جیسے نہیں ہیں۔");
      return;
    }
    setPwBusy(true);
    const res = await fetch("/api/auth/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: pw.current, newPassword: pw.next }),
    });
    const data = await res.json().catch(() => ({}));
    setPwBusy(false);
    if (res.ok) {
      setPw(emptyPassword);
      setPwMsg("پاس ورڈ بدل گیا۔ اگلی بار نیا پاس ورڈ استعمال کریں۔");
      return;
    }
    setPwBad(true);
    setPwMsg(
      data.error === "wrong current"
        ? "موجودہ پاس ورڈ غلط ہے۔"
        : data.error === "same"
          ? "نیا پاس ورڈ پرانے سے مختلف ہونا چاہیے۔"
          : data.error === "long"
            ? "پاس ورڈ بہت لمبا ہے۔"
            : "پاس ورڈ نہیں بدلا۔ دوبارہ کوشش کریں۔",
    );
  };

  return (
    <AdminShell>
      <div className="admin-light -mx-1 rounded-3xl bg-[#f6f7fb] p-4 sm:p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Settings</p>
        <h1 className="text-2xl font-bold leading-9 text-slate-900">ایپ کی ترتیبات</h1>
        <p className="mt-1 text-xs leading-6 text-slate-500">رجسٹریشن اور معاون رابطہ۔</p>

        {locked ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
            آپ کو ترتیبات کی اجازت نہیں ہے۔
          </div>
        ) : (
          <form onSubmit={save} className="mt-4 max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <label className="field">
              <span>ایپ کا نام</span>
              <input value={values.appName} onChange={(e) => setValues({ ...values, appName: e.target.value })} required />
            </label>
            <label className="field">
              <span>معاون ای میل</span>
              <input dir="ltr" type="email" value={values.supportEmail} onChange={(e) => setValues({ ...values, supportEmail: e.target.value })} />
            </label>
            <label className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <span>
                <span className="block text-sm font-semibold text-slate-800">نئے اکاؤنٹس کھولنے کی اجازت</span>
                <span className="mt-0.5 block text-[0.65rem] leading-5 text-slate-500">بند کرنے پر رجسٹریشن صفحہ اکاؤنٹ نہیں بنا سکے گا۔</span>
              </span>
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={values.allowRegistration === "true"}
                onChange={(e) => setValues({ ...values, allowRegistration: e.target.checked ? "true" : "false" })}
              />
            </label>

            {msg && <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">{msg}</p>}

            <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
              <Save size={15} strokeWidth={1.8} /> {busy ? "محفوظ ہو رہا ہے…" : "محفوظ کریں"}
            </button>
          </form>
        )}

        {isSuper && (
          <form onSubmit={changePassword} className="mt-5 max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-slate-900 text-white">
                <KeyRound size={17} strokeWidth={1.8} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold text-slate-900">اپنا پاس ورڈ بدلیں</h2>
                <p className="mt-0.5 text-[0.65rem] leading-5 text-slate-500">
                  ای میل یا ری سیٹ لنک کی ضرورت نہیں۔ موجودہ پاس ورڈ لکھیں اور نیا پاس ورڈ مقرر کریں۔
                </p>
                {email && (
                  <p className="mt-1 truncate text-[0.65rem] text-slate-400" dir="ltr">
                    {email}
                  </p>
                )}
              </div>
            </div>

            <label className="field">
              <span>موجودہ پاس ورڈ</span>
              <input
                dir="ltr"
                type="password"
                autoComplete="current-password"
                value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })}
                required
              />
            </label>
            <label className="field">
              <span>نیا پاس ورڈ</span>
              <input
                dir="ltr"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })}
                required
              />
              <span className="mt-1 block text-[0.65rem] text-slate-400">کم از کم 8 حروف۔</span>
            </label>
            <label className="field">
              <span>نیا پاس ورڈ دوبارہ</span>
              <input
                dir="ltr"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={pw.confirm}
                onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                required
              />
            </label>

            {pwMsg && (
              <p
                className={`rounded-xl border p-3 text-xs leading-6 ${
                  pwBad ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"
                }`}
              >
                {pwMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={pwBusy}
              className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50"
            >
              <KeyRound size={15} strokeWidth={1.8} /> {pwBusy ? "بدل رہا ہے…" : "پاس ورڈ بدلیں"}
            </button>
            <p className="text-[0.65rem] leading-5 text-slate-400">
              پاس ورڈ بدلنے کے بعد باقی ڈیوائسز خود بخود لاگ آؤٹ ہو جائیں گی۔
            </p>
          </form>
        )}

        <p className="mt-5 flex items-center gap-2 text-[0.65rem] text-slate-400">
          <Settings size={14} strokeWidth={1.8} /> صرف مجاز ایڈمن ترتیبات بدل سکتا ہے۔
        </p>
      </div>
    </AdminShell>
  );
}
