"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crop, Eye, Image as ImageIcon,
  RotateCcw, Save, X, ZoomIn, ZoomOut,
} from "lucide-react";
import {
  clampCropOffset, FIT_DISPLAY, imageDisplayStyle, normalizeImageDisplay,
  type ImageDisplayValues,
} from "@/lib/mediaDisplay";

// Editor for a Namaz learning picture. Fit mode shows the complete picture
// with its own aspect ratio. Crop mode lets the admin zoom and move the
// picture inside the same frame, and saves those settings for every user.
export default function ImageAdjustModal({
  title,
  imageUrl,
  initial,
  busy = false,
  onCancel,
  onSave,
}: {
  title: string;
  imageUrl: string;
  initial?: Partial<ImageDisplayValues> | null;
  busy?: boolean;
  onCancel: () => void;
  onSave: (values: ImageDisplayValues) => void | Promise<void>;
}) {
  const [values, setValues] = useState<ImageDisplayValues>(() => normalizeImageDisplay(initial));
  const [preview, setPreview] = useState(false);
  const dragRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const setMode = (displayMode: "fit" | "crop") => {
    setPreview(false);
    setValues((v) => ({
      ...v,
      displayMode,
      zoom: displayMode === "fit" ? 1 : v.zoom,
      offsetX: displayMode === "fit" ? 0 : clampCropOffset(v.offsetX, v.zoom),
      offsetY: displayMode === "fit" ? 0 : clampCropOffset(v.offsetY, v.zoom),
    }));
  };

  const setZoom = (next: number) => {
    if (values.displayMode !== "crop") return;
    const zoom = Math.round(Math.min(4, Math.max(1, next)) * 100) / 100;
    setValues((v) => ({
      ...v,
      zoom,
      offsetX: clampCropOffset(v.offsetX, zoom),
      offsetY: clampCropOffset(v.offsetY, zoom),
    }));
  };

  const nudge = (dx: number, dy: number) => {
    if (values.displayMode !== "crop") return;
    setValues((v) => ({
      ...v,
      offsetX: clampCropOffset(v.offsetX + dx, v.zoom),
      offsetY: clampCropOffset(v.offsetY + dy, v.zoom),
    }));
  };

  const reset = () => {
    setPreview(false);
    setValues({ ...FIT_DISPLAY });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (values.displayMode !== "crop" || preview) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, y: e.clientY, ox: values.offsetX, oy: values.offsetY };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const frame = frameRef.current;
    if (!drag || !frame) return;
    const rect = frame.getBoundingClientRect();
    const dx = ((e.clientX - drag.x) / Math.max(1, rect.width)) * 100;
    const dy = ((e.clientY - drag.y) / Math.max(1, rect.height)) * 100;
    setValues((v) => ({
      ...v,
      offsetX: clampCropOffset(drag.ox + dx, v.zoom),
      offsetY: clampCropOffset(drag.oy + dy, v.zoom),
    }));
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const crop = values.displayMode === "crop";
  const limit = crop ? Math.max(0, (values.zoom - 1) * 50) : 0;
  const canMove = crop && limit > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3" dir="rtl">
      <div className="card max-h-[96dvh] w-full max-w-2xl overflow-y-auto space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="page-title text-lg">{title}</h3>
          <button type="button" className="btn-ghost px-2" onClick={onCancel} aria-label="بند کریں">
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className={values.displayMode === "fit" ? "btn-gold px-3 text-xs" : "btn-outline px-3 text-xs"}
            data-adjust-mode="fit"
            aria-pressed={values.displayMode === "fit"}
            onClick={() => setMode("fit")}
          >
            <ImageIcon size={15} strokeWidth={1.8} />
            فٹ کریں (Fit Image)
          </button>
          <button
            type="button"
            className={crop ? "btn-gold px-3 text-xs" : "btn-outline px-3 text-xs"}
            data-adjust-mode="crop"
            aria-pressed={crop}
            onClick={() => setMode("crop")}
          >
            <Crop size={15} strokeWidth={1.8} />
            کراپ کریں (Crop Image)
          </button>
          <span className="admin-badge ms-auto" data-tone={crop ? "gold" : "green"}>
            {preview ? "پیش نظارہ" : crop ? "کراپ موڈ" : "فٹ موڈ"}
          </span>
        </div>

        <div
          ref={frameRef}
          data-adjust-frame
          className={`relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-[color:var(--photo)] ${
            crop && !preview ? "cursor-grab touch-none active:cursor-grabbing" : ""
          }`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={title}
            draggable={false}
            data-adjust-image
            data-display-mode={values.displayMode}
            className="h-full w-full select-none"
            style={imageDisplayStyle(values)}
          />
          {crop && !preview && (
            <div className="pointer-events-none absolute inset-0">
              <div className="absolute inset-3 border border-dashed border-gold/80" />
              <div className="absolute inset-y-3 start-1/3 border-s border-gold/30" />
              <div className="absolute inset-y-3 start-2/3 border-s border-gold/30" />
              <div className="absolute inset-x-3 top-1/3 border-t border-gold/30" />
              <div className="absolute inset-x-3 top-2/3 border-t border-gold/30" />
              <span className="absolute bottom-2 start-2 rounded-full border border-gold/40 bg-bg/75 px-2 py-0.5 text-[0.65rem] text-gold backdrop-blur">
                تصویر کو ہلانے کے لیے کھینچیں
              </span>
            </div>
          )}
          {preview && (
            <span className="absolute end-2 top-2 rounded-full border border-gold/40 bg-bg/80 px-2.5 py-1 text-[0.7rem] text-gold backdrop-blur">
              پیش نظارہ — سیکھنے کی اسکرین جیسا
            </span>
          )}
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="zoom-in"
              onClick={() => setZoom(values.zoom + 0.25)}
              disabled={!crop || values.zoom >= 4}
            >
              <ZoomIn size={15} strokeWidth={1.8} />
              زوم اِن
            </button>
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="zoom-out"
              onClick={() => setZoom(values.zoom - 0.25)}
              disabled={!crop || values.zoom <= 1}
            >
              <ZoomOut size={15} strokeWidth={1.8} />
              زوم آؤٹ
            </button>
            <span className="admin-badge font-inter" dir="ltr" data-adjust-zoom>
              {Math.round(values.zoom * 100)}%
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:justify-end">
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="move-up"
              aria-label="اوپر"
              onClick={() => nudge(0, -5)}
              disabled={!canMove}
            >
              <ArrowUp size={15} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="move-down"
              aria-label="نیچے"
              onClick={() => nudge(0, 5)}
              disabled={!canMove}
            >
              <ArrowDown size={15} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="move-left"
              aria-label="بائیں"
              onClick={() => nudge(5, 0)}
              disabled={!canMove}
            >
              <ArrowLeft size={15} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="btn-outline px-2.5 text-xs"
              data-adjust="move-right"
              aria-label="دائیں"
              onClick={() => nudge(-5, 0)}
              disabled={!canMove}
            >
              <ArrowRight size={15} strokeWidth={1.8} />
            </button>
          </div>
        </div>

        {crop && (
          <label className="field">
            <span>زوم (کراپ کا علاقہ چھوٹا یا بڑا کریں)</span>
            <input
              type="range"
              min={1}
              max={4}
              step={0.05}
              value={values.zoom}
              data-adjust="zoom-range"
              onChange={(e) => setZoom(Number(e.target.value))}
              dir="ltr"
            />
          </label>
        )}

        <p className="text-xs leading-6 text-[color:var(--muted)]">
          {crop
            ? "کراپ موڈ میں زوم اِن کریں، پھر تصویر کو کھینچ کر یا تیر کے بٹنوں سے اوپر، نیچے، بائیں یا دائیں ہلائیں۔"
            : "فٹ موڈ میں پوری تصویر بغیر کسی کٹوتی کے اپنی اصل شکل میں دکھتی ہے۔"}
        </p>

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-outline" data-adjust="reset" onClick={reset}>
            <RotateCcw size={16} strokeWidth={1.8} />
            ری سیٹ
          </button>
          <button
            type="button"
            className="btn-outline"
            data-adjust="preview"
            aria-pressed={preview}
            onClick={() => setPreview((p) => !p)}
          >
            <Eye size={16} strokeWidth={1.8} />
            پیش نظارہ
          </button>
          <button type="button" className="btn-outline" onClick={onCancel}>
            منسوخ
          </button>
          <button
            type="button"
            className="btn-gold"
            data-adjust="save"
            onClick={() => onSave(values)}
            disabled={busy}
          >
            <Save size={16} strokeWidth={1.8} />
            {busy ? "محفوظ ہو رہا ہے…" : "محفوظ کریں"}
          </button>
        </div>
      </div>
    </div>
  );
}
