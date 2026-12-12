"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { Heart, Hash, Upload, Trash2, Save } from "lucide-react";

type AudioItem = {
  id: string;
  title: string;
  arabic: string;
  audioUrl: string;
  audioUrlAr: string;
};

export default function AdminDuaTasbeehAudio() {
  const [duas, setDuas] = useState<any[]>([]);
  const [tasbeeh, setTasbeeh] = useState<any[]>([]);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  // A chosen file is shown first, so the admin can listen before saving.
  const [pending, setPending] = useState<{
    kind: "dua" | "tasbeeh";
    item: AudioItem;
    field: "audioUrl" | "audioUrlAr";
    file: File;
    url: string;
  } | null>(null);

  const load = () => {
    fetch("/api/admin/duas")
      .then((r) => r.json())
      .then((d) => setDuas(Array.isArray(d) ? d : []));
    fetch("/api/admin/tasbeeh")
      .then((r) => r.json())
      .then((d) => setTasbeeh(Array.isArray(d) ? d : []));
  };
  useEffect(() => {
    load();
  }, []);

  const upload = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!data.url) {
      setMsg(data.error || "اپلوڈ نہیں ہوا۔ MP3 یا WAV منتخب کریں۔");
      return "";
    }
    return String(data.url);
  };

  const save = async (kind: "dua" | "tasbeeh", item: AudioItem, field: "audioUrl" | "audioUrlAr", value: string) => {
    setBusy(item.id);
    setMsg("");
    const url = `/api/admin/${kind === "dua" ? "duas" : "tasbeeh"}/${item.id}`;
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    setBusy("");
    if (!res.ok) {
      setMsg("محفوظ نہیں ہوا۔");
      return;
    }
    setMsg(`${item.title} کی آواز محفوظ ہو گئی۔`);
    load();
  };

  const pick = (kind: "dua" | "tasbeeh", item: AudioItem, field: "audioUrl" | "audioUrlAr", file: File) => {
    if (pending) URL.revokeObjectURL(pending.url);
    setMsg("");
    setPending({ kind, item, field, file, url: URL.createObjectURL(file) });
  };

  const cancelPending = () => {
    if (pending) URL.revokeObjectURL(pending.url);
    setPending(null);
  };

  const confirmPending = async () => {
    if (!pending) return;
    setBusy(pending.item.id);
    const url = await upload(pending.file);
    URL.revokeObjectURL(pending.url);
    const { kind, item, field } = pending;
    setPending(null);
    if (url) await save(kind, item, field, url);
    else setBusy("");
  };

  const rows: { kind: "dua" | "tasbeeh"; label: string; icon: typeof Heart; items: AudioItem[] }[] = [
    {
      kind: "dua",
      label: "دعائیں",
      icon: Heart,
      items: duas.map((d) => ({
        id: d.id,
        title: d.titleUr,
        arabic: d.arabic || "",
        audioUrl: d.audioUrl || "",
        audioUrlAr: d.audioUrlAr || "",
      })),
    },
    {
      kind: "tasbeeh",
      label: "تسبیحات",
      icon: Hash,
      items: tasbeeh.map((t) => ({
        id: t.id,
        title: t.nameUr,
        arabic: t.arabic || "",
        audioUrl: t.audioUrl || "",
        audioUrlAr: t.audioUrlAr || "",
      })),
    },
  ];

  return (
    <AdminShell>
      <h1 className="admin-title">دعا اور تسبیح کی آواز</h1>
      <p className="admin-sub">
        ہر دعا اور تسبیح کے لیے مرد کی ریکارڈ شدہ آواز۔ اردو ترجمے کی آواز اور عربی آواز الگ الگ محفوظ کریں۔
      </p>

      {msg && <div className="card mb-3 p-3 text-sm text-[color:var(--gold)]">{msg}</div>}

      {pending && (
        <div className="card mb-3 space-y-2 border border-[color:var(--gold)]/50 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">سن کر محفوظ کریں</span>
            <span className="truncate text-xs text-[color:var(--muted)]">{pending.file.name}</span>
          </div>
          <audio src={pending.url} controls preload="auto" className="w-full" />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={cancelPending}>
              منسوخ
            </button>
            <button
              type="button"
              className="btn-gold"
              onClick={confirmPending}
              disabled={busy === pending.item.id}
            >
              <Save size={16} strokeWidth={1.8} />
              محفوظ کریں
            </button>
          </div>
        </div>
      )}

      {rows.map((group) => (
        <section key={group.kind} className="mt-4 space-y-2">
          <h2 className="flex items-center gap-2 text-base font-bold text-[color:var(--gold)]">
            <group.icon size={18} strokeWidth={1.8} />
            {group.label}
            <span className="admin-badge font-inter" dir="ltr">
              {group.items.length}
            </span>
          </h2>

          {group.items.map((item) => (
            <div key={item.id} className="card space-y-3 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{item.title}</h3>
                  {item.arabic && <p className="arabic mt-1 line-clamp-2 text-sm">{item.arabic}</p>}
                </div>
                <span className="admin-badge" data-tone={item.audioUrlAr || item.audioUrl ? "green" : "danger"}>
                  {item.audioUrlAr || item.audioUrl ? "آواز موجود" : "آواز نہیں"}
                </span>
              </div>

              {(["audioUrl", "audioUrlAr"] as const).map((field) => (
                <div key={field} className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[color:var(--muted)]">
                      {field === "audioUrl" ? "اردو / سرائیکی آواز" : "عربی آواز (مرد)"}
                    </span>
                    <label className="btn-outline ms-auto cursor-pointer px-2 text-xs">
                      <Upload size={14} strokeWidth={1.8} />
                      {item[field] ? "بدلیں" : "اپلوڈ"}
                      <input
                        type="file"
                        accept="audio/mpeg,audio/mp3,audio/wav,.mp3,.wav"
                        hidden
                        disabled={busy === item.id}
                        onChange={(e) => e.target.files?.[0] && pick(group.kind, item, field, e.target.files[0])}
                      />
                    </label>
                    {item[field] && (
                      <button
                        type="button"
                        className="btn-ghost px-2 text-xs text-[color:var(--danger)]"
                        disabled={busy === item.id}
                        onClick={() => save(group.kind, item, field, "")}
                      >
                        <Trash2 size={14} strokeWidth={1.8} />
                        حذف
                      </button>
                    )}
                  </div>
                  {item[field] && <audio src={item[field]} controls preload="none" className="w-full" />}
                </div>
              ))}
            </div>
          ))}

          {group.items.length === 0 && (
            <div className="card p-6 text-center text-sm text-[color:var(--muted)]">
              کوئی اندراج نہیں ہے۔ پہلے {group.label} شامل کریں۔
            </div>
          )}
        </section>
      ))}

      <p className="mt-4 flex items-center gap-2 text-xs text-[color:var(--muted)]">
        <Save size={14} strokeWidth={1.8} />
        ہر آواز فوراً محفوظ ہوتی ہے۔ صرف مرد کی آواز استعمال کریں۔
      </p>
    </AdminShell>
  );
}
