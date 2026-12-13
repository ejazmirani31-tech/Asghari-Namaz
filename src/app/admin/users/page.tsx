"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { KeyRound, Plus, ShieldCheck, Trash2, UserRound } from "lucide-react";

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
};

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/admin/users")
      .then((r) => r.json())
      .then((d) => setUsers(Array.isArray(d) ? d : []));
  useEffect(() => {
    load();
  }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, name, password }),
    });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) {
      setMsg(
        data.error === "email exists"
          ? "یہ ای میل پہلے سے موجود ہے۔"
          : data.error === "weak password"
            ? "پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔"
            : "صارف نہیں بن سکا۔ ای میل درست کریں۔",
      );
      return;
    }
    setEmail("");
    setName("");
    setPassword("");
    setMsg("نیا یوزر اکاؤنٹ بن گیا۔ اب وہ یوزر لاگ ان سے داخل ہو سکتا ہے۔");
    load();
  };

  const startEdit = (u: UserRow) => {
    setEditing(u.id);
    setEditName(u.name || "");
    setEditPassword("");
    setMsg("");
  };

  const saveEdit = async (u: UserRow) => {
    setBusy(true);
    const res = await fetch(`/api/admin/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: editName, password: editPassword }),
    });
    setBusy(false);
    if (!res.ok) {
      setMsg("تبدیلی محفوظ نہیں ہوئی۔ پاس ورڈ کم از کم 8 حروف کا ہونا چاہیے۔");
      return;
    }
    setEditing(null);
    setMsg("یوزر کی تبدیلیاں محفوظ ہو گئیں۔");
    load();
  };

  const remove = async (u: UserRow) => {
    if (!window.confirm(`${u.email} کو حذف کریں؟`)) return;
    const res = await fetch(`/api/admin/users/${u.id}`, { method: "DELETE" });
    if (!res.ok) {
      setMsg("یہ اکاؤنٹ حذف نہیں ہو سکتا۔");
      return;
    }
    setMsg("یوزر اکاؤنٹ حذف ہو گیا۔");
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">یوزر مینجمنٹ</h1>
      <p className="admin-sub">
        عام سیکھنے والوں کے اکاؤنٹ بنائیں۔ یہ صارفین صرف نماز، وضو، دعا اور اذکار دیکھ سکتے ہیں۔ ایڈمن صفحات ان کے لیے بند ہیں۔
      </p>

      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      <form onSubmit={create} className="card space-y-3 p-4">
        <h2 className="flex items-center gap-2 font-semibold text-[color:var(--gold)]">
          <Plus size={17} strokeWidth={1.8} />
          نیا یوزر
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="field">
            <span>ای میل</span>
            <input dir="ltr" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">
            <span>نام</span>
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span>پاس ورڈ (کم از کم 8 حروف)</span>
            <input
              dir="ltr"
              type="password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
        </div>
        <button type="submit" className="btn-gold" disabled={busy}>
          <UserRound size={17} strokeWidth={1.8} />
          یوزر بنائیں
        </button>
      </form>

      <div className="mt-4 space-y-2">
        {users.map((u) => {
          const admin = u.role !== "USER";
          return (
            <div key={u.id} className="card space-y-3 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="icon-tile h-10 w-10 rounded-xl">
                  {admin ? <ShieldCheck size={17} strokeWidth={1.8} /> : <UserRound size={17} strokeWidth={1.8} />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{u.name || u.email}</div>
                  <div className="truncate text-xs text-[color:var(--muted)]" dir="ltr">
                    {u.email}
                  </div>
                </div>
                <span className="admin-badge" data-tone={admin ? "gold" : "green"}>
                  {admin ? "سپر ایڈمن" : "یوزر"}
                </span>
                {admin ? (
                  <span className="text-xs text-[color:var(--muted)]">محفوظ اکاؤنٹ</span>
                ) : (
                  <div className="flex gap-1">
                    <button type="button" onClick={() => startEdit(u)} className="btn-outline px-3 text-xs">
                      <KeyRound size={14} strokeWidth={1.8} />
                      ترمیم / پاس ورڈ
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(u)}
                      className="btn-ghost px-2 text-[color:var(--danger)]"
                      aria-label="حذف"
                    >
                      <Trash2 size={15} strokeWidth={1.8} />
                    </button>
                  </div>
                )}
              </div>

              {editing === u.id && (
                <div className="grid gap-3 border-t border-[color:var(--border)] pt-3 md:grid-cols-[1fr_1fr_auto]">
                  <label className="field">
                    <span>نام</span>
                    <input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </label>
                  <label className="field">
                    <span>نیا پاس ورڈ (خالی چھوڑیں تو وہی رہے گا)</span>
                    <input
                      dir="ltr"
                      type="password"
                      value={editPassword}
                      onChange={(e) => setEditPassword(e.target.value)}
                    />
                  </label>
                  <div className="flex items-end gap-2">
                    <button type="button" className="btn-gold text-xs" onClick={() => saveEdit(u)} disabled={busy}>
                      محفوظ کریں
                    </button>
                    <button type="button" className="btn-outline text-xs" onClick={() => setEditing(null)}>
                      منسوخ
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
