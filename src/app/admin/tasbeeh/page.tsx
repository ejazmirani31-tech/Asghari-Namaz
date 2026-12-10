"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Plus, Pencil, Trash2 } from "lucide-react";

const empty = { order: 0, nameUr: "", nameEn: "", nameSk: "", arabic: "", target: 33 };

const fields: { key: keyof typeof empty; label: string; type?: "number" | "ltr" | "arabic" }[] = [
  { key: "order", label: "ترتیب", type: "number" },
  { key: "nameUr", label: "نام (اردو)" },
  { key: "nameSk", label: "نام (سرائیکی)" },
  { key: "nameEn", label: "نام (English)", type: "ltr" },
  { key: "target", label: "ہدف (تعداد)", type: "number" },
  { key: "arabic", label: "عربی متن", type: "arabic" },
];

export default function AdminTasbeeh() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const load = () =>
    fetch("/api/admin/tasbeeh")
      .then((r) => r.json())
      .then(setItems);
  useEffect(() => {
    load();
  }, []);
  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/tasbeeh/${editing}` : "/api/admin/tasbeeh";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...empty });
    setEditing(null);
    load();
  };
  const edit = (it: any) => {
    setForm({ ...it });
    setEditing(it.id);
  };
  const del = async (id: string) => {
    await fetch(`/api/admin/tasbeeh/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">تسبیح</h1>
      <p className="admin-sub">تسبیحات اور ہر ایک کا ہدف۔</p>

      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          {fields.map((f) => (
            <label key={f.key} className={`field ${f.type === "arabic" ? "md:col-span-2" : ""}`}>
              <span>{f.label}</span>
              {f.type === "arabic" ? (
                <textarea
                  dir="rtl"
                  rows={2}
                  className="font-amiri text-lg"
                  value={form[f.key] ?? ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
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
                setForm({ ...empty });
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
              <div className="truncate font-semibold">{it.nameUr}</div>
              <div className="font-inter text-xs text-[color:var(--muted)]" dir="ltr">
                {it.target}
              </div>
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
