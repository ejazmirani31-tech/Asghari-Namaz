"use client";
import { useEffect, useState } from "react";
import { Upload, Trash2, RotateCcw, Volume2, Save } from "lucide-react";
import { FIQH_OPTIONS } from "@/lib/mediaPoses";
import { QURAN_BLOCKS } from "@/lib/prayerRecitations";

type Block = {
  blockKey: string;
  titleUr: string;
  titleEn: string;
  arabic: string;
  poseKey: string;
  steps: number;
  files: string[];
  defaultFiles: string[];
};

// Shared audio editor for the prayer sections. `only` picks the Quran blocks
// (Fatiha and the added surah) or all other prayer actions.
export default function AdminBlockAudio({ only }: { only: "quran" | "prayer" }) {
  const [fiqh, setFiqh] = useState("hanafi");
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  // A chosen file is shown first, so the admin can listen before saving.
  const [pending, setPending] = useState<{
    blockKey: string;
    action: "set" | "append";
    file: File;
    url: string;
  } | null>(null);

  const load = () =>
    fetch(`/api/admin/prayer-blocks?fiqh=${fiqh}`)
      .then((r) => r.json())
      .then((d) => setBlocks(Array.isArray(d.blocks) ? d.blocks : []));

  useEffect(() => {
    load();
  }, [fiqh]);

  const isQuran = (key: string) => (QURAN_BLOCKS as readonly string[]).includes(key);
  const shown = blocks.filter((b) => (only === "quran" ? isQuran(b.blockKey) : !isQuran(b.blockKey)));

  const act = async (blockKey: string, action: "set" | "append" | "remove" | "reset", audioUrlAr = "") => {
    setBusy(blockKey);
    setMsg("");
    const res = await fetch("/api/admin/prayer-blocks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fiqh, blockKey, action, audioUrlAr }),
    });
    const data = await res.json();
    setBusy("");
    if (!res.ok) {
      setMsg(data.error || "محفوظ نہیں ہوا");
      return;
    }
    setMsg(`${data.steps} مراحل کی آواز محفوظ ہو گئی۔`);
    load();
  };

  const choose = (file: File, blockKey: string, action: "set" | "append") => {
    if (pending) URL.revokeObjectURL(pending.url);
    setMsg("");
    setPending({ blockKey, action, file, url: URL.createObjectURL(file) });
  };

  const cancelPending = () => {
    if (pending) URL.revokeObjectURL(pending.url);
    setPending(null);
  };

  const confirmPending = async () => {
    if (!pending) return;
    setBusy(pending.blockKey);
    const fd = new FormData();
    fd.append("file", pending.file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    URL.revokeObjectURL(pending.url);
    const { blockKey, action } = pending;
    setPending(null);
    if (!data.url) {
      setBusy("");
      setMsg(data.error || "اپلوڈ نہیں ہوا۔ MP3 یا WAV منتخب کریں۔");
      return;
    }
    await act(blockKey, action, data.url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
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
        <span className="admin-badge font-inter" dir="ltr">
          {shown.length}
        </span>
      </div>

      {msg && <div className="card p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      {pending && (
        <div className="card space-y-2 border border-[color:var(--gold)]/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">سن کر محفوظ کریں</span>
            <span className="text-xs text-[color:var(--muted)]">{pending.file.name}</span>
          </div>
          <audio src={pending.url} controls preload="auto" className="w-full" />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={cancelPending}>
              منسوخ
            </button>
            <button type="button" className="btn-gold" onClick={confirmPending} disabled={busy === pending.blockKey}>
              <Save size={16} strokeWidth={1.8} />
              محفوظ کریں
            </button>
          </div>
        </div>
      )}

      {shown.map((block) => (
        <div key={block.blockKey} className="card space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="page-title text-lg">{block.titleUr}</h3>
              <p className="mt-1 text-xs text-[color:var(--muted)]">
                <span className="font-inter" dir="ltr">
                  {block.steps}
                </span>{" "}
                مراحل میں یہی آواز چلے گی
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="btn-outline cursor-pointer text-xs">
                <Upload size={15} strokeWidth={1.8} />
                آواز بدلیں
                <input
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,.mp3,.wav"
                  hidden
                  onChange={(e) => e.target.files?.[0] && choose(e.target.files[0], block.blockKey, "set")}
                />
              </label>
              <label className="btn-outline cursor-pointer text-xs">
                <Volume2 size={15} strokeWidth={1.8} />
                فائل شامل کریں
                <input
                  type="file"
                  accept="audio/mpeg,audio/mp3,audio/wav,.mp3,.wav"
                  hidden
                  onChange={(e) => e.target.files?.[0] && choose(e.target.files[0], block.blockKey, "append")}
                />
              </label>
              <button
                type="button"
                className="btn-ghost text-xs"
                onClick={() => act(block.blockKey, "reset")}
                disabled={busy === block.blockKey}
              >
                <RotateCcw size={15} strokeWidth={1.8} />
                ڈیفالٹ
              </button>
              {block.files.length > 0 && (
                <button
                  type="button"
                  className="btn-ghost text-xs text-[color:var(--danger)]"
                  onClick={() => act(block.blockKey, "set", "")}
                  disabled={busy === block.blockKey}
                >
                  <Trash2 size={15} strokeWidth={1.8} />
                  سب حذف
                </button>
              )}
            </div>
          </div>

          {block.arabic && <p className="arabic-box arabic line-clamp-3 text-base leading-9">{block.arabic}</p>}

          <div className="space-y-2">
            {block.files.length === 0 && (
              <p className="text-xs text-[color:var(--danger)]">
                اس مرحلے کے لیے کوئی آواز محفوظ نہیں ہے۔
              </p>
            )}
            {block.files.map((file, i) => (
              <div key={`${file}-${i}`} className="rounded-xl border border-[color:var(--border)] p-2">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-[color:var(--muted)]" dir="ltr">
                    {file}
                  </span>
                  <button
                    type="button"
                    onClick={() => act(block.blockKey, "remove", file)}
                    disabled={busy === block.blockKey}
                    className="btn-ghost px-2 text-[color:var(--danger)]"
                    aria-label="فائل حذف کریں"
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                  </button>
                </div>
                <audio src={file} controls preload="none" className="w-full" />
              </div>
            ))}
            {block.files.length === 0 && block.defaultFiles.length > 0 && (
              <p className="text-xs text-[color:var(--muted)]">
                ڈیفالٹ فائلیں: {block.defaultFiles.join(" ") || "کوئی نہیں"}
              </p>
            )}
          </div>
        </div>
      ))}

      {shown.length === 0 && (
        <div className="card p-8 text-center text-sm text-[color:var(--muted)]">
          اس فقہ کے لیے کوئی مرحلہ نہیں ہے۔
        </div>
      )}

      <p className="flex items-center gap-2 text-xs text-[color:var(--muted)]">
        <Save size={14} strokeWidth={1.8} />
        ہر تبدیلی فوراً محفوظ ہوتی ہے اور اگلی بار اسی آواز میں سنائی دیتی ہے۔
      </p>
    </div>
  );
}
