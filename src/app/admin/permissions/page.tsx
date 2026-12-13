"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { PERMISSIONS, type PermissionKey, roleLabel } from "@/lib/roles";
import { Check, ShieldCheck, Save } from "lucide-react";

type AdminRow = {
  id: string;
  email: string;
  name: string | null;
  status: string;
  permissions: PermissionKey[];
};

export default function AdminPermissions() {
  const [isSuper, setIsSuper] = useState<boolean | null>(null);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [activeId, setActiveId] = useState("");
  const [checked, setChecked] = useState<PermissionKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () =>
    fetch("/api/admin/permissions")
      .then((r) => (r.ok ? r.json() : []))
      .then((d) => {
        const list = Array.isArray(d) ? d : [];
        setAdmins(list);
        if (list.length) {
          const first = list.find((a: AdminRow) => a.id === activeId) ?? list[0];
          setActiveId(first.id);
          setChecked(first.permissions);
        }
      });

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setIsSuper(d.user?.role === "SUPER_ADMIN"))
      .catch(() => setIsSuper(false));
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (row: AdminRow) => {
    setActiveId(row.id);
    setChecked(row.permissions);
    setMsg("");
  };

  const toggle = (key: PermissionKey) => {
    setChecked((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const save = async () => {
    if (!activeId) return;
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/admin/permissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: activeId, permissions: checked }),
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg("اجازتیں محفوظ نہیں ہوئیں۔");
      return;
    }
    setMsg("اجازتیں محفوظ ہو گئیں۔ اگلی درخواست پر نئی اجازت نافذ ہو گی۔");
    load();
  };

  if (isSuper === false) {
    return (
      <AdminShell>
        <div className="admin-light rounded-3xl bg-[#f6f7fb] p-8 text-center text-slate-600">
          یہ صفحہ صرف سپر ایڈمن کے لیے ہے۔
        </div>
      </AdminShell>
    );
  }

  const active = admins.find((a) => a.id === activeId);

  return (
    <AdminShell>
      <div className="admin-light -mx-1 rounded-3xl bg-[#f6f7fb] p-4 sm:p-6">
        <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-slate-400">Permissions</p>
        <h1 className="text-2xl font-bold leading-9 text-slate-900">اجازت مینجمنٹ</h1>
        <p className="mt-1 text-xs leading-6 text-slate-500">
          ہر ایڈمن کے لیے الگ اجازتیں مقرر کریں۔ ہر تبدیلی بیک اینڈ پر بھی چیک ہوتی ہے۔
        </p>

        {msg && <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-6 text-emerald-800">{msg}</div>}

        {admins.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            کوئی ایڈمن موجود نہیں۔ پہلے ایڈمن مینجمنٹ سے ایک صارف کو ایڈمن بنائیں۔
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[18rem_1fr]">
            <div className="space-y-2">
              {admins.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => choose(row)}
                  className={`w-full rounded-2xl border p-3 text-start transition ${row.id === activeId ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white hover:border-amber-200"}`}
                >
                  <span className="block truncate text-sm font-semibold text-slate-900">{row.name || row.email}</span>
                  <span className="mt-0.5 block truncate text-[0.65rem] text-slate-500" dir="ltr">{row.email}</span>
                  <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[0.6rem] text-slate-600">
                    {row.permissions.length} اجازتیں · {roleLabel("ADMIN")}
                  </span>
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">{active?.name || active?.email || "ایڈمن"}</h2>
                  <p className="text-[0.65rem] text-slate-500" dir="ltr">{active?.email}</p>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setChecked([...PERMISSIONS.map((p) => p.key)])} className="rounded-full border border-slate-200 px-2.5 py-1 text-[0.65rem] text-slate-600">سب دیں</button>
                  <button type="button" onClick={() => setChecked([])} className="rounded-full border border-slate-200 px-2.5 py-1 text-[0.65rem] text-slate-600">سب ہٹائیں</button>
                </div>
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {PERMISSIONS.map((p) => {
                  const on = checked.includes(p.key);
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => toggle(p.key)}
                      aria-pressed={on}
                      className={`flex items-start gap-3 rounded-xl border p-3 text-start transition ${on ? "border-emerald-300 bg-emerald-50" : "border-slate-200 bg-slate-50 hover:border-slate-300"}`}
                    >
                      <span className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-md border ${on ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300 bg-white text-transparent"}`}>
                        <Check size={13} strokeWidth={2.4} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-slate-800">{p.label}</span>
                        <span className="mt-0.5 block text-[0.65rem] leading-5 text-slate-500">{p.hint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <button type="button" onClick={save} disabled={busy || !active} className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">
                <Save size={15} strokeWidth={1.8} />
                {busy ? "محفوظ ہو رہا ہے…" : "اجازتیں محفوظ کریں"}
              </button>
            </div>
          </div>
        )}

        <p className="mt-5 flex items-center gap-2 text-[0.65rem] leading-5 text-slate-400">
          <ShieldCheck size={14} strokeWidth={1.8} />
          سپر ایڈمن کو ہر اجازت حاصل ہے۔ کوئی ایڈمن اپنی اجازت خود نہیں بڑھا سکتا۔
        </p>
      </div>
    </AdminShell>
  );
}
