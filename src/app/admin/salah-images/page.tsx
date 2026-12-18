"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import ImageAdjustModal from "@/components/ImageAdjustModal";
import { FIQH_OPTIONS } from "@/lib/mediaPoses";
import { imageDisplayStyle, normalizeImageDisplay, type ImageDisplayValues } from "@/lib/mediaDisplay";
import { Upload, Trash2, Eye, RefreshCw, ImageOff, Save, X, SlidersHorizontal } from "lucide-react";

type ImageInfo = {
  mediaId: string;
  url: string;
  altUr: string;
  count: number;
  displayMode?: string;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
};
type PoseRow = { poseKey: string; label: string; byFiqh: Record<string, ImageInfo | null> };
type Preview = { poseKey: string; mediaId: string; url: string; altUr: string; displayMode?: string; zoom?: number; offsetX?: number; offsetY?: number };
type Editor = { pose: PoseRow; file?: File; url: string; mediaId?: string; initial?: Partial<ImageDisplayValues> | null };

export default function AdminSalahImages() {
  const [fiqh, setFiqh] = useState("hanafi");
  const [poses, setPoses] = useState<PoseRow[]>([]);
  const [allFiqh, setAllFiqh] = useState(false);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [altDraft, setAltDraft] = useState("");
  // A chosen picture opens the editor, so the admin can fit, crop and preview it before saving.
  const [editor, setEditor] = useState<Editor | null>(null);

  const load = () =>
    fetch("/api/admin/pose-image", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setPoses(Array.isArray(d.poses) ? d.poses : []));

  useEffect(() => {
    load();
  }, []);

  const assign = async (poseKey: string, mediaId: string) => {
    await fetch("/api/admin/pose-image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ poseKey, fiqh: allFiqh ? "all" : fiqh, mediaId }),
    });
  };

  const choose = (pose: PoseRow, file: File) => {
    setMsg("");
    setEditor({ pose, file, url: URL.createObjectURL(file), initial: null });
  };

  const closeEditor = () => {
    if (editor?.file) URL.revokeObjectURL(editor.url);
    setEditor(null);
  };

  // Replace the current photo, or upload the first one for this action, and
  // save the Fit/Crop settings in the same request.
  const replace = async (pose: PoseRow, file: File, display: ImageDisplayValues) => {
    setBusy(pose.poseKey);
    setMsg("");
    const info = pose.byFiqh[fiqh];
    const fd = new FormData();
    fd.append("file", file);
    fd.append("poseKey", pose.poseKey);
    fd.append("fiqh", fiqh);
    fd.append("displayMode", display.displayMode);
    fd.append("zoom", String(display.zoom));
    fd.append("offsetX", String(display.offsetX));
    fd.append("offsetY", String(display.offsetY));

    // With all three methods selected, always create a new picture row. The
    // API then gives each method its own row, so a later change of one method
    // never changes the other two.
    let mediaId = allFiqh ? undefined : info?.mediaId;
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
      setMsg("تصویر اپلوڈ نہیں ہو سکی۔");
      return;
    }
    await assign(pose.poseKey, mediaId);
    await load();
    setBusy("");
    setMsg(`${pose.label} کی نئی تصویر محفوظ ہو گئی اور ایپ میں دکھ رہی ہے۔`);
  };

  const saveDisplay = async (pose: PoseRow, mediaId: string, display: ImageDisplayValues) => {
    setBusy(pose.poseKey);
    setMsg("");
    const fd = new FormData();
    fd.append("displayMode", display.displayMode);
    fd.append("zoom", String(display.zoom));
    fd.append("offsetX", String(display.offsetX));
    fd.append("offsetY", String(display.offsetY));
    if (allFiqh) {
      const ids = FIQH_OPTIONS.map((f) => pose.byFiqh[f.value]?.mediaId).filter(Boolean) as string[];
      for (const id of ids.length ? ids : [mediaId]) {
        await fetch(`/api/admin/media/${id}`, { method: "PUT", body: fd });
      }
    } else {
      await fetch(`/api/admin/media/${mediaId}`, { method: "PUT", body: fd });
    }
    await load();
    setBusy("");
    setMsg(`${pose.label} کی تصویر کی ترتیب محفوظ ہو گئی۔`);
  };

  const saveEditor = async (values: ImageDisplayValues) => {
    if (!editor) return;
    const { pose, file, mediaId } = editor;
    if (file) {
      URL.revokeObjectURL(editor.url);
      setEditor(null);
      await replace(pose, file, values);
      return;
    }
    if (!mediaId) return;
    setEditor(null);
    await saveDisplay(pose, mediaId, values);
  };

  const remove = async (pose: PoseRow) => {
    const info = pose.byFiqh[fiqh];
    if (!info) return;
    if (!window.confirm(`${pose.label} کی تصویر حذف کریں؟`)) return;
    setBusy(pose.poseKey);
    setMsg("");
    if (allFiqh) {
      const ids = FIQH_OPTIONS.map((f) => pose.byFiqh[f.value]?.mediaId).filter(Boolean) as string[];
      for (const id of ids) await fetch(`/api/admin/media/${id}`, { method: "DELETE" });
    } else {
      await fetch(`/api/admin/media/${info.mediaId}`, { method: "DELETE" });
    }
    await load();
    setBusy("");
    setMsg(`${pose.label} کی تصویر حذف ہو گئی۔ تصویر کے بغیر مرحلہ چھپ جاتا ہے۔`);
  };

  const saveAlt = async () => {
    if (!preview) return;
    const fd = new FormData();
    fd.append("altUr", altDraft);
    await fetch(`/api/admin/media/${preview.mediaId}`, { method: "PUT", body: fd });
    setPreview(null);
    await load();
    setMsg("تفصیل محفوظ ہو گئی۔");
  };

  return (
    <AdminShell>
      <h1 className="admin-title">نماز کی تصاویر</h1>
      <p className="admin-sub">
        قیام، رکوع، سجدہ، جلسہ اور ہر عمل کی تصویر یہاں سے بدلیں۔ اپلوڈ کے بعد نئی تصویر فوراً ایپ میں آ جاتی ہے۔
      </p>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="seg w-full max-w-sm">
          {FIQH_OPTIONS.map((f) => (
            <button
              key={f.value}
              type="button"
              className="seg-btn"
              data-active={fiqh === f.value}
              onClick={() => setFiqh(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={allFiqh} onChange={(e) => setAllFiqh(e.target.checked)} />
          تینوں فقہ پر لگائیں
        </label>
        <button type="button" className="btn-outline ms-auto" onClick={load}>
          <RefreshCw size={16} strokeWidth={1.8} />
          تازہ کریں
        </button>
      </div>

      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {poses.map((pose) => {
          const info = pose.byFiqh[fiqh];
          return (
            <div key={pose.poseKey} className="card overflow-hidden p-0">
              <div className="relative aspect-[16/10] bg-[color:var(--photo)] overflow-hidden">
                {info ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={info.url}
                    src={info.url}
                    alt={info.altUr || pose.label}
                    loading="lazy"
                    className="h-full w-full"
                    style={imageDisplayStyle(info)}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[color:var(--muted)]">
                    <ImageOff size={24} strokeWidth={1.8} />
                  </div>
                )}
                <span className="admin-badge absolute end-2 top-2" data-tone={info ? "green" : "danger"}>
                  {info ? `${info.count} مراحل` : "تصویر نہیں"}
                </span>
                {info && (
                  <span className="admin-badge absolute start-2 top-2" data-tone={normalizeImageDisplay(info).displayMode === "crop" ? "gold" : "green"}>
                    {normalizeImageDisplay(info).displayMode === "crop" ? "کراپ" : "فٹ"}
                  </span>
                )}
              </div>
              <div className="space-y-2 p-3">
                <div className="truncate text-sm font-semibold">{pose.label}</div>
                <div className="flex flex-wrap gap-1">
                  {info && (
                    <>
                      <button
                        type="button"
                        className="btn-outline px-2 text-xs"
                        onClick={() => {
                          setAltDraft(info.altUr || "");
                          setPreview({ poseKey: pose.poseKey, mediaId: info.mediaId, url: info.url, altUr: info.altUr, displayMode: info.displayMode, zoom: info.zoom, offsetX: info.offsetX, offsetY: info.offsetY });
                        }}
                      >
                        <Eye size={14} strokeWidth={1.8} />
                        دیکھیں
                      </button>
                      <button
                        type="button"
                        className="btn-outline px-2 text-xs"
                        data-adjust-existing={pose.poseKey}
                        onClick={() => {
                          setMsg("");
                          setEditor({ pose, url: info.url, mediaId: info.mediaId, initial: normalizeImageDisplay(info) });
                        }}
                      >
                        <SlidersHorizontal size={14} strokeWidth={1.8} />
                        ایڈجسٹ
                      </button>
                    </>
                  )}
                  <label className="btn-gold cursor-pointer px-2 text-xs">
                    <Upload size={14} strokeWidth={1.8} />
                    {info ? "بدلیں" : "اپلوڈ"}
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      disabled={busy === pose.poseKey}
                      onChange={(e) => e.target.files?.[0] && choose(pose, e.target.files[0])}
                    />
                  </label>
                  {info && (
                    <button
                      type="button"
                      className="btn-ghost px-2 text-xs text-[color:var(--danger)]"
                      onClick={() => remove(pose)}
                      disabled={busy === pose.poseKey}
                    >
                      <Trash2 size={14} strokeWidth={1.8} />
                      حذف
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {poses.length === 0 && (
        <div className="card p-8 text-center text-sm text-[color:var(--muted)]">تصاویر لوڈ ہو رہی ہیں…</div>
      )}

      {editor && (
        <ImageAdjustModal
          title={`${editor.pose.label} - تصویر ترتیب دیں`}
          imageUrl={editor.url}
          initial={editor.initial}
          busy={busy === editor.pose.poseKey}
          onCancel={closeEditor}
          onSave={saveEditor}
        />
      )}

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="card w-full max-w-lg space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="page-title text-lg">تصویر دیکھیں</h3>
              <button type="button" className="btn-ghost px-2" onClick={() => setPreview(null)} aria-label="بند کریں">
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>
            <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[color:var(--photo)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={preview.url}
                src={preview.url}
                alt={preview.altUr || poseLabelSafe(preview.poseKey)}
                className="h-full w-full"
                style={imageDisplayStyle(preview)}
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
                  const pose = poses.find((p) => p.poseKey === preview.poseKey);
                  if (!pose) return;
                  const current = preview;
                  setPreview(null);
                  setEditor({ pose, url: current.url, mediaId: current.mediaId, initial: normalizeImageDisplay(current) });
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

function poseLabelSafe(key: string) {
  return key.replace("salah_", "");
}
