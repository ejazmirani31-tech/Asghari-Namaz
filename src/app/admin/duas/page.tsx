"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Plus, Pencil, Trash2, Upload } from "lucide-react";

const empty = {
  order: 0,
  titleUr: "",
  titleEn: "",
  titleSk: "",
  arabic: "",
  translit: "",
  bodyUr: "",
  bodyEn: "",
  bodySk: "",
  audioUrl: "",
  audioUrlAr: "",
  category: "daily",
};

const fields: { key: keyof typeof empty; label: string; type?: "number" | "area" | "ltr" | "arabic" }[] = [
  { key: "order", label: "ترتیب", type: "number" },
  { key: "titleUr", label: "عنوان (اردو)" },
  { key: "titleSk", label: "عنوان (سرائیکی)" },
  { key: "titleEn", label: "عنوان (English)", type: "ltr" },
  { key: "category", label: "قسم (daily)", type: "ltr" },
  { key: "arabic", label: "عربی دعا", type: "arabic" },
  { key: "translit", label: "تلفظ (English)", type: "ltr" },
  { key: "bodyUr", label: "ترجمہ (اردو)", type: "area" },
  { key: "bodySk", label: "ترجمہ (سرائیکی)", type: "area" },
  { key: "bodyEn", label: "ترجمہ (English)", type: "area" },
];

export default function AdminDuas() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const load = () =>
    fetch("/api/admin/duas")
      .then((r) => r.json())
      .then(setItems);
  useEffect(() => {
    load();
  }, []);
  const upload = async (file: File, field: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f: any) => ({ ...f, [field]: data.url }));
  };
  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/duas/${editing}` : "/api/admin/duas";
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
    await fetch(`/api/admin/duas/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">دعائیں</h1>
      <p className="admin-sub">عربی متن کے ساتھ مرد کی آواز میں آڈیو شامل کریں۔</p>

      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          {fields.map((f) => (
            <label
              key={f.key}
              className={`field ${f.type === "area" || f.type === "arabic" ? "md:col-span-2" : ""}`}
            >
              <span>{f.label}</span>
              {f.type === "area" ? (
                <textarea rows={3} value={form[f.key] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              ) : f.type === "arabic" ? (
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

        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <label className="field">
            <span>آڈیو (مرد کی آواز)</span>
            <input dir="ltr" value={form.audioUrl} onChange={(e) => setForm({ ...form, audioUrl: e.target.value })} />
          </label>
          <label className="btn-outline mt-5 cursor-pointer self-start">
            <Upload size={16} strokeWidth={1.8} />
            اپلوڈ
            <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "audioUrl")} />
          </label>
        </div>
        {form.audioUrl && <audio src={form.audioUrl} controls className="w-full" />}

        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <label className="field">
            <span>عربی آڈیو (مرد کی آواز)</span>
            <input dir="ltr" value={form.audioUrlAr} onChange={(e) => setForm({ ...form, audioUrlAr: e.target.value })} />
          </label>
          <label className="btn-outline mt-5 cursor-pointer self-start">
            <Upload size={16} strokeWidth={1.8} />
            اپلوڈ
            <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], "audioUrlAr")} />
          </label>
        </div>
        {form.audioUrlAr && <audio src={form.audioUrlAr} controls className="w-full" />}

        <div className="flex gap-2 border-t border-[color:var(--border)] pt-3">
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
              <div className="truncate font-semibold">{it.titleUr}</div>
              <div className="mt-1 flex gap-1">
                <span className="admin-badge" data-tone="gold">
                  {it.category}
                </span>
                {it.audioUrl ? <span className="admin-badge" data-tone="green">آڈیو</span> : <span className="admin-badge" data-tone="danger">آڈیو نہیں</span>}
                {it.audioUrlAr && <span className="admin-badge" data-tone="green">عربی آڈیو</span>}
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
