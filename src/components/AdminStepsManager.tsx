"use client";
import { useEffect, useState } from "react";
import { Plus, Play, Trash2, Pencil, ImageOff, Check, Upload } from "lucide-react";
import { FIQH_OPTIONS, poseLabel } from "@/lib/mediaPoses";

type MediaOption = { id: string; url: string; poseKey: string | null; fiqh: string };
type StepForm = {
  order: number;
  titleUr: string;
  titleEn: string;
  titleSk: string;
  textUr: string;
  textEn: string;
  textSk: string;
  arabic: string;
  tag: string;
  audioUrl: string;
  audioUrlSk: string;
  audioUrlAr: string;
  mediaId: string;
  repetitions: number;
  published: boolean;
};
type AdminStep = StepForm & { id: string; media: MediaOption | null };

const empty: StepForm = {
  order: 0,
  titleUr: "",
  titleEn: "",
  titleSk: "",
  textUr: "",
  textEn: "",
  textSk: "",
  arabic: "",
  tag: "",
  audioUrl: "",
  audioUrlSk: "",
  audioUrlAr: "",
  mediaId: "",
  repetitions: 1,
  published: true,
};

export default function AdminStepsManager({ section, prayerKey }: { section: string; prayerKey?: string }) {
  const [fiqh, setFiqh] = useState("hanafi");
  const [mediaItems, setMediaItems] = useState<MediaOption[]>([]);
  const [items, setItems] = useState<AdminStep[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<StepForm>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    fetch("/api/admin/media")
      .then((r) => r.json())
      .then((d) => setMediaItems(Array.isArray(d) ? d : []));
  }, []);

  const load = () => {
    const params = new URLSearchParams({ section, fiqh });
    if (prayerKey) params.set("prayerKey", prayerKey);
    fetch(`/api/admin/steps?${params.toString()}`)
      .then((r) => r.json())
      .then((d) => setItems(Array.isArray(d) ? d : []));
  };
  useEffect(() => {
    load();
  }, [fiqh, section, prayerKey]);

  const audioFields = [
    { key: "audioUrl" as const, label: "آڈیو (اردو آواز)" },
    { key: "audioUrlSk" as const, label: "آڈیو (سرائیکی آواز)" },
    { key: "audioUrlAr" as const, label: "آڈیو (عربی آواز)" },
  ];

  const uploadAudio = async (file: File, key: "audioUrl" | "audioUrlSk" | "audioUrlAr") => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f) => ({ ...f, [key]: data.url }));
  };

  const save = async () => {
    const payload = {
      section,
      prayerKey: prayerKey || null,
      fiqh,
      order: form.order,
      repetitions: form.repetitions,
      titleUr: form.titleUr,
      titleEn: form.titleEn,
      titleSk: form.titleSk,
      textUr: form.textUr,
      textEn: form.textEn,
      textSk: form.textSk,
      arabic: form.arabic,
      tag: form.tag || null,
      audioUrl: form.audioUrl,
      audioUrlSk: form.audioUrlSk,
      audioUrlAr: form.audioUrlAr,
      mediaId: form.mediaId || null,
      published: form.published && Boolean(form.mediaId),
    };
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/steps/${editing}` : "/api/admin/steps";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setForm({ ...empty, order: form.order + 1 });
    setEditing(null);
    setOpen(false);
    load();
  };

  const edit = (it: AdminStep) => {
    setForm({ ...empty, ...it, tag: it.tag || "", mediaId: it.mediaId || "" });
    setEditing(it.id);
    setOpen(true);
  };
  const del = async (id: string) => {
    await fetch(`/api/admin/steps/${id}`, { method: "DELETE" });
    load();
  };
  const update = async (id: string, data: Record<string, unknown>) => {
    await fetch(`/api/admin/steps/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  };
  const togglePub = async (it: AdminStep) => {
    await update(it.id, { published: !it.published });
    load();
  };
  const move = async (it: AdminStep, dir: number) => {
    const idx = items.findIndex((x) => x.id === it.id);
    const swap = items[idx + dir];
    if (!swap) return;
    await update(it.id, { order: swap.order });
    await update(swap.id, { order: it.order });
    load();
  };

  const selectedMedia = mediaItems.find((m) => m.id === form.mediaId);
  const shown = q.trim()
    ? items.filter((it) => `${it.titleUr} ${it.tag}`.includes(q.trim()))
    : items;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="seg w-full max-w-sm">
          {FIQH_OPTIONS.map((f) => (
            <button key={f.value} type="button" className="seg-btn" data-active={fiqh === f.value} onClick={() => setFiqh(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
        <span className="admin-badge font-inter" dir="ltr">
          {items.length}
        </span>
        <button
          type="button"
          className="btn-gold ms-auto"
          onClick={() => {
            setEditing(null);
            setForm({ ...empty, order: items.length + 1 });
            setOpen((o) => !o);
          }}
        >
          <Plus size={18} strokeWidth={1.8} />
          نیا مرحلہ
        </button>
      </div>

      {open && (
        <div className="card animate-fade space-y-4 p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="page-title text-lg">{editing ? "مرحلہ میں ترمیم" : "مرحلہ شامل کریں"}</h3>
            <span className="admin-badge" data-tone="gold">
              {FIQH_OPTIONS.find((f) => f.value === fiqh)?.label}
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <label className="field">
              <span>عنوان (اردو)</span>
              <input value={form.titleUr} onChange={(e) => setForm({ ...form, titleUr: e.target.value })} />
            </label>
            <label className="field">
              <span>عنوان (سرائیکی)</span>
              <input value={form.titleSk} onChange={(e) => setForm({ ...form, titleSk: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>ہدایت (اردو)</span>
              <textarea rows={3} value={form.textUr} onChange={(e) => setForm({ ...form, textUr: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>ہدایت (سرائیکی)</span>
              <textarea rows={3} value={form.textSk} onChange={(e) => setForm({ ...form, textSk: e.target.value })} />
            </label>
            <label className="field">
              <span>Title (English)</span>
              <input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
            </label>
            <label className="field">
              <span>Instruction (English)</span>
              <input dir="ltr" value={form.textEn} onChange={(e) => setForm({ ...form, textEn: e.target.value })} />
            </label>
            <label className="field md:col-span-2">
              <span>عربی ذکر</span>
              <textarea
                dir="rtl"
                rows={3}
                className="font-amiri text-lg"
                value={form.arabic}
                onChange={(e) => setForm({ ...form, arabic: e.target.value })}
              />
            </label>
            <label className="field">
              <span>ٹیگ (فرض / سنت / خاموشی)</span>
              <input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value })} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field">
                <span>ترتیب</span>
                <input dir="ltr" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
              </label>
              <label className="field">
                <span>تکرار</span>
                <input
                  dir="ltr"
                  type="number"
                  value={form.repetitions}
                  onChange={(e) => setForm({ ...form, repetitions: Number(e.target.value) })}
                />
              </label>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm text-[color:var(--muted)]">تصویر (مرد)</span>
              {!form.mediaId && (
                <span className="admin-badge" data-tone="danger">
                  <ImageOff size={13} strokeWidth={1.8} />
                  تصویر موجود نہیں
                </span>
              )}
            </div>
            <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto rounded-2xl border border-[color:var(--border)] p-2 sm:grid-cols-6">
              {mediaItems.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setForm({ ...form, mediaId: m.id })}
                  title={poseLabel(m.poseKey)}
                  className={`relative overflow-hidden rounded-xl border-2 ${
                    form.mediaId === m.id ? "border-[color:var(--gold)]" : "border-transparent"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={poseLabel(m.poseKey)} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                  {form.mediaId === m.id && (
                    <span className="absolute end-1 top-1 rounded-full bg-[color:var(--gold)] p-0.5 text-[#0F1535]">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  )}
                </button>
              ))}
              {mediaItems.length === 0 && (
                <p className="col-span-full p-3 text-center text-xs text-[color:var(--muted)]">
                  پہلے تصاویر میں مرد کی تصویر اپلوڈ کریں۔
                </p>
              )}
            </div>
            {selectedMedia && <p className="text-xs text-[color:var(--muted)]">{poseLabel(selectedMedia.poseKey)}</p>}
          </div>

          <div className="space-y-3">
            {audioFields.map((af) => (
              <div key={af.key} className="space-y-2">
                <div className="grid gap-2 md:grid-cols-[1fr_auto]">
                  <label className="field">
                    <span>{af.label}</span>
                    <input
                      dir="ltr"
                      placeholder="/uploads/..."
                      value={form[af.key]}
                      onChange={(e) => setForm({ ...form, [af.key]: e.target.value })}
                    />
                  </label>
                  <div className="mt-5 flex items-start gap-2">
                    <label className="btn-outline cursor-pointer">
                      <Upload size={16} strokeWidth={1.8} />
                      اپلوڈ
                      <input
                        type="file"
                        accept="audio/*"
                        hidden
                        onChange={(e) => e.target.files?.[0] && uploadAudio(e.target.files[0], af.key)}
                      />
                    </label>
                    {form[af.key] && (
                      <button
                        type="button"
                        className="btn-ghost text-[color:var(--danger)]"
                        onClick={() => setForm({ ...form, [af.key]: "" })}
                      >
                        <Trash2 size={16} strokeWidth={1.8} />
                        حذف
                      </button>
                    )}
                  </div>
                </div>
                {form[af.key] && (
                  <div className="arabic-box space-y-2">
                    <div className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
                      <Play size={14} strokeWidth={1.8} />
                      {form[af.key].split(/[\s|,]+/).filter(Boolean).length} فائل
                    </div>
                    {form[af.key]
                      .split(/[\s|,]+/)
                      .filter(Boolean)
                      .map((u) => (
                        <audio key={u} src={u} controls preload="none" className="w-full" />
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[color:var(--border)] pt-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                disabled={!form.mediaId}
              />
              شائع کریں
            </label>
            {!form.mediaId && <span className="text-xs text-[color:var(--danger)]">شائع کرنے کے لیے تصویر ضروری ہے</span>}
            <div className="ms-auto flex gap-2">
              <button type="button" onClick={save} className="btn-gold">
                {editing ? "تبدیل محفوظ کریں" : "محفوظ کریں"}
              </button>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setEditing(null);
                  setForm({ ...empty });
                  setOpen(false);
                }}
              >
                منسوخ
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label className="field">
          <span>مرحلہ تلاش کریں (مثلاً «رکعت 2» یا «فاتحہ»)</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="رکعت 2" />
        </label>
        {shown.map((it) => {
          const i = items.findIndex((x) => x.id === it.id);
          return (
          <div key={it.id} className="card flex items-center justify-between gap-3 p-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="icon-tile h-9 w-9 rounded-xl font-inter text-sm" dir="ltr">
                {it.order}
              </span>
              {it.media?.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.media.url} alt="" loading="lazy" className="h-12 w-16 rounded-lg object-cover" />
              ) : (
                <span className="flex h-12 w-16 items-center justify-center rounded-lg bg-[color:var(--photo)] text-[color:var(--muted)]">
                  <ImageOff size={16} strokeWidth={1.8} />
                </span>
              )}
              <div className="min-w-0">
                <div className="truncate font-semibold text-[color:var(--ink)]">{it.titleUr || "(بغیر عنوان)"}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1">
                  {it.tag && <span className="admin-badge" data-tone="gold">{it.tag}</span>}
                  {it.audioUrl || it.audioUrlSk || it.audioUrlAr ? (
                    <>
                      {it.audioUrl && <span className="admin-badge" data-tone="green">اردو</span>}
                      {it.audioUrlSk && <span className="admin-badge" data-tone="green">سرائیکی</span>}
                      {it.audioUrlAr && <span className="admin-badge" data-tone="gold">عربی</span>}
                    </>
                  ) : (
                    <span className="admin-badge" data-tone="danger">آڈیو نہیں</span>
                  )}
                  {!it.media && <span className="admin-badge" data-tone="danger">تصویر نہیں</span>}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
              <button
                type="button"
                onClick={() => togglePub(it)}
                disabled={!it.media}
                className="admin-badge disabled:opacity-40"
                data-tone={it.published ? "green" : undefined}
              >
                {it.published ? "شائع" : "مسودہ"}
              </button>
              <button type="button" onClick={() => move(it, -1)} disabled={i === 0} className="btn-ghost px-2" aria-label="اوپر">
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(it, 1)}
                disabled={i === items.length - 1}
                className="btn-ghost px-2"
                aria-label="نیچے"
              >
                ↓
              </button>
              <button type="button" onClick={() => edit(it)} className="btn-outline px-3 text-xs">
                <Pencil size={14} strokeWidth={1.8} />
                ترمیم
              </button>
              <button type="button" onClick={() => del(it.id)} className="btn-ghost px-2 text-[color:var(--danger)]" aria-label="حذف">
                <Trash2 size={16} strokeWidth={1.8} />
              </button>
            </div>
          </div>
          );
        })}
        {shown.length === 0 && (
          <div className="card p-8 text-center text-sm text-[color:var(--muted)]">اس فقہ میں کوئی مرحلہ نہیں ہے۔</div>
        )}
      </div>
    </div>
  );
}
