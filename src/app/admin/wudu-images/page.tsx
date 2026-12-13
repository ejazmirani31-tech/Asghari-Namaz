"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Eye, ImageOff, RefreshCw, Save, Trash2, Upload, X } from "lucide-react";

type WuduStep = {
  id: string;
  order: number;
  titleUr: string;
  published: boolean;
  media: { id: string; url: string; altUr: string } | null;
};

export default function AdminWuduImages() {
  const [steps, setSteps] = useState<WuduStep[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [view, setView] = useState<WuduStep | null>(null);
  const [altDraft, setAltDraft] = useState("");
  // A chosen picture is shown before it is saved.
  const [pending, setPending] = useState<{ step: WuduStep; file: File; url: string } | null>(null);

  const load = () =>
    fetch("/api/admin/wudu-images")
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
    if (pending) URL.revokeObjectURL(pending.url);
    setMsg("");
    setPending({ step, file, url: URL.createObjectURL(file) });
  };

  // Replace the current photo, or upload the first one for this action.
  const replace = async (step: WuduStep, file: File) => {
    setBusy(step.id);
    setMsg("");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("poseKey", `wudu_step_${step.order}`);
    fd.append("fiqh", "hanafi");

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

  const confirmPending = async () => {
    if (!pending) return;
    const { step, file } = pending;
    URL.revokeObjectURL(pending.url);
    setPending(null);
    await replace(step, file);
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
            <div className="relative aspect-[16/10] bg-[color:var(--photo)]">
              {step.media ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={step.media.url}
                  alt={step.media.altUr || step.titleUr}
                  loading="lazy"
                  className="h-full w-full object-cover"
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

      {pending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="card w-full max-w-lg space-y-3 p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="page-title text-lg">{pending.step.titleUr} - نئی تصویر</h3>
              <button
                type="button"
                className="btn-ghost px-2"
                onClick={() => {
                  URL.revokeObjectURL(pending.url);
                  setPending(null);
                }}
                aria-label="بند کریں"
              >
                <X size={18} strokeWidth={1.8} />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pending.url} alt={pending.step.titleUr} className="max-h-72 w-full rounded-2xl object-cover" />
            <p className="text-xs text-[color:var(--muted)]">
              یہ تصویر صرف «{pending.step.titleUr}» کے مرحلے میں لگے گی۔ دوسرے مراحل نہیں بدلیں گے۔
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  URL.revokeObjectURL(pending.url);
                  setPending(null);
                }}
              >
                منسوخ
              </button>
              <button
                type="button"
                className="btn-gold"
                onClick={confirmPending}
                disabled={busy === pending.step.id}
              >
                <Save size={16} strokeWidth={1.8} />
                محفوظ کریں
              </button>
            </div>
          </div>
        </div>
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
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={view.media.url} alt={view.media.altUr || view.titleUr} className="w-full rounded-2xl" />
            <label className="field">
              <span>تصویر کی تفصیل (alt)</span>
              <input value={altDraft} onChange={(e) => setAltDraft(e.target.value)} />
            </label>
            <div className="flex flex-wrap justify-end gap-2">
              <label className="btn-outline cursor-pointer">
                <Upload size={16} strokeWidth={1.8} />
                نئی تصویر
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setView(null);
                    choose(view, file);
                  }}
                />
              </label>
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
