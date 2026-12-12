"use client";
import { useEffect, useState } from "react";
import type { Khutba } from "@/components/KhutbaSection";
import { Check, ImagePlus, Play, Save, Trash2, Upload } from "lucide-react";

const AUDIO_FIELDS = [
  { key: "audioUrl", label: "عربی خطبہ (مرد کی آواز)" },
  { key: "audioUrlUr", label: "اردو ترجمہ آڈیو (مرد کی آواز)" },
  { key: "audioUrlSk", label: "سرائیکی ترجمہ آڈیو (مرد کی آواز)" },
] as const;

type AudioField = (typeof AUDIO_FIELDS)[number]["key"];
type Form = Omit<Khutba, "id" | "published"> & { id: string; published: boolean };

function toForm(k: Khutba): Form {
  return {
    id: k.id,
    slug: k.slug,
    order: k.order,
    titleUr: k.titleUr,
    titleEn: k.titleEn,
    titleSk: k.titleSk,
    arabic: k.arabic,
    textUr: k.textUr,
    textEn: k.textEn,
    textSk: k.textSk,
    sourceRef: k.sourceRef,
    audioUrl: k.audioUrl,
    audioUrlUr: k.audioUrlUr,
    audioUrlSk: k.audioUrlSk,
    imageUrl: k.imageUrl,
    published: k.published,
  };
}

// Edits each Friday khutba on its own: Arabic, Urdu and Saraiki text, one
// photo, and one male recording per language. A chosen file is played before
// it is saved, and every change is written to the database.
export default function KhutbaManager() {
  const [items, setItems] = useState<Khutba[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [activeId, setActiveId] = useState("");
  const [pendingAudio, setPendingAudio] = useState<{ field: AudioField; file: File; url: string } | null>(null);
  const [pendingImage, setPendingImage] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = async (keepId?: string) => {
    const res = await fetch("/api/admin/khutba");
    const data = await res.json();
    const list: Khutba[] = Array.isArray(data) ? data : [];
    setItems(list);
    const chosen = list.find((k) => k.id === (keepId || activeId)) ?? list[0];
    if (chosen) {
      setActiveId(chosen.id);
      setForm(toForm(chosen));
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choose = (k: Khutba) => {
    setActiveId(k.id);
    setForm(toForm(k));
    setPendingAudio(null);
    setPendingImage(null);
    setMsg("");
  };

  const chooseAudio = (field: AudioField, file: File) => {
    if (pendingAudio) URL.revokeObjectURL(pendingAudio.url);
    setMsg("");
    setPendingAudio({ field, file, url: URL.createObjectURL(file) });
  };

  const confirmAudio = async () => {
    if (!pendingAudio || !form) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", pendingAudio.file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    setBusy(false);
    if (!data.url) {
      setMsg(data.error || "آڈیو اپلوڈ نہیں ہوئی۔ MP3 یا WAV منتخب کریں۔");
      return;
    }
    setForm({ ...form, [pendingAudio.field]: data.url });
    URL.revokeObjectURL(pendingAudio.url);
    setPendingAudio(null);
    setMsg("آڈیو اپلوڈ ہو گئی۔ اب «تبدیلیں محفوظ کریں» دبائیں۔");
  };

  const chooseImage = (file: File) => {
    if (pendingImage) URL.revokeObjectURL(pendingImage.url);
    setMsg("");
    setPendingImage({ file, url: URL.createObjectURL(file) });
  };

  const confirmImage = async () => {
    if (!pendingImage || !form) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("file", pendingImage.file);
    fd.append("slug", form.slug || "khutba");
    const res = await fetch("/api/admin/khutba-image", { method: "POST", body: fd });
    const data = await res.json();
    setBusy(false);
    if (!data.url) {
      setMsg(data.error || "تصویر اپلوڈ نہیں ہوئی۔");
      return;
    }
    setForm({ ...form, imageUrl: data.url });
    URL.revokeObjectURL(pendingImage.url);
    setPendingImage(null);
    setMsg("تصویر اپلوڈ ہو گئی۔ اب «تبدیلیں محفوظ کریں» دبائیں۔");
  };

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/admin/khutba/${form.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setBusy(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || "محفوظ نہیں ہوا۔");
      return;
    }
    setMsg("تبدیلیاں محفوظ ہو گئیں۔");
    await load(form.id);
  };

  if (!items.length) {
    return <div className="card p-8 text-center text-sm text-muted">کوئی خطبہ محفوظ نہیں ہے۔</div>;
  }

  return (
    <div className="space-y-4">
      {/* One card per khutbah: manage each one alone. */}
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => choose(k)}
            className="card flex items-center gap-3 p-3 text-start"
            style={activeId === k.id ? { borderColor: "rgba(232,201,143,0.6)" } : undefined}
          >
            {k.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={k.imageUrl} alt="" className="h-12 w-16 flex-none rounded-lg object-cover" />
            ) : (
              <span className="flex h-12 w-16 flex-none items-center justify-center rounded-lg bg-[color:var(--photo)] text-[color:var(--muted)]">
                <ImagePlus size={16} strokeWidth={1.8} />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-[color:var(--ink)]">
                {k.titleUr || "خطبہ"}
              </span>
              <span className="mt-1 flex flex-wrap gap-1">
                <span className="admin-badge" data-tone={k.published ? "green" : undefined}>
                  {k.published ? "شائع" : "مسودہ"}
                </span>
                {k.arabic && <span className="admin-badge" data-tone="gold">عربی</span>}
                {k.audioUrl && <span className="admin-badge" data-tone="green">عربی آواز</span>}
                {k.audioUrlUr && <span className="admin-badge" data-tone="green">اردو آواز</span>}
                {k.audioUrlSk && <span className="admin-badge" data-tone="green">سرائیکی آواز</span>}
              </span>
            </span>
            {activeId === k.id && <Check size={16} strokeWidth={2.4} className="flex-none text-[color:var(--gold)]" />}
          </button>
        ))}
      </div>

      {msg && <div className="card p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      {form && (
        <div className="card space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="page-title text-lg">{form.titleUr || "خطبہ"}</h2>
            <span className="admin-badge" data-tone="gold">
              <span className="font-inter" dir="ltr">
                {form.slug}
              </span>
            </span>
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <label className="field">
              <span>عنوان (اردو)</span>
              <input value={form.titleUr} onChange={(e) => setForm({ ...form, titleUr: e.target.value })} />
            </label>
            <label className="field">
              <span>عنوان (سرائیکی)</span>
              <input value={form.titleSk} onChange={(e) => setForm({ ...form, titleSk: e.target.value })} />
            </label>
            <label className="field">
              <span>Title (English)</span>
              <input dir="ltr" value={form.titleEn} onChange={(e) => setForm({ ...form, titleEn: e.target.value })} />
            </label>
          </div>

          <label className="field">
            <span>عربی متن</span>
            <textarea
              dir="rtl"
              rows={8}
              className="font-amiri text-lg leading-9"
              value={form.arabic}
              onChange={(e) => setForm({ ...form, arabic: e.target.value })}
            />
          </label>

          <label className="field">
            <span>اردو ترجمہ</span>
            <textarea rows={6} value={form.textUr} onChange={(e) => setForm({ ...form, textUr: e.target.value })} />
          </label>
          <label className="field">
            <span>سرائیکی ترجمہ</span>
            <textarea rows={6} value={form.textSk} onChange={(e) => setForm({ ...form, textSk: e.target.value })} />
          </label>
          <label className="field">
            <span>English translation</span>
            <textarea
              dir="ltr"
              rows={5}
              value={form.textEn}
              onChange={(e) => setForm({ ...form, textEn: e.target.value })}
            />
          </label>
          <label className="field">
            <span>حوالہ (قرآن و حدیث)</span>
            <input value={form.sourceRef} onChange={(e) => setForm({ ...form, sourceRef: e.target.value })} />
          </label>

          {/* Khutbah photo */}
          <div className="space-y-2 border-t border-[color:var(--border)] pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm text-[color:var(--muted)]">خطبے کی تصویر</span>
              <div className="flex flex-wrap gap-2">
                <label className="btn-outline cursor-pointer text-xs">
                  <Upload size={15} strokeWidth={1.8} />
                  {form.imageUrl ? "تصویر بدلیں" : "تصویر اپلوڈ کریں"}
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => e.target.files?.[0] && chooseImage(e.target.files[0])}
                  />
                </label>
                {form.imageUrl && (
                  <button
                    type="button"
                    className="btn-ghost text-xs text-[color:var(--danger)]"
                    onClick={() => setForm({ ...form, imageUrl: "" })}
                  >
                    <Trash2 size={15} strokeWidth={1.8} />
                    تصویر حذف
                  </button>
                )}
              </div>
            </div>

            {pendingImage && (
              <div className="rounded-2xl border border-[color:var(--gold)]/50 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pendingImage.url} alt="" className="max-h-56 w-full rounded-xl object-cover" />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn-outline text-xs"
                    onClick={() => {
                      URL.revokeObjectURL(pendingImage.url);
                      setPendingImage(null);
                    }}
                  >
                    منسوخ
                  </button>
                  <button type="button" className="btn-gold text-xs" onClick={confirmImage} disabled={busy}>
                    تصویر محفوظ کریں
                  </button>
                </div>
              </div>
            )}

            {!pendingImage && form.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.imageUrl} alt="" className="max-h-56 w-full rounded-xl object-cover" />
            )}
          </div>

          {/* One recording per language */}
          <div className="space-y-3 border-t border-[color:var(--border)] pt-3">
            <p className="text-sm text-[color:var(--muted)]">خطبے کی آواز</p>
            {AUDIO_FIELDS.map((af) => (
              <div key={af.key} className="rounded-2xl border border-[color:var(--border)] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm">{af.label}</span>
                  <div className="flex flex-wrap gap-2">
                    <label className="btn-outline cursor-pointer text-xs">
                      <Upload size={15} strokeWidth={1.8} />
                      {form[af.key] ? "آواز بدلیں" : "آواز اپلوڈ کریں"}
                      <input
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/wav,.mp3,.wav"
                        hidden
                        onChange={(e) => e.target.files?.[0] && chooseAudio(af.key, e.target.files[0])}
                      />
                    </label>
                    {form[af.key] && (
                      <button
                        type="button"
                        className="btn-ghost text-xs text-[color:var(--danger)]"
                        onClick={() => setForm({ ...form, [af.key]: "" })}
                      >
                        <Trash2 size={15} strokeWidth={1.8} />
                        حذف
                      </button>
                    )}
                  </div>
                </div>
                {form[af.key] ? (
                  <audio src={form[af.key]} controls preload="none" className="mt-2 w-full" />
                ) : (
                  <p className="mt-2 flex items-center gap-2 text-xs text-[color:var(--muted)]">
                    <Play size={13} strokeWidth={1.8} />
                    کوئی فائل نہیں۔ ایپ عربی، اردو اور سرائیکی متن مرد کی آواز میں پڑھ کر سنائے گی۔
                  </p>
                )}
              </div>
            ))}

            {pendingAudio && (
              <div className="rounded-2xl border border-[color:var(--gold)]/50 p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">سن کر محفوظ کریں</span>
                  <span className="truncate text-xs text-[color:var(--muted)]">{pendingAudio.file.name}</span>
                </div>
                <audio src={pendingAudio.url} controls preload="auto" className="w-full" />
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    className="btn-outline text-xs"
                    onClick={() => {
                      URL.revokeObjectURL(pendingAudio.url);
                      setPendingAudio(null);
                    }}
                  >
                    منسوخ
                  </button>
                  <button type="button" className="btn-gold text-xs" onClick={confirmAudio} disabled={busy}>
                    آڈیو محفوظ کریں
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-[color:var(--border)] pt-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
              />
              ایپ میں شائع کریں
            </label>
            <button type="button" onClick={save} className="btn-gold ms-auto" disabled={busy}>
              <Save size={17} strokeWidth={1.8} />
              تبدیلیاں محفوظ کریں
            </button>
          </div>
          <p className="text-xs text-[color:var(--muted)]">
            محفوظ کرنے کے بعد یہی متن اور آواز صارف کی ایپ میں فوراً نظر آتی ہے۔
          </p>
        </div>
      )}
    </div>
  );
}
