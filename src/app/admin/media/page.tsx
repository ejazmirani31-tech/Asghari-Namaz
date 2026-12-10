"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { FIQH_OPTIONS, POSES, fiqhLabel, poseLabel } from "@/lib/mediaPoses";
import { Images, Trash2, Upload, ShieldCheck } from "lucide-react";

export default function AdminMedia() {
  const [items, setItems] = useState<any[]>([]);
  const [form, setForm] = useState({ poseKey: POSES[0].key, fiqh: "hanafi", altUr: "" });
  const [file, setFile] = useState<File | null>(null);
  const [maleConfirmed, setMaleConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () =>
    fetch("/api/admin/media")
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d) ? d : []));
  useEffect(() => {
    load();
  }, []);

  const upload = async () => {
    if (!file || !maleConfirmed) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("poseKey", form.poseKey);
    fd.append("fiqh", form.fiqh);
    fd.append("altUr", form.altUr);
    await fetch("/api/admin/media", { method: "POST", body: fd });
    setBusy(false);
    setFile(null);
    setMaleConfirmed(false);
    load();
  };

  return (
    <AdminShell>
      <h1 className="admin-title">تصاویر</h1>
      <p className="admin-sub">صرف بالغ مرد کی تصویر۔ تصویر کے بغیر مرحلہ شائع نہیں ہوتا۔</p>

      <div className="card space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <label className="field">
            <span>پوز (مرحلہ)</span>
            <select value={form.poseKey} onChange={(e) => setForm({ ...form, poseKey: e.target.value })}>
              {POSES.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>فقہ</span>
            <select value={form.fiqh} onChange={(e) => setForm({ ...form, fiqh: e.target.value })}>
              {FIQH_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>تصویر کی تفصیل (alt)</span>
            <input value={form.altUr} onChange={(e) => setForm({ ...form, altUr: e.target.value })} />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="btn-outline cursor-pointer">
            <Upload size={16} strokeWidth={1.8} />
            {file ? file.name : "تصویر منتخب کریں"}
            <input type="file" accept="image/*" hidden onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={maleConfirmed} onChange={(e) => setMaleConfirmed(e.target.checked)} />
            یہ مرد کی تصویر ہے
          </label>
          <button type="button" onClick={upload} disabled={!file || !maleConfirmed || busy} className="btn-gold ms-auto disabled:opacity-40">
            <ShieldCheck size={18} strokeWidth={1.8} />
            {busy ? "اپلوڈ ہو رہی ہے…" : "اپلوڈ کریں"}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {items.map((m) => (
          <div key={m.id} className="card overflow-hidden p-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.altUr || poseLabel(m.poseKey)} loading="lazy" className="aspect-[16/10] w-full object-cover" />
            <div className="space-y-2 p-3">
              <div className="truncate text-sm font-semibold">{poseLabel(m.poseKey)}</div>
              <div className="flex items-center gap-1">
                <span className="admin-badge" data-tone="gold">
                  {fiqhLabel(m.fiqh)}
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch(`/api/admin/media/${m.id}`, { method: "DELETE" });
                    load();
                  }}
                  className="btn-ghost ms-auto px-2 text-[color:var(--danger)]"
                  aria-label="حذف"
                >
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {items.length === 0 && (
        <div className="card mt-5 flex flex-col items-center gap-2 p-10 text-center text-sm text-[color:var(--muted)]">
          <Images size={22} strokeWidth={1.8} />
          کوئی تصویر نہیں ہے۔
        </div>
      )}
    </AdminShell>
  );
}
