"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import AdminStepsManager from "@/components/AdminStepsManager";
import { Pencil, Trash2, Upload } from "lucide-react";

const empty = { textUr: "", textEn: "", textSk: "", arabic: "", audioUrl: "", published: true };

export default function AdminJumuah() {
  const [khutbas, setKhutbas] = useState<any[]>([]);
  const [form, setForm] = useState<any>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);

  const load = () =>
    fetch("/api/admin/khutba")
      .then((r) => r.json())
      .then(setKhutbas);
  useEffect(() => {
    load();
  }, []);

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f: any) => ({ ...f, audioUrl: data.url }));
  };

  const save = async () => {
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/khutba/${editing}` : "/api/admin/khutba";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setForm({ ...empty });
    setEditing(null);
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">جمعہ و خطبہ</h1>
      <p className="admin-sub">جمعہ کے دس مراحل، پھر خطبے کا متن اور آڈیو۔</p>

      <AdminStepsManager section="jumuah" />

      <section className="mt-8 space-y-3">
        <h2 className="page-title text-xl">خطبے کا متن</h2>
        <div className="card space-y-3 p-4">
          <div className="grid gap-3 md:grid-cols-2">
            <label className="field md:col-span-2">
              <span>خطبہ (اردو)</span>
              <textarea rows={4} value={form.textUr} onChange={(e) => setForm({ ...form, textUr: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>خطبہ (سرائیکی)</span>
              <textarea rows={3} value={form.textSk} onChange={(e) => setForm({ ...form, textSk: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>خطبہ (English)</span>
              <textarea dir="ltr" rows={3} value={form.textEn} onChange={(e) => setForm({ ...form, textEn: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>عربی متن</span>
              <textarea
                dir="rtl"
                rows={3}
                className="font-amiri text-lg"
                value={form.arabic}
                onChange={(e) => setForm({ ...form, arabic: e.target.value })}
              />
            </label>
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <label className="field">
              <span>آڈیو (مرد کی آواز)</span>
              <input dir="ltr" value={form.audioUrl} onChange={(e) => setForm({ ...form, audioUrl: e.target.value })} />
            </label>
            <label className="btn-outline mt-5 cursor-pointer self-start">
              <Upload size={16} strokeWidth={1.8} />
              اپلوڈ
              <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
            </label>
          </div>
          {form.audioUrl && <audio src={form.audioUrl} controls className="w-full" />}

          <div className="flex flex-wrap items-center gap-3 border-t border-[color:var(--border)] pt-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              شائع کریں
            </label>
            <div className="ms-auto flex gap-2">
              <button type="button" onClick={save} className="btn-gold">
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
        </div>

        <div className="space-y-2">
          {khutbas.map((k) => (
            <div key={k.id} className="card flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="truncate text-sm">{k.textUr || "(خالی)"}</div>
                <div className="mt-1 flex gap-1">
                  <span className="admin-badge" data-tone={k.published ? "green" : undefined}>{k.published ? "شائع" : "مسودہ"}</span>
                  {k.audioUrl && <span className="admin-badge" data-tone="gold">آڈیو</span>}
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setForm({ ...k });
                    setEditing(k.id);
                  }}
                  className="btn-outline px-3 text-xs"
                >
                  <Pencil size={14} strokeWidth={1.8} />
                  ترمیم
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/khutba/${k.id}`, { method: "DELETE" });
                    load();
                  }}
                  className="btn-ghost px-2 text-[color:var(--danger)]"
                  aria-label="حذف"
                >
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </AdminShell>
  );
}
