"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import type { PermissionKey } from "@/lib/roles";
import { roleLabel, statusLabel } from "@/lib/roles";
import { KeyRound, ShieldCheck, UserCog, UserPlus, Trash2 } from "lucide-react";

type AdminRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  permissions: PermissionKey[];
  createdAt: string;
};
type Me = { role: string; permissions: PermissionKey[] };

export default function AdminAdmins() {
  const [me, setMe] = useState<Me | null>(null);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/admin/admins")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setAdmins(Array.isArray(d) ? d : []));

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user ?? null))
      .catch(() => {});
    load();
  }, []);

  const isSuper = me?.role === "SUPER_ADMIN";

  const promote = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("promote");
    setMsg("");
    const res = await fetch("/api/admin/admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setMsg(
        data.error === "not found"
          ? "یہ ای میل رجسٹرڈ نہیں ہے۔ پہلے یوزر اکاؤنٹ بنائیں۔"
          : data.error === "already admin"
            ? "یہ صارف پہلے سے ایڈمن ہے۔"
            : "ایڈمن نہیں بن سکا۔",
      );
      return;
    }
    setEmail("");
    setMsg("صارف ایڈمن بن گیا۔ اب اجازتیں مقرر کریں۔");
    load();
  };

  const revoke = async (row: AdminRow) => {
    if (!window.confirm(`${row.email} کی ایڈمن رسائی ختم کریں؟ اکاؤنٹ یوزر رہے گا۔`)) return;
    setBusy(row.id);
    const res = await fetch(`/api/admin/admins/${row.id}`, { method: "DELETE" });
    setBusy("");
    if (!res.ok) {
      setMsg("رسائی ختم نہیں ہو سکی۔");
      return;
    }
    setMsg("ایڈمن رسائی ختم ہو گئی۔");
    load();
  };

  return (
    <AdminShell>
      <div className="admin-light -mx-1 rounded-3xl bg-[#f6f7fb] p-4 sm:p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Roles</p>
        <h1 className="text-2xl font-bold leading-9 text-slate-900">ایڈمن مینجمنٹ</h1>
        <p className="mt-1 text-xs leading-6 text-slate-500">
          صرف سپر ایڈمن کسی صارف کو ایڈمن بنا یا ہٹا سکتا ہے۔ کوئی دوسرا سپر ایڈمن نہیں بنایا جا سکتا۔
        </p>

        {msg && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">{msg}</div>}

        {isSuper ? (
          <form onSubmit={promote} className="mt-4 flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <label className="field min-w-56 flex-1">
              <span>رجسٹرڈ صارف کی ای میل</span>
              <input dir="ltr" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" />
            </label>
            <button type="submit" disabled={busy === "promote"} className="rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
              <UserPlus size={15} strokeWidth={1.8} className="inline" /> ایڈمن بنائیں
            </button>
            <Link href="/admin/permissions" className="rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs text-slate-700">
              <KeyRound size={15} strokeWidth={1.8} className="inline" /> اجازتیں
            </Link>
          </form>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-xs text-slate-500">
            آپ صرف ایڈمن فہرست دیکھ سکتے ہیں۔ تبدیلی صرف سپر ایڈمن کر سکتا ہے۔
          </div>
        )}

        <div className="mt-4 space-y-2">
          {admins.map((row) => (
            <div key={row.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ShieldCheck size={18} strokeWidth={1.8} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">{row.name || row.email}</div>
                <div className="truncate text-[0.7rem] text-slate-500" dir="ltr">{row.email}</div>
              </div>
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[0.65rem] text-slate-600">{roleLabel(row.role)}</span>
              <span className={`rounded-full px-2 py-0.5 text-[0.65rem] ${row.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                {statusLabel(row.status)}
              </span>
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[0.65rem] text-sky-700">
                {row.role === "SUPER_ADMIN" ? "تمام اجازتیں" : `${row.permissions.length} اجازتیں`}
              </span>
              {row.role === "ADMIN" && isSuper && (
                <button type="button" onClick={() => revoke(row)} disabled={busy === row.id} className="rounded-full border border-rose-200 px-2.5 py-1 text-[0.65rem] text-rose-600">
                  <Trash2 size={12} strokeWidth={1.8} className="inline" /> رسائی ختم
                </button>
              )}
              {row.role === "SUPER_ADMIN" && <span className="text-[0.65rem] text-slate-400">محفوظ</span>}
            </div>
          ))}
          {admins.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              کوئی ایڈمن نہیں ملا۔
            </div>
          )}
        </div>

        <p className="mt-5 flex items-center gap-2 text-[0.65rem] leading-5 text-slate-400">
          <UserCog size={14} strokeWidth={1.8} />
          ایڈمن صرف وہی ماڈیول دیکھ سکتا ہے جس کی اجازت اسے دی گئی ہو۔
        </p>
      </div>
    </AdminShell>
  );
}
