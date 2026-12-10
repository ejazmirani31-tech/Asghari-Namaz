"use client";
import { useEffect, useState } from "react";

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
  mediaId: string;
  repetitions: number;
  published: boolean;
};
type AdminStep = StepForm & { id: string; media: MediaOption | null };

const textFields = ["titleUr", "titleEn", "titleSk", "textUr", "textEn", "textSk", "arabic", "tag", "audioUrl"] as const;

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
  mediaId: "",
  repetitions: 1,
  published: true,
};

export default function AdminStepsManager({ section, prayerKey }: { section: string; prayerKey?: string }) {
  const [fiqh, setFiqh] = useState("hanafi");
  const [mediaItems, setMediaItems] = useState<MediaOption[]>([]);
  const [items, setItems] = useState<AdminStep[]>([]);

  useEffect(() => {
    fetch("/api/admin/media").then((r) => r.json()).then((d) => setMediaItems(Array.isArray(d) ? d : []));
  }, []);
  const [form, setForm] = useState<StepForm>({ ...empty });
  const [editing, setEditing] = useState<string | null>(null);

  const load = () => {
    const params = new URLSearchParams({ section, fiqh });
    if (prayerKey) params.set("prayerKey", prayerKey);
    fetch(`/api/admin/steps?${params.toString()}`).then((r) => r.json()).then((d) => setItems(Array.isArray(d) ? d : []));
  };
  useEffect(() => { load(); }, [fiqh, section, prayerKey]);

  const uploadAudio = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (data.url) setForm((f) => ({ ...f, audioUrl: data.url }));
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
      mediaId: form.mediaId || null,
      published: form.published && Boolean(form.mediaId),
    };
    const method = editing ? "PUT" : "POST";
    const url = editing ? `/api/admin/steps/${editing}` : "/api/admin/steps";
    await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    setForm({ ...empty });
    setEditing(null);
    load();
  };

  const edit = (it: AdminStep) => { setForm({ ...empty, ...it, tag: it.tag || "", mediaId: it.mediaId || "" }); setEditing(it.id); };
  const del = async (id: string) => { await fetch(`/api/admin/steps/${id}`, { method: "DELETE" }); load(); };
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

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <label className="text-sm text-[#A8B0D0]">فقہ:</label>
        <select value={fiqh} onChange={(e) => setFiqh(e.target.value)} className="bg-[#1A2250] border border-[#2B3578] rounded-full px-3 py-2 text-sm">
          <option value="hanafi">حنفی</option>
          <option value="ahle_hadith">اہلِ حدیث</option>
          <option value="ahle_tashee">اہلِ تشیع</option>
        </select>
        <span className="text-sm text-[#A8B0D0]">{items.length} steps</span>
      </div>

      <div className="card p-4 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <input placeholder="order" type="number" value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
          <input placeholder="repetitions" type="number" value={form.repetitions} onChange={(e) => setForm({ ...form, repetitions: Number(e.target.value) })} />
        </div>
        {textFields.map((f) => (
          <input key={f} placeholder={f} value={form[f]} onChange={(e) => setForm({ ...form, [f]: e.target.value })} />
        ))}
        <div className="flex gap-2 flex-wrap">
          <select value={form.mediaId || ""} onChange={(e) => setForm({ ...form, mediaId: e.target.value })} className="bg-[#1A2250] border border-[#2B3578] rounded px-2 py-1 text-sm">
            <option value="">— Media —</option>
            {mediaItems.map((m) => <option key={m.id} value={m.id}>{m.poseKey || m.id} ({m.fiqh})</option>)}
          </select>
          <label className="btn-outline text-sm cursor-pointer">Audio <input type="file" accept="audio/*" hidden onChange={(e) => e.target.files?.[0] && uploadAudio(e.target.files[0])} /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} disabled={!form.mediaId} /> Published</label>
          {!form.mediaId && <span className="text-xs text-rose-400">تصویر موجود نہیں</span>}
          <button onClick={save} className="btn-gold">{editing ? "Update" : "نیا مرحلہ"}</button>
          {editing && <button onClick={() => { setEditing(null); setForm({ ...empty }); }} className="btn-outline">Cancel</button>}
        </div>
      </div>

      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={it.id} className="card p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {it.media?.url ? (
                <img src={it.media.url} alt="" className="w-12 h-12 rounded-lg object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-[#232C66] flex items-center justify-center">🕌</div>
              )}
              <div className="min-w-0">
                <div className="font-semibold text-[#F4EFE6] truncate">{it.order}. {it.titleUr}</div>
                <div className="text-xs text-[#A8B0D0] truncate">{it.tag || ""} {it.audioUrl ? "· audio" : ""}</div>
                {!it.media && <div className="text-xs text-rose-400 mt-1">تصویر موجود نہیں</div>}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => move(it, -1)} disabled={i === 0} className="btn-outline text-xs px-2" aria-label="up">↑</button>
              <button onClick={() => move(it, 1)} disabled={i === items.length - 1} className="btn-outline text-xs px-2" aria-label="down">↓</button>
              <button onClick={() => togglePub(it)} disabled={!it.media} className={`text-xs px-2 py-1 rounded-full border ${it.published ? "border-emerald-500 text-emerald-400" : "border-[#2B3578] text-[#A8B0D0]"} disabled:opacity-40`}>
                {it.published ? "Published" : "Draft"}
              </button>
              <button onClick={() => edit(it)} className="btn-outline text-xs">Edit</button>
              <button onClick={() => del(it.id)} className="btn-outline text-xs text-rose-400">Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}