"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Plus, Pencil, Trash2 } from "lucide-react";

const emptyP = {
  key: "",
  order: 0,
  nameUr: "",
  nameEn: "",
  nameSk: "",
  rakats: "",
  categoryUr: "",
  categoryEn: "",
  introUr: "",
  introEn: "",
  introSk: "",
};

const fields: { key: keyof typeof emptyP; label: string; type?: "number" | "area" | "ltr" }[] = [
  { key: "key", label: "شناخت (fajr)", type: "ltr" },
  { key: "order", label: "ترتیب", type: "number" },
  { key: "nameUr", label: "نام (اردو)" },
  { key: "nameSk", label: "نام (سرائیکی)" },
  { key: "nameEn", label: "نام (English)", type: "ltr" },
  { key: "rakats", label: "رکعات" },
  { key: "categoryUr", label: "قسم (اردو)" },
  { key: "categoryEn", label: "قسم (English)", type: "ltr" },
  { key: "introUr", label: "تعارف (اردو)", type: "area" },
  { key: "introSk", label: "تعارف (سرائیکی)", type: "area" },
  { key: "introEn", label: "تعارف (English)", type: "area" },
];

export default function AdminPrayers() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...emptyP });
  const [editing, setEditing] = useState<string | null>(null);

  const load = () =>
    fetch("/api/admin/prayers")
      .then((r) => r.json())
      .then(setItems);
  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/prayers/${editing}` : "/api/admin/prayers";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...emptyP });
    setEditing(null);
    load();
  };
  const edit = (it: any) => {
    setForm({ ...it });
    setEditing(it.id);
  };
  const del = async (id: string) => {
    await fetch(`/api/admin/prayers/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">نمازوں کی معلومات</h1>
      <p className="admin-sub">نام، رکعات اور تعارف۔</p>

      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          {fields.map((f) => (
            <label key={f.key} className={`field ${f.type === "area" ? "md:col-span-2" : ""}`}>
              <span>{f.label}</span>
              {f.type === "area" ? (
                <textarea rows={2} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : (
                <input
                  dir={f.type === "ltr" ? "ltr" : undefined}
                  type={f.type === "number" ? "number" : "text"}
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.key]: f.type === "number" ? Number(e.target.value) : e.target.value })}
                />
              )}
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={save} className="btn-gold">
            <Plus size={18} strokeWidth={1.8} />
            {editing ? "تبدیل کریں" : "شامل کریں"}
          </button>
          {editing && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setEditing(null);
                setForm({ ...emptyP });
              }}
            >
              منسوخ
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {items.map((it) => (
          <div key={it.id} className="card flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <div className="truncate font-semibold">
                {it.nameUr} <span className="font-inter text-xs text-[color:var(--muted)]" dir="ltr">({it.key})</span>
              </div>
              <div className="text-xs text-[color:var(--muted)]">{it.rakats}</div>
            </div>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={() => edit(it)} className="btn-outline px-3 text-xs">
                <Pencil size={14} strokeWidth={1.8} />
                ترمیم
              </button>
              <button type="button" onClick={() => del(it.id)} className="btn-ghost px-2 text-[color:var(--danger)]" aria-label="حذف">
                <Trash2 size={15} strokeWidth={1.8} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
