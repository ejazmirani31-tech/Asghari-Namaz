"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminShell from "@/components/AdminShell";
import type { PermissionKey } from "@/lib/roles";
import { roleLabel, statusLabel } from "@/lib/roles";
import {
  CheckCircle2, Copy, KeyRound, Pencil, Plus, Search, ShieldCheck, UserRound, UserX,
} from "lucide-react";

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  status: string;
  permissions: string;
  createdAt: string;
};
type Me = { id: string; role: string; permissions: PermissionKey[] };
type Tab = "all" | "active" | "deactivated";

export default function AdminUsers() {
  const [me, setMe] = useState<Me | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [resetUrl, setResetUrl] = useState("");

  const load = () =>
    fetch("/api/admin/users")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => setUsers(Array.isArray(d) ? d : []));

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setMe(d.user ?? null))
      .catch(() => {});
    load();
  }, []);

  const counts = useMemo(
    () => ({
      all: users.length,
      active: users.filter((u) => u.status !== "DEACTIVATED").length,
      deactivated: users.filter((u) => u.status === "DEACTIVATED").length,
    }),
    [users],
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (tab === "active" && u.status === "DEACTIVATED") return false;
      if (tab === "deactivated" && u.status !== "DEACTIVATED") return false;
      if (!q) return true;
      return (u.name || "").toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    });
  }, [users, tab, query]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("create");
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, password }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setMsg(
        data.error === "email exists"
          ? "یہ ای میل پہلے سے موجود ہے۔"
          : data.error === "weak password"
            ? "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔"
            : "صارف نہیں بن سکا۔",
      );
      return;
    }
    setEmail("");
    setName("");
    setPassword("");
    setMsg("نیا یوزر اکاؤنٹ بن گیا اور فوراً لاگ ان کر سکتا ہے۔");
    load();
  };

  const setStatus = async (u: UserRow, status: "ACTIVE" | "DEACTIVATED") => {
    if (status === "DEACTIVATED" && !window.confirm(`${u.email} کو غیر فعال کریں؟ اس کا اکاؤنٹ اور ریکارڈ محفوظ رہے گا۔`)) return;
    setBusy(u.id);
    setMsg("");
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setMsg(data.error === "cannot change your own status" ? "اپنا اکاؤنٹ غیر فعال نہیں کر سکتے۔" : "تبدیلی نہیں ہو سکی۔");
      return;
    }
    setMsg(status === "ACTIVE" ? "اکاؤنٹ دوبارہ فعال ہو گیا۔" : "اکاؤنٹ غیر فعال ہو گیا۔ رسائی فوراً بند ہے۔");
    load();
  };

  const startEdit = (u: UserRow) => {
    setEditing(u.id);
    setEditName(u.name || "");
    setEditPassword("");
    setMsg("");
  };

  const saveEdit = async (u: UserRow) => {
    setBusy(u.id);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, ...(editPassword ? { password: editPassword } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setMsg(data.error === "weak password" ? "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔" : "تبدیلی محفوظ نہیں ہوئی۔");
      return;
    }
    setEditing(null);
    setMsg("تبدیلیاں محفوظ ہو گئیں۔ پاس ورڈ بدلا تو پرانے سیشن بند ہو جائیں گے۔");
    load();
  };

  const makeResetLink = async (u: UserRow) => {
    setBusy(u.id);
    setMsg("");
    setResetUrl("");
    const res = await fetch(`/api/admin/users/${u.id}/reset-link`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy("");
    if (!res.ok) {
      setMsg("ری سیٹ لنک نہیں بن سکا۔");
      return;
    }
    setResetUrl(String(data.url || ""));
    setMsg("یہ لنک صارف کو دیں۔ 30 منٹ تک کارآمد ہے۔");
  };

  const isSuper = me?.role === "SUPER_ADMIN";

  return (
    <AdminShell>
      <div className="admin-light -mx-1 rounded-3xl bg-[#f6f7fb] p-4 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Accounts</p>
            <h1 className="text-2xl font-bold leading-9 text-slate-900">یوزر مینجمنٹ</h1>
            <p className="mt-1 text-xs leading-6 text-slate-500">
              اکاؤنٹس تلاش کریں، فعال یا غیر فعال کریں۔ غیر فعال اکاؤنٹ کا ڈیٹا محفوظ رہتا ہے۔
            </p>
          </div>
          {isSuper && (
            <Link href="/admin/admins" className="rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:border-amber-300">
              ایڈمن مینجمنٹ
            </Link>
          )}
        </div>

        {msg && <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-6 text-amber-800">{msg}</div>}
        {resetUrl && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2">
            <input readOnly value={resetUrl} dir="ltr" className="min-w-0 flex-1 border-emerald-200 bg-white text-xs" />
            <button type="button" onClick={() => navigator.clipboard?.writeText(resetUrl)} className="rounded-full border border-emerald-300 bg-white px-3 py-1.5 text-xs text-emerald-700">
              <Copy size={13} strokeWidth={1.8} className="inline" /> کاپی
            </button>
          </div>
        )}

        <form onSubmit={create} className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Plus size={16} strokeWidth={1.8} /> نیا یوزر بنائیں
          </h2>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <label className="field"><span>ای میل</span><input dir="ltr" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
            <label className="field"><span>نام</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label className="field"><span>پاس ورڈ (کم از کم 8)</span><input dir="ltr" type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
          </div>
          <button type="submit" disabled={busy === "create"} className="mt-3 rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
            یوزر بنائیں
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="flex rounded-full border border-slate-200 bg-white p-0.5 text-xs">
            {([
              ["all", `تمام ${counts.all}`],
              ["active", `فعال ${counts.active}`],
              ["deactivated", `غیر فعال ${counts.deactivated}`],
            ] as [Tab, string][]).map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-full px-3 py-1.5 ${tab === key ? "bg-slate-900 font-semibold text-white" : "text-slate-500"}`}>
                {label}
              </button>
            ))}
          </div>
          <label className="relative min-w-48 flex-1">
            <Search size={15} strokeWidth={1.8} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="نام یا ای میل تلاش کریں" className="w-full ps-9" />
          </label>
        </div>

        <div className="mt-3 space-y-2">
          {shown.map((u) => {
            const protectedRow = u.role === "SUPER_ADMIN" || (u.role === "ADMIN" && !isSuper);
            const active = u.status !== "DEACTIVATED";
            return (
              <div key={u.id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span className={`flex h-10 w-10 flex-none items-center justify-center rounded-xl ${u.role === "USER" ? "bg-slate-100 text-slate-600" : "bg-amber-50 text-amber-700"}`}>
                    {u.role === "USER" ? <UserRound size={17} strokeWidth={1.8} /> : <ShieldCheck size={17} strokeWidth={1.8} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">{u.name || u.email}</div>
                    <div className="truncate text-[0.7rem] text-slate-500" dir="ltr">{u.email}</div>
                  </div>
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[0.65rem] text-slate-600">{roleLabel(u.role)}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[0.65rem] ${active ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                    {statusLabel(u.status)}
                  </span>
                  <span className="text-[0.65rem] text-slate-400" dir="ltr">{new Date(u.createdAt).toLocaleDateString("en-GB")}</span>
                  {!protectedRow && (
                    <div className="flex flex-wrap gap-1">
                      <button type="button" onClick={() => startEdit(u)} className="rounded-full border border-slate-200 px-2.5 py-1 text-[0.65rem] text-slate-600 hover:border-amber-300">
                        <Pencil size={12} strokeWidth={1.8} className="inline" /> ترمیم
                      </button>
                      <button type="button" disabled={busy === u.id} onClick={() => makeResetLink(u)} className="rounded-full border border-slate-200 px-2.5 py-1 text-[0.65rem] text-slate-600 hover:border-amber-300">
                        <KeyRound size={12} strokeWidth={1.8} className="inline" /> ری سیٹ لنک
                      </button>
                      <button
                        type="button"
                        disabled={busy === u.id}
                        onClick={() => setStatus(u, active ? "DEACTIVATED" : "ACTIVE")}
                        className={`rounded-full border px-2.5 py-1 text-[0.65rem] ${active ? "border-rose-200 text-rose-600" : "border-emerald-200 text-emerald-700"}`}
                      >
                        {active ? <UserX size={12} strokeWidth={1.8} className="inline" /> : <CheckCircle2 size={12} strokeWidth={1.8} className="inline" />}
                        {active ? " غیر فعال" : " فعال"}
                      </button>
                    </div>
                  )}
                  {protectedRow && <span className="text-[0.65rem] text-slate-400">محفوظ</span>}
                </div>

                {editing === u.id && (
                  <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 md:grid-cols-[1fr_1fr_auto]">
                    <label className="field"><span>نام</span><input value={editName} onChange={(e) => setEditName(e.target.value)} /></label>
                    <label className="field"><span>نیا پاس ورڈ (خالی = وہی)</span><input dir="ltr" type="password" value={editPassword} onChange={(e) => setEditPassword(e.target.value)} /></label>
                    <div className="flex items-end gap-2">
                      <button type="button" onClick={() => saveEdit(u)} disabled={busy === u.id} className="rounded-full bg-slate-900 px-3 py-2 text-xs font-semibold text-white">محفوظ</button>
                      <button type="button" onClick={() => setEditing(null)} className="rounded-full border border-slate-300 px-3 py-2 text-xs text-slate-600">منسوخ</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {shown.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              کوئی صارف نہیں ملا۔
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
