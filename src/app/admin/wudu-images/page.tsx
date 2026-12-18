"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import ImageAdjustModal from "@/components/ImageAdjustModal";
import { imageDisplayStyle, normalizeImageDisplay, type ImageDisplayValues } from "@/lib/mediaDisplay";
import { Eye, ImageOff, RefreshCw, Save, Trash2, Upload, X, SlidersHorizontal } from "lucide-react";

type MediaInfo = {
  id: string;
  url: string;
  altUr: string;
  displayMode?: string;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
};
type WuduStep = {
  id: string;
  order: number;
  titleUr: string;
  published: boolean;
  media: MediaInfo | null;
};
type Editor = { step: WuduStep; file?: File; url: string; mediaId?: string; initial?: Partial<ImageDisplayValues> | null };

export default function AdminWuduImages() {
  const [steps, setSteps] = useState<WuduStep[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<WuduStep | null>(null);
  const [altDraft, setAltDraft] = useState("");
  // A chosen picture opens the editor, so the admin can fit, crop and preview it before saving.
  const [editor, setEditor] = useState<Editor | null>(null);

  const load = () =>
    fetch("/api/admin/wudu-images", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSteps(Array.isArray(d.steps) ? d.steps : []));
  useEffect(() => {
    load();
  }, []);

  const assign = async (stepId: string, mediaId: string | null) => {
    await fetch("/api/admin/wudu-images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepId, mediaId }),
    });
  };

  const choose = (step: WuduStep, file: File) => {
    setMsg("");
    setEditor({ step, file, url: URL.createObjectURL(file), initial: null });
  };

  const closeEditor = () => {
    if (editor?.file) URL.revokeObjectURL(editor.url);
    setEditor(null);
  };

  // Replace the current photo, or upload the first one for this action, and
  // save the Fit/Crop settings in the same request.
  const replace = async (step: WuduStep, file: File, display: ImageDisplayValues) => {
    setBusy(step.id);
    setMsg("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("poseKey", `wudu_step_${step.order}`);
    fd.append("fiqh", "hanafi");
    fd.append("displayMode", display.displayMode);
    fd.append("zoom", String(display.zoom));
    fd.append("offsetX", String(display.offsetX));
    fd.append("offsetY", String(display.offsetY));

    let mediaId = step.media?.id;
    let res: Response;
    if (mediaId) {
      res = await fetch(`/api/admin/media/${mediaId}`, { method: "PUT", body: fd });
    } else {
      res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const created = await res.json();
      mediaId = created.id;
    }
    if (!res.ok || !mediaId) {
      setBusy("");
      setMsg("تصویر اپلوڈ نہیں ہو سکی۔ JPG، PNG یا WebP منتخب کریں۔");
      return;
    }
    await assign(step.id, mediaId);
    await load();
    setBusy("");
    setMsg(`${step.titleUr} کی نئی تصویر محفوظ ہو گئی اور ایپ میں دکھ رہی ہے۔`);
  };

  const saveDisplay = async (step: WuduStep, mediaId: string, display: ImageDisplayValues) => {
    setBusy(step.id);
    setMsg("");
    const fd = new FormData();
    fd.append("displayMode", display.displayMode);
    fd.append("zoom", String(display.zoom));
    fd.append("offsetX", String(display.offsetX));
    fd.append("offsetY", String(display.offsetY));
    await fetch(`/api/admin/media/${mediaId}`, { method: "PUT", body: fd });
    await load();
    setBusy("");
    setMsg(`${step.titleUr} کی تصویر کی ترتیب محفوظ ہو گئی۔`);
  };

  const saveEditor = async (values: ImageDisplayValues) => {
    if (!editor) return;
    const { step, file, mediaId } = editor;
    if (file) {
      URL.revokeObjectURL(editor.url);
      setEditor(null);
      await replace(step, file, values);
      return;
    }
    if (!mediaId) return;
    setEditor(null);
    await saveDisplay(step, mediaId, values);
  };

  const remove = async (step: WuduStep) => {
    if (!step.media) return;
    if (!window.confirm(`${step.titleUr} کی تصویر حذف کریں؟`)) return;
    setBusy(step.id);
    await fetch(`/api/admin/media/${step.media.id}`, { method: "DELETE" });
    await assign(step.id, null);
    await load();
    setBusy("");
    setMsg(`${step.titleUr} کی تصویر حذف ہو گئی۔ تصویر کے بغیر مرحلہ چھپ جاتا ہے۔`);
  };

  const saveAlt = async () => {
    if (!view?.media) return;
    const fd = new FormData();
    fd.append("altUr", altDraft);
    await fetch(`/api/admin/media/${view.media.id}`, { method: "PUT", body: fd });
    setView(null);
    await load();
    setMsg("تفصیل محفوظ ہو گئی۔");
  };

  return (
    <AdminShell>
      <h1 className="admin-title">وضو کی تصاویر</h1>
      <p className="admin-sub">
        وضو کے ہر مرحلے کی اپنی تصویر اور اپنا ریکارڈ۔ دیکھیں، بدلیں، نئی اپلوڈ کریں یا حذف کریں۔
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="admin-badge font-inter" dir="ltr">
          {steps.length}
        </span>
        <button type="button" className="btn-outline ms-auto" onClick={load}>
          <RefreshCw size={16} strokeWidth={1.8} />
          تازہ کریں
        </button>
      </div>

      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {steps.map((step) => (
          <div key={step.id} className="card overflow-hidden p-0">
            <div className="relative aspect-[16/10] bg-[color:var(--photo)] overflow-hidden">
              {step.media ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={step.media.url}
                  src={step.media.url}
                  alt={step.media.altUr || step.titleUr}
                  loading="lazy"
                  className="h-full w-full"
                  style={imageDisplayStyle(step.media)}
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[color:var(--muted)]">
                  <ImageOff size={24} strokeWidth={1.8} />
                </div>
              )}
              <span className="admin-badge absolute end-2 top-2" data-tone={step.media ? "green" : "danger"}>
                {step.media ? (step.published ? "شائع" : "مسودہ") : "تصویر نہیں"}
              </span>
              <span className="admin-badge absolute start-2 top-2 font-inter" dir="ltr">
                {step.order}
              </span>
            </div>
            <div className="space-y-2 p-3">
              <div className="truncate text-sm font-semibold">{step.titleUr}</div>
              <div className="flex flex-wrap gap-1">
                {step.media && (
                  <>
                    <button
                      type="button"
                      className="btn-outline px-2 text-xs"
                      onClick={() => {
                        setAltDraft(step.media?.altUr || "");
                        setView(step);
                      }}
                    >
                      <Eye size={14} strokeWidth={1.8} />
                      دیکھیں
                    </button>
                    <button
                      type="button"
                      className="btn-outline px-2 text-xs"
                      data-adjust-existing={step.id}
                      onClick={() => {
                        if (!step.media) return;
                        setMsg("");
                        setEditor({ step, url: step.media.url, mediaId: step.media.id, initial: normalizeImageDisplay(step.media) });
                      }}
                    >
                      <SlidersHorizontal size={14} strokeWidth={1.8} />
                      ایڈجسٹ
                    </button>
                  </>
                )}
                <label className="btn-gold cursor-pointer px-2 text-xs">
                  <Upload size={14} strokeWidth={1.8} />
                  {step.media ? "بدلیں" : "اپلوڈ"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hidden
                    disabled={busy === step.id}
                    onChange={(e) => e.target.files?.[0] && choose(step, e.target.files[0])}
                  />
                </label>
                {step.media && (
                  <button
                    type="button"
                    className="btn-ghost px-2 text-xs text-[color:var(--danger)]"
                    onClick={() => remove(step)}
                    disabled={busy === step.id}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                    حذف
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {steps.length === 0 && (
        <div className="card p-8 text-center text-sm text-[color:var(--muted)]">مراحل لوڈ ہو رہے ہیں…</div>
      )}

      {editor && (
        <ImageAdjustModal
          title={`${editor.step.titleUr} - تصویر ترتیب دیں`}
          imageUrl={editor.url}
          initial={editor.initial}
          busy={busy === editor.step.id}
          onCancel={closeEditor}
          onSave={saveEditor}
        />
      )}

      {view && view.media && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="card w-full max-w-lg space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="page-title text-lg">{view.titleUr} - موجودہ تصویر</h3>
              <button type="button" className="btn-ghost px-2" onClick={() => setView(null)} aria-label="بند کریں">
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[color:var(--photo)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={view.media.url}
                src={view.media.url}
                alt={view.media.altUr || view.titleUr}
                className="h-full w-full"
                style={imageDisplayStyle(view.media)}
              />
            </div>
            <label className="field">
              <span>تصویر کی تفصیل (alt)</span>
              <input value={altDraft} onChange={(e) => setAltDraft(e.target.value)} />
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  const current = view;
                  if (!current.media) return;
                  setView(null);
                  setEditor({ step: current, url: current.media.url, mediaId: current.media.id, initial: normalizeImageDisplay(current.media) });
                }}
              >
                <SlidersHorizontal size={16} strokeWidth={1.8} />
                ایڈجسٹ کریں
              </button>
              <button type="button" className="btn-gold" onClick={saveAlt}>
                <Save size={16} strokeWidth={1.8} />
                محفوظ کریں
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
